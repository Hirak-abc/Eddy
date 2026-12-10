import { afterEach, describe, expect, it, vi } from "vitest";
import { COUPONS_REPOSITORY } from "../modules/coupons/coupons.repository";
import { COUPONS_SERVICE } from "../modules/coupons/coupons.service";

vi.mock("../integrations/clerk/client", () => ({
  clerkClient: { users: { getUser: async () => ({ username: "asha" }) } },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("claiming a one-time flyer code", () => {
  it("tells a second customer that the code has already been used", async () => {
    vi.spyOn(COUPONS_REPOSITORY, "claimCode").mockRejectedValue(
      new Error("Uncaught Error: COUPON_ALREADY_CLAIMED"),
    );
    await expect(COUPONS_SERVICE.claim("user_2", "AB12CD34")).rejects.toMatchObject({
      code: "COUPON_ALREADY_CLAIMED",
      statusCode: 409,
      message: "This code has already been used.",
    });
  });

  it("tells the same customer they already have the coupon", async () => {
    vi.spyOn(COUPONS_REPOSITORY, "claimCode").mockRejectedValue(
      new Error("Uncaught Error: COUPON_ALREADY_YOURS"),
    );
    await expect(COUPONS_SERVICE.claim("user_1", "AB12CD34")).rejects.toMatchObject({
      code: "COUPON_ALREADY_YOURS",
      statusCode: 409,
    });
  });
});
