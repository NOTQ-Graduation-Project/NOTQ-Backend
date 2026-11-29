import { env } from '../config/env.js';

export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode ?? err.status ?? 500;

  if (statusCode >= 500) {
    console.error(err);
  }

  const isClientError = statusCode < 500;
  const message =
    isClientError || env.isDev ? err.message || 'Internal Server Error' : 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(env.isDev && { stack: err.stack }),
  });
};
