export interface SpinResult {
  spinId: string;
  rewardType: 'COINS';
  rewardValue: string | number;
  coinsAwarded: number;
  coinsCredited: number;
  coinsOverflow: number;
  walletBalance: number;
  cycleNumber: number;
  slotIndex: number;
  idempotentReplay: boolean;
  message: string;
}

export interface StreakMilestone {
  day: number;
  coins: number;
}

/** Streak data computed by Convex (`rewards:getStreak`). */
export interface StoredStreakResult {
  currentStreak: number;
  bonusCoinsEarned: number;
  lastActiveDate: string | null;
  scannedToday: boolean;
  cycleDay: number;
  cycleLength: number;
  nextMilestone: StreakMilestone & { daysLeft: number; atStreak: number };
  milestones: StreakMilestone[];
  resetAfterInactiveDays: number;
}

export interface StreakResult extends StoredStreakResult {
  /** Kept for API compatibility: scan days left until the next bonus. */
  daysUntilNextBonus: number;
}
