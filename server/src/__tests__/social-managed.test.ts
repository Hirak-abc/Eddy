import { afterEach, describe, expect, it, vi } from 'vitest';
import * as meta from '../integrations/meta';
import { FLYER_REPOSITORY } from '../modules/flyer/flyer.repository';
import { SOCIAL_REPOSITORY } from '../modules/social/social.repository';
import { SOCIAL_SERVICE } from '../modules/social/social.service';
import type { SocialPostRecord } from '../modules/social/social.types';

vi.mock('../config/env', () => ({
  config: {
    META_APP_ID: 'test-app-id',
    META_APP_SECRET: 'test-app-secret',
    META_REDIRECT_URI: 'https://eddy.test/meta/callback',
    META_STATE_SECRET: 'test-state-secret',
    META_TOKEN_ENCRYPTION_KEY: 'test-encryption-key',
    META_PAGE_ID: 'eddy-page-id',
    META_PAGE_NAME: 'EddyOfficial',
    META_PAGE_ACCESS_TOKEN: 'eddy-page-token',
    META_IG_USER_ID: 'eddy-ig-id',
    META_IG_USERNAME: 'eddyofficial_01',
    META_IG_ACCESS_TOKEN: 'eddy-ig-token',
  },
}));

const managed = () =>
  vi.spyOn(SOCIAL_REPOSITORY, 'getSocialMode').mockResolvedValue('EDDY_OFFICIAL');
const ownMode = () =>
  vi.spyOn(SOCIAL_REPOSITORY, 'getSocialMode').mockResolvedValue('OWN');

const post = (accountIds: string[]): SocialPostRecord => ({
  id: 'post-1',
  clerkUserId: 'new-owner',
  flyerId: 'flyer-1',
  accountIds,
  imageUrl: 'https://example.test/flyer.png',
  caption: 'Hello',
  mode: 'SCHEDULED',
  scheduledAt: '2026-10-20T00:00:00.000Z',
  status: 'PUBLISHING',
  createdAt: '2026-10-20T00:00:00.000Z',
  updatedAt: '2026-10-20T00:00:00.000Z',
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('new owners use Eddy official social accounts', () => {
  it('lists Eddy’s Facebook Page and Instagram as managed, without tokens', async () => {
    managed();
    const ownAccounts = vi.spyOn(SOCIAL_REPOSITORY, 'listAccounts');

    const accounts = await SOCIAL_SERVICE.listAccounts('new-owner');

    expect(accounts).toEqual([
      expect.objectContaining({
        id: 'eddy:facebook',
        platform: 'FACEBOOK_PAGE',
        externalId: 'eddy-page-id',
        name: 'EddyOfficial',
        status: 'ACTIVE',
        managed: true,
      }),
      expect.objectContaining({
        id: 'eddy:instagram',
        platform: 'INSTAGRAM',
        username: 'eddyofficial_01',
        status: 'ACTIVE',
        managed: true,
      }),
    ]);
    expect(JSON.stringify(accounts)).not.toContain('token');
    expect(ownAccounts).not.toHaveBeenCalled();
  });

  it.each([
    ['connect', () => SOCIAL_SERVICE.getAuthorizationUrl('new-owner')],
    ['disconnect', () => SOCIAL_SERVICE.disconnectAccount('new-owner', 'eddy:facebook')],
    ['auto-publish change', () => SOCIAL_SERVICE.updateAccount('new-owner', 'eddy:instagram', false)],
    ['page selection', () => SOCIAL_SERVICE.selectFacebookAccount('new-owner', 'eddy:facebook')],
  ])('refuses %s', async (_label, action) => {
    managed();
    const update = vi.spyOn(SOCIAL_REPOSITORY, 'updateAccount');

    await expect(action()).rejects.toMatchObject({
      code: 'SOCIAL_ACCOUNTS_MANAGED',
      statusCode: 403,
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('does not let a managed owner attach accounts through the OAuth callback', async () => {
    managed();
    vi.spyOn(meta, 'parseOAuthState').mockReturnValue({ clerkUserId: 'new-owner' } as never);
    const exchange = vi.spyOn(meta, 'exchangeCodeForUserToken');
    const upsert = vi.spyOn(SOCIAL_REPOSITORY, 'upsertAccount');

    const redirect = await SOCIAL_SERVICE.handleOAuthCallback({ code: 'c', state: 's' });

    expect(redirect).toContain('meta=error');
    expect(exchange).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });

  it('queues posts to both Eddy accounts', async () => {
    managed();
    const createPost = vi
      .spyOn(SOCIAL_REPOSITORY, 'createPost')
      .mockImplementation(async (input) => ({ ...post(input.accountIds), ...input }));

    await SOCIAL_SERVICE.enqueuePost({
      clerkUserId: 'new-owner',
      imageUrl: 'https://example.test/flyer.png',
      mode: 'SCHEDULED',
      scheduledAt: '2026-10-20T00:00:00.000Z',
    });

    expect(createPost).toHaveBeenCalledWith(
      expect.objectContaining({ accountIds: ['eddy:facebook', 'eddy:instagram'] }),
    );
  });

  it('publishes with Eddy’s server-side tokens', async () => {
    vi.spyOn(SOCIAL_REPOSITORY, 'listAccounts').mockResolvedValue([]);
    vi.spyOn(SOCIAL_REPOSITORY, 'getAccountsByIds').mockResolvedValue([]);
    vi.spyOn(SOCIAL_REPOSITORY, 'markPostResult').mockResolvedValue();
    vi.spyOn(FLYER_REPOSITORY, 'markPublished').mockResolvedValue();
    const fb = vi.spyOn(meta, 'publishFacebookPagePhoto').mockResolvedValue('fb-post');
    const ig = vi.spyOn(meta, 'publishInstagramFeedPhoto').mockResolvedValue('ig-post');

    const result = await SOCIAL_SERVICE.processPost(post(['eddy:facebook', 'eddy:instagram']));

    expect(fb).toHaveBeenCalledWith(
      expect.objectContaining({ pageId: 'eddy-page-id', accessToken: 'eddy-page-token' }),
    );
    expect(ig).toHaveBeenCalledWith(
      expect.objectContaining({ igUserId: 'eddy-ig-id', accessToken: 'eddy-ig-token' }),
    );
    expect(result.status).toBe('PUBLISHED');
  });
});

describe('existing owners are unchanged', () => {
  it('cannot target Eddy accounts by passing their ids', async () => {
    ownMode();
    vi.spyOn(SOCIAL_REPOSITORY, 'listAccounts').mockResolvedValue([]);
    const createPost = vi.spyOn(SOCIAL_REPOSITORY, 'createPost');

    await expect(
      SOCIAL_SERVICE.enqueuePost({
        clerkUserId: 'old-owner',
        imageUrl: 'https://example.test/flyer.png',
        accountIds: ['eddy:facebook'],
        mode: 'NOW',
        scheduledAt: '2026-10-20T00:00:00.000Z',
      }),
    ).rejects.toMatchObject({ code: 'SOCIAL_ACCOUNT_NOT_FOUND' });
    expect(createPost).not.toHaveBeenCalled();
  });

  it('still lists the owner’s own connections', async () => {
    ownMode();
    vi.spyOn(SOCIAL_REPOSITORY, 'listAccounts').mockResolvedValue([]);

    const accounts = await SOCIAL_SERVICE.listAccounts('old-owner');

    expect(accounts.some((a) => a.id === 'eddy:facebook')).toBe(false);
    expect(accounts.every((a) => !a.managed)).toBe(true);
  });
});
