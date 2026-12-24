import { z } from 'zod';

const paramsSchema = z.object({
  childId: z.string().uuid(),
  sessionId: z.string().uuid(),
});

const requestSchema = z.object({
  params: paramsSchema,
  body: z.object({
    activityId: z.string().uuid(),
    wordId: z.string().uuid(),
  }),
});

export function validatePronunciationParams(req, res, next) {
  const result = paramsSchema.safeParse(req.params);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      errorCode: 'VALIDATION_ERROR',
      message: 'Invalid childId or sessionId.',
      details: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  return next();
}

export function validatePronunciationRequest(req, res, next) {
  const result = requestSchema.safeParse({
    params: req.params,
    body: req.body,
  });

  if (!result.success) {
    return res.status(400).json({
      success: false,
      errorCode: 'VALIDATION_ERROR',
      message: 'Invalid childId, sessionId, activityId, or wordId.',
      details: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      errorCode: 'AUDIO_REQUIRED',
      message: 'The audio file is required.',
    });
  }

  if (!req.file.buffer || req.file.buffer.length === 0 || req.file.size === 0) {
    return res.status(400).json({
      success: false,
      errorCode: 'AUDIO_EMPTY',
      message: 'The audio file cannot be empty.',
    });
  }

  req.validated = {
    childId: result.data.params.childId,
    sessionId: result.data.params.sessionId,
    activityId: result.data.body.activityId,
    wordId: result.data.body.wordId,
  };

  return next();
}
