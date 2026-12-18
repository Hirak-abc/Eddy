import { createHash, randomInt } from "crypto";
import sharp from "sharp";
import { FLYER_RULES } from "../../config/constants";
import { AppError } from "../../utils/errors";
import { FLYER_AI_CLIENT } from "../../integrations/ai/flyer-ai.client";
import { BUSINESS_PROFILE_REPOSITORY } from "../business-profile/business-profile.repository";
import { SOCIAL_SERVICE } from "../social/social.service";
import { FLYER_REPOSITORY } from "./flyer.repository";
import { type FlyerCouponInput, SOCIAL_CAPTION_MAX_LENGTH } from "./flyer.schema";
import type {
  CreateFlyerInput,
  FlyerLanguage,
  FlyerRecord,
  FlyerSettings,
} from "./flyer.types";

const couponAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const generateCouponCode = (): string =>
  Array.from(
    { length: 8 },
    () => couponAlphabet[randomInt(couponAlphabet.length)],
  ).join("");

/** Maps the owner's coupon choice onto the stored flyer fields. */
export const couponFieldsFor = (
  coupon: FlyerCouponInput,
): Pick<CreateFlyerInput, "couponOfferType" | "couponDiscountPercent" | "couponOfferText"> => {
  if (!coupon.enabled) return {};
  const { offer } = coupon;
  if (offer.type === "PERCENT") {
    return { couponOfferType: "PERCENT", couponDiscountPercent: offer.percent };
  }
  if (offer.type === "FREE_ITEM") {
    return { couponOfferType: "FREE_ITEM", ...(offer.item ? { couponOfferText: offer.item } : {}) };
  }
  return { couponOfferType: "CUSTOM", couponOfferText: offer.text };
};

const couponHash = (code: string): string =>
  createHash("sha256").update(code).digest("hex");

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "An unexpected error occurred.";

const errorContains = (error: unknown, code: string): boolean =>
  error instanceof Error && error.message.includes(code);

const requireBothSocialPlatforms = async (ownerClerkId: string): Promise<string[]> => {
  const accounts = await SOCIAL_SERVICE.listAccounts(ownerClerkId);
  const requiredPlatforms = ["FACEBOOK_PAGE", "INSTAGRAM"] as const;
  const selected = requiredPlatforms.map((platform) =>
    accounts.find(
      (account) =>
        account.platform === platform &&
        account.status === "ACTIVE",
    ),
  );
  if (selected.some((account) => !account)) {
    throw new AppError(
      "SOCIAL_ACCOUNT_NOT_READY",
      "Connect an active Facebook Page and Instagram account before publishing.",
      400,
    );
  }
  return selected.map((account) => account!.id);
};

/** Text actually sent to Facebook/Instagram: caption, blank line, hashtags. */
export const composeSocialCaption = (
  caption: string | undefined,
  hashtags: string[],
): string => [caption, hashtags.join(" ")].filter(Boolean).join("\n\n");

const flyerCaption = (flyer: FlyerRecord): string =>
  composeSocialCaption(flyer.caption, flyer.hashtags);

const mapCreateError = (error: unknown): never => {
  if (errorContains(error, "FLYER_GENERATION_COOLDOWN")) {
    throw new AppError(
      "FLYER_GENERATION_COOLDOWN",
      `You can generate at most ${FLYER_RULES.MAX_GENERATIONS_PER_COOLDOWN} flyer per ${FLYER_RULES.GENERATION_COOLDOWN_HOURS}-hour period.`,
      429,
    );
  }
  throw error;
};

const requireAiConfigured = (): void => {
  if (!FLYER_AI_CLIENT.isConfigured()) {
    throw new AppError(
      "AI_NOT_CONFIGURED",
      "Flyer generation is unavailable until GEMINI_API_KEY or XAI_API_KEY is configured on the server.",
      503,
    );
  }
};

export const FLYER_SERVICE = {
  listByOwner: (ownerClerkId: string): Promise<FlyerRecord[]> =>
    FLYER_REPOSITORY.listByOwner(ownerClerkId),

  getSettings: (ownerClerkId: string): Promise<FlyerSettings> =>
    FLYER_REPOSITORY.getSettings(ownerClerkId),

  /** Turning auto-publish off affects flyers generated from now on. */
  updateSettings: (
    ownerClerkId: string,
    input: FlyerSettings,
  ): Promise<FlyerSettings> =>
    FLYER_REPOSITORY.setAutoPublish(ownerClerkId, input.autoPublish),

  queueAutomatic: async (
    ownerClerkId: string,
    input: {
      businessName: string;
      businessCategory: string;
      businessLocation: string;
      language: FlyerLanguage;
    },
  ): Promise<{ id: string }> => {
    requireAiConfigured();
    const images = await BUSINESS_PROFILE_REPOSITORY.listImages(ownerClerkId);
    const slots = ["shop", "product", "item"];
    const complete = slots.every((slot) =>
      images.some((image) => image.slot === slot),
    );
    if (!complete) {
      throw new AppError(
        "BUSINESS_IMAGES_INCOMPLETE",
        "Save all three business photos before generating the automatic flyer.",
        400,
      );
    }
    const image = images[randomInt(slots.length)];
    const createInput: CreateFlyerInput = {
      ownerClerkId,
      businessId: ownerClerkId,
      ...input,
      kind: "AUTOMATIC",
      title: "Trending India flyer",
      topic: "The latest trending meme in India",
      sourceImageUrl: image.url,
    };
    try {
      return { id: await FLYER_REPOSITORY.createQueued(createInput) };
    } catch (error) {
      return mapCreateError(error);
    }
  },

  queueCustom: async (
    ownerClerkId: string,
    input: {
      businessName: string;
      businessCategory: string;
      businessLocation: string;
      topic: string;
      language: FlyerLanguage;
      imageUrl: string;
      coupon?: FlyerCouponInput;
    },
  ): Promise<{ id: string }> => {
    requireAiConfigured();
    try {
      const id = await FLYER_REPOSITORY.createQueued({
        ownerClerkId,
        businessId: ownerClerkId,
        businessName: input.businessName,
        businessCategory: input.businessCategory,
        businessLocation: input.businessLocation,
        kind: "CUSTOM",
        title: input.topic,
        topic: input.topic,
        language: input.language,
        sourceImageUrl: input.imageUrl,
        ...couponFieldsFor(input.coupon ?? { enabled: false }),
      });
      return { id };
    } catch (error) {
      return mapCreateError(error);
    }
  },

  uploadImage: async (bytes: Buffer): Promise<{ url: string }> => {
    if (bytes.length === 0 || bytes.length > 10 * 1024 * 1024) {
      throw new AppError("INVALID_IMAGE", "Image must be between 1 byte and 10 MB.", 400);
    }
    const metadata = await sharp(bytes).metadata();
    if (
      metadata.format !== "jpeg" &&
      metadata.format !== "png" &&
      metadata.format !== "webp"
    ) {
      throw new AppError(
        "INVALID_IMAGE",
        "Only valid JPEG, PNG, and WebP images are supported.",
        400,
      );
    }
    const contentType = {
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
    }[metadata.format];
    if (!contentType) {
      throw new AppError("INVALID_IMAGE", "The image format is not supported.", 400);
    }
    const { url } = await FLYER_REPOSITORY.uploadImage(bytes, contentType);
    return { url };
  },

  processQueuedFlyers: async (): Promise<void> => {
    if (!FLYER_AI_CLIENT.isConfigured()) return;
    const queued = await FLYER_REPOSITORY.claimQueued();
    for (const flyer of queued) {
      try {
        await FLYER_SERVICE.generateQueuedFlyer(flyer);
      } catch (error) {
        const message = errorMessage(error);
        console.error("Flyer generation failed", {
          flyerId: flyer.id,
          error: message,
        });
        await FLYER_REPOSITORY.markFailed(flyer.id, message);
      }
    }
  },

  generateQueuedFlyer: async (flyer: FlyerRecord): Promise<void> => {
    // Coupons only on flyers where the owner chose an offer (never automatic ones).
    const hasCoupon = Boolean(flyer.couponOfferType);
    const { autoPublish } = await FLYER_REPOSITORY.getSettings(flyer.ownerClerkId);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const couponCode = hasCoupon ? generateCouponCode() : undefined;
      const generated = await FLYER_AI_CLIENT.generate({
        kind: flyer.kind,
        topic: flyer.topic,
        language: flyer.language,
        businessName: flyer.businessName,
        businessCategory: flyer.businessCategory,
        businessLocation: flyer.businessLocation,
        sourceImageUrl: flyer.sourceImageUrl,
        couponCode,
      });
      const { url: imageUrl, storageId: imageStorageId } =
        await FLYER_REPOSITORY.uploadImage(generated.image, "image/jpeg");
      const generatedAt = Date.now();
      // Auto-publish off: the flyer stays READY for the owner to publish or schedule.
      const scheduledAt = autoPublish
        ? new Date(
            generatedAt +
              FLYER_RULES.AUTO_PUBLISH_WINDOW_HOURS * 60 * 60 * 1000,
          ).toISOString()
        : undefined;
      try {
        await FLYER_REPOSITORY.markGenerated({
          id: flyer.id,
          title: generated.title,
          topic: generated.topic,
          imageUrl,
          imageStorageId,
          caption: generated.caption,
          hashtags: generated.hashtags,
          ...(couponCode
            ? {
                couponCodeHash: couponHash(couponCode),
                couponExpiresAt: new Date(
                  generatedAt +
                    FLYER_RULES.COUPON_VALIDITY_HOURS * 60 * 60 * 1000,
                ).toISOString(),
              }
            : {}),
          scheduledAt,
        });
        if (scheduledAt) {
          await FLYER_SERVICE.scheduleGeneratedFlyer(
            flyer,
            imageUrl,
            generated.caption,
            generated.hashtags,
            scheduledAt,
          );
        }
        return;
      } catch (error) {
        if (!errorContains(error, "COUPON_CODE_COLLISION") || attempt === 2) {
          throw error;
        }
      }
    }
  },

  scheduleGeneratedFlyer: async (
    flyer: FlyerRecord,
    imageUrl: string,
    caption: string,
    hashtags: string[],
    scheduledAt: string,
  ): Promise<void> => {
    try {
      const accountIds = await requireBothSocialPlatforms(flyer.ownerClerkId);
      const post = await SOCIAL_SERVICE.schedulePost({
        clerkUserId: flyer.ownerClerkId,
        flyerId: flyer.id,
        imageUrl,
        caption: composeSocialCaption(caption, hashtags),
        accountIds,
        scheduledAt,
      });
      await FLYER_REPOSITORY.markScheduled({
        id: flyer.id,
        ownerClerkId: flyer.ownerClerkId,
        scheduledAt,
        socialPostId: post.id,
      });
    } catch (error) {
      const message = errorMessage(error);
      await FLYER_REPOSITORY.setPublicationError(
        flyer.id,
        flyer.ownerClerkId,
        message,
      );
      console.error("Flyer automatic scheduling failed", {
        flyerId: flyer.id,
        error: message,
      });
    }
  },

  scheduleCustom: async (
    ownerClerkId: string,
    flyerId: string,
    scheduledAt: string,
  ) => {
    const flyer = await FLYER_REPOSITORY.getById(flyerId, ownerClerkId);
    if (!flyer) {
      throw new AppError("FLYER_NOT_FOUND", "Flyer not found.", 404);
    }
    if (
      (flyer.status !== "READY" && flyer.status !== "SCHEDULED") ||
      !flyer.imageUrl
    ) {
      throw new AppError("FLYER_NOT_READY", "This flyer is not ready to schedule.", 409);
    }
    if (flyer.status === "SCHEDULED") {
      if (!flyer.socialPostId) {
        throw new AppError(
          "FLYER_NOT_RESCHEDULABLE",
          "This flyer no longer has a pending scheduled post.",
          409,
        );
      }
      try {
        return await FLYER_REPOSITORY.rescheduleScheduled({
          id: flyer.id,
          ownerClerkId,
          scheduledAt,
        });
      } catch (error) {
        if (errorContains(error, "FLYER_NOT_RESCHEDULABLE")) {
          throw new AppError(
            "FLYER_NOT_RESCHEDULABLE",
            "This flyer can no longer be rescheduled because publishing has started.",
            409,
          );
        }
        if (errorContains(error, "FLYER_SCHEDULE_TIME_INVALID")) {
          throw new AppError(
            "FLYER_SCHEDULE_TIME_INVALID",
            "Choose a future date and time.",
            400,
          );
        }
        throw error;
      }
    }
    const accountIds = await requireBothSocialPlatforms(ownerClerkId);
    const post = await SOCIAL_SERVICE.schedulePost({
      clerkUserId: ownerClerkId,
      flyerId: flyer.id,
      imageUrl: flyer.imageUrl,
      caption: flyerCaption(flyer),
      accountIds,
      scheduledAt,
    });
    await FLYER_REPOSITORY.markScheduled({
      id: flyer.id,
      ownerClerkId,
      scheduledAt,
      socialPostId: post.id,
    });
    return post;
  },

  updateCaption: async (
    ownerClerkId: string,
    flyerId: string,
    input: { caption: string; hashtags: string[] },
  ): Promise<FlyerRecord> => {
    const flyer = await FLYER_REPOSITORY.getById(flyerId, ownerClerkId);
    if (!flyer) {
      throw new AppError("FLYER_NOT_FOUND", "Flyer not found.", 404);
    }
    if (flyer.status !== "READY" && flyer.status !== "SCHEDULED") {
      throw new AppError(
        "FLYER_CAPTION_LOCKED",
        "The caption can only be edited before the flyer is published.",
        409,
      );
    }
    const hashtags = [...new Set(input.hashtags)];
    const postCaption = composeSocialCaption(input.caption, hashtags);
    if (postCaption.length > SOCIAL_CAPTION_MAX_LENGTH) {
      throw new AppError(
        "CAPTION_TOO_LONG",
        `Caption and hashtags together must be at most ${SOCIAL_CAPTION_MAX_LENGTH} characters.`,
        400,
      );
    }
    try {
      await FLYER_REPOSITORY.updateCaption({
        id: flyer.id,
        ownerClerkId,
        caption: input.caption,
        hashtags,
        postCaption,
      });
    } catch (error) {
      if (errorContains(error, "FLYER_CAPTION_LOCKED")) {
        throw new AppError(
          "FLYER_CAPTION_LOCKED",
          "This flyer is already being published, so its caption can no longer change.",
          409,
        );
      }
      if (errorContains(error, "FLYER_NOT_FOUND")) {
        throw new AppError("FLYER_NOT_FOUND", "Flyer not found.", 404);
      }
      throw error;
    }
    return { ...flyer, caption: input.caption, hashtags };
  },

  /** Owner chooses whether customers see this flyer in the Eddy feed. */
  setEddyFeedSharing: async (
    ownerClerkId: string,
    flyerId: string,
    shared: boolean,
  ): Promise<FlyerRecord> => {
    const flyer = await FLYER_REPOSITORY.getById(flyerId, ownerClerkId);
    if (!flyer) {
      throw new AppError("FLYER_NOT_FOUND", "Flyer not found.", 404);
    }
    const generated =
      flyer.status === "READY" ||
      flyer.status === "SCHEDULED" ||
      flyer.status === "PUBLISHED";
    if (!generated || !flyer.imageUrl) {
      throw new AppError(
        "FLYER_NOT_READY",
        "Only a generated flyer can be shared to the Eddy feed.",
        409,
      );
    }
    try {
      await FLYER_REPOSITORY.setEddyFeedSharing({
        id: flyer.id,
        ownerClerkId,
        shared,
      });
    } catch (error) {
      if (errorContains(error, "FLYER_NOT_FOUND")) {
        throw new AppError("FLYER_NOT_FOUND", "Flyer not found.", 404);
      }
      if (errorContains(error, "FLYER_NOT_READY")) {
        throw new AppError(
          "FLYER_NOT_READY",
          "Only a generated flyer can be shared to the Eddy feed.",
          409,
        );
      }
      throw error;
    }
    return { ...flyer, sharedToEddyFeed: shared };
  },

  /**
   * Owner deletes a flyer: hidden at once, purged from the database 48 hours
   * later. Posts already on Facebook/Instagram are not removed there.
   */
  deleteFlyer: async (ownerClerkId: string, flyerId: string): Promise<void> => {
    const flyer = await FLYER_REPOSITORY.getById(flyerId, ownerClerkId);
    if (!flyer) {
      throw new AppError("FLYER_NOT_FOUND", "Flyer not found.", 404);
    }
    try {
      await FLYER_REPOSITORY.delete(flyer.id, ownerClerkId);
    } catch (error) {
      if (errorContains(error, "FLYER_NOT_FOUND")) {
        throw new AppError("FLYER_NOT_FOUND", "Flyer not found.", 404);
      }
      if (errorContains(error, "FLYER_GENERATING")) {
        throw new AppError(
          "FLYER_GENERATING",
          "This flyer is still being generated. Delete it once it is ready.",
          409,
        );
      }
      if (errorContains(error, "FLYER_COUPON_IN_USE")) {
        throw new AppError(
          "FLYER_COUPON_IN_USE",
          "A customer has claimed this flyer's coupon. You can delete it once the coupon is used or has expired.",
          409,
        );
      }
      if (errorContains(error, "FLYER_PUBLISHING")) {
        throw new AppError(
          "FLYER_PUBLISHING",
          "This flyer is being posted right now. Try again in a minute.",
          409,
        );
      }
      throw error;
    }
  },

  /** Background job: permanently removes flyers deleted 48+ hours ago. */
  purgeDeletedFlyers: (): Promise<number> => FLYER_REPOSITORY.purgeDeleted(),

  publishCustomNow: async (ownerClerkId: string, flyerId: string) => {
    const flyer = await FLYER_REPOSITORY.getById(flyerId, ownerClerkId);
    if (!flyer) {
      throw new AppError("FLYER_NOT_FOUND", "Flyer not found.", 404);
    }
    if (
      flyer.kind !== "CUSTOM" ||
      (flyer.status !== "READY" && flyer.status !== "SCHEDULED") ||
      !flyer.imageUrl
    ) {
      throw new AppError("FLYER_NOT_READY", "This custom flyer is not ready to publish.", 409);
    }
    const accountIds = await requireBothSocialPlatforms(ownerClerkId);
    if (flyer.status === "SCHEDULED") {
      try {
        await FLYER_REPOSITORY.cancelScheduled(flyer.id, ownerClerkId);
      } catch (error) {
        if (errorContains(error, "FLYER_NOT_CANCELLABLE")) {
          throw new AppError(
            "FLYER_NOT_CANCELLABLE",
            "This flyer can no longer be posted now because its scheduled publishing has started.",
            409,
          );
        }
        throw error;
      }
    }
    return SOCIAL_SERVICE.createAndPublishNow({
      clerkUserId: ownerClerkId,
      flyerId: flyer.id,
      imageUrl: flyer.imageUrl,
      caption: flyerCaption(flyer),
      accountIds,
    });
  },
};
