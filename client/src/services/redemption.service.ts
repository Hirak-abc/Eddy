import { api } from './api';

export interface Redemption {
  _id: string;
  reference: string;
  customerId: string;
  /** Owner listing only: the customer's @username, when they have one. */
  customerName?: string | null;
  businessId: string;
  ownerId: string;
  offerId?: string;
  offerName: string;
  coinsCost: number;
  settlementValuePaise: number;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED' | 'REFUNDED' | 'DISPUTED';
  requestedAt: string;
  reviewedAt?: string;
  expiresAt: string;
}

export const redemptionService = {
  request: (businessId: string, coinsCost: number, idempotencyKey: string) =>
    api.post<{ redemptionId: string; reference: string; status: Redemption['status'] }>('/redemptions', {
      businessId,
      coinsCost,
      idempotencyKey,
    }),
  cancel: (redemptionId: string) =>
    api.post<{ redemptionId: string; status: string }>(`/redemptions/${encodeURIComponent(redemptionId)}/cancel`),
  review: (redemptionId: string, decision: 'APPROVED' | 'REJECTED') =>
    api.post<{ redemptionId: string; status: string }>(
      `/redemptions/${encodeURIComponent(redemptionId)}/review`,
      { decision },
    ),
  listMine: () => api.get<Redemption[]>('/redemptions/mine'),
  listOwner: () => api.get<Redemption[]>('/redemptions/owner'),
};
