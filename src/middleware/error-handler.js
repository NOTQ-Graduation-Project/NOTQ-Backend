import { env } from '../config/env.js';

/**
 * Global error-handling middleware.
 * Must have exactly 4 parameters so Express recognises it as an error handler.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode ?? err.status ?? 500;

  // Always log the full error server-side so it appears in Render logs.
  if (statusCode >= 500) {
    console.error(err);
  }

  // In production, hide internal error details from the client for 5xx errors.
  const isClientError = statusCode < 500;
  const message =
    isClientError || env.isDev ? err.message || 'Internal Server Error' : 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(env.isDev && { stack: err.stack }),
  });
};
