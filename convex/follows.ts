import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { assertServerSecret } from "./serverAuth";

const VISIBLE_FLYER_STATUSES = new Set(["READY", "SCHEDULED", "PUBLISHED"]);

/**
 * Customers see a generated flyer only after the owner shares it to Eddy.
 * Flyers made before the choice existed (no flag) stay visible.
 */
const isVisibleInEddy = (flyer: Doc<"flyers">) =>
  !flyer.deletedAt &&
  VISIBLE_FLYER_STATUSES.has(flyer.status) &&
  Boolean(flyer.imageUrl) &&
  flyer.sharedToEddyFeed !== false;

const getBusiness = async (ctx: QueryCtx, businessId: string) => {
  const id = ctx.db.normalizeId("businesses", businessId);
  return id ? await ctx.db.get(id) : null;
};

const countFollowers = async (ctx: QueryCtx, businessId: string) =>
  (
    await ctx.db
      .query("follows")
      .withIndex("by_business", (q) => q.eq("businessId", businessId))
      .collect()
  ).length;

const shopPhotoUrl = async (ctx: QueryCtx, ownerId: string) => {
  const photo = await ctx.db
    .query("businessImages")
    .withIndex("by_owner_slot", (q) => q.eq("clerkUserId", ownerId).eq("slot", "shop"))
    .first();
  return photo ? await ctx.storage.getUrl(photo.storageId) : null;
};

const visibleFlyers = async (ctx: QueryCtx, ownerId: string, limit: number) => {
  const flyers = await ctx.db
    .query("flyers")
    .withIndex("by_owner_created", (q) => q.eq("ownerClerkId", ownerId))
    .order("desc")
    .take(limit * 3);
  return flyers
    .filter(isVisibleInEddy)
    .slice(0, limit);
};

const toFeedFlyer = (flyer: Doc<"flyers">, business: Doc<"businesses">) => ({
  id: String(flyer._id),
  businessId: String(business._id),
  businessName: business.name,
  title: flyer.title,
  imageUrl: flyer.imageUrl ?? "",
  caption: flyer.caption ?? null,
  hashtags: flyer.hashtags,
  createdAt: flyer.createdAt,
});

/** Public shop page: profile, follower count and recent flyers. */
export const getPublicShop = query({
  args: {
    businessId: v.string(),
    customerId: v.optional(v.string()),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const business = await getBusiness(ctx, args.businessId);
    if (!business) return null;
    const businessId = String(business._id);
    const following = args.customerId
      ? Boolean(
          await ctx.db
            .query("follows")
            .withIndex("by_customer_business", (q) =>
              q.eq("customerId", args.customerId!).eq("businessId", businessId),
            )
            .first(),
        )
      : false;
    const flyers = await visibleFlyers(ctx, business.ownerId, 6);
    return {
      id: businessId,
      name: business.name,
      category: business.category,
      address: business.address,
      openingHours: business.openingHours ?? null,
      photoUrl: await shopPhotoUrl(ctx, business.ownerId),
      followerCount: await countFollowers(ctx, businessId),
      following,
      flyers: flyers.map((flyer) => toFeedFlyer(flyer, business)),
    };
  },
});

/** Idempotent: following twice keeps one record. */
export const follow = mutation({
  args: {
    customerId: v.string(),
    businessId: v.string(),
    source: v.union(v.literal("QR"), v.literal("LINK")),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const business = await getBusiness(ctx, args.businessId);
    if (!business) throw new Error("SHOP_NOT_FOUND");
    if (business.ownerId === args.customerId) throw new Error("CANNOT_FOLLOW_OWN_SHOP");
    const businessId = String(business._id);
    const existing = await ctx.db
      .query("follows")
      .withIndex("by_customer_business", (q) =>
        q.eq("customerId", args.customerId).eq("businessId", businessId),
      )
      .first();
    if (!existing) {
      await ctx.db.insert("follows", {
        customerId: args.customerId,
        businessId,
        ownerId: business.ownerId,
        source: args.source,
        createdAt: new Date().toISOString(),
      });
    }
    return { following: true, followerCount: await countFollowers(ctx, businessId) };
  },
});

export const unfollow = mutation({
  args: { customerId: v.string(), businessId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const business = await getBusiness(ctx, args.businessId);
    if (!business) throw new Error("SHOP_NOT_FOUND");
    const businessId = String(business._id);
    const existing = await ctx.db
      .query("follows")
      .withIndex("by_customer_business", (q) =>
        q.eq("customerId", args.customerId).eq("businessId", businessId),
      )
      .first();
    if (existing) await ctx.db.delete(existing._id);
    return { following: false, followerCount: await countFollowers(ctx, businessId) };
  },
});

/** Shops the customer follows plus their flyers, newest first. */
export const getFeed = query({
  args: { customerId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const follows = await ctx.db
      .query("follows")
      .withIndex("by_customer", (q) => q.eq("customerId", args.customerId))
      .collect();
    const shops: { id: string; name: string; category: string }[] = [];
    const flyers: ReturnType<typeof toFeedFlyer>[] = [];
    for (const follow of follows) {
      const business = await getBusiness(ctx, follow.businessId);
      if (!business) continue;
      shops.push({ id: String(business._id), name: business.name, category: business.category });
      for (const flyer of await visibleFlyers(ctx, business.ownerId, 10)) {
        flyers.push(toFeedFlyer(flyer, business));
      }
    }
    flyers.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    shops.sort((a, b) => a.name.localeCompare(b.name));
    return { shops, flyers: flyers.slice(0, 50) };
  },
});

/** Follower count for the owner's shop (0 before a shop exists). */
export const getOwnerFollowerCount = query({
  args: { ownerId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const business = await ctx.db
      .query("businesses")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .first();
    if (!business) return { followerCount: 0 };
    return { followerCount: await countFollowers(ctx, String(business._id)) };
  },
});
