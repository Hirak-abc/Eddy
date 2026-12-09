import { makeFunctionReference } from "convex/server";
import { config } from "../../config/env";
import { convexClient } from "../../integrations/convex/client";
import type { BillingOverview } from "./payments.types";

const getForOwner = makeFunctionReference<
  "query",
  { ownerClerkId: string; serverSecret: string },
  BillingOverview
>("subscriptions:getForOwner");

const EMPTY: BillingOverview = { subscription: null, invoices: [] };

export const PAYMENTS_REPOSITORY = {
  /** Without Convex (local tests), there is no billing data. */
  getBillingOverview: async (ownerClerkId: string): Promise<BillingOverview> => {
    if (!convexClient) return EMPTY;
    if (!config.EDDY_CONVEX_SECRET) {
      throw new Error("EDDY_CONVEX_SECRET is not configured.");
    }
    return convexClient.query(getForOwner, {
      ownerClerkId,
      serverSecret: config.EDDY_CONVEX_SECRET,
    });
  },
};
