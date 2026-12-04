import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateChildId } from '../learning-paths/learning-paths.validation.js';
import { getChildPlanets } from './planets.controller.js';

const planetsRouter = Router({ mergeParams: true });

planetsRouter.get('/', authenticate, validateChildId, getChildPlanets);

export default planetsRouter;
