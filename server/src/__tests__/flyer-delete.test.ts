import { beforeEach, describe, expect, it, vi } from "vitest";
import { runFlyerCleanup } from "../jobs/flyer-cleanup.job";
import { FLYER_REPOSITORY } from "../modules/flyer/flyer.repository";
import { FLYER_SERVICE } from "../modules/flyer/flyer.service";
import type { FlyerRecord } from "../modules/flyer/flyer.types";

const flyer: FlyerRecord = {
  id: "flyer-id",
  ownerClerkId: "owner-id",
  businessId: "business-id",
  businessName: "Shop",
  businessCategory: "Cafe",
  businessLocation: "Lucknow",
  kind: "CUSTOM",
  status: "READY",
  title: "Flyer",
  topic: "Diwali",
  language: "ENGLISH",
  sourceImageUrl: "https://storage.test/source.jpg",
  imageUrl: "https://storage.test/generated.jpg",
  hashtags: [],
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
};

describe("owner deletes a flyer", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("soft-deletes the owner's flyer", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(flyer);
    const remove = vi.spyOn(FLYER_REPOSITORY, "delete").mockResolvedValue();

    await FLYER_SERVICE.deleteFlyer("owner-id", "flyer-id");

    expect(remove).toHaveBeenCalledWith("flyer-id", "owner-id");
  });

  it("returns 404 for another owner's flyer", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(null);
    const remove = vi.spyOn(FLYER_REPOSITORY, "delete");

    await expect(FLYER_SERVICE.deleteFlyer("other", "flyer-id")).rejects.toMatchObject({
      code: "FLYER_NOT_FOUND",
      statusCode: 404,
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it.each([
    ["FLYER_GENERATING", "FLYER_GENERATING"],
    ["FLYER_COUPON_IN_USE", "FLYER_COUPON_IN_USE"],
    ["FLYER_PUBLISHING", "FLYER_PUBLISHING"],
  ])("maps the Convex %s refusal to a 409", async (convexCode, code) => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(flyer);
    vi.spyOn(FLYER_REPOSITORY, "delete").mockRejectedValue(new Error(`Uncaught Error: ${convexCode}`));

    await expect(FLYER_SERVICE.deleteFlyer("owner-id", "flyer-id")).rejects.toMatchObject({
      code,
      statusCode: 409,
    });
  });
});

describe("deleted flyer cleanup job", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("purges deleted flyers", async () => {
    const purge = vi.spyOn(FLYER_REPOSITORY, "purgeDeleted").mockResolvedValue(2);
    await runFlyerCleanup();
    expect(purge).toHaveBeenCalled();
  });

  it("does not crash the server when Convex fails", async () => {
    vi.spyOn(FLYER_REPOSITORY, "purgeDeleted").mockRejectedValue(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(runFlyerCleanup()).resolves.toBeUndefined();
  });
});
