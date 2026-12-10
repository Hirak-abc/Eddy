import { api } from "./api";

export type CouponOfferType = "PERCENT" | "FREE_ITEM" | "CUSTOM";

/** What a flyer coupon gives the customer, chosen by the owner. */
export type CouponOffer =
  | { type: "PERCENT"; percent: number }
  | { type: "FREE_ITEM"; text?: string }
  | { type: "CUSTOM"; text: string };

/** Short label for an offer, e.g. "10% off", "Free Masala chai". */
export const describeOffer = (offer: CouponOffer | null | undefined): string => {
  if (!offer) return "Offer";
  if (offer.type === "PERCENT") return `${offer.percent}% off`;
  if (offer.type === "FREE_ITEM") return offer.text ? `Free ${offer.text}` : "Free item";
  return offer.text;
};

/** Offer label for a ledger row (older rows have only a percentage). */
export const describeTransactionOffer = (t: {
  discountPercent?: number;
  offerType?: CouponOfferType;
  offerText?: string;
}): string => {
  if (t.offerType === "FREE_ITEM") return t.offerText ? `Free ${t.offerText}` : "Free item";
  if (t.offerType === "CUSTOM") return t.offerText || "Custom offer";
  return t.discountPercent ? `${t.discountPercent}% off` : "Offer";
};

export interface CustomerCoupon {
  id: string;
  businessId: string;
  businessName: string;
  title: string;
  offer: CouponOffer | null;
  expiresAt?: string;
  status?: "CLAIMED" | "REQUESTED" | "REJECTED";
}

export interface CouponUseRequest {
  id: string;
  businessId: string;
  businessName: string;
  title: string;
  customerClerkId?: string;
  customerName?: string;
  offer: CouponOffer | null;
  requestedAt?: string;
}

export interface CouponBalanceTransaction {
  id: string;
  customerClerkId: string;
  flyerId: string;
  billAmount?: number;
  discountPercent?: number;
  discountAmount: number;
  offerType?: CouponOfferType;
  offerText?: string;
  createdAt: string;
}

export const couponService = {
  claim: (code: string) =>
    api.post<{ coupon: CustomerCoupon }>("/coupons/claim", { code }),

  listMine: () =>
    api.get<{ coupons: CustomerCoupon[] }>("/coupons/mine"),

  requestUse: (id: string) =>
    api.post<{ requested: boolean }>(`/coupons/${id}/request`),

  listOwnerRequests: () =>
    api.get<{ requests: CouponUseRequest[] }>("/coupons/owner/requests"),

  /** billAmount is needed for percentage offers only. */
  approve: (id: string, billAmount?: number) =>
    api.patch<{
      redemption: { id: string; discountAmount: number; offer: CouponOffer };
    }>(
      `/coupons/owner/requests/${id}/approve`,
      billAmount !== undefined ? { billAmount } : {},
    ),

  reject: (id: string) =>
    api.patch<{ rejected: boolean }>(`/coupons/owner/requests/${id}/reject`),

  balance: () =>
    api.get<{
      balance: number;
      transactions: CouponBalanceTransaction[];
    }>("/coupons/owner/balance"),
};
