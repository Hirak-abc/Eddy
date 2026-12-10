export type CouponOfferType = "PERCENT" | "FREE_ITEM" | "CUSTOM";

/** What a flyer coupon gives the customer, chosen by the owner. */
export type CouponOffer =
  | { type: "PERCENT"; percent: number }
  | { type: "FREE_ITEM"; text?: string }
  | { type: "CUSTOM"; text: string };

export interface ClaimedCoupon {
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
