/**
 * 404 Not Found middleware.
 * Catches any request that didn't match a registered route.
 */
export const notFound = (req, res, _next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};
