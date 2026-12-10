import { makeFunctionReference } from "convex/server";
import { config } from "../../config/env";
import { convexClient } from "../../integrations/convex/client";
import type { CustomerFeed, FollowSource, FollowState, PublicShop } from "./engagement.types";

const getPublicShop = makeFunctionReference<
  "query",
  { businessId: string; customerId?: string; serverSecret: string },
  PublicShop | null
>("follows:getPublicShop");
const follow = makeFunctionReference<
  "mutation",
  { customerId: string; businessId: string; source: FollowSource; serverSecret: string },
  FollowState
>("follows:follow");
const unfollow = makeFunctionReference<
  "mutation",
  { customerId: string; businessId: string; serverSecret: string },
  FollowState
>("follows:unfollow");
const getFeed = makeFunctionReference<
  "query",
  { customerId: string; serverSecret: string },
  CustomerFeed
>("follows:getFeed");
const getOwnerFollowerCount = makeFunctionReference<
  "query",
  { ownerId: string; serverSecret: string },
  { followerCount: number }
>("follows:getOwnerFollowerCount");

const requireConvex = () => {
  if (!convexClient) {
    const error = new Error("Convex is not configured.");
    Object.assign(error, { statusCode: 503, code: "CONVEX_NOT_CONFIGURED" });
    throw error;
  }
  if (!config.EDDY_CONVEX_SECRET) {
    const error = new Error("EDDY_CONVEX_SECRET is not configured.");
    Object.assign(error, { statusCode: 503, code: "CONVEX_SERVER_SECRET_NOT_CONFIGURED" });
    throw error;
  }
  return { client: convexClient, serverSecret: config.EDDY_CONVEX_SECRET };
};

export const ENGAGEMENT_REPOSITORY = {
  getPublicShop: (businessId: string, customerId?: string): Promise<PublicShop | null> => {
    const { client, serverSecret } = requireConvex();
    return client.query(getPublicShop, {
      businessId,
      ...(customerId ? { customerId } : {}),
      serverSecret,
    });
  },

  follow: (customerId: string, businessId: string, source: FollowSource): Promise<FollowState> => {
    const { client, serverSecret } = requireConvex();
    return client.mutation(follow, { customerId, businessId, source, serverSecret });
  },

  unfollow: (customerId: string, businessId: string): Promise<FollowState> => {
    const { client, serverSecret } = requireConvex();
    return client.mutation(unfollow, { customerId, businessId, serverSecret });
  },

  getFeed: (customerId: string): Promise<CustomerFeed> => {
    const { client, serverSecret } = requireConvex();
    return client.query(getFeed, { customerId, serverSecret });
  },

  getOwnerFollowerCount: async (ownerId: string): Promise<number> => {
    const { client, serverSecret } = requireConvex();
    const result = await client.query(getOwnerFollowerCount, { ownerId, serverSecret });
    return result.followerCount;
  },
};
