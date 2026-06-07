/**
 * Logging Middleware
 * Logs method, route, status code, and response time for every request.
 */
const logger = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    const statusColor =
      statusCode >= 500 ? '\x1b[31m' // red
      : statusCode >= 400 ? '\x1b[33m' // yellow
      : statusCode >= 300 ? '\x1b[36m' // cyan
      : '\x1b[32m'; // green
    const reset = '\x1b[0m';

    console.log(
      `${statusColor}[${statusCode}]${reset} ${req.method} ${req.originalUrl} - ${duration}ms`
    );
  });

  next();
};

module.exports = logger;
