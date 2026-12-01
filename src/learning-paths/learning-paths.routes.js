import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getActivities,
  getLearningPath,
  getLearningPaths,
  getLevels,
} from './learning-paths.controller.js';
import {
  validateChildId,
  validateLevelId,
  validatePathId,
} from './learning-paths.validation.js';

const learningPathsRouter = Router({ mergeParams: true });
const learningActivitiesRouter = Router({ mergeParams: true });

learningPathsRouter.get('/', authenticate, validateChildId, getLearningPaths);
learningPathsRouter.get('/:pathId', authenticate, validateChildId, validatePathId, getLearningPath);
learningPathsRouter.get('/:pathId/levels', authenticate, validateChildId, validatePathId, getLevels);

learningActivitiesRouter.get('/:levelId/activities', authenticate, validateChildId, validateLevelId, getActivities);

export { learningActivitiesRouter };
export default learningPathsRouter;
