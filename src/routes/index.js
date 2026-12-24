import { Router } from "express";
import prisma from "../db/prisma.js";
import authRouter from "../auth/auth.routes.js";
import childrenRouter from "../children/children.routes.js";
import questionnaireRouter from "../questionnaire/questionnaire.routes.js";
import learningPathsRouter, {
  learningActivitiesRouter,
} from "../learning-paths/learning-paths.routes.js";
import planetsRouter from "../planets/planets.routes.js";
import progressRouter from "../progress/progress.routes.js";
import sessionsRouter from '../sessions/sessions.routes.js';
import pronunciationAttemptsRoutes from '../pronunciation-attempts/pronunciation-attempts.routes.js';

const router = Router({ mergeParams: true });

// Health check
router.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "API is running",
  });
});

// Database readiness check
router.get("/health/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      message: "Database is ready",
    });
  } catch {
    res.status(503).json({
      success: false,
      message: "Database is unavailable",
    });
  }
});
router.use(
    '/children/:childId/sessions/:sessionId/pronunciation-attempts',
    pronunciationAttemptsRoutes
);

router.use("/auth", authRouter);
router.use("/children/:childId/learning-paths", learningPathsRouter);
router.use("/children/:childId/levels", learningActivitiesRouter);
router.use("/children/:childId/planets", planetsRouter);
router.use("/children/:childId/progress", progressRouter);
router.use("/children", childrenRouter);
router.use("/children/:childId/questionnaire", questionnaireRouter);
router.use('/children/:childId/sessions', sessionsRouter);

export default router;
