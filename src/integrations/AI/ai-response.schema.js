import { z } from 'zod';

const successResponseSchema = z.object({
  status: z.literal('success'),
  count_attempt: z.literal(true),
  overall_score: z.number().finite().min(0).max(100),
  is_passed: z.boolean().optional(),
  sequence_match_ratio: z.number().finite().optional(),
  predicted_phonemes: z.array(z.string()).optional(),
  expected_phonemes: z.array(z.string()).optional(),
  // Keep this flexible until the AI team confirms the exact breakdown shape.
  phoneme_breakdown: z.unknown().optional(),
}).passthrough();

const unclearAudioResponseSchema = z.object({
  status: z.literal('unclear_audio'),
  count_attempt: z.literal(false),
  reason: z.string().optional(),
  message: z.string().optional(),
}).passthrough();

const errorResponseSchema = z.object({
  status: z.literal('error'),
  error_code: z.union([z.string(), z.number()]).optional(),
  message: z.string().optional(),
}).passthrough();

export const aiResponseSchema = z.discriminatedUnion('status', [
  successResponseSchema,
  unclearAudioResponseSchema,
  errorResponseSchema,
]);

export function parseAiResponse(payload) {
  return aiResponseSchema.parse(payload);
}
