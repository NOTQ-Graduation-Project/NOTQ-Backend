import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { notFound } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';
import router from './routes/index.js';

const app = express();

// ── Security & parsing ──────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    // If CORS_ORIGIN is set, restrict to those origins; otherwise allow all.
    // In production, always set CORS_ORIGIN to your frontend URL(s).
    origin: env.corsOrigin
      ? env.corsOrigin.split(',').map((o) => o.trim())
      : true,
    credentials: true,
  }),
);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ── Routes ──────────────────────────────────────────────────────────
app.use('/api', router);

// ── Error handling ──────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
