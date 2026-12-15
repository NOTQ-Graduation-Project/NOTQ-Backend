export class PronunciationError extends Error {
  constructor(message, { statusCode = 400, code = 'PRONUNCIATION_ERROR' } = {}) {
    super(message);
    this.name = 'PronunciationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getPassThreshold() {
  const rawValue = process.env.PRONUNCIATION_PASS_THRESHOLD ?? '65';
  const threshold = Number(rawValue);

  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
    throw new PronunciationError(
      'PRONUNCIATION_PASS_THRESHOLD must be a number between 0 and 100.',
      { statusCode: 500, code: 'INVALID_PRONUNCIATION_CONFIG' },
    );
  }

  return threshold;
}

export function getOutcome(aiResult, passThreshold) {
  // Prefer the model's explicit decision when it is present.
  // If the model omits is_passed, use the backend-configured threshold.
  const isPassed = typeof aiResult.is_passed === 'boolean'
    ? aiResult.is_passed
    : aiResult.overall_score >= passThreshold;

  return isPassed ? 'CORRECT' : 'INCORRECT';
}

export function buildEvaluationDetails(aiResult) {
  return {
    sequence_match_ratio: aiResult.sequence_match_ratio ?? null,
    predicted_phonemes: aiResult.predicted_phonemes ?? [],
    expected_phonemes: aiResult.expected_phonemes ?? [],
    phoneme_breakdown: aiResult.phoneme_breakdown ?? null,
  };
}
