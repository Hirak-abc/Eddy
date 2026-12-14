import { api } from "./api";

/** What the owner picks for a flyer's coupon (server validates it again). */
export type FlyerCouponOffer =
  | { type: "PERCENT"; percent: 3 | 5 | 10 }
  | { type: "FREE_ITEM"; item?: string }
  | { type: "CUSTOM"; text: string };

export type FlyerCouponChoice =
  | { enabled: false }
  | { enabled: true; offer: FlyerCouponOffer };

export type FlyerLanguage = "HINDI" | "ENGLISH" | "HINGLISH";
export type FlyerStatus =
  | "QUEUED"
  | "GENERATING"
  | "READY"
  | "SCHEDULED"
  | "PUBLISHED"
  | "FAILED";

export interface Flyer {
  id: string;
  businessId: string;
  businessName: string;
  kind: "AUTOMATIC" | "CUSTOM";
  status: FlyerStatus;
  title: string;
  topic: string;
  language: FlyerLanguage;
  imageUrl?: string;
  caption?: string;
  hashtags: string[];
  /** false until the owner shares it; missing on older flyers (shown in Eddy). */
  sharedToEddyFeed?: boolean;
  couponDiscountPercent?: number;
  couponOfferType?: "PERCENT" | "FREE_ITEM" | "CUSTOM";
  couponOfferText?: string;
  couponExpiresAt?: string;
  scheduledAt?: string;
  socialPostId?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

/** Instagram limit for caption + hashtags; the server enforces it. */
export const SOCIAL_CAPTION_MAX_LENGTH = 2200;
export const SOCIAL_MAX_HASHTAGS = 30;

export const isSharedToEddyFeed = (flyer: Pick<Flyer, "sharedToEddyFeed">) =>
  flyer.sharedToEddyFeed !== false;

export const isEddyFeedShareable = (flyer: Pick<Flyer, "status" | "imageUrl">) =>
  Boolean(flyer.imageUrl) &&
  (flyer.status === "READY" || flyer.status === "SCHEDULED" || flyer.status === "PUBLISHED");

export const isCaptionEditable = (flyer: Pick<Flyer, "status">) =>
  flyer.status === "READY" || flyer.status === "SCHEDULED";

export const flyerService = {
  list: () => api.get<{ flyers: Flyer[] }>("/flyers"),

  queueAutomatic: (body: {
    businessName: string;
    businessCategory: string;
    businessLocation: string;
    language: FlyerLanguage;
  }) => api.post<{ flyer: { id: string } }>("/flyers/automatic", body),

  uploadImage: (file: File) =>
    api.upload<{ image: { url: string } }>("/flyers/images", file, "POST"),

  queueCustom: (body: {
    businessName: string;
    businessCategory: string;
    businessLocation: string;
    topic: string;
    language: FlyerLanguage;
    imageUrl: string;
    coupon: FlyerCouponChoice;
  }) => api.post<{ flyer: { id: string } }>("/flyers/generate", body),

  schedule: (id: string, scheduledAt: string) =>
    api.post<{ post: { id: string; scheduledAt: string } }>(
      `/flyers/${id}/schedule`,
      { scheduledAt },
    ),

  /** Owner edits the AI caption/hashtags before the flyer is published. */
  updateCaption: (id: string, body: { caption: string; hashtags: string[] }) =>
    api.patch<{ flyer: Flyer }>(`/flyers/${id}/caption`, body),

  /** Hidden at once; the server purges it from the database after 48 hours. */
  remove: (id: string) => api.delete<{ id: string }>(`/flyers/${id}`),

  /** Owner decides whether customers see this flyer in the Eddy feed. */
  setEddyFeedSharing: (id: string, shared: boolean) =>
    api.patch<{ flyer: Flyer }>(`/flyers/${id}/eddy-feed`, { shared }),

  /** Owner preference: schedule new flyers 72h after generation (default on). */
  getSettings: () =>
    api.get<{ settings: { autoPublish: boolean } }>("/flyers/settings"),

  updateSettings: (body: { autoPublish: boolean }) =>
    api.patch<{ settings: { autoPublish: boolean } }>("/flyers/settings", body),

  publishNow: (id: string) =>
    api.post<{ post: { id: string; status: string } }>(
      `/flyers/${id}/publish`,
    ),
};
