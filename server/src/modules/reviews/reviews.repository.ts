import { makeFunctionReference } from "convex/server";
import { config } from "../../config/env";
import { convexClient } from "../../integrations/convex/client";
import type {
  CreatedReview,
  CustomerReview,
  OwnerReview,
  ScanReviewStatus,
} from "./reviews.types";

const createForScan = makeFunctionReference<
  "mutation",
  {
    scanId: string;
    customerId: string;
    customerName: string;
    rating: number;
    comment?: string;
    serverSecret: string;
  },
  CreatedReview
>("reviews:createForScan");
const getForScan = makeFunctionReference<
  "query",
  { scanId: string; customerId: string; serverSecret: string },
  ScanReviewStatus | null
>("reviews:getForScan");
const listForOwner = makeFunctionReference<
  "query",
  { ownerId: string; serverSecret: string },
  OwnerReview[]
>("reviews:listForOwner");
const listForCustomer = makeFunctionReference<
  "query",
  { customerId: string; serverSecret: string },
  CustomerReview[]
>("reviews:listForCustomer");

const requireConvex = () => {
  if (!convexClient) {
    const error = new Error("Convex is not configured.");
    Object.assign(error, { statusCode: 503, code: "CONVEX_NOT_CONFIGURED" });
    throw error;
  }
  if (!config.EDDY_CONVEX_SECRET) {
    const error = new Error("EDDY_CONVEX_SECRET is not configured.");
    Object.assign(error, { statusCode: 503, code: "CONVEX_SERVER_SECRET_NOT_CONFIGURED" });
    throw error;
  }
  return { client: convexClient, serverSecret: config.EDDY_CONVEX_SECRET };
};

export const REVIEWS_REPOSITORY = {
  createForScan: (input: {
    scanId: string;
    customerId: string;
    customerName: string;
    rating: number;
    comment?: string;
  }): Promise<CreatedReview> => {
    const { client, serverSecret } = requireConvex();
    return client.mutation(createForScan, { ...input, serverSecret });
  },

  getForScan: (scanId: string, customerId: string): Promise<ScanReviewStatus | null> => {
    const { client, serverSecret } = requireConvex();
    return client.query(getForScan, { scanId, customerId, serverSecret });
  },

  listForOwner: (ownerId: string): Promise<OwnerReview[]> => {
    const { client, serverSecret } = requireConvex();
    return client.query(listForOwner, { ownerId, serverSecret });
  },

  listForCustomer: (customerId: string): Promise<CustomerReview[]> => {
    const { client, serverSecret } = requireConvex();
    return client.query(listForCustomer, { customerId, serverSecret });
  },
};
