import { beforeEach, describe, expect, it, vi } from "vitest";
import { FLYER_AI_CLIENT } from "../integrations/ai/flyer-ai.client";
import { FLYER_REPOSITORY } from "../modules/flyer/flyer.repository";
import { customFlyerBodySchema } from "../modules/flyer/flyer.schema";
import { couponFieldsFor, FLYER_SERVICE } from "../modules/flyer/flyer.service";
import type { FlyerRecord } from "../modules/flyer/flyer.types";

const baseBody = {
  businessName: "Shop",
  businessCategory: "Cafe",
  businessLocation: "Lucknow",
  topic: "Diwali",
  language: "ENGLISH",
  imageUrl: "https://storage.test/source.jpg",
};

const generatingFlyer = (overrides: Partial<FlyerRecord> = {}): FlyerRecord => ({
  id: "flyer-id",
  ownerClerkId: "owner-id",
  businessId: "business-id",
  businessName: "Shop",
  businessCategory: "Cafe",
  businessLocation: "Lucknow",
  kind: "CUSTOM",
  status: "GENERATING",
  title: "Flyer",
  topic: "Diwali",
  language: "ENGLISH",
  sourceImageUrl: "https://storage.test/source.jpg",
  hashtags: [],
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
  ...overrides,
});

describe("owner-chosen flyer coupon", () => {
  it("defaults to no coupon when the request leaves it out", () => {
    expect(customFlyerBodySchema.parse(baseBody).coupon).toEqual({ enabled: false });
  });

  it("accepts 3, 5 or 10 percent, a free item, or a typed offer", () => {
    for (const offer of [
      { type: "PERCENT", percent: 3 },
      { type: "PERCENT", percent: 10 },
      { type: "FREE_ITEM", item: "Masala chai" },
      { type: "FREE_ITEM" },
      { type: "CUSTOM", text: "Buy 1 get 1 on samosas" },
    ]) {
      expect(
        customFlyerBodySchema.safeParse({ ...baseBody, coupon: { enabled: true, offer } }).success,
      ).toBe(true);
    }
  });

  it("rejects other percentages, an empty custom offer, and an enabled coupon with no offer", () => {
    for (const coupon of [
      { enabled: true, offer: { type: "PERCENT", percent: 50 } },
      { enabled: true, offer: { type: "CUSTOM", text: " " } },
      { enabled: true },
    ]) {
      expect(customFlyerBodySchema.safeParse({ ...baseBody, coupon }).success).toBe(false);
    }
  });

  it("maps each choice onto the stored flyer fields", () => {
    expect(couponFieldsFor({ enabled: false })).toEqual({});
    expect(couponFieldsFor({ enabled: true, offer: { type: "PERCENT", percent: 5 } })).toEqual({
      couponOfferType: "PERCENT",
      couponDiscountPercent: 5,
    });
    expect(couponFieldsFor({ enabled: true, offer: { type: "FREE_ITEM" } })).toEqual({
      couponOfferType: "FREE_ITEM",
    });
    expect(
      couponFieldsFor({ enabled: true, offer: { type: "CUSTOM", text: "Free dessert" } }),
    ).toEqual({ couponOfferType: "CUSTOM", couponOfferText: "Free dessert" });
  });

  it("queues the custom flyer with the owner's offer", async () => {
    vi.spyOn(FLYER_AI_CLIENT, "isConfigured").mockReturnValue(true);
    const create = vi.spyOn(FLYER_REPOSITORY, "createQueued").mockResolvedValue("flyer-id");

    await FLYER_SERVICE.queueCustom("owner-id", {
      ...baseBody,
      language: "ENGLISH",
      coupon: { enabled: true, offer: { type: "FREE_ITEM", item: "Cookie" } },
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ couponOfferType: "FREE_ITEM", couponOfferText: "Cookie" }),
    );
  });
});

describe("generating flyers with and without a coupon", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(FLYER_REPOSITORY, "getSettings").mockResolvedValue({ autoPublish: false });
    vi.spyOn(FLYER_REPOSITORY, "uploadImage").mockResolvedValue({ url: "https://storage.test/out.jpg", storageId: "storage-id" });
  });

  const mockGenerate = () =>
    vi.spyOn(FLYER_AI_CLIENT, "generate").mockResolvedValue({
      topic: "Diwali",
      title: "Flyer",
      caption: "Hello",
      hashtags: [],
      image: Buffer.from("image"),
    });

  it("adds no code when the owner turned the coupon off", async () => {
    const generate = mockGenerate();
    const mark = vi.spyOn(FLYER_REPOSITORY, "markGenerated").mockResolvedValue();

    await FLYER_SERVICE.generateQueuedFlyer(generatingFlyer());

    expect(generate).toHaveBeenCalledWith(expect.objectContaining({ couponCode: undefined }));
    const saved = mark.mock.calls[0][0];
    expect(saved.couponCodeHash).toBeUndefined();
    expect(saved.couponExpiresAt).toBeUndefined();
  });

  it("adds a one-time code that expires in 96 hours when a coupon was chosen", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const generate = mockGenerate();
    const mark = vi.spyOn(FLYER_REPOSITORY, "markGenerated").mockResolvedValue();

    await FLYER_SERVICE.generateQueuedFlyer(
      generatingFlyer({ couponOfferType: "PERCENT", couponDiscountPercent: 10 }),
    );

    expect(generate.mock.calls[0][0].couponCode).toMatch(/^[A-Z0-9]{8}$/);
    expect(mark).toHaveBeenCalledWith(
      expect.objectContaining({
        couponCodeHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        couponExpiresAt: new Date(1_000_000 + 96 * 60 * 60 * 1000).toISOString(),
      }),
    );
  });
});
