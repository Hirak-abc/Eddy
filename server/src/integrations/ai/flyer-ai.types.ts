import type { FlyerKind, FlyerLanguage } from "../../modules/flyer/flyer.types";

export interface FlyerGenerationInput {
  kind: FlyerKind;
  topic: string;
  language: FlyerLanguage;
  businessName: string;
  businessCategory: string;
  businessLocation: string;
  sourceImageUrl: string;
  /** Present only when the owner chose a coupon for this flyer. */
  couponCode?: string;
}

export interface GeneratedFlyerContent {
  topic: string;
  title: string;
  caption: string;
  hashtags: string[];
  image: Buffer;
}

/** Contract every AI flyer provider (Gemini, xAI, ...) implements. */
export interface FlyerAiProvider {
  isConfigured: () => boolean;
  generate: (input: FlyerGenerationInput) => Promise<GeneratedFlyerContent>;
}
