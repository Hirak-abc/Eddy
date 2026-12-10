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
  photoUrl: string | null;
  followerCount: number;
  following: boolean;
  flyers: FeedFlyer[];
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
