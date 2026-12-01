import { Router } from 'express';
import prisma from '../db/prisma.js';
import authRouter from '../auth/auth.routes.js';
import childrenRouter from '../children/children.routes.js';
import questionnaireRouter from '../questionnaire/questionnaire.routes.js';
import learningPathsRouter, {
  learningActivitiesRouter,
} from '../learning-paths/learning-paths.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, message: 'API is running' });
});

router.get('/health/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      message: 'API and database are ready',
    });
  } catch {
    res.status(503).json({
      success: false,
      message: 'Database is unavailable',
    });
  }
});

router.use('/auth', authRouter);
router.use('/children/:childId/learning-paths', learningPathsRouter);
router.use('/children/:childId/levels', learningActivitiesRouter);
router.use('/children', childrenRouter);
router.use('/children/:childId/questionnaire', questionnaireRouter);

export default router;
