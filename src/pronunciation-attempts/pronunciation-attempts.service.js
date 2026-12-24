import * as repository from './pronunciation-attempts.repository.js';
import { evaluateWithModel, AIServiceError } from '../integrations/AI/ai.client.js';
import {
  buildEvaluationDetails,
  getOutcome,
  getPassThreshold,
  PronunciationError,
} from './pronunciation-attempts.domain.js';

function isActivityPublished(activity) {
  if (!activity?.is_published) {
    return false;
  }

  if (activity.level) {
    return Boolean(activity.level.is_published && activity.level.learning_path?.is_published);
  }

  return true;
}

export async function createPronunciationAttempt({
  parentId,
  childId,
  sessionId,
  activityId,
  wordId,
  audioFile,
}) {
  if (!audioFile?.buffer) {
    throw new PronunciationError('The audio file is required.', {
      statusCode: 400,
      code: 'AUDIO_REQUIRED',
    });
  }

  if (audioFile.buffer.length === 0 || audioFile.size === 0) {
    throw new PronunciationError('The audio file cannot be empty.', {
      statusCode: 400,
      code: 'AUDIO_EMPTY',
    });
  }

  const child = await repository.findChildOwnedByParent({ childId, parentId });

  if (!child) {
    throw new PronunciationError('Child was not found for this parent.', {
      statusCode: 404,
      code: 'CHILD_NOT_FOUND',
    });
  }

  const session = await repository.findSessionForChild({ sessionId, childId });

  if (!session) {
    throw new PronunciationError('Learning session was not found for this child.', {
      statusCode: 404,
      code: 'SESSION_NOT_FOUND',
    });
  }

  if (session.status !== 'IN_PROGRESS') {
    throw new PronunciationError('The learning session is not active.', {
      statusCode: 409,
      code: 'SESSION_NOT_ACTIVE',
    });
  }

  const activity = await repository.findActivityForPronunciation(activityId);

  if (!isActivityPublished(activity)) {
    throw new PronunciationError('The activity or target word is invalid or unpublished.', {
      statusCode: 404,
      code: 'ACTIVITY_OR_WORD_NOT_FOUND',
    });
  }

  if (activity.activity_type !== 'WORD_PRONUNCIATION') {
    throw new PronunciationError('This activity is not a pronunciation activity.', {
      statusCode: 400,
      code: 'INVALID_ACTIVITY_TYPE',
    });
  }

  if (!activity.target_words) {
    throw new PronunciationError('The activity or target word is invalid or unpublished.', {
      statusCode: 404,
      code: 'ACTIVITY_OR_WORD_NOT_FOUND',
    });
  }

  if (activity.target_words.id !== wordId) {
    throw new PronunciationError('The target word does not belong to this activity.', {
      statusCode: 400,
      code: 'INVALID_TARGET_WORD',
    });
  }

  const lexiconKey = activity.target_words.lexicon_key?.trim();

  if (!lexiconKey) {
    throw new PronunciationError('The target word has no AI lexicon key configured.', {
      statusCode: 500,
      code: 'LEXICON_KEY_NOT_CONFIGURED',
    });
  }

  const passThreshold = getPassThreshold();
  let aiResult;

  try {
    aiResult = await evaluateWithModel({
      audioFile,
      lexiconKey,
    });
  } catch (error) {
    if (error instanceof AIServiceError) {
      return {
        status: 'error',
        errorCode: error.code,
        message: error.message,
        httpStatus: error.statusCode,
      };
    }

    throw error;
  }

  if (aiResult.status === 'unclear_audio') {
    return {
      status: 'unclear_audio',
      reason: aiResult.reason ?? 'UNCLASSIFIED_AUDIO',
      message: aiResult.message ?? 'The audio could not be evaluated. Please record it again.',
    };
  }

  if (aiResult.status === 'error') {
    return {
      status: 'error',
      errorCode: aiResult.error_code ?? 'AI_EVALUATION_FAILED',
      message: aiResult.message ?? 'The pronunciation service could not evaluate this audio.',
      httpStatus: 502,
    };
  }

  // The AI contract says only a successful evaluation with count_attempt=true
  // should be stored. Unclear audio and model errors must not create attempts.
  if (aiResult.count_attempt !== true) {
    return {
      status: 'error',
      errorCode: 'INVALID_AI_RESPONSE',
      message: 'The pronunciation service returned an invalid count_attempt value.',
      httpStatus: 502,
    };
  }

  const outcome = getOutcome(aiResult, passThreshold);

  const { attempt, progress } = await repository.createAttemptAndRecordProgress({
    childId,
    sessionId,
    planetId: activity.letter.planet_id,
    letterId: activity.letter_id,
    activityId: activity.id,
    wordId: activity.target_words.id,
    outcome,
    score: aiResult.overall_score,
    passThreshold,
    evaluationDetails: buildEvaluationDetails(aiResult),
  });

  return {
    status: 'success',
    outcome: attempt.outcome,
    attemptId: attempt.id,
    score: attempt.score,
    attemptNo: attempt.attempt_no,
    createdAt: attempt.created_at,
    progress,
  };
}
