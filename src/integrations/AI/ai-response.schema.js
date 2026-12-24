import { z } from 'zod';

const successResponseSchema = z.object({
  status: z.literal('success'),
  count_attempt: z.literal(true),
  overall_score: z.number().finite().min(0).max(100),
  is_passed: z.boolean().nullish(),
  sequence_match_ratio: z.number().finite().nullish(),
  predicted_phonemes: z.array(z.string()).nullish(),
  expected_phonemes: z.array(z.string()).nullish(),
  // Keep this flexible until the AI team confirms the exact breakdown shape.
  phoneme_breakdown: z.unknown().nullish(),
}).passthrough();

const unclearAudioResponseSchema = z.object({
  status: z.literal('unclear_audio'),
  count_attempt: z.literal(false),
  reason: z.string().nullish(),
  message: z.string().nullish(),
}).passthrough();

const errorResponseSchema = z.object({
  status: z.literal('error'),
  error_code: z.union([z.string(), z.number()]).nullish(),
  message: z.string().nullish(),
}).passthrough();

export const aiResponseSchema = z.discriminatedUnion('status', [
  successResponseSchema,
  unclearAudioResponseSchema,
  errorResponseSchema,
]);

export function parseAiResponse(payload) {
  return aiResponseSchema.parse(payload);
}
