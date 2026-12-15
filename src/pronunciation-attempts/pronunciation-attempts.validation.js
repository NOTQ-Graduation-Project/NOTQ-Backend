import { z } from 'zod';

const requestSchema = z.object({
  params: z.object({
    childId: z.string().uuid(),
    sessionId: z.string().uuid(),
  }),
  body: z.object({
    activityId: z.string().uuid(),
    wordId: z.string().uuid(),
  }),
});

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

  req.validated = {
    childId: result.data.params.childId,
    sessionId: result.data.params.sessionId,
    activityId: result.data.body.activityId,
    wordId: result.data.body.wordId,
  };

  return next();
}
