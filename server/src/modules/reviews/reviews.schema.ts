import { z } from "zod";

export const REVIEW_COMMENT_MAX_LENGTH = 500;

export const createReviewBodySchema = z.object({
  scanId: z.string().trim().min(1).max(64),
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(REVIEW_COMMENT_MAX_LENGTH)
    .optional()
    .transform((value) => (value ? value : undefined)),
});

export const scanIdParamsSchema = z.object({
  scanId: z.string().trim().min(1).max(64),
});

export type CreateReviewBody = z.infer<typeof createReviewBodySchema>;
