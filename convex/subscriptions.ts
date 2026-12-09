import { v } from "convex/values";
import { query } from "./_generated/server";
import { assertServerSecret } from "./serverAuth";

/**
 * Owner's latest subscription and recent invoices. Both are written only by the
 * server after Razorpay verification; until then this returns no data.
 */
export const getForOwner = query({
  args: { ownerClerkId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const subscriptions = await ctx.db
      .query("subscriptions")
      .withIndex("by_owner", (q) => q.eq("ownerClerkId", args.ownerClerkId))
      .collect();
    const latest = subscriptions.sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    )[0];
    const invoices = await ctx.db
      .query("subscriptionInvoices")
      .withIndex("by_owner_created", (q) =>
        q.eq("ownerClerkId", args.ownerClerkId),
      )
      .order("desc")
      .take(12);

    return {
      subscription: latest
        ? {
            id: latest._id,
            planName: latest.planName,
            status: latest.status,
            amountPaise: latest.amountPaise,
            currency: latest.currency,
            interval: latest.interval,
            currentPeriodEnd: latest.currentPeriodEnd ?? null,
          }
        : null,
      invoices: invoices.map((invoice) => ({
        id: invoice._id,
        amountPaise: invoice.amountPaise,
        currency: invoice.currency,
        status: invoice.status,
        periodStart: invoice.periodStart,
        periodEnd: invoice.periodEnd,
        invoiceUrl: invoice.invoiceUrl ?? null,
        createdAt: invoice.createdAt,
      })),
    };
  },
});
