import { afterEach, describe, expect, it, vi } from "vitest";
import { ENGAGEMENT_REPOSITORY } from "../modules/engagement/engagement.repository";
import { businessIdParamsSchema, followBodySchema } from "../modules/engagement/engagement.schema";
import { ENGAGEMENT_SERVICE } from "../modules/engagement/engagement.service";
import type { PublicShop } from "../modules/engagement/engagement.types";

afterEach(() => {
  vi.restoreAllMocks();
});

const shop: PublicShop = {
  id: "biz1",
  name: "Corner Bakery",
  category: "Bakery",
  address: "MG Road",
  openingHours: null,
  photoUrl: null,
  followerCount: 3,
  following: true,
  flyers: [],
};

describe("follow request validation", () => {
  it("accepts QR and LINK sources and defaults to LINK", () => {
    expect(followBodySchema.parse({ source: "QR" }).source).toBe("QR");
    expect(followBodySchema.parse({}).source).toBe("LINK");
    expect(followBodySchema.safeParse({ source: "ADMIN" }).success).toBe(false);
  });

  it("rejects malformed shop ids", () => {
    expect(businessIdParamsSchema.safeParse({ businessId: "abc_123" }).success).toBe(true);
    expect(businessIdParamsSchema.safeParse({ businessId: "../etc" }).success).toBe(false);
    expect(businessIdParamsSchema.safeParse({ businessId: "" }).success).toBe(false);
  });
});

describe("public shop page", () => {
  it("never asks for follow state when serving the public page", async () => {
    const get = vi.spyOn(ENGAGEMENT_REPOSITORY, "getPublicShop").mockResolvedValue(shop);
    await ENGAGEMENT_SERVICE.getPublicShop("biz1");
    expect(get).toHaveBeenCalledWith("biz1");
  });

  it("returns 404 for an unknown shop", async () => {
    vi.spyOn(ENGAGEMENT_REPOSITORY, "getPublicShop").mockResolvedValue(null);
    await expect(ENGAGEMENT_SERVICE.getPublicShop("nope")).rejects.toMatchObject({
      code: "SHOP_NOT_FOUND",
      statusCode: 404,
    });
  });

  it("gives a signed-in customer their follow state", async () => {
    const get = vi.spyOn(ENGAGEMENT_REPOSITORY, "getPublicShop").mockResolvedValue(shop);
    await expect(ENGAGEMENT_SERVICE.getFollowState("user_1", "biz1")).resolves.toEqual({
      following: true,
      followerCount: 3,
    });
    expect(get).toHaveBeenCalledWith("biz1", "user_1");
  });
});

describe("following a shop", () => {
  it("follows for the signed-in customer with the given source", async () => {
    const follow = vi
      .spyOn(ENGAGEMENT_REPOSITORY, "follow")
      .mockResolvedValue({ following: true, followerCount: 4 });
    await expect(ENGAGEMENT_SERVICE.follow("user_1", "biz1", "QR")).resolves.toEqual({
      following: true,
      followerCount: 4,
    });
    expect(follow).toHaveBeenCalledWith("user_1", "biz1", "QR");
  });

  it.each([
    ["SHOP_NOT_FOUND", 404],
    ["CANNOT_FOLLOW_OWN_SHOP", 400],
  ])("maps %s to HTTP %i", async (code, status) => {
    vi.spyOn(ENGAGEMENT_REPOSITORY, "follow").mockRejectedValue(new Error(`Uncaught Error: ${code}`));
    await expect(ENGAGEMENT_SERVICE.follow("user_1", "biz1", "LINK")).rejects.toMatchObject({
      code,
      statusCode: status,
    });
  });

  it("passes unknown errors through", async () => {
    const boom = new Error("network down");
    vi.spyOn(ENGAGEMENT_REPOSITORY, "unfollow").mockRejectedValue(boom);
    await expect(ENGAGEMENT_SERVICE.unfollow("user_1", "biz1")).rejects.toBe(boom);
  });
});
