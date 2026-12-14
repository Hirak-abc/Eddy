import { clerkClient } from "../../integrations/clerk/client";
import { AppError } from "../../utils/errors";
import { REVIEWS_REPOSITORY } from "./reviews.repository";
import type { CreateReviewBody } from "./reviews.schema";
import { IDENTITY_SERVICE } from "../identity/identity.service";

const knownReviewErrors: Record<string, { message: string; status: number }> = {
  REVIEW_SCAN_NOT_FOUND: {
    message: "Scan a shop's QR standee before leaving a review.",
    status: 404,
  },
  REVIEW_ALREADY_SUBMITTED: {
    message: "You have already reviewed this visit.",
    status: 409,
  },
  REVIEW_INVALID_RATING: { message: "Choose between 1 and 5 stars.", status: 400 },
  REVIEW_COMMENT_TOO_LONG: {
    message: "Keep your review under 500 characters.",
    status: 400,
  },
};

const mapReviewError = (error: unknown): never => {
  const message = error instanceof Error ? error.message : "";
  const code = Object.keys(knownReviewErrors).find((key) => message.includes(key));
  if (!code) throw error;
  throw new AppError(code, knownReviewErrors[code].message, knownReviewErrors[code].status);
};

/** Display name stored with the review; falls back to a short customer id. */
const customerDisplayName = async (customerId: string): Promise<string> => {
  const fallback = `Customer ${customerId.slice(-6)}`;
  const username = (await IDENTITY_SERVICE.getPublicNames([customerId]))[customerId];
  if (username) return username;
  if (!clerkClient) return fallback;
  try {
    const user = await clerkClient.users.getUser(customerId);
    return (
      user.username ||
      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
      fallback
    );
  } catch {
    return fallback;
  }
};

export const REVIEWS_SERVICE = {
  create: async (customerId: string, input: CreateReviewBody) => {
    const customerName = await customerDisplayName(customerId);
    try {
      return await REVIEWS_REPOSITORY.createForScan({
        scanId: input.scanId,
        customerId,
        customerName,
        rating: input.rating,
        ...(input.comment ? { comment: input.comment } : {}),
      });
    } catch (error) {
      return mapReviewError(error);
    }
  },

  getForScan: (customerId: string, scanId: string) =>
    REVIEWS_REPOSITORY.getForScan(scanId, customerId),

  /** Shows each reviewer's current username, so older reviews pick it up too. */
  listForOwner: async (ownerId: string) => {
    const reviews = await REVIEWS_REPOSITORY.listForOwner(ownerId);
    const names = await IDENTITY_SERVICE.getPublicNames(reviews.map((review) => review.customerId));
    return reviews.map((review) => ({
      ...review,
      customerName: names[review.customerId] ?? review.customerName,
    }));
  },

  listForCustomer: (customerId: string) => REVIEWS_REPOSITORY.listForCustomer(customerId),
};
