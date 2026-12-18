// Internal AI flyer service: the only entry point the flyer module uses.
// Gemini is the primary provider; xAI is the fallback when Gemini is not
// configured or a Gemini generation fails.
import { AppError } from "../../utils/errors";
import { GEMINI_FLYER_CLIENT } from "../gemini/gemini.flyer";
import { XAI_FLYER_CLIENT } from "../xai/xai.flyer";
import type {
  FlyerAiProvider,
  FlyerGenerationInput,
  GeneratedFlyerContent,
} from "./flyer-ai.types";

const PROVIDERS: ReadonlyArray<{ name: string; client: FlyerAiProvider }> = [
  { name: "gemini", client: GEMINI_FLYER_CLIENT },
  { name: "xai", client: XAI_FLYER_CLIENT },
];

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const FLYER_AI_CLIENT: FlyerAiProvider = {
  isConfigured: (): boolean => PROVIDERS.some(({ client }) => client.isConfigured()),

  generate: async (input: FlyerGenerationInput): Promise<GeneratedFlyerContent> => {
    const available = PROVIDERS.filter(({ client }) => client.isConfigured());
    if (available.length === 0) {
      throw new AppError(
        "AI_NOT_CONFIGURED",
        "Flyer generation is unavailable until GEMINI_API_KEY or XAI_API_KEY is configured on the server.",
        503,
      );
    }
    let lastError: unknown;
    for (const [index, { name, client }] of available.entries()) {
      try {
        return await client.generate(input);
      } catch (error) {
        lastError = error;
        const next = available[index + 1];
        if (next) {
          console.warn(`Flyer generation with ${name} failed; falling back to ${next.name}`, {
            error: errorMessage(error),
          });
        }
      }
    }
    throw lastError;
  },
};
