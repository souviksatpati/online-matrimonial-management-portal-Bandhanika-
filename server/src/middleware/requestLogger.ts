import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';
import { sanitizeLogData } from '../utils/sanitize.js';

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const sanitizedBody = req.body ? sanitizeLogData(req.body) : undefined;
    const sanitizedQuery = req.query ? sanitizeLogData(req.query) : undefined;

    logger.info({
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: duration,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      query: sanitizedQuery,
      // Only include sanitized payload in non-GET/HEAD if present
      body: req.method !== 'GET' && req.method !== 'HEAD' ? sanitizedBody : undefined,
    });
  });

  next();
}

