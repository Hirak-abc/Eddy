import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServerSecret } from "./serverAuth";

const languageValidator = v.union(
  v.literal("HINDI"),
  v.literal("ENGLISH"),
  v.literal("HINGLISH"),
);

const kindValidator = v.union(v.literal("AUTOMATIC"), v.literal("CUSTOM"));

/** Owner's flyer preferences; defaults apply when no row exists. */
export const getSettings = query({
  args: { ownerClerkId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const row = await ctx.db
      .query("flyerSettings")
      .withIndex("by_owner", (q) => q.eq("ownerClerkId", args.ownerClerkId))
      .first();
    return { autoPublish: row?.autoPublish ?? true };
  },
});

export const setAutoPublish = mutation({
  args: {
    ownerClerkId: v.string(),
    autoPublish: v.boolean(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const updatedAt = new Date().toISOString();
    const row = await ctx.db
      .query("flyerSettings")
      .withIndex("by_owner", (q) => q.eq("ownerClerkId", args.ownerClerkId))
      .first();
    if (row) {
      await ctx.db.patch(row._id, { autoPublish: args.autoPublish, updatedAt });
    } else {
      await ctx.db.insert("flyerSettings", {
        ownerClerkId: args.ownerClerkId,
        autoPublish: args.autoPublish,
        updatedAt,
      });
    }
    return { autoPublish: args.autoPublish };
  },
});

export const listByOwner = query({
  args: { ownerClerkId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyers = await ctx.db
      .query("flyers")
      .withIndex("by_owner_created", (q) =>
        q.eq("ownerClerkId", args.ownerClerkId),
      )
      .order("desc")
      .collect();
    return flyers
      .filter((flyer) => !flyer.deletedAt)
      .map(({ couponCodeHash: _hash, ...flyer }) => ({
      ...flyer,
      id: flyer._id,
    }));
  },
});

export const getById = query({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId || flyer.deletedAt) {
      return null;
    }
    const { couponCodeHash: _hash, ...safe } = flyer;
    return { ...safe, id: safe._id };
  },
});

export const createQueued = mutation({
  args: {
    ownerClerkId: v.string(),
    businessId: v.string(),
    businessName: v.string(),
    businessCategory: v.string(),
    businessLocation: v.string(),
    kind: kindValidator,
    title: v.string(),
    topic: v.string(),
    language: languageValidator,
    sourceImageUrl: v.string(),
    // Coupon offer chosen by the owner; omitted = flyer without a coupon.
    couponOfferType: v.optional(
      v.union(v.literal("PERCENT"), v.literal("FREE_ITEM"), v.literal("CUSTOM")),
    ),
    couponDiscountPercent: v.optional(v.number()),
    couponOfferText: v.optional(v.string()),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const now = new Date();
    const cooldownStart = new Date(
      now.getTime() - 72 * 60 * 60 * 1000,
    ).toISOString();
    const recentFlyers = await ctx.db
      .query("flyers")
      .withIndex("by_owner_created", (q) =>
        q.eq("ownerClerkId", args.ownerClerkId).gt("createdAt", cooldownStart),
      )
      .first();
    if (recentFlyers) {
      throw new Error("FLYER_GENERATION_COOLDOWN");
    }

    const nowIso = now.toISOString();
    const { serverSecret: _secret, ...flyerInput } = args;
    const id = await ctx.db.insert("flyers", {
      ...flyerInput,
      status: "QUEUED",
      hashtags: [],
      // Owner decides after generation whether customers see it in Eddy.
      sharedToEddyFeed: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    return String(id);
  },
});

export const rescheduleScheduledFlyer = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    scheduledAt: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (
      !flyer ||
      flyer.ownerClerkId !== args.ownerClerkId ||
      flyer.status !== "SCHEDULED" ||
      !flyer.socialPostId
    ) {
      throw new Error("FLYER_NOT_RESCHEDULABLE");
    }
    if (Date.parse(args.scheduledAt) <= Date.now()) {
      throw new Error("FLYER_SCHEDULE_TIME_INVALID");
    }
    const post = await ctx.db.get(flyer.socialPostId as never);
    if (
      !post ||
      !("status" in post) ||
      post.status !== "PENDING" ||
      !("clerkUserId" in post) ||
      post.clerkUserId !== args.ownerClerkId ||
      !("flyerId" in post) ||
      post.flyerId !== String(flyer._id)
    ) {
      throw new Error("FLYER_NOT_RESCHEDULABLE");
    }
    const now = new Date().toISOString();
    await ctx.db.patch(post._id, { scheduledAt: args.scheduledAt, updatedAt: now });
    await ctx.db.patch(flyer._id, {
      scheduledAt: args.scheduledAt,
      updatedAt: now,
    });
    return { id: String(post._id), scheduledAt: args.scheduledAt };
  },
});

/**
 * Owner edits a generated caption/hashtags before publishing. When the flyer
 * already has a pending scheduled post, that post's caption is updated in the
 * same transaction so the edited text is what gets published.
 */
export const updateCaption = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    caption: v.string(),
    hashtags: v.array(v.string()),
    postCaption: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId) {
      throw new Error("FLYER_NOT_FOUND");
    }
    if (flyer.status !== "READY" && flyer.status !== "SCHEDULED") {
      throw new Error("FLYER_CAPTION_LOCKED");
    }
    const now = new Date().toISOString();
    if (flyer.status === "SCHEDULED" && flyer.socialPostId) {
      const post = await ctx.db.get(flyer.socialPostId as never);
      if (
        !post ||
        !("status" in post) ||
        post.status !== "PENDING" ||
        !("clerkUserId" in post) ||
        post.clerkUserId !== args.ownerClerkId ||
        !("flyerId" in post) ||
        post.flyerId !== String(flyer._id)
      ) {
        throw new Error("FLYER_CAPTION_LOCKED");
      }
      await ctx.db.patch(post._id, { caption: args.postCaption, updatedAt: now });
    }
    await ctx.db.patch(flyer._id, {
      caption: args.caption,
      hashtags: args.hashtags,
      updatedAt: now,
    });
  },
});

/** Owner shares a generated flyer to the Eddy feed, or takes it back out. */
export const setEddyFeedSharing = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    shared: v.boolean(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId) {
      throw new Error("FLYER_NOT_FOUND");
    }
    const generated =
      flyer.status === "READY" ||
      flyer.status === "SCHEDULED" ||
      flyer.status === "PUBLISHED";
    if (!generated || !flyer.imageUrl) {
      throw new Error("FLYER_NOT_READY");
    }
    await ctx.db.patch(flyer._id, {
      sharedToEddyFeed: args.shared,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const cancelScheduledFlyer = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (
      !flyer ||
      flyer.ownerClerkId !== args.ownerClerkId ||
      flyer.status !== "SCHEDULED" ||
      !flyer.socialPostId
    ) {
      throw new Error("FLYER_NOT_CANCELLABLE");
    }
    const post = await ctx.db.get(flyer.socialPostId as never);
    if (
      !post ||
      !("status" in post) ||
      post.status !== "PENDING" ||
      !("clerkUserId" in post) ||
      post.clerkUserId !== args.ownerClerkId ||
      !("flyerId" in post) ||
      post.flyerId !== String(flyer._id)
    ) {
      throw new Error("FLYER_NOT_CANCELLABLE");
    }
    const now = new Date().toISOString();
    await ctx.db.patch(post._id, { status: "CANCELLED", updatedAt: now });
    await ctx.db.patch(flyer._id, {
      status: "READY",
      scheduledAt: undefined,
      socialPostId: undefined,
      errorMessage: undefined,
      updatedAt: now,
    });
  },
});

export const claimQueued = mutation({
  args: { limit: v.optional(v.number()), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const limit = Math.min(Math.max(args.limit ?? 5, 1), 20);
    const batch = await ctx.db
      .query("flyers")
      .withIndex("by_status_created", (q) => q.eq("status", "QUEUED"))
      .take(limit);
    const now = new Date().toISOString();
    for (const flyer of batch) {
      await ctx.db.patch(flyer._id, { status: "GENERATING", updatedAt: now });
    }
    return batch.map((flyer) => ({
      ...flyer,
      id: flyer._id,
      status: "GENERATING" as const,
    }));
  },
});

export const markGenerated = mutation({
  args: {
    id: v.id("flyers"),
    title: v.string(),
    topic: v.string(),
    imageUrl: v.string(),
    imageStorageId: v.optional(v.id("_storage")),
    caption: v.string(),
    hashtags: v.array(v.string()),
    // Present only when the flyer carries a coupon.
    couponCodeHash: v.optional(v.string()),
    couponDiscountPercent: v.optional(v.number()),
    couponExpiresAt: v.optional(v.string()),
    scheduledAt: v.optional(v.string()),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.status !== "GENERATING") {
      throw new Error("FLYER_NOT_GENERATING");
    }
    const codeHash = args.couponCodeHash;
    if (codeHash) {
      const duplicate = await ctx.db
        .query("flyers")
        .withIndex("by_coupon_hash", (q) => q.eq("couponCodeHash", codeHash))
        .first();
      if (duplicate) throw new Error("COUPON_CODE_COLLISION");
    }

    await ctx.db.patch(args.id, {
      imageUrl: args.imageUrl,
      ...(args.imageStorageId ? { imageStorageId: args.imageStorageId } : {}),
      title: args.title,
      topic: args.topic,
      caption: args.caption,
      hashtags: args.hashtags,
      ...(codeHash
        ? {
            couponCodeHash: codeHash,
            couponExpiresAt: args.couponExpiresAt,
          }
        : {}),
      // Only set by servers from before owner-chosen offers.
      ...(args.couponDiscountPercent !== undefined
        ? { couponDiscountPercent: args.couponDiscountPercent }
        : {}),
      scheduledAt: args.scheduledAt,
      couponRequestStatus: undefined,
      status: "READY",
      errorMessage: undefined,
      updatedAt: new Date().toISOString(),
    });
    return String(args.id);
  },
});

export const markFailed = mutation({
  args: {
    id: v.id("flyers"),
    errorMessage: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer) throw new Error("FLYER_NOT_FOUND");
    await ctx.db.patch(args.id, {
      status: "FAILED",
      errorMessage: args.errorMessage,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const setPublicationError = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    errorMessage: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId) {
      throw new Error("FLYER_NOT_FOUND");
    }
    await ctx.db.patch(args.id, {
      errorMessage: args.errorMessage,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const markScheduled = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    scheduledAt: v.string(),
    socialPostId: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId) {
      throw new Error("FLYER_NOT_FOUND");
    }
    if (flyer.status !== "READY") throw new Error("FLYER_NOT_READY");
    await ctx.db.patch(args.id, {
      status: "SCHEDULED",
      scheduledAt: args.scheduledAt,
      socialPostId: args.socialPostId,
      errorMessage: undefined,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const markPublished = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId) {
      throw new Error("FLYER_NOT_FOUND");
    }
    await ctx.db.patch(args.id, {
      status: "PUBLISHED",
      errorMessage: undefined,
      updatedAt: new Date().toISOString(),
    });
  },
});

/** How long a deleted flyer is kept before it is purged from the database. */
const DELETED_FLYER_RETENTION_MS = 48 * 60 * 60 * 1000;
/** Matches createQueued: one flyer per 72 hours, deleted or not. */
const GENERATION_COOLDOWN_MS = 72 * 60 * 60 * 1000;

/**
 * Owner deletes a flyer: hidden from Flyer Studio, the Eddy feed and coupon
 * claims at once; purged 48 hours later. A pending scheduled social post is
 * cancelled in the same transaction. Posts already on Facebook or Instagram
 * are not removed there.
 */
export const deleteFlyer = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId || flyer.deletedAt) {
      throw new Error("FLYER_NOT_FOUND");
    }
    if (flyer.status === "QUEUED" || flyer.status === "GENERATING") {
      throw new Error("FLYER_GENERATING");
    }
    const now = new Date();
    const couponLive =
      !flyer.couponExpiresAt || Date.parse(flyer.couponExpiresAt) > now.getTime();
    if (flyer.couponClaimedBy && flyer.couponRequestStatus !== "APPROVED" && couponLive) {
      throw new Error("FLYER_COUPON_IN_USE");
    }
    const nowIso = now.toISOString();
    if (flyer.status === "SCHEDULED" && flyer.socialPostId) {
      const post = await ctx.db.get(flyer.socialPostId as never);
      // Mid-publish: wait until the post has gone out or failed.
      if (post && "status" in post && post.status === "PUBLISHING") {
        throw new Error("FLYER_PUBLISHING");
      }
      if (post && "status" in post && post.status === "PENDING") {
        await ctx.db.patch(post._id, { status: "CANCELLED", updatedAt: nowIso });
      }
    }
    await ctx.db.patch(flyer._id, { deletedAt: nowIso, updatedAt: nowIso });
  },
});

/**
 * Background job: permanently removes flyers deleted at least 48 hours ago,
 * with their generated image. A flyer is kept until its 72-hour generation
 * cooldown has also passed, so deleting cannot be used to skip the cooldown.
 */
export const purgeDeletedFlyers = mutation({
  args: { limit: v.optional(v.number()), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const now = Date.now();
    const deletedBefore = new Date(now - DELETED_FLYER_RETENTION_MS).toISOString();
    const createdBefore = new Date(now - GENERATION_COOLDOWN_MS).toISOString();
    const candidates = await ctx.db
      .query("flyers")
      .withIndex("by_deleted", (q) => q.gte("deletedAt", "").lte("deletedAt", deletedBefore))
      .take(Math.min(Math.max(args.limit ?? 50, 1), 100));
    let purged = 0;
    for (const flyer of candidates) {
      if (flyer.createdAt > createdBefore) continue;
      if (flyer.imageStorageId) {
        await ctx.storage.delete(flyer.imageStorageId);
      }
      await ctx.db.delete(flyer._id);
      purged += 1;
    }
    return { purged };
  },
});
