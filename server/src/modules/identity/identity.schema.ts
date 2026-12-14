// identity validation schemas
import { z } from 'zod';

export const usernameSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,20}$/, 'Usernames use 3–20 lowercase letters, numbers, dots or underscores.'),
});
