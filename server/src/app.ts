import express, { Express, Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import { helmetMiddleware, corsMiddleware } from './middleware/security.js';
import { requestLogger } from './middleware/requestLogger.js';
import { csrfProtection } from './middleware/csrf.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.router.js';
import { NotFoundError } from './utils/errors.js';

export const createApp = (): Express => {
  const app = express();

  // 1. Trust proxy if behind reverse proxy
  app.set('trust proxy', 1);

  // 2. Security Headers (Helmet) & CORS
  app.use(helmetMiddleware);
  app.use(corsMiddleware);

  // 3. Body parsers with safe payload limits
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // 4. Cookie parser
  app.use(cookieParser());

  // 5. Structured Request Logger (Strips passwords, tokens, OTPs)
  app.use(requestLogger);

  // 6. Health check endpoint (exempt from CSRF)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'applicant-matrimonial-portal',
      timestamp: new Date().toISOString(),
    });
  });

  // 7. CSRF Protection for state-modifying requests
  app.use(csrfProtection);

  // 8. API Modules
  app.use('/api/auth', authRouter);

  // 9. 404 Handler
  app.use((_req: Request, _res: Response, next) => {
    next(new NotFoundError('The requested endpoint was not found'));
  });

  // 10. Central Error Handler
  app.use(errorHandler);

  return app;
};
