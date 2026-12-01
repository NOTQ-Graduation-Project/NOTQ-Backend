import { z } from 'zod';

export const childAvatarValues = [
  '/assets/avatars/boy.png',
  '/assets/avatars/girl.png',
];

const childAvatarSchema = z.enum(childAvatarValues, {
  error: 'avatar must be one of the available child avatars',
});

export const createChildSchema = z.object({
  display_name: z
    .string({ required_error: 'display_name is required' })
    .min(1, 'display_name cannot be empty')
    .max(100, 'display_name must be at most 100 characters')
    .trim(),

  age: z.union([z.literal(3), z.literal(4), z.literal(5)]),

  screen_time_enabled: z.boolean().optional(),

  daily_limit_minutes: z
    .number()
    .int('daily_limit_minutes must be an integer')
    .min(1, 'daily_limit_minutes must be at least 1')
    .optional()
    .nullable(),

  speaks_arabic: z.boolean().optional(),

  avatar: childAvatarSchema.optional(),
});

export const updateChildSchema = createChildSchema.partial();
