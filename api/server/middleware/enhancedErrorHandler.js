const logger = require('../utils/logger');

// Enhanced error handler with logging
const errorHandler = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  const timestamp = new Date().toISOString();

  // Log error details
  const errorLog = {
    timestamp,
    status,
    message,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    userId: req.user ? req.user.account_id : null,
    stack: err.stack
  };

  // Log to file
  logger.error(JSON.stringify(errorLog, null, 2));

  // Send response to client
  res.status(status).json({
    success: false,
    status,
    message,
    timestamp,
    // Include error details only in development
    ...(process.env.NODE_ENV === 'development' && { error: err.message })
  });
};

module.exports = errorHandler;
