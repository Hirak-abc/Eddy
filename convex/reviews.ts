import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServerSecret } from "./serverAuth";

const MAX_COMMENT_LENGTH = 500;

/**
 * Saves a customer's review for one of their own QR scans. The shop is taken
 * from the scan, and each scan can be reviewed once.
 */
export const createForScan = mutation({
  args: {
    scanId: v.string(),
    customerId: v.string(),
    customerName: v.string(),
    rating: v.number(),
    comment: v.optional(v.string()),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const scanId = ctx.db.normalizeId("qrScans", args.scanId);
    const scan = scanId ? await ctx.db.get(scanId) : null;
    if (!scanId || !scan || scan.customerId !== args.customerId) {
      throw new Error("REVIEW_SCAN_NOT_FOUND");
    }
    if (!Number.isInteger(args.rating) || args.rating < 1 || args.rating > 5) {
      throw new Error("REVIEW_INVALID_RATING");
    }
    const comment = args.comment?.trim();
    if (comment && comment.length > MAX_COMMENT_LENGTH) {
      throw new Error("REVIEW_COMMENT_TOO_LONG");
    }
    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_scan", (q) => q.eq("scanId", scanId))
      .first();
    if (existing) throw new Error("REVIEW_ALREADY_SUBMITTED");

    const businessId = ctx.db.normalizeId("businesses", scan.businessId);
    const business = businessId ? await ctx.db.get(businessId) : null;
    if (!business) throw new Error("REVIEW_SCAN_NOT_FOUND");

    const createdAt = new Date().toISOString();
    const id = await ctx.db.insert("reviews", {
      scanId,
      businessId: String(business._id),
      ownerId: business.ownerId,
      customerId: args.customerId,
      customerName: args.customerName,
      rating: args.rating,
      ...(comment ? { comment } : {}),
      createdAt,
    });
    return {
      id: String(id),
      businessName: business.name,
      rating: args.rating,
      comment: comment ?? null,
      createdAt,
    };
  },
});

/** Whether the customer already reviewed this scan (hides the prompt). */
export const getForScan = query({
  args: { scanId: v.string(), customerId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const scanId = ctx.db.normalizeId("qrScans", args.scanId);
    if (!scanId) return null;
    const review = await ctx.db
      .query("reviews")
      .withIndex("by_scan", (q) => q.eq("scanId", scanId))
      .first();
    if (!review || review.customerId !== args.customerId) return null;
    return { id: String(review._id), rating: review.rating };
  },
});

/** The owner's reviews, newest first. */
export const listForOwner = query({
  args: { ownerId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", args.ownerId))
      .order("desc")
      .take(200);
    return reviews.map((review) => ({
      id: String(review._id),
      customerId: review.customerId,
      customerName: review.customerName,
      rating: review.rating,
      comment: review.comment ?? null,
      createdAt: review.createdAt,
    }));
  },
});

/** The customer's own reviews, newest first, with the shop's current name. */
export const listForCustomer = query({
  args: { customerId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_customer_created", (q) => q.eq("customerId", args.customerId))
      .order("desc")
      .take(200);
    const names = new Map<string, string>();
    for (const review of reviews) {
      if (names.has(review.businessId)) continue;
      const id = ctx.db.normalizeId("businesses", review.businessId);
      const business = id ? await ctx.db.get(id) : null;
      names.set(review.businessId, business?.name ?? "Shop");
    }
    return reviews.map((review) => ({
      id: String(review._id),
      businessId: review.businessId,
      businessName: names.get(review.businessId) ?? "Shop",
      rating: review.rating,
      comment: review.comment ?? null,
      createdAt: review.createdAt,
    }));
  },
});
