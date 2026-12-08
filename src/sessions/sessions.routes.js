import { Router } from 'express';

import { authenticate } from '../middleware/auth.js';

import {
    validateChildParams,
    validateSessionParams,
} from './sessions.validation.js';

import * as controller from './sessions.controller.js';

const router = Router({ mergeParams: true });

router.use(authenticate, validateChildParams);

// Keep /active before /:sessionId.
router.get('/active', controller.getActiveSession);

router.post('/', controller.startSession);

router.get('/', controller.getSessions);

router.patch(
    '/:sessionId/complete',
    validateSessionParams,
    controller.completeSession,
);

router.patch(
    '/:sessionId/abandon',
    validateSessionParams,
    controller.abandonSession,
);

router.get(
    '/:sessionId',
    validateSessionParams,
    controller.getSession,
);

export default router;