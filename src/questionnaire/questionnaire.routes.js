import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  completeQuestionnaire,
  getQuestionnaire,
  saveQuestionnaire,
  skipQuestionnaire,
} from './questionnaire.controller.js';

const questionnaireRouter = Router({ mergeParams: true });

questionnaireRouter.use(authenticate);
questionnaireRouter.post('/', saveQuestionnaire);
questionnaireRouter.get('/', getQuestionnaire);
questionnaireRouter.post('/complete', completeQuestionnaire);
questionnaireRouter.post('/skip', skipQuestionnaire);

export default questionnaireRouter;
