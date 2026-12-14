import { api } from './api';
import type { UserRole } from '../types';

export interface CurrentUserProfile {
  role: UserRole;
  username?: string;
  displayName?: string;
}

export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;

export const identityService = {
  getMe: () => api.get<CurrentUserProfile>('/identity/me'),
  setUsername: (username: string) =>
    api.put<{ username: string }>('/identity/me/username', { username }),
};
