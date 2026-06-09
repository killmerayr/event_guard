const morgan = require('morgan');
const logger = require('./logger');
const fs = require('fs');
const path = require('path');

// Create a write stream for morgan logs
const logsDir = path.join(__dirname, '../logs');

if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom morgan token for response time
morgan.token('response-time-ms', (req, res) => {
  if (!res._header) {
    return '';
  }
  const time = res.getHeader('X-Response-Time');
  return time ? `${time}ms` : '';
});

// Create morgan middleware
const morganMiddleware = morgan((tokens, req, res) => {
  // Skip health check logs
  if (req.originalUrl === '/health') {
    return null;
  }

  const log = {
    method: tokens.method(req, res),
    url: tokens.url(req, res),
    status: tokens.status(req, res),
    responseTime: tokens['response-time'](req, res),
    ip: tokens['remote-addr'](req, res),
    userAgent: tokens['user-agent'](req, res)
  };

  const logMessage = `${log.method} ${log.url} - ${log.status} - ${log.responseTime} - ${log.ip}`;

  // Log based on status code
  if (res.statusCode >= 400) {
    logger.warn(logMessage);
  } else {
    logger.http(logMessage);
  }

  return null; // Prevent morgan from writing to console
});

module.exports = morganMiddleware;
