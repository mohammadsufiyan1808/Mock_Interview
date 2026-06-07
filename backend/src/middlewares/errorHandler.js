/**
 * Global Error Handler Middleware
 * Catches all errors passed via next(err) and returns a standard JSON error response.
 */
const errorHandler = (err, req, res, next) => {
  console.error(`\x1b[31m[ERROR]\x1b[0m ${err.stack || err.message}`);

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
};

module.exports = errorHandler;
