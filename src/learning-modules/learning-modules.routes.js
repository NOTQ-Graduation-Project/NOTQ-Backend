import { Router } from 'express';

import * as authMiddleware from '../middleware/auth.js';

import {
    validateChildParams,
    validateModuleParams,
    validateLevelParams,
} from './learning-modules.validation.js';

import {
    getLearningModules,
    getLearningModule,
    getLearningLevels,
    getLearningActivities,
} from './learning-modules.controller.js';

const router = Router({ mergeParams: true });

// Support either a named or default export from authenticate.js.
const authenticate =
    authMiddleware.authenticate ?? authMiddleware.default;

if (typeof authenticate !== 'function') {
    throw new Error(
        'Authentication middleware export was not found.',
    );
}

// List published modules for a child.
router.get(
    '/',
    authenticate,
    validateChildParams,
    getLearningModules,
);

// Get one module.
router.get(
    '/:moduleId',
    authenticate,
    validateModuleParams,
    getLearningModule,
);

// List levels inside a module.
router.get(
    '/:moduleId/levels',
    authenticate,
    validateModuleParams,
    getLearningLevels,
);

// List activities inside a specific level.
router.get(
    '/:moduleId/levels/:levelId/activities',
    authenticate,
    validateLevelParams,
    getLearningActivities,
);

export default router;