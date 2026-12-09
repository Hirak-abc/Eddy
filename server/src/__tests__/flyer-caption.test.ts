import { beforeEach, describe, expect, it, vi } from "vitest";
import { FLYER_REPOSITORY } from "../modules/flyer/flyer.repository";
import { updateCaptionBodySchema } from "../modules/flyer/flyer.schema";
import {
  composeSocialCaption,
  FLYER_SERVICE,
} from "../modules/flyer/flyer.service";
import type { FlyerRecord, FlyerStatus } from "../modules/flyer/flyer.types";

const makeFlyer = (status: FlyerStatus, overrides: Partial<FlyerRecord> = {}): FlyerRecord => ({
  id: "flyer-id",
  ownerClerkId: "owner-id",
  businessId: "business-id",
  businessName: "Shop",
  businessCategory: "Cafe",
  businessLocation: "Lucknow",
  kind: "AUTOMATIC",
  status,
  title: "Flyer",
  topic: "Diwali",
  language: "ENGLISH",
  sourceImageUrl: "https://storage.test/source.jpg",
  imageUrl: "https://storage.test/generated.jpg",
  caption: "AI caption",
  hashtags: ["#ai"],
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
  ...overrides,
});

describe("owner caption editing", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("saves the edited caption and sends the composed text for the pending post", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(
      makeFlyer("SCHEDULED", { socialPostId: "post-id" }),
    );
    const update = vi.spyOn(FLYER_REPOSITORY, "updateCaption").mockResolvedValue();

    const result = await FLYER_SERVICE.updateCaption("owner-id", "flyer-id", {
      caption: "Fresh chai, warm samosas. See you at the counter!",
      hashtags: ["#Chai", "#Lucknow", "#Chai"],
    });

    expect(update).toHaveBeenCalledWith({
      id: "flyer-id",
      ownerClerkId: "owner-id",
      caption: "Fresh chai, warm samosas. See you at the counter!",
      hashtags: ["#Chai", "#Lucknow"],
      postCaption: "Fresh chai, warm samosas. See you at the counter!\n\n#Chai #Lucknow",
    });
    expect(result).toMatchObject({ caption: expect.stringContaining("Fresh chai"), hashtags: ["#Chai", "#Lucknow"] });
  });

  it.each(["QUEUED", "GENERATING", "PUBLISHED", "FAILED"] as const)(
    "refuses to edit a %s flyer",
    async (status) => {
      vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(makeFlyer(status));
      const update = vi.spyOn(FLYER_REPOSITORY, "updateCaption");

      await expect(
        FLYER_SERVICE.updateCaption("owner-id", "flyer-id", { caption: "New", hashtags: [] }),
      ).rejects.toMatchObject({ code: "FLYER_CAPTION_LOCKED", statusCode: 409 });
      expect(update).not.toHaveBeenCalled();
    },
  );

  it("returns 404 for a flyer the owner does not own", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(null);

    await expect(
      FLYER_SERVICE.updateCaption("other-owner", "flyer-id", { caption: "New", hashtags: [] }),
    ).rejects.toMatchObject({ code: "FLYER_NOT_FOUND", statusCode: 404 });
  });

  it("reports a lock when publishing started after the flyer was read", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(
      makeFlyer("SCHEDULED", { socialPostId: "post-id" }),
    );
    vi.spyOn(FLYER_REPOSITORY, "updateCaption").mockRejectedValue(
      new Error("Uncaught Error: FLYER_CAPTION_LOCKED"),
    );

    await expect(
      FLYER_SERVICE.updateCaption("owner-id", "flyer-id", { caption: "New", hashtags: [] }),
    ).rejects.toMatchObject({ code: "FLYER_CAPTION_LOCKED", statusCode: 409 });
  });

  it("rejects captions that exceed the Instagram limit once hashtags are added", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getById").mockResolvedValue(makeFlyer("READY"));
    const update = vi.spyOn(FLYER_REPOSITORY, "updateCaption");

    await expect(
      FLYER_SERVICE.updateCaption("owner-id", "flyer-id", {
        caption: "a".repeat(2195),
        hashtags: ["#toolong"],
      }),
    ).rejects.toMatchObject({ code: "CAPTION_TOO_LONG", statusCode: 400 });
    expect(update).not.toHaveBeenCalled();
  });
});

describe("caption request validation", () => {
  it("trims the caption and adds missing # to hashtags", () => {
    expect(
      updateCaptionBodySchema.parse({ caption: "  Hello  ", hashtags: ["chai", "#Lucknow"] }),
    ).toEqual({ caption: "Hello", hashtags: ["#chai", "#Lucknow"] });
  });

  it("accepts Hindi hashtags", () => {
    expect(updateCaptionBodySchema.parse({ caption: "नमस्ते", hashtags: ["#दिवाली"] }).hashtags).toEqual([
      "#दिवाली",
    ]);
  });

  it("rejects an empty caption, hashtags with spaces, and more than 30 hashtags", () => {
    expect(updateCaptionBodySchema.safeParse({ caption: "   ", hashtags: [] }).success).toBe(false);
    expect(updateCaptionBodySchema.safeParse({ caption: "Hi", hashtags: ["#two words"] }).success).toBe(false);
    expect(
      updateCaptionBodySchema.safeParse({
        caption: "Hi",
        hashtags: Array.from({ length: 31 }, (_, i) => `#tag${i}`),
      }).success,
    ).toBe(false);
  });

  it("composes caption and hashtags the way they are posted", () => {
    expect(composeSocialCaption("Hello", ["#a", "#b"])).toBe("Hello\n\n#a #b");
    expect(composeSocialCaption("Hello", [])).toBe("Hello");
  });
});
