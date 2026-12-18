import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../config/env", () => ({
  config: {
    GEMINI_API_KEY: "test-gemini-key",
    GEMINI_TEXT_MODEL: "gemini-text-test",
    GEMINI_IMAGE_MODEL: "gemini-pro-image-test",
  },
}));

import { config } from "../config/env";
import { GEMINI_FLYER_CLIENT } from "../integrations/gemini/gemini.flyer";
import type { FlyerGenerationInput } from "../integrations/ai/flyer-ai.types";

const brief = {
  topic: "Winter chai trend across India",
  title: "Chai weather campaign",
  caption: "Thand badh rahi hai, chai ka time ho gaya! Visit Local Cafe.",
  hashtags: ["#ChaiWeather", "#Lucknow"],
  headline: "Chai Weather Is Here",
  tagline: "Warm cups for cold Lucknow evenings",
  callToAction: "Visit us today",
  trendHook: "Foggy winter street with steam rising from cups, cosy shawls.",
  visualPrompt: "Hero cup centre frame on a misty street, warm amber palette.",
};

const input: FlyerGenerationInput = {
  kind: "CUSTOM",
  topic: "Winter chai offers",
  language: "HINGLISH",
  businessName: "Local Cafe",
  businessCategory: "Cafe",
  businessLocation: "Lucknow",
  sourceImageUrl: "https://images.example.test/shop.jpg",
  couponCode: "ABCD2345",
};

const jsonResponse = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const makeImage = (background: string) =>
  sharp({ create: { width: 320, height: 400, channels: 3, background } }).png().toBuffer();

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Gemini flyer generation integration", () => {
  it("researches the trend, then turns the owner's photo into a poster", async () => {
    const sourceImage = await makeImage("#f0a030");
    const poster = await makeImage("#203040");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          candidates: [
            {
              content: {
                parts: [
                  { text: "thinking", thought: true },
                  { text: `\`\`\`json\n${JSON.stringify(brief)}\n\`\`\`` },
                ],
              },
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        new Response(new Uint8Array(sourceImage), {
          status: 200,
          headers: { "Content-Type": "image/png" },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          candidates: [
            {
              content: {
                parts: [
                  { text: "Here is your flyer" },
                  { inlineData: { mimeType: "image/png", data: poster.toString("base64") } },
                ],
              },
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await GEMINI_FLYER_CLIENT.generate(input);

    expect(result).toMatchObject({
      topic: brief.topic,
      title: brief.title,
      caption: brief.caption,
      hashtags: brief.hashtags,
    });
    expect((await sharp(result.image).metadata()).format).toBe("jpeg");
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const [briefUrl, briefInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(briefUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-text-test:generateContent",
    );
    expect((briefInit.headers as Record<string, string>)["x-goog-api-key"]).toBe(
      "test-gemini-key",
    );
    const briefBody = JSON.parse(String(briefInit.body));
    expect(briefBody.tools).toEqual([{ google_search: {} }]);
    expect(briefBody.contents[0].parts[0].text).toContain('"Winter chai offers"');

    expect(fetchMock.mock.calls[1][0]).toBe(input.sourceImageUrl);

    const [imageUrl, imageInit] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(imageUrl).toContain("/models/gemini-pro-image-test:generateContent");
    const imageBody = JSON.parse(String(imageInit.body));
    expect(imageBody.generationConfig.imageConfig).toEqual({
      aspectRatio: "4:5",
      imageSize: "2K",
    });
    const [photoPart, promptPart] = imageBody.contents[0].parts;
    expect(photoPart.inlineData.mimeType).toBe("image/jpeg");
    expect(photoPart.inlineData.data.length).toBeGreaterThan(0);
    expect(promptPart.text).toContain(`"${brief.headline}"`);
    expect(promptPart.text).toContain(`"${brief.callToAction}"`);
    expect(promptPart.text).toContain(brief.trendHook);
    expect(promptPart.text).toContain("bottom 20%");
    // The coupon code is stamped by the server, never drawn by the model.
    expect(promptPart.text).not.toContain("ABCD2345");
  });

  it("fails with a clear error when Gemini returns no image", async () => {
    const sourceImage = await makeImage("#f0a030");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          jsonResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify(brief) }] } }] }),
        )
        .mockResolvedValueOnce(
          new Response(new Uint8Array(sourceImage), {
            status: 200,
            headers: { "Content-Type": "image/png" },
          }),
        )
        .mockResolvedValueOnce(
          jsonResponse({ candidates: [{ content: { parts: [{ text: "Sorry" }] } }] }),
        ),
    );

    await expect(GEMINI_FLYER_CLIENT.generate(input)).rejects.toMatchObject({
      code: "GEMINI_INVALID_RESPONSE",
      statusCode: 502,
    });
  });

  it("fails explicitly when the Gemini key is absent", async () => {
    const originalKey = config.GEMINI_API_KEY;
    config.GEMINI_API_KEY = undefined;
    try {
      expect(GEMINI_FLYER_CLIENT.isConfigured()).toBe(false);
      await expect(GEMINI_FLYER_CLIENT.generate(input)).rejects.toMatchObject({
        code: "GEMINI_NOT_CONFIGURED",
        statusCode: 503,
      });
    } finally {
      config.GEMINI_API_KEY = originalKey;
    }
  });
});
