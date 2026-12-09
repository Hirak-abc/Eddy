import { api } from './api';

export interface SpinResponse {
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

/** Server-computed streak state (rules enforced in Convex). */
export interface StreakResponse {
  currentStreak: number;
  bonusCoinsEarned: number;
  lastActiveDate: string | null;
  scannedToday: boolean;
  cycleDay: number;
  cycleLength: number;
  nextMilestone: StreakMilestone & { daysLeft: number; atStreak: number };
  milestones: StreakMilestone[];
  resetAfterInactiveDays: number;
  daysUntilNextBonus: number;
}

export const rewardsService = {
  spinWheel: async (scanId: string) => {
    return await api.post<SpinResponse>('/rewards/spin', { scanId });
  },

  getStreak: async () => {
    return await api.get<StreakResponse>('/rewards/streak');
  },
};
