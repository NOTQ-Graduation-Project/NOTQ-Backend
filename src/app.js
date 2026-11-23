import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { notFound } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';
import router from './routes/index.js';

const app = express();

// ── Security & parsing ──────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ──────────────────────────────────────────────────────────
app.use('/api', router);

// ── Error handling ──────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
