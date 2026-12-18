// Google Gemini integration: trend research + flyer copy (Gemini with Google
// Search grounding) and the finished poster image (Gemini image model).
import sharp from "sharp";
import { z } from "zod";
import { config } from "../../config/env";
import { AppError } from "../../utils/errors";
import { finalizeFlyerImage } from "../ai/coupon-overlay";
import type {
  FlyerAiProvider,
  FlyerGenerationInput,
  GeneratedFlyerContent,
} from "../ai/flyer-ai.types";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const TEXT_TIMEOUT_MS = 90_000;
const IMAGE_TIMEOUT_MS = 180_000;
const MAX_SOURCE_IMAGE_BYTES = 20 * 1024 * 1024;
/** Instagram's preferred portrait feed ratio. */
const FLYER_ASPECT_RATIO = "4:5";

const textModel = (): string => config.GEMINI_TEXT_MODEL;
const imageModel = (): string => config.GEMINI_IMAGE_MODEL;

const briefSchema = z.object({
  topic: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(100),
  caption: z.string().trim().min(1).max(1800),
  hashtags: z.array(z.string().regex(/^#[\p{L}\p{N}_]+$/u)).max(12),
  headline: z.string().trim().min(1).max(60),
  tagline: z.string().trim().min(1).max(90),
  callToAction: z.string().trim().min(1).max(40),
  trendHook: z.string().trim().min(1).max(500),
  visualPrompt: z.string().trim().min(1).max(4000),
});

type FlyerBrief = z.infer<typeof briefSchema>;

const partSchema = z
  .object({
    text: z.string().optional(),
    thought: z.boolean().optional(),
    inlineData: z
      .object({ mimeType: z.string().optional(), data: z.string().min(1) })
      .optional(),
  })
  .passthrough();

const generateContentResponseSchema = z.object({
  candidates: z
    .array(
      z
        .object({
          content: z.object({ parts: z.array(partSchema).optional() }).optional(),
          finishReason: z.string().optional(),
        })
        .passthrough(),
    )
    .optional(),
});

type GeminiPart = z.infer<typeof partSchema>;

const requireApiKey = (): string => {
  if (!config.GEMINI_API_KEY) {
    throw new AppError(
      "GEMINI_NOT_CONFIGURED",
      "Gemini flyer generation is unavailable until GEMINI_API_KEY is configured on the server.",
      503,
    );
  }
  return config.GEMINI_API_KEY;
};

const invalidResponse = (message: string): AppError =>
  new AppError("GEMINI_INVALID_RESPONSE", message, 502);

const generateContent = async (
  model: string,
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<GeminiPart[]> => {
  const apiKey = requireApiKey();
  let response: Response;
  try {
    response = await fetch(
      `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
  } catch {
    throw new AppError("GEMINI_API_ERROR", "Gemini did not respond while generating the flyer.", 502);
  }
  if (!response.ok) {
    throw new AppError(
      "GEMINI_API_ERROR",
      `Gemini returned HTTP ${response.status} while generating the flyer.`,
      502,
    );
  }
  const parsed = generateContentResponseSchema.safeParse(await response.json());
  if (!parsed.success) throw invalidResponse("Gemini returned an invalid response.");
  const candidate = parsed.data.candidates?.[0];
  const parts = candidate?.content?.parts ?? [];
  if (parts.length === 0) {
    throw invalidResponse(
      `Gemini returned no content${candidate?.finishReason ? ` (${candidate.finishReason})` : ""}.`,
    );
  }
  return parts;
};

const languageInstructions = {
  HINDI: {
    caption: "Hindi written in Devanagari",
    poster: "Hindi in Devanagari script",
  },
  ENGLISH: { caption: "English", poster: "English" },
  HINGLISH: {
    caption: "natural Hinglish mixing Hindi and English",
    poster: "Hinglish written in Roman (Latin) script",
  },
} as const;

/** Pulls the JSON object out of model text that may carry fences or chatter. */
const extractJson = (text: string): unknown => {
  const stripped = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    return JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf("{");
    const end = stripped.lastIndexOf("}");
    if (start === -1 || end <= start) throw invalidResponse("Gemini returned malformed flyer copy.");
    try {
      return JSON.parse(stripped.slice(start, end + 1));
    } catch {
      throw invalidResponse("Gemini returned malformed flyer copy.");
    }
  }
};

const parseBrief = (text: string): FlyerBrief => {
  const result = briefSchema.safeParse(extractJson(text));
  if (!result.success) {
    const invalidFields = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
    throw invalidResponse(
      `Gemini flyer copy did not match the required format${
        invalidFields.length ? ` (invalid fields: ${invalidFields.join(", ")})` : ""
      }.`,
    );
  }
  return result.data;
};

const briefPrompt = (input: FlyerGenerationInput): string => {
  const trendTask =
    input.kind === "AUTOMATIC"
      ? `Use Google Search to find ONE trend, meme format, festival, cricket/film moment or viral social-media conversation that is genuinely trending in India right now (this week) and that a ${input.businessCategory} business can ride naturally in an advertisement.`
      : `The owner wants a flyer about: "${input.topic}". Keep that as the flyer's subject. Use Google Search to find ONE trend, meme format, festival, cricket/film moment or viral social-media conversation that is genuinely trending in India right now and fits this subject. Do not replace the subject with an unrelated trend.`;
  const language = languageInstructions[input.language];
  return `You are the creative director of a top Indian advertising agency, briefing a poster for a local business.

${trendTask}
Only use trends you actually found in search results; do not invent trend facts.

Business: ${input.businessName}
Category: ${input.businessCategory}
Location: ${input.businessLocation}

Design an advertisement flyer that makes people stop scrolling: a clever, witty concept that connects the trend to what this business sells, so the trend sells the product (not a random trend pasted next to a product). The owner's real photo of their shop/product will be the hero image of the poster.

Rules: do not invent prices, discounts, percentages, dates, addresses, phone numbers or product claims. No copyrighted characters, meme templates, logos, celebrities or real people's likenesses: the visual must be original artwork inspired by the trend.

Return only one valid JSON object (no markdown, no surrounding text) with exactly these fields:
- topic (max 120 chars): the trend you used and why it is trending, in English.
- title (max 100 chars): internal flyer title, in English.
- caption (max 1800 chars): the Instagram/Facebook post caption in ${language.caption}, playful and on-trend, ending with a call to visit ${input.businessName}.
- hashtags (array of at most 12): mix of trend, category and ${input.businessLocation} local hashtags; each starts with # and uses only letters, numbers or underscores.
- headline (max 6 words, max 60 chars): the punchy trend-based headline printed on the poster, in ${language.poster}.
- tagline (max 12 words, max 90 chars): the supporting line printed on the poster, in ${language.poster}.
- callToAction (max 4 words, max 40 chars): button text printed on the poster, in ${language.poster}, e.g. "Visit us today".
- trendHook (max 500 chars): exactly how the trend is shown visually in the poster (props, setting, situation, colours, an original illustrated element) so the reference is instantly recognisable.
- visualPrompt (max 4000 chars): detailed art direction for the poster: layout and where the hero product photo sits, background and scene, colour palette (2-3 colours that suit both the product and the trend), lighting, typography style for the headline, and mood. Write it for an image model.`;
};

const generateBrief = async (input: FlyerGenerationInput): Promise<FlyerBrief> => {
  const parts = await generateContent(
    textModel(),
    {
      contents: [{ role: "user", parts: [{ text: briefPrompt(input) }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.9, maxOutputTokens: 8192 },
    },
    TEXT_TIMEOUT_MS,
  );
  const text = parts
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("\n")
    .trim();
  if (!text) throw invalidResponse("Gemini returned no flyer copy.");
  return parseBrief(text);
};

/** Downloads the owner's photo and normalises it for the image model. */
const loadSourceImage = async (url: string): Promise<Buffer> => {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  } catch {
    throw new AppError("FLYER_SOURCE_IMAGE_UNAVAILABLE", "Could not download the business photo.", 502);
  }
  const contentType = response.headers.get("content-type")?.split(";")[0];
  if (!response.ok || !contentType?.startsWith("image/")) {
    throw new AppError("FLYER_SOURCE_IMAGE_UNAVAILABLE", "Could not download the business photo.", 502);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_SOURCE_IMAGE_BYTES) {
    throw new AppError("FLYER_SOURCE_IMAGE_UNAVAILABLE", "The business photo has an invalid size.", 502);
  }
  return sharp(bytes)
    .rotate()
    .resize({ width: 1536, height: 1536, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toBuffer();
};

/** Quotes are delimiters in the image prompt, so keep them out of printed text. */
const printable = (value: string): string => value.replace(/["“”]/g, "'").trim();

export const buildPosterPrompt = (input: FlyerGenerationInput, brief: FlyerBrief): string => {
  const language = languageInstructions[input.language];
  const couponSpace = input.couponCode
    ? "\nKeep the bottom 20% of the canvas a calm, simple background with no text, faces or key subject matter: a coupon strip will be placed there afterwards."
    : "";
  return `Create a finished, professionally designed social-media advertisement flyer (portrait ${FLYER_ASPECT_RATIO}) for "${printable(input.businessName)}", a ${input.businessCategory} in ${input.businessLocation}, India. It must look like a polished paid ad campaign made by a top design agency, not like an edited photo with a filter.

HERO PRODUCT: The attached photo is the business's real shop/product. Make it the hero of the poster and keep it faithful and recognisable (same product, shape, colours and packaging; do not swap it for a generic stock item). You may cut it out, relight it, reframe it, and build a new scene, background, props, shadows and depth around it.

TREND CONCEPT: ${brief.trendHook}
Integrate the trend into the concept itself (scene, props, situation, colour story, original illustrated elements) so the reference is instantly recognisable, while the product stays the clear focal point. Original artwork only: no copyrighted characters, meme templates, celebrities or real people's likenesses.

ART DIRECTION: ${brief.visualPrompt}

TEXT ON THE POSTER: render exactly these texts, spelled exactly as given, in ${language.poster}, and no other words:
1. Headline, largest, bold display typography: "${printable(brief.headline)}"
2. Supporting line, smaller: "${printable(brief.tagline)}"
3. Business name as a clean brand lockup: "${printable(input.businessName)}"
4. Call-to-action button or badge: "${printable(brief.callToAction)}"
Typography must be crisp, high-contrast and readable on a phone, with clear hierarchy (headline, then hero product, then call to action), generous margins and nothing cut off at the edges.

STYLE: cohesive 2-3 colour palette, professional studio-quality lighting, sharp focus, rich detail, modern Indian advertising aesthetic, balanced composition with intentional negative space.

DO NOT include prices, discounts, percentages, phone numbers, addresses, dates, URLs, QR codes, watermarks, invented logos or any extra text.${couponSpace}`;
};

const generatePoster = async (
  input: FlyerGenerationInput,
  brief: FlyerBrief,
): Promise<Buffer> => {
  const source = await loadSourceImage(input.sourceImageUrl);
  const model = imageModel();
  const imageConfig: Record<string, string> = { aspectRatio: FLYER_ASPECT_RATIO };
  // Higher resolutions are offered only by the Pro image models.
  if (model.includes("pro")) imageConfig.imageSize = "2K";
  const parts = await generateContent(
    model,
    {
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "image/jpeg", data: source.toString("base64") } },
            { text: buildPosterPrompt(input, brief) },
          ],
        },
      ],
      generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig },
    },
    IMAGE_TIMEOUT_MS,
  );
  // Thinking models may emit draft images first; the final one is last.
  const imagePart = [...parts].reverse().find((part) => part.inlineData && !part.thought);
  if (!imagePart?.inlineData) throw invalidResponse("Gemini returned no flyer image.");
  const bytes = Buffer.from(imagePart.inlineData.data, "base64");
  if (bytes.length === 0) throw invalidResponse("Gemini returned an empty flyer image.");
  return bytes;
};

export const GEMINI_FLYER_CLIENT: FlyerAiProvider = {
  isConfigured: (): boolean => Boolean(config.GEMINI_API_KEY),

  generate: async (input: FlyerGenerationInput): Promise<GeneratedFlyerContent> => {
    requireApiKey();
    const brief = await generateBrief(input);
    const poster = await generatePoster(input, brief);
    return {
      topic: brief.topic,
      title: brief.title,
      caption: brief.caption,
      hashtags: brief.hashtags,
      image: await finalizeFlyerImage(poster, input.couponCode),
    };
  },
};
