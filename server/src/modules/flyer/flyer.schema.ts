import { z } from "zod";

const languageSchema = z.enum(["HINDI", "ENGLISH", "HINGLISH"]);
const publicHttpsUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith("https://"), {
    message: "Image URL must be public HTTPS so xAI and Meta can access it.",
  });

export const automaticFlyerBodySchema = z.object({
  businessName: z.string().trim().min(1).max(120),
  businessCategory: z.string().trim().min(1).max(100),
  businessLocation: z.string().trim().min(1).max(180),
  language: languageSchema,
});

export const customFlyerBodySchema = z.object({
  businessName: z.string().trim().min(1).max(120),
  businessCategory: z.string().trim().min(1).max(100),
  businessLocation: z.string().trim().min(1).max(180),
  topic: z.string().trim().min(2).max(160),
  language: languageSchema,
  imageUrl: publicHttpsUrl,
});

export const flyerIdParamsSchema = z.object({
  id: z.string().min(1),
});

/** Instagram allows 2,200 characters and 30 hashtags per caption. */
export const SOCIAL_CAPTION_MAX_LENGTH = 2200;
export const SOCIAL_MAX_HASHTAGS = 30;

const hashtagSchema = z
  .string()
  .trim()
  .transform((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
  .refine((tag) => /^#[\p{L}\p{M}\p{N}_]{1,100}$/u.test(tag), {
    message: "Hashtags can only contain letters, numbers and underscores.",
  });

export const updateCaptionBodySchema = z.object({
  caption: z
    .string()
    .trim()
    .min(1, "Caption cannot be empty.")
    .max(SOCIAL_CAPTION_MAX_LENGTH),
  hashtags: z.array(hashtagSchema).max(SOCIAL_MAX_HASHTAGS).default([]),
});

export const flyerSettingsBodySchema = z.object({
  autoPublish: z.boolean(),
});

export const scheduleFlyerBodySchema = z.object({
  scheduledAt: z.string().datetime().refine(
    (value) => Date.parse(value) > Date.now(),
    { message: "Choose a future date and time." },
  ),
});
