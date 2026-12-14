import { AppError } from "../../utils/errors";
import { isOpenAt } from "../business/business.hours";
import { ENGAGEMENT_REPOSITORY } from "./engagement.repository";
import type { FollowSource, PublicShopView } from "./engagement.types";

const knownErrors: Record<string, { message: string; status: number }> = {
  SHOP_NOT_FOUND: { message: "This shop could not be found.", status: 404 },
  CANNOT_FOLLOW_OWN_SHOP: { message: "You cannot follow your own shop.", status: 400 },
};

const mapError = (error: unknown): never => {
  const message = error instanceof Error ? error.message : "";
  const code = Object.keys(knownErrors).find((key) => message.includes(key));
  if (!code) throw error;
  throw new AppError(code, knownErrors[code].message, knownErrors[code].status);
};

const shopNotFound = () =>
  new AppError("SHOP_NOT_FOUND", knownErrors.SHOP_NOT_FOUND.message, 404);

export const ENGAGEMENT_SERVICE = {
  getPublicShop: async (businessId: string, now: Date = new Date()): Promise<PublicShopView> => {
    const shop = await ENGAGEMENT_REPOSITORY.getPublicShop(businessId);
    if (!shop) throw shopNotFound();
    return {
      ...shop,
      openNow: shop.openingHours ? isOpenAt(shop.openingHours, now) : null,
    };
  },

  getFollowState: async (customerId: string, businessId: string) => {
    const shop = await ENGAGEMENT_REPOSITORY.getPublicShop(businessId, customerId);
    if (!shop) throw shopNotFound();
    return { following: shop.following, followerCount: shop.followerCount };
  },

  follow: async (customerId: string, businessId: string, source: FollowSource) => {
    try {
      return await ENGAGEMENT_REPOSITORY.follow(customerId, businessId, source);
    } catch (error) {
      return mapError(error);
    }
  },

  unfollow: async (customerId: string, businessId: string) => {
    try {
      return await ENGAGEMENT_REPOSITORY.unfollow(customerId, businessId);
    } catch (error) {
      return mapError(error);
    }
  },

  getFeed: (customerId: string) => ENGAGEMENT_REPOSITORY.getFeed(customerId),

  getOwnerFollowerCount: (ownerId: string) => ENGAGEMENT_REPOSITORY.getOwnerFollowerCount(ownerId),
};
