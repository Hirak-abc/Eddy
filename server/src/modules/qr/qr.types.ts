/** Streak change produced by a scan (computed server-side in Convex). */
export interface QrScanStreakUpdate {
  currentStreak: number;
  countedToday: boolean;
  reset: boolean;
  milestoneDay: number | null;
  bonusCoinsAwarded: number;
  bonusCoinsCredited: number;
}

export interface QrScanResult {
  scanId: string;
  businessId: string;
  businessName: string;
  category: string;
  address: string;
  scansToday: number;
  scansLeft: number;
  streak?: QrScanStreakUpdate;
  message: string;
}

export interface QrStatusResult {
  /** Scans today across all shops. The limit is per shop, so there is no total "left". */
  scansToday: number;
}

export interface OwnerQrScanCount {
  scansToday: number;
  date: string;
}

export interface OwnerRepeatRate {
  repeatCustomerRate: number;
  repeatCustomers: number;
  uniqueCustomers: number;
}

export interface QrScanRecord {
  scanId: string;
  businessId: string;
  businessName: string;
  category: string;
  address: string;
  scansToday: number;
  scansLeft: number;
  streak?: QrScanStreakUpdate;
}

export interface ResolvedQrShop {
  businessId: string;
  name: string;
  category: string;
  address: string;
}
