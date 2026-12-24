import { env } from '../config/env.js';
import { createPronunciationAttempt } from './pronunciation-attempts.service.js';
import { PronunciationError } from './pronunciation-attempts.domain.js';

function sendServerSafeError(res, { statusCode, errorCode, message }) {
  if (statusCode >= 500) {
    console.error(`[PRONUNCIATION_ERROR] ${errorCode}: ${message}`);
  }

  if (statusCode === 500 && !env.isDev) {
    return res.status(500).json({
      success: false,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'Internal Server Error',
    });
  }

  return res.status(statusCode).json({
    success: false,
    errorCode,
    message,
  });
}

export async function postPronunciationAttempt(req, res, next) {
  try {
    const parentId = req.user?.sub;

    if (!parentId) {
      return res.status(401).json({
        success: false,
        errorCode: 'UNAUTHENTICATED',
        message: 'Authentication is required.',
      });
    }

    const result = await createPronunciationAttempt({
      parentId,
      ...req.validated,
      audioFile: req.file,
    });

    if (result.status === 'unclear_audio') {
      return res.status(200).json({
        success: true,
        status: 'unclear_audio',
        reason: result.reason,
        message: result.message,
      });
    }

    if (result.status === 'error') {
      return sendServerSafeError(res, {
        statusCode: result.httpStatus ?? 502,
        errorCode: result.errorCode,
        message: result.message,
      });
    }

    return res.status(201).json({
      success: true,
      status: 'success',
      outcome: result.outcome,
      attemptId: result.attemptId,
      score: result.score,
      attemptNo: result.attemptNo,
      progress: result.progress,
    });
  } catch (error) {
    if (error instanceof PronunciationError) {
      return sendServerSafeError(res, {
        statusCode: error.statusCode,
        errorCode: error.code,
        message: error.message,
      });
    }

    return next(error);
  }
}
