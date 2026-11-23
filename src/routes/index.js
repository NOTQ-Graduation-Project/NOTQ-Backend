import { Router } from 'express';
import authRouter from '../auth/auth.routes.js';

const router = Router();

// ── Health check ─────────────────────────────────────────────────────
router.get('/health', (_req, res) => {
  res.json({ success: true, message: 'API is running' });
});

// ── Feature routers ──────────────────────────────────────────────────
router.use('/auth', authRouter);

export default router;
