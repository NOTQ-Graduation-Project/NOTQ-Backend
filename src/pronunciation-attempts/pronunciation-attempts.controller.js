import { createPronunciationAttempt } from './pronunciation-attempts.service.js';
import { PronunciationError } from './pronunciation-attempts.domain.js';

export async function postPronunciationAttempt(req, res, next) {
  try {
    // This assumes the auth middleware sets req.user.sub to the authenticated
    // parent's ID, as in the existing NOTQ authentication flow.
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
      return res.status(result.httpStatus ?? 502).json({
        success: false,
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
      // Progress is intentionally not calculated in PR 1. The Progress PR
      // will replace null with the actual progress result.
      progress: null,
    });
  } catch (error) {
    if (error instanceof PronunciationError) {
      return res.status(error.statusCode).json({
        success: false,
        errorCode: error.code,
        message: error.message,
      });
    }

    return next(error);
  }
}
