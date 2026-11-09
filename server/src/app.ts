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

  // 6. Friendly root endpoint for browser visits on port 5000
  app.get('/', (_req: Request, res: Response) => {
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Applicant Matrimonial Portal API</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; color: #0f172a; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
            .card { background: white; border-radius: 12px; padding: 32px; max-width: 480px; width: 100%; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; text-align: center; }
            h1 { font-size: 20px; margin-bottom: 8px; color: #e11d48; }
            p { font-size: 14px; color: #64748b; margin-bottom: 24px; line-height: 1.5; }
            .btn { display: inline-block; background: #e11d48; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; transition: background 0.2s; }
            .btn:hover { background: #be123c; }
            .links { margin-top: 24px; font-size: 12px; color: #94a3b8; }
            .links a { color: #64748b; text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>Applicant Matrimonial Portal</h1>
            <p>The backend API server is running on port 5000.<br>The frontend applicant web portal is at <strong>localhost:5173</strong>.</p>
            <a href="http://localhost:5173" class="btn">Open Web Portal (localhost:5173)</a>
            <div class="links">
              API Health: <a href="/api/health">/api/health</a>
            </div>
          </div>
        </body>
      </html>
    `);
  });

  // 7. Health check endpoint (exempt from CSRF)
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

