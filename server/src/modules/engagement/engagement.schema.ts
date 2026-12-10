import { z } from "zod";

export const businessIdParamsSchema = z.object({
  businessId: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, "Invalid shop id."),
});

export const followBodySchema = z.object({
  source: z.enum(["QR", "LINK"]).default("LINK"),
});

export type FollowBody = z.infer<typeof followBodySchema>;
