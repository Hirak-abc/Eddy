import { PAYMENTS_REPOSITORY } from "./payments.repository";
import type { BillingOverview } from "./payments.types";

export const PAYMENTS_SERVICE = {
  /** Read-only. Subscriptions are created/updated only from verified Razorpay events. */
  getBillingOverview: (ownerClerkId: string): Promise<BillingOverview> =>
    PAYMENTS_REPOSITORY.getBillingOverview(ownerClerkId),
};
