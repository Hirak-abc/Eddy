import { describe, expect, it } from 'vitest';
import {
  advanceStreak,
  daysBetween,
  effectiveStreak,
  milestoneForStreak,
  nextMilestone,
} from '../../../convex/streakRules';

describe('customer streak rules', () => {
  it('starts a streak on the first scan day', () => {
    expect(advanceStreak(null, '2026-12-01')).toEqual({
      counted: true,
      currentStreak: 1,
      reset: false,
      milestone: null,
    });
  });

  it('counts only one streak day per calendar day', () => {
    const step = advanceStreak({ currentStreak: 3, lastActiveDate: '2026-12-01' }, '2026-12-01');
    expect(step.counted).toBe(false);
    expect(step.currentStreak).toBe(3);
  });

  it('extends the streak on the next day', () => {
    const step = advanceStreak({ currentStreak: 3, lastActiveDate: '2026-12-01' }, '2026-12-02');
    expect(step).toMatchObject({ counted: true, currentStreak: 4, reset: false });
  });

  it('resets the streak when a single day is missed', () => {
    const record = { currentStreak: 4, lastActiveDate: '2026-12-01' };
    expect(advanceStreak(record, '2026-12-02').currentStreak).toBe(5); // next day
    const lapsed = advanceStreak(record, '2026-12-03'); // missed 2 Dec
    expect(lapsed).toMatchObject({ currentStreak: 1, reset: true });
  });

  it('awards 10 coins on day 5, 15 on day 20 and 20 on day 30', () => {
    expect(milestoneForStreak(5)).toEqual({ day: 5, coins: 10 });
    expect(milestoneForStreak(20)).toEqual({ day: 20, coins: 15 });
    expect(milestoneForStreak(30)).toEqual({ day: 30, coins: 20 });
    expect(milestoneForStreak(4)).toBeNull();
    expect(milestoneForStreak(10)).toBeNull();
    expect(advanceStreak({ currentStreak: 4, lastActiveDate: '2026-12-01' }, '2026-12-02').milestone)
      .toEqual({ day: 5, coins: 10 });
  });

  it('repeats milestones every 30-day cycle', () => {
    expect(milestoneForStreak(35)).toEqual({ day: 5, coins: 10 });
    expect(milestoneForStreak(50)).toEqual({ day: 20, coins: 15 });
    expect(milestoneForStreak(60)).toEqual({ day: 30, coins: 20 });
  });

  it('reports the next milestone and days left', () => {
    expect(nextMilestone(0)).toEqual({ day: 5, coins: 10, daysLeft: 5, atStreak: 5 });
    expect(nextMilestone(5)).toEqual({ day: 20, coins: 15, daysLeft: 15, atStreak: 20 });
    expect(nextMilestone(29)).toEqual({ day: 30, coins: 20, daysLeft: 1, atStreak: 30 });
    expect(nextMilestone(30)).toEqual({ day: 5, coins: 10, daysLeft: 5, atStreak: 35 });
  });

  it('shows a lapsed streak as zero', () => {
    const record = { currentStreak: 7, lastActiveDate: '2026-12-01' };
    expect(effectiveStreak(record, '2026-12-01')).toBe(7); // scanned today
    expect(effectiveStreak(record, '2026-12-02')).toBe(7); // can still scan today
    expect(effectiveStreak(record, '2026-12-03')).toBe(0); // missed 2 Dec
    expect(effectiveStreak(null, '2026-12-05')).toBe(0);
  });

  it('computes calendar-day gaps across month boundaries', () => {
    expect(daysBetween('2026-11-30', '2026-12-01')).toBe(1);
    expect(daysBetween('2026-12-31', '2027-01-02')).toBe(2);
  });
});
