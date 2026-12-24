export class PronunciationError extends Error {
  constructor(message, { statusCode = 400, code = 'PRONUNCIATION_ERROR' } = {}) {
    super(message);
    this.name = 'PronunciationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getPassThreshold() {
  const envValue = process.env.PRONUNCIATION_PASS_THRESHOLD;
  const rawValue =
    envValue === undefined || envValue === null || String(envValue).trim() === ''
      ? '65'
      : String(envValue).trim();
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
  const isPassed = aiResult.overall_score >= passThreshold;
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
