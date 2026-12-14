import { beforeEach, describe, expect, it, vi } from "vitest";
import { FLYER_REPOSITORY } from "../modules/flyer/flyer.repository";
import { eddyFeedSharingBodySchema } from "../modules/flyer/flyer.schema";
import { FLYER_SERVICE } from "../modules/flyer/flyer.service";
import type { FlyerRecord, FlyerStatus } from "../modules/flyer/flyer.types";

const makeFlyer = (status: FlyerStatus, overrides: Partial<FlyerRecord> = {}): FlyerRecord => ({
  id: "flyer-id",
  ownerClerkId: "owner-id",
  businessId: "business-id",
  businessName: "Shop",
  businessCategory: "Cafe",
  businessLocation: "Lucknow",
  kind: "CUSTOM",
  status,
  title: "Flyer",
  topic: "Diwali",
  language: "ENGLISH",
  sourceImageUrl: "https://storage.test/source.jpg",
  imageUrl: "https://storage.test/generated.jpg",
  hashtags: [],
  sharedToEddyFeed: false,
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
  ...overrides,
});

describe("owner shares a flyer to the Eddy feed", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it.each(["READY", "SCHEDULED", "PUBLISHED"] as const)(
    "shares a %s flyer only when the owner asks",
    async (status) => {
      vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(makeFlyer(status));
      const save = vi.spyOn(FLYER_REPOSITORY, "setEddyFeedSharing").mockResolvedValue();

      const result = await FLYER_SERVICE.setEddyFeedSharing("owner-id", "flyer-id", true);

      expect(save).toHaveBeenCalledWith({ id: "flyer-id", ownerClerkId: "owner-id", shared: true });
      expect(result.sharedToEddyFeed).toBe(true);
    },
  );

  it("removes a shared flyer from the feed", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(
      makeFlyer("READY", { sharedToEddyFeed: true }),
    );
    const save = vi.spyOn(FLYER_REPOSITORY, "setEddyFeedSharing").mockResolvedValue();

    const result = await FLYER_SERVICE.setEddyFeedSharing("owner-id", "flyer-id", false);

    expect(save).toHaveBeenCalledWith({ id: "flyer-id", ownerClerkId: "owner-id", shared: false });
    expect(result.sharedToEddyFeed).toBe(false);
  });

  it.each(["QUEUED", "GENERATING", "FAILED"] as const)(
    "refuses to share a %s flyer",
    async (status) => {
      vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(
        makeFlyer(status, { imageUrl: undefined }),
      );
      const save = vi.spyOn(FLYER_REPOSITORY, "setEddyFeedSharing");

      await expect(
        FLYER_SERVICE.setEddyFeedSharing("owner-id", "flyer-id", true),
      ).rejects.toMatchObject({ code: "FLYER_NOT_READY", statusCode: 409 });
      expect(save).not.toHaveBeenCalled();
    },
  );

  it("returns 404 for a flyer the owner does not own", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(null);

    await expect(
      FLYER_SERVICE.setEddyFeedSharing("other-owner", "flyer-id", true),
    ).rejects.toMatchObject({ code: "FLYER_NOT_FOUND", statusCode: 404 });
  });

  it("requires a boolean shared flag", () => {
    expect(eddyFeedSharingBodySchema.safeParse({ shared: true }).success).toBe(true);
    expect(eddyFeedSharingBodySchema.safeParse({ shared: "yes" }).success).toBe(false);
    expect(eddyFeedSharingBodySchema.safeParse({}).success).toBe(false);
  });
});
