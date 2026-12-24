import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateChildId } from './progress.validation.js';
import { getChildProgress } from './progress.controller.js';

const progressRouter = Router({ mergeParams: true });

progressRouter.get('/', authenticate, validateChildId, getChildProgress);

export default progressRouter;
