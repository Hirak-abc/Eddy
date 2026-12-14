import type { OpeningHours } from '../lib/openingHours';
import { api } from './api';

export type FollowSource = 'QR' | 'LINK';

export interface FeedFlyer {
  id: string;
  businessId: string;
  businessName: string;
  title: string;
  imageUrl: string;
  caption: string | null;
  hashtags: string[];
  createdAt: string;
}

export interface PublicShop {
  id: string;
  name: string;
  category: string;
  address: string;
  /** null until the owner saves timings. */
  openingHours: OpeningHours | null;
  /** Worked out by the server in Indian time; null when hours are not set. */
  openNow: boolean | null;
  photoUrl: string | null;
  followerCount: number;
  flyers: FeedFlyer[];
}

export interface FollowState {
  following: boolean;
  followerCount: number;
}

export interface CustomerFeed {
  shops: { id: string; name: string; category: string }[];
  flyers: FeedFlyer[];
}

const shopPath = (businessId: string) => encodeURIComponent(businessId);

/** Public link to a shop's page inside Eddy. */
export const shopUrl = (businessId: string) => `${window.location.origin}/shop/${shopPath(businessId)}`;

export const engagementService = {
  /** Public: anyone with the link can view the shop. */
  getShop: (businessId: string) => api.get<{ shop: PublicShop }>(`/shops/${shopPath(businessId)}`),

  /** Customer: are they following this shop? */
  getFollowState: (businessId: string) => api.get<FollowState>(`/follows/${shopPath(businessId)}`),

  follow: (businessId: string, source: FollowSource) =>
    api.put<FollowState>(`/follows/${shopPath(businessId)}`, { source }),

  unfollow: (businessId: string) => api.delete<FollowState>(`/follows/${shopPath(businessId)}`),

  /** Customer: flyers from followed shops, newest first. */
  getFeed: () => api.get<CustomerFeed>('/feed'),

  /** Owner: how many customers follow their shop. */
  getMyFollowerCount: () => api.get<{ followerCount: number }>('/followers/me'),
};
