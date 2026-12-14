import { z } from 'zod';

export const createBusinessSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  address: z.string().trim().min(3).max(240),
});

const shopTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a 24-hour time such as 09:30.');

/** days: 0 = Sunday … 6 = Saturday. Closing before opening = open past midnight. */
export const openingHoursSchema = z
  .object({
    days: z
      .array(z.number().int().min(0).max(6))
      .min(1, 'Choose at least one day the shop is open.')
      .max(7)
      .transform((days) => [...new Set(days)].sort((a, b) => a - b)),
    openTime: shopTimeSchema,
    closeTime: shopTimeSchema,
  })
  .refine((hours) => hours.openTime !== hours.closeTime, {
    message: 'Opening and closing time cannot be the same.',
    path: ['closeTime'],
  });

export const createRedeemableOfferSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional(),
  coinsCost: z.number().int().min(50).max(100),
  settlementValuePaise: z.number().int().positive(),
});

export const businessIdSchema = z.object({
  businessId: z.string().min(1),
});
