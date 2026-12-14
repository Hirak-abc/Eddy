import { IDENTITY_REPOSITORY } from './identity.repository';
import type { UserRole } from '../../types';
import { AppError } from '../../utils/errors';

const usernameErrors: Record<string, { message: string; status: number }> = {
  USERNAME_TAKEN: { message: 'That username is already taken. Try another one.', status: 409 },
  USERNAME_INVALID: {
    message: 'Usernames use 3–20 lowercase letters, numbers, dots or underscores.',
    status: 400,
  },
  USER_NOT_FOUND: { message: 'Finish setting up your account first.', status: 404 },
};

export const IDENTITY_SERVICE = {
  getCurrentUser: async (userId: string, token: string) => {
    return await IDENTITY_REPOSITORY.findById(userId, token);
  },
  updateCurrentUser: async (userId: string, data: any, token: string) => {
    return await IDENTITY_REPOSITORY.update(userId, data, token);
  },
  setRole: async (userId: string, role: Exclude<UserRole, 'ADMIN'>, token: string) => {
    return await IDENTITY_REPOSITORY.setRole(userId, role, token);
  },

  setUsername: async (username: string, token: string) => {
    try {
      return await IDENTITY_REPOSITORY.setUsername(username, token);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const code = Object.keys(usernameErrors).find((candidate) => message.includes(candidate));
      if (!code) throw error;
      throw new AppError(code, usernameErrors[code].message, usernameErrors[code].status);
    }
  },

  /**
   * Public names for customers, keyed by Clerk id: `@username` where one is set.
   * Never fails: callers fall back to the name they already have.
   */
  getPublicNames: async (clerkIds: string[]): Promise<Record<string, string>> => {
    try {
      const usernames = await IDENTITY_REPOSITORY.getUsernames(clerkIds);
      return Object.fromEntries(
        Object.entries(usernames).map(([clerkId, username]) => [clerkId, `@${username}`]),
      );
    } catch (error) {
      console.error('Username lookup failed:', error);
      return {};
    }
  },
};
