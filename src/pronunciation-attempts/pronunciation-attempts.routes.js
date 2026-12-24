import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { postPronunciationAttempt } from './pronunciation-attempts.controller.js';
import {
  validatePronunciationParams,
  validatePronunciationRequest,
} from './pronunciation-attempts.validation.js';
import { uploadAudio } from './pronunciation-attempts.upload.js';

const router = Router({ mergeParams: true });

router.post(
  '/',
  authenticate,
  validatePronunciationParams,
  uploadAudio,
  validatePronunciationRequest,
  postPronunciationAttempt,
);

export default router;
