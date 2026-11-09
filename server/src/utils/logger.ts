import pino from 'pino';
import { config } from '../config/index.js';
import { sanitizeLogData } from './sanitize.js';

export const logger = pino({
  level: config.LOG_LEVEL || 'info',
  formatters: {
    log(object) {
      return sanitizeLogData(object) as Record<string, unknown>;
    },
  },
  redact: {
    paths: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["set-cookie"]',
      'req.headers["x-csrf-token"]',
      'password',
      '*.password',
      'confirmPassword',
      '*.confirmPassword',
      'otp',
      '*.otp',
      'token',
      '*.token',
      'sessionToken',
      '*.sessionToken',
    ],
    censor: '[REDACTED]',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

