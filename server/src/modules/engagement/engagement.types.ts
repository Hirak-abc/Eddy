import type { OpeningHours } from "../business/business.hours";

export type FollowSource = "QR" | "LINK";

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
  photoUrl: string | null;
  followerCount: number;
  following: boolean;
  flyers: FeedFlyer[];
}

/** What customers get: the shop plus whether it is open right now (Indian time). */
export interface PublicShopView extends PublicShop {
  openNow: boolean | null;
}

export interface FollowState {
  following: boolean;
  followerCount: number;
}

export interface FollowedShop {
  id: string;
  name: string;
  category: string;
}

export interface CustomerFeed {
  shops: FollowedShop[];
  flyers: FeedFlyer[];
}
