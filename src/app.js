import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { notFound } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';
import router from './routes/index.js';

const app = express();


app.use((req, res, next) => {
    console.log(`[REQUEST] ${req.method} ${req.originalUrl}`);

    res.on('finish', () => {
        console.log(`[RESPONSE] ${res.statusCode}`);
    });

    next();
});

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin
      ? env.corsOrigin.split(',').map((o) => o.trim())
      : true,
    credentials: true,
  }),
);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use('/assets', express.static('public'));

app.use('/api', router);

app.use(notFound);
app.use(errorHandler);

export default app;
