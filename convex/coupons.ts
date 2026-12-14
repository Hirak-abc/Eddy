import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { assertServerSecret } from "./serverAuth";

type CouponOffer =
  | { type: "PERCENT"; percent: number }
  | { type: "FREE_ITEM"; text?: string }
  | { type: "CUSTOM"; text: string };

/** The flyer's coupon offer; older flyers only stored a percentage. */
const offerOf = (flyer: Doc<"flyers">): CouponOffer | null => {
  if (flyer.couponOfferType === "FREE_ITEM") {
    return { type: "FREE_ITEM", text: flyer.couponOfferText };
  }
  if (flyer.couponOfferType === "CUSTOM" && flyer.couponOfferText) {
    return { type: "CUSTOM", text: flyer.couponOfferText };
  }
  if (flyer.couponDiscountPercent) {
    return { type: "PERCENT", percent: flyer.couponDiscountPercent };
  }
  return null;
};

export const claimCode = mutation({
  args: {
    codeHash: v.string(),
    customerClerkId: v.string(),
    customerName: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db
      .query("flyers")
      .withIndex("by_coupon_hash", (q) => q.eq("couponCodeHash", args.codeHash))
      .first();
    const offer = flyer ? offerOf(flyer) : null;
    if (!flyer || flyer.deletedAt || !offer || !flyer.couponExpiresAt) {
      throw new Error("COUPON_CODE_INVALID");
    }
    if (Date.parse(flyer.couponExpiresAt) <= Date.now()) {
      throw new Error("COUPON_EXPIRED");
    }
    // One-time code: the first customer to enter it owns it.
    if (flyer.couponClaimedBy === args.customerClerkId) throw new Error("COUPON_ALREADY_YOURS");
    if (flyer.couponClaimedBy) throw new Error("COUPON_ALREADY_CLAIMED");

    const now = new Date().toISOString();
    await ctx.db.patch(flyer._id, {
      couponClaimedBy: args.customerClerkId,
      couponClaimedByName: args.customerName,
      couponClaimedAt: now,
      couponRequestStatus: "CLAIMED",
      updatedAt: now,
    });
    return {
      id: flyer._id,
      businessId: flyer.businessId,
      businessName: flyer.businessName,
      title: flyer.title,
      offer,
      expiresAt: flyer.couponExpiresAt,
      status: "CLAIMED" as const,
    };
  },
});

export const listMine = query({
  args: { customerClerkId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyers = await ctx.db
      .query("flyers")
      .withIndex("by_claimed_customer", (q) =>
        q.eq("couponClaimedBy", args.customerClerkId),
      )
      .collect();
    return flyers
      .filter(
        (flyer) =>
          flyer.couponRequestStatus !== "APPROVED" &&
          (flyer.couponExpiresAt
            ? Date.parse(flyer.couponExpiresAt) > Date.now()
            : false),
      )
      .map((flyer) => ({
        id: flyer._id,
        businessId: flyer.businessId,
        businessName: flyer.businessName,
        title: flyer.title,
        offer: offerOf(flyer),
        expiresAt: flyer.couponExpiresAt,
        status: flyer.couponRequestStatus,
      }));
  },
});

export const requestUse = mutation({
  args: {
    id: v.id("flyers"),
    customerClerkId: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.couponClaimedBy !== args.customerClerkId) {
      throw new Error("CUSTOMER_COUPON_NOT_FOUND");
    }
    if (flyer.couponExpiresAt && Date.parse(flyer.couponExpiresAt) <= Date.now()) {
      throw new Error("COUPON_EXPIRED");
    }
    if (
      flyer.couponRequestStatus !== "CLAIMED" &&
      flyer.couponRequestStatus !== "REJECTED"
    ) {
      throw new Error("COUPON_REQUEST_NOT_ALLOWED");
    }
    const now = new Date().toISOString();
    await ctx.db.patch(args.id, {
      couponRequestStatus: "REQUESTED",
      couponRequestedAt: now,
      updatedAt: now,
    });
    return { id: args.id, status: "REQUESTED" as const };
  },
});

export const listOwnerRequests = query({
  args: { ownerClerkId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyers = await ctx.db
      .query("flyers")
      .withIndex("by_owner_created", (q) =>
        q.eq("ownerClerkId", args.ownerClerkId),
      )
      .collect();
    return flyers
      .filter((flyer) => flyer.couponRequestStatus === "REQUESTED")
      .map((flyer) => ({
        id: flyer._id,
        businessId: flyer.businessId,
        businessName: flyer.businessName,
        title: flyer.title,
        customerClerkId: flyer.couponClaimedBy,
        customerName: flyer.couponClaimedByName,
        offer: offerOf(flyer),
        requestedAt: flyer.couponRequestedAt,
      }));
  },
});

export const approveRequest = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    // Required only for percentage offers.
    billAmount: v.optional(v.number()),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId) {
      throw new Error("OWNER_COUPON_REQUEST_NOT_FOUND");
    }
    const offer = offerOf(flyer);
    if (
      flyer.couponRequestStatus !== "REQUESTED" ||
      !flyer.couponClaimedBy ||
      !offer
    ) {
      throw new Error("COUPON_REQUEST_NOT_PENDING");
    }

    let billAmount: number | undefined;
    let discountAmount = 0;
    if (offer.type === "PERCENT") {
      if (
        args.billAmount === undefined ||
        !Number.isFinite(args.billAmount) ||
        args.billAmount <= 0
      ) {
        throw new Error("INVALID_BILL_AMOUNT");
      }
      billAmount = args.billAmount;
      discountAmount =
        Math.round(billAmount * (offer.percent / 100) * 100) / 100;
    }

    const now = new Date().toISOString();
    await ctx.db.patch(args.id, {
      couponRequestStatus: "APPROVED",
      ...(billAmount !== undefined ? { couponBillAmount: billAmount } : {}),
      couponDiscountAmount: discountAmount,
      updatedAt: now,
    });
    await ctx.db.insert("couponTransactions", {
      ownerClerkId: args.ownerClerkId,
      customerClerkId: flyer.couponClaimedBy,
      flyerId: args.id,
      ...(billAmount !== undefined ? { billAmount } : {}),
      ...(offer.type === "PERCENT" ? { discountPercent: offer.percent } : {}),
      discountAmount,
      offerType: offer.type,
      ...(offer.type !== "PERCENT" && offer.text ? { offerText: offer.text } : {}),
      createdAt: now,
    });
    return { id: args.id, discountAmount, offer };
  },
});

export const rejectRequest = mutation({
  args: {
    id: v.id("flyers"),
    ownerClerkId: v.string(),
    serverSecret: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const flyer = await ctx.db.get(args.id);
    if (!flyer || flyer.ownerClerkId !== args.ownerClerkId) {
      throw new Error("OWNER_COUPON_REQUEST_NOT_FOUND");
    }
    if (flyer.couponRequestStatus !== "REQUESTED") {
      throw new Error("COUPON_REQUEST_NOT_PENDING");
    }
    await ctx.db.patch(args.id, {
      couponRequestStatus: "REJECTED",
      updatedAt: new Date().toISOString(),
    });
    return { id: args.id, status: "REJECTED" as const };
  },
});

export const ownerBalance = query({
  args: { ownerClerkId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const transactions = await ctx.db
      .query("couponTransactions")
      .withIndex("by_owner", (q) => q.eq("ownerClerkId", args.ownerClerkId))
      .collect();
    return {
      balance: transactions.reduce(
        (total, transaction) => total + transaction.discountAmount,
        0,
      ),
      transactions: transactions.map((transaction) => ({
        ...transaction,
        id: transaction._id,
      })),
    };
  },
});
