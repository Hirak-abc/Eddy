import { config } from '../../config/env';
import type { SocialAccountRecord } from './social.types';

export const ENV_INSTAGRAM_ACCOUNT_ID = 'env:instagram';
export const EDDY_FACEBOOK_ACCOUNT_ID = 'eddy:facebook';
export const EDDY_INSTAGRAM_ACCOUNT_ID = 'eddy:instagram';
export const EDDY_FACEBOOK_TOKEN_REF = 'env:META_PAGE_ACCESS_TOKEN';
export const EDDY_INSTAGRAM_TOKEN_REF = 'env:META_IG_ACCESS_TOKEN';

export const isEddyOfficialAccountId = (id: string): boolean =>
  id === EDDY_FACEBOOK_ACCOUNT_ID || id === EDDY_INSTAGRAM_ACCOUNT_ID;

/**
 * Eddy's own Facebook Page and Instagram account, built from server env.
 * Tokens are references to env vars, never sent to the client.
 */
export const getEddyOfficialAccounts = (
  clerkUserId: string,
): SocialAccountRecord[] => {
  const now = new Date().toISOString();
  const accounts: SocialAccountRecord[] = [];
  if (config.META_PAGE_ID && config.META_PAGE_ACCESS_TOKEN) {
    accounts.push({
      id: EDDY_FACEBOOK_ACCOUNT_ID,
      clerkUserId,
      platform: 'FACEBOOK_PAGE',
      externalId: config.META_PAGE_ID,
      name: config.META_PAGE_NAME || 'EddyOfficial',
      encryptedAccessToken: EDDY_FACEBOOK_TOKEN_REF,
      autoPublish: true,
      isSelected: true,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    });
  }
  if (config.META_IG_USER_ID && config.META_IG_ACCESS_TOKEN) {
    accounts.push({
      id: EDDY_INSTAGRAM_ACCOUNT_ID,
      clerkUserId,
      platform: 'INSTAGRAM',
      externalId: config.META_IG_USER_ID,
      name: config.META_IG_USERNAME || 'EddyOfficial',
      username: config.META_IG_USERNAME || 'eddyofficial_01',
      encryptedAccessToken: EDDY_INSTAGRAM_TOKEN_REF,
      autoPublish: true,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    });
  }
  return accounts;
};

export const getEnvFallbackAccounts = (
  clerkUserId: string,
): SocialAccountRecord[] => {
  const userId = config.META_IG_USER_ID;
  const accessToken = config.META_IG_ACCESS_TOKEN;
  if (!userId || !accessToken) return [];

  const now = new Date().toISOString();
  return [
    {
      id: ENV_INSTAGRAM_ACCOUNT_ID,
      clerkUserId,
      platform: 'INSTAGRAM',
      externalId: userId,
      name: config.META_IG_USERNAME || 'EddyOfficial',
      username: config.META_IG_USERNAME || 'eddyofficial_01',
      encryptedAccessToken: 'env:META_IG_ACCESS_TOKEN',
      autoPublish: true,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    },
  ];
};
