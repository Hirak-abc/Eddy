/**
 * Customer QR-scan streak rules — pure functions, no database access.
 *
 * A "streak day" is a calendar day (Asia/Kolkata) on which the customer made
 * at least one valid QR scan. Enforcement happens server-side in `qr:recordScan`;
 * clients only display the values returned by `rewards:getStreak`.
 *
 * Rules:
 *  - Each new scan day extends the streak by 1 (multiple scans on one day count once).
 *  - Only unbroken daily streaks count: missing a single day resets the streak.
 *  - Milestones repeat every 30-day cycle: day 5 → +10 coins, day 20 → +15 coins,
 *    day 30 → +20 coins (then day 35 → +10, day 50 → +15, day 60 → +20, …).
 */

export const STREAK_MILESTONES = [
  { day: 5, coins: 10 },
  { day: 20, coins: 15 },
  { day: 30, coins: 20 },
] as const;

export const STREAK_CYCLE_DAYS = 30;
/** Inactive days that break a streak: 1 = a single missed day resets it. */
export const STREAK_RESET_INACTIVE_DAYS = 1;

export type StreakMilestone = (typeof STREAK_MILESTONES)[number];

export interface StoredStreak {
  currentStreak: number;
  lastActiveDate: string | null;
}

const DAY_MS = 86_400_000;

const toUtcDay = (dateString: string) => {
  const [year, month, day] = dateString.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

/** Whole days from `from` to `to` (both `YYYY-MM-DD`). */
export const daysBetween = (from: string, to: string) =>
  Math.round((toUtcDay(to) - toUtcDay(from)) / DAY_MS);

/** Milestone reached on exactly this streak length, if any. */
export const milestoneForStreak = (streak: number): StreakMilestone | null => {
  if (streak <= 0) return null;
  const cycleDay = ((streak - 1) % STREAK_CYCLE_DAYS) + 1;
  return STREAK_MILESTONES.find((m) => m.day === cycleDay) ?? null;
};

/** Is the stored streak still alive on `today`? */
const isAlive = (record: StoredStreak, today: string) => {
  if (!record.lastActiveDate) return false;
  const gap = daysBetween(record.lastActiveDate, today);
  return gap - 1 < STREAK_RESET_INACTIVE_DAYS;
};

/** Streak value to display on `today` (0 once it has lapsed). */
export const effectiveStreak = (record: StoredStreak | null, today: string) =>
  record && isAlive(record, today) ? record.currentStreak : 0;

export interface StreakStep {
  /** False when today's scan day was already counted. */
  counted: boolean;
  currentStreak: number;
  reset: boolean;
  milestone: StreakMilestone | null;
}

/** Apply a scan made on `today` to the stored streak. */
export const advanceStreak = (record: StoredStreak | null, today: string): StreakStep => {
  if (record?.lastActiveDate) {
    const gap = daysBetween(record.lastActiveDate, today);
    // Same day (or clock skew into the past): today is already counted.
    if (gap <= 0) {
      return { counted: false, currentStreak: record.currentStreak, reset: false, milestone: null };
    }
  }

  const continues = record !== null && isAlive(record, today);
  const currentStreak = continues ? record.currentStreak + 1 : 1;
  return {
    counted: true,
    currentStreak,
    reset: record !== null && record.currentStreak > 0 && !continues,
    milestone: milestoneForStreak(currentStreak),
  };
};

/** Next milestone after `streak`, with how many more scan days it needs. */
export const nextMilestone = (streak: number) => {
  const cycleDay = streak % STREAK_CYCLE_DAYS;
  const next = STREAK_MILESTONES.find((m) => m.day > cycleDay) ?? STREAK_MILESTONES[0];
  const daysLeft = next.day - cycleDay;
  return { day: next.day, coins: next.coins, daysLeft, atStreak: streak + daysLeft };
};
