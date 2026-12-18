import { beforeEach, describe, expect, it, vi } from "vitest";
import { FLYER_AI_CLIENT } from "../integrations/ai/flyer-ai.client";
import { FLYER_REPOSITORY } from "../modules/flyer/flyer.repository";
import { flyerSettingsBodySchema } from "../modules/flyer/flyer.schema";
import { FLYER_SERVICE } from "../modules/flyer/flyer.service";
import type { FlyerRecord } from "../modules/flyer/flyer.types";

const queuedFlyer: FlyerRecord = {
  id: "flyer-id",
  ownerClerkId: "owner-id",
  businessId: "business-id",
  businessName: "Shop",
  businessCategory: "Cafe",
  businessLocation: "Lucknow",
  kind: "AUTOMATIC",
  status: "GENERATING",
  title: "Flyer",
  topic: "Diwali",
  language: "HINGLISH",
  sourceImageUrl: "https://storage.test/source.jpg",
  hashtags: [],
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
};

describe("owner auto-publish setting", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(FLYER_AI_CLIENT, "generate").mockResolvedValue({
      topic: "Diwali",
      title: "Festive flyer",
      caption: "Celebrate with us.",
      hashtags: ["#Diwali"],
      image: Buffer.from("image"),
    });
    vi.spyOn(FLYER_REPOSITORY, "uploadImage").mockResolvedValue(
      { url: "https://storage.test/generated.jpg", storageId: "storage-id" },
    );
  });

  it("leaves the flyer ready and unscheduled when auto-publish is off", async () => {
    vi.spyOn(FLYER_REPOSITORY, "getSettings").mockResolvedValue({ autoPublish: false });
    const markGenerated = vi.spyOn(FLYER_REPOSITORY, "markGenerated").mockResolvedValue();
    const schedule = vi.spyOn(FLYER_SERVICE, "scheduleGeneratedFlyer").mockResolvedValue();

    await FLYER_SERVICE.generateQueuedFlyer(queuedFlyer);

    expect(markGenerated).toHaveBeenCalledWith(
      expect.objectContaining({ scheduledAt: undefined }),
    );
    expect(schedule).not.toHaveBeenCalled();
  });

  it("saves the owner's choice", async () => {
    const save = vi
      .spyOn(FLYER_REPOSITORY, "setAutoPublish")
      .mockResolvedValue({ autoPublish: false });

    await expect(
      FLYER_SERVICE.updateSettings("owner-id", { autoPublish: false }),
    ).resolves.toEqual({ autoPublish: false });
    expect(save).toHaveBeenCalledWith("owner-id", false);
  });

  it("only accepts a boolean", () => {
    expect(flyerSettingsBodySchema.safeParse({ autoPublish: "no" }).success).toBe(false);
    expect(flyerSettingsBodySchema.safeParse({}).success).toBe(false);
    expect(flyerSettingsBodySchema.parse({ autoPublish: true })).toEqual({ autoPublish: true });
  });
});
