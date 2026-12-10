import { afterEach, describe, expect, it, vi } from "vitest";
import { REVIEWS_REPOSITORY } from "../modules/reviews/reviews.repository";
import { createReviewBodySchema } from "../modules/reviews/reviews.schema";
import { REVIEWS_SERVICE } from "../modules/reviews/reviews.service";

vi.mock("../integrations/clerk/client", () => ({ clerkClient: null }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("review request validation", () => {
  it("needs a whole-number rating from 1 to 5", () => {
    expect(createReviewBodySchema.safeParse({ scanId: "s1", rating: 0 }).success).toBe(false);
    expect(createReviewBodySchema.safeParse({ scanId: "s1", rating: 6 }).success).toBe(false);
    expect(createReviewBodySchema.safeParse({ scanId: "s1", rating: 4.5 }).success).toBe(false);
    expect(createReviewBodySchema.safeParse({ scanId: "s1", rating: 5 }).success).toBe(true);
  });

  it("makes the written review optional and trims it", () => {
    expect(createReviewBodySchema.parse({ scanId: "s1", rating: 4, comment: "   " }).comment).toBeUndefined();
    expect(createReviewBodySchema.parse({ scanId: "s1", rating: 4, comment: " Great chai " }).comment).toBe(
      "Great chai",
    );
    expect(
      createReviewBodySchema.safeParse({ scanId: "s1", rating: 4, comment: "a".repeat(501) }).success,
    ).toBe(false);
  });
});

describe("creating a review", () => {
  it("saves it for the signed-in customer with a fallback name", async () => {
    const create = vi.spyOn(REVIEWS_REPOSITORY, "createForScan").mockResolvedValue({
      id: "r1",
      businessName: "Shop",
      rating: 5,
      comment: "Lovely",
      createdAt: "2026-12-10T00:00:00.000Z",
    });

    await REVIEWS_SERVICE.create("user_abc123456", { scanId: "scan-1", rating: 5, comment: "Lovely" });

    expect(create).toHaveBeenCalledWith({
      scanId: "scan-1",
      customerId: "user_abc123456",
      customerName: "Customer 123456",
      rating: 5,
      comment: "Lovely",
    });
  });

  it.each([
    ["REVIEW_ALREADY_SUBMITTED", 409],
    ["REVIEW_SCAN_NOT_FOUND", 404],
  ])("maps %s to HTTP %i", async (code, status) => {
    vi.spyOn(REVIEWS_REPOSITORY, "createForScan").mockRejectedValue(new Error(`Uncaught Error: ${code}`));

    await expect(
      REVIEWS_SERVICE.create("user_1", { scanId: "scan-1", rating: 3 }),
    ).rejects.toMatchObject({ code, statusCode: status });
  });
});

describe("owner reviews", () => {
  it("lists the owner's reviews as stored (newest first from Convex)", async () => {
    const list = vi.spyOn(REVIEWS_REPOSITORY, "listForOwner").mockResolvedValue([]);
    await REVIEWS_SERVICE.listForOwner("owner-1");
    expect(list).toHaveBeenCalledWith("owner-1");
  });
});

describe("customer reviews", () => {
  it("lists only the signed-in customer's own reviews", async () => {
    const list = vi.spyOn(REVIEWS_REPOSITORY, "listForCustomer").mockResolvedValue([]);
    await REVIEWS_SERVICE.listForCustomer("user_1");
    expect(list).toHaveBeenCalledWith("user_1");
  });
});
