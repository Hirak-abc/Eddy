import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { requireUser } from './auth';
import { advanceStreak } from './streakRules';

// Each shop's QR can be scanned 3 times a day per customer; there is no cap across shops.
const MAX_DAILY_SCANS_PER_SHOP = 3;
const MAX_CUSTOMER_BALANCE_COINS = 100;
const BUSINESS_TIME_ZONE = 'Asia/Kolkata';

export const getBusinessLocalDateString = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const getBusinessDayRange = (dateString: string) => {
  const [year, month, day] = dateString.split('-').map(Number);
  const start = Date.UTC(year, month - 1, day) - (5 * 60 + 30) * 60 * 1000;
  return {
    start: new Date(start).toISOString(),
    end: new Date(start + 24 * 60 * 60 * 1000).toISOString(),
  };
};

const getBusinessLocalDateDaysAgo = (date: Date, daysAgo: number) => {
  const [year, month, day] = getBusinessLocalDateString(date).split('-').map(Number);
  const startOfLocalDate = Date.UTC(year, month - 1, day) - daysAgo * 24 * 60 * 60 * 1000;
  return new Date(startOfLocalDate).toISOString().slice(0, 10);
};

export const recordScan = mutation({
  args: {
    qrToken: v.string(),
  },
  handler: async (ctx, args) => {
    const customer = await requireUser(ctx, ['CUSTOMER']);
    const scannedAt = new Date().toISOString();
    // Daily limit uses the Asia/Kolkata calendar day, same as streaks.
    const dateString = getBusinessLocalDateString(new Date(scannedAt));
    const business = await ctx.db
      .query('businesses')
      .withIndex('by_qr_token', (q) => q.eq('qrToken', args.qrToken))
      .unique();

    if (!business || !business.qrEnabled) {
      throw new Error('INVALID_QR');
    }

    const scansToday = await ctx.db
      .query('qrScans')
      .withIndex('by_customer_business_date', (q) =>
        q
          .eq('customerId', customer.id)
          .eq('businessId', business._id)
          .eq('dateString', dateString)
      )
      .collect();

    if (scansToday.length >= MAX_DAILY_SCANS_PER_SHOP) {
      throw new Error('DAILY_SCAN_LIMIT_REACHED');
    }

    const scanId = await ctx.db.insert('qrScans', {
      customerId: customer.id,
      businessId: business._id,
      scannedAt,
      dateString,
    });

    // ── Streak (same transaction as the scan; server is the source of truth) ──
    const streakDay = getBusinessLocalDateString(new Date(scannedAt));
    const streakRecord = await ctx.db
      .query('streaks')
      .withIndex('by_customer', (q) => q.eq('customerId', customer.id))
      .unique();
    const step = advanceStreak(streakRecord, streakDay);
    let bonusCoinsAwarded = 0;
    let bonusCoinsCredited = 0;

    if (step.counted) {
      if (step.milestone) {
        bonusCoinsAwarded = step.milestone.coins;
        const wallet = await ctx.db
          .query('wallets')
          .withIndex('by_customer', (q) => q.eq('customerId', customer.id))
          .unique();
        const currentBalance = wallet?.balance ?? 0;
        const availableCapacity = Math.max(
          0,
          MAX_CUSTOMER_BALANCE_COINS - currentBalance - (wallet?.reservedBalance ?? 0),
        );
        bonusCoinsCredited = Math.min(bonusCoinsAwarded, availableCapacity);

        if (bonusCoinsCredited > 0) {
          const nextBalance = currentBalance + bonusCoinsCredited;
          if (wallet) {
            await ctx.db.patch(wallet._id, { balance: nextBalance, updatedAt: scannedAt });
          } else {
            await ctx.db.insert('wallets', {
              customerId: customer.id,
              balance: nextBalance,
              reservedBalance: 0,
              spentBalance: 0,
              updatedAt: scannedAt,
            });
          }
          await ctx.db.insert('walletTransactions', {
            customerId: customer.id,
            businessId: business._id,
            type: 'STREAK_BONUS',
            amount: bonusCoinsCredited,
            scanId: String(scanId),
            idempotencyKey: `streak:${customer.id}:${streakDay}`,
            createdAt: scannedAt,
          });
        }
      }

      const nextStreak = {
        currentStreak: step.currentStreak,
        bonusCoinsEarned: (streakRecord?.bonusCoinsEarned ?? 0) + bonusCoinsCredited,
        lastActiveDate: streakDay,
      };
      if (streakRecord) {
        await ctx.db.patch(streakRecord._id, nextStreak);
      } else {
        await ctx.db.insert('streaks', { customerId: customer.id, ...nextStreak });
      }
    }

    return {
      scanId,
      businessId: business._id,
      businessName: business.name,
      category: business.category,
      address: business.address,
      scansToday: scansToday.length + 1,
      scansLeft: MAX_DAILY_SCANS_PER_SHOP - scansToday.length - 1,
      streak: {
        currentStreak: step.currentStreak,
        countedToday: step.counted,
        reset: step.reset,
        milestoneDay: step.milestone?.day ?? null,
        bonusCoinsAwarded,
        bonusCoinsCredited,
      },
    };
  },
});

export const getScansCountToday = query({
  args: {},
  handler: async (ctx) => {
    const customer = await requireUser(ctx, ['CUSTOMER']);
    const dateString = getBusinessLocalDateString(new Date());
    const scansToday = await ctx.db
      .query('qrScans')
      .withIndex('by_customer_date', (q) =>
        q.eq('customerId', customer.id).eq('dateString', dateString)
      )
      .collect();

    // Total across all shops; the limit itself is per shop and checked in recordScan.
    return { scansToday: scansToday.length };
  },
});

export const getOwnerScansCountToday = query({
  args: {},
  handler: async (ctx) => {
    const owner = await requireUser(ctx, ['OWNER']);
    const date = getBusinessLocalDateString(new Date());
    const business = await ctx.db
      .query('businesses')
      .withIndex('by_owner', (q) => q.eq('ownerId', owner.id))
      .unique();

    if (!business) {
      return { scansToday: 0, date };
    }

    const { start, end } = getBusinessDayRange(date);
    const scansToday = await ctx.db
      .query('qrScans')
      .withIndex('by_business_scanned_at', (q) =>
        q.eq('businessId', String(business._id)).gte('scannedAt', start).lt('scannedAt', end)
      )
      .collect();

    return {
      scansToday: scansToday.length,
      date,
    };
  },
});

export const getOwnerRepeatRate = query({
  args: {},
  handler: async (ctx) => {
    const owner = await requireUser(ctx, ['OWNER']);
    const business = await ctx.db
      .query('businesses')
      .withIndex('by_owner', (q) => q.eq('ownerId', owner.id))
      .unique();

    if (!business) {
      return { repeatCustomerRate: 0, repeatCustomers: 0, uniqueCustomers: 0 };
    }

    const now = new Date();
    const startDate = getBusinessLocalDateDaysAgo(now, 29);
    const endDate = getBusinessLocalDateDaysAgo(now, -1);
    const { start } = getBusinessDayRange(startDate);
    const { start: end } = getBusinessDayRange(endDate);
    const scans = await ctx.db
      .query('qrScans')
      .withIndex('by_business_scanned_at', (q) =>
        q.eq('businessId', String(business._id)).gte('scannedAt', start).lt('scannedAt', end)
      )
      .collect();

    const scansPerCustomer = new Map<string, number>();
    for (const scan of scans) {
      scansPerCustomer.set(scan.customerId, (scansPerCustomer.get(scan.customerId) ?? 0) + 1);
    }

    const uniqueCustomers = scansPerCustomer.size;
    const repeatCustomers = [...scansPerCustomer.values()].filter((count) => count >= 2).length;

    return {
      repeatCustomerRate: uniqueCustomers === 0
        ? 0
        : Math.round((repeatCustomers / uniqueCustomers) * 100),
      repeatCustomers,
      uniqueCustomers,
    };
  },
});
