import { afterEach, describe, expect, it, vi } from "vitest";
import { FLYER_AI_CLIENT } from "../integrations/ai/flyer-ai.client";
import type { FlyerGenerationInput } from "../integrations/ai/flyer-ai.types";
import { GEMINI_FLYER_CLIENT } from "../integrations/gemini/gemini.flyer";
import { XAI_FLYER_CLIENT } from "../integrations/xai/xai.flyer";
import { AppError } from "../utils/errors";

const input: FlyerGenerationInput = {
  kind: "AUTOMATIC",
  topic: "Trending now",
  language: "ENGLISH",
  businessName: "Shop",
  businessCategory: "Cafe",
  businessLocation: "Lucknow",
  sourceImageUrl: "https://storage.test/source.jpg",
};

const flyer = (title: string) => ({
  topic: "Trend",
  title,
  caption: "Caption",
  hashtags: [],
  image: Buffer.from("image"),
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AI flyer provider selection", () => {
  it("uses Gemini first when it is configured", async () => {
    vi.spyOn(GEMINI_FLYER_CLIENT, "isConfigured").mockReturnValue(true);
    vi.spyOn(XAI_FLYER_CLIENT, "isConfigured").mockReturnValue(true);
    vi.spyOn(GEMINI_FLYER_CLIENT, "generate").mockResolvedValue(flyer("gemini"));
    const xai = vi.spyOn(XAI_FLYER_CLIENT, "generate").mockResolvedValue(flyer("xai"));

    await expect(FLYER_AI_CLIENT.generate(input)).resolves.toMatchObject({ title: "gemini" });
    expect(xai).not.toHaveBeenCalled();
  });

  it("falls back to xAI when Gemini fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(GEMINI_FLYER_CLIENT, "isConfigured").mockReturnValue(true);
    vi.spyOn(XAI_FLYER_CLIENT, "isConfigured").mockReturnValue(true);
    vi.spyOn(GEMINI_FLYER_CLIENT, "generate").mockRejectedValue(
      new AppError("GEMINI_API_ERROR", "Gemini returned HTTP 500", 502),
    );
    vi.spyOn(XAI_FLYER_CLIENT, "generate").mockResolvedValue(flyer("xai"));

    await expect(FLYER_AI_CLIENT.generate(input)).resolves.toMatchObject({ title: "xai" });
  });

  it("uses xAI alone when Gemini is not configured", async () => {
    vi.spyOn(GEMINI_FLYER_CLIENT, "isConfigured").mockReturnValue(false);
    vi.spyOn(XAI_FLYER_CLIENT, "isConfigured").mockReturnValue(true);
    const gemini = vi.spyOn(GEMINI_FLYER_CLIENT, "generate");
    vi.spyOn(XAI_FLYER_CLIENT, "generate").mockResolvedValue(flyer("xai"));

    await expect(FLYER_AI_CLIENT.generate(input)).resolves.toMatchObject({ title: "xai" });
    expect(gemini).not.toHaveBeenCalled();
  });

  it("surfaces the last provider error when every provider fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(GEMINI_FLYER_CLIENT, "isConfigured").mockReturnValue(true);
    vi.spyOn(XAI_FLYER_CLIENT, "isConfigured").mockReturnValue(true);
    vi.spyOn(GEMINI_FLYER_CLIENT, "generate").mockRejectedValue(new Error("gemini down"));
    vi.spyOn(XAI_FLYER_CLIENT, "generate").mockRejectedValue(
      new AppError("XAI_API_ERROR", "xAI down", 502),
    );

    await expect(FLYER_AI_CLIENT.generate(input)).rejects.toMatchObject({
      code: "XAI_API_ERROR",
    });
  });

  it("reports not configured when no provider key is set", async () => {
    vi.spyOn(GEMINI_FLYER_CLIENT, "isConfigured").mockReturnValue(false);
    vi.spyOn(XAI_FLYER_CLIENT, "isConfigured").mockReturnValue(false);

    expect(FLYER_AI_CLIENT.isConfigured()).toBe(false);
    await expect(FLYER_AI_CLIENT.generate(input)).rejects.toMatchObject({
      code: "AI_NOT_CONFIGURED",
      statusCode: 503,
    });
  });
});
