import { Router } from 'express';
// Assumption: your auth middleware exports a named `authenticate` function.
// Change this import/name to the exact middleware already used in your project.
import { authenticate } from '../middlewares/auth.middleware.js';
import { postPronunciationAttempt } from './pronunciation-attempts.controller.js';
import { validatePronunciationRequest } from './pronunciation-attempts.validation.js';
import { uploadAudio } from './pronunciation-attempts.upload.js';

const router = Router();

router.post(
  '/children/:childId/sessions/:sessionId/pronunciation-attempts',
  authenticate,
  uploadAudio,
  validatePronunciationRequest,
  postPronunciationAttempt,
);

export default router;
