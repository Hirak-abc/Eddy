export const WALLET_RULES = {
  COIN_VALUE_INR: 1,
  MIN_REDEMPTION_COINS: 50,
  MAX_CUSTOMER_BALANCE_COINS: 100,
};

export const QR_RULES = {
  MAX_DAILY_SCANS_PER_CUSTOMER: 3,
  COINS_PER_SCAN: 10,
};

export const FLYER_RULES = {
  COUPON_VALIDITY_HOURS: 96,
  AUTO_PUBLISH_WINDOW_HOURS: 72,
  GENERATION_COOLDOWN_HOURS: 72,
  MAX_GENERATIONS_PER_COOLDOWN: 1,
};

export const META_OAUTH_SCOPES = [
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
  'business_management',
  'instagram_basic',
  'instagram_content_publish',
].join(',');

/**
 * Documentation mirror of the streak rules. Enforcement lives in
 * convex/streakRules.ts (used inside the `qr:recordScan` transaction).
 */
export const STREAK_RULES = {
  /** A single missed day breaks the streak. */
  INACTIVE_DAYS_FOR_RESET: 1,
  CYCLE_DAYS: 30,
  MILESTONES: [
    { day: 5, coins: 10 },
    { day: 20, coins: 15 },
    { day: 30, coins: 20 },
  ],
};

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  EXTERNAL_API_ERROR: 'EXTERNAL_API_ERROR',
  PAYMENT_ERROR: 'PAYMENT_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  META_NOT_CONFIGURED: 'META_NOT_CONFIGURED',
  INVALID_OAUTH_STATE: 'INVALID_OAUTH_STATE',
  SOCIAL_ACCOUNT_NOT_FOUND: 'SOCIAL_ACCOUNT_NOT_FOUND',
  SOCIAL_ACCOUNTS_MANAGED: 'SOCIAL_ACCOUNTS_MANAGED',
  SOCIAL_POST_NOT_FOUND: 'SOCIAL_POST_NOT_FOUND',
  INVALID_IMAGE_URL: 'INVALID_IMAGE_URL',
};
