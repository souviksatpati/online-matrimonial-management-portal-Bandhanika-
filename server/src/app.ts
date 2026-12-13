import fs from 'fs/promises';
import path from 'path';
import express, { Express, Request, Response } from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { CONSTANTS } from './config/constants.js';
import { config } from './config/index.js';
import { adminAuthService } from './modules/admin/admin.auth.service.js';
import { helmetMiddleware, corsMiddleware } from './middleware/security.js';
import { requestLogger } from './middleware/requestLogger.js';
import { csrfProtection } from './middleware/csrf.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.router.js';
import { bootstrapRouter } from './modules/auth/bootstrap.router.js';
import { profileRouter } from './modules/profile/profile.router.js';
import { referenceRouter } from './modules/reference/reference.router.js';
import { photoRouter, photoAccessRouter } from './modules/photos/photo.router.js';
import { searchRouter } from './modules/search/search.router.js';
import { matchesRouter } from './modules/matches/matches.router.js';
import { shortlistRouter } from './modules/shortlist/shortlist.router.js';
import { interestRouter } from './modules/interests/interest.router.js';
import { connectionRouter, contactRequestRouter } from './modules/connections/connection.router.js';
import { messageRouter } from './modules/messages/message.router.js';
import { notificationsRouter } from './modules/notifications/notifications.router.js';
import { adminRouter, publicSupportRouter, publicCmsRouter } from './modules/admin/admin.router.js';
import { verificationRouter } from './modules/verification/verification.router.js';
import { verificationAdminRouter } from './modules/verification/verification.admin.router.js';
import { delegateRouter } from './modules/delegates/delegate.router.js';
import { channelRouter } from './modules/channels/channel.router.js';
import { privacyRouter } from './modules/privacy/privacy.router.js';
import { accountRouter } from './modules/account/account.router.js';
import { blockRouter } from './modules/blocks/block.router.js';
import { paymentRouter, adminPaymentRouter } from './modules/payments/payment.router.js';
import { startInterestExpiryScheduler } from './modules/jobs/interestExpiry.job.js';
import { startVerificationRetentionScheduler } from './modules/jobs/verificationRetention.job.js';
import { startAccountPurgeScheduler } from './modules/jobs/accountPurge.job.js';
import { startInactivityScheduler } from './modules/jobs/inactivity.job.js';
import { startSubscriptionExpiryScheduler } from './modules/jobs/subscriptionExpiry.job.js';
import { NotFoundError } from './utils/errors.js';
import { pingDatabase, prisma } from './services/prisma.js';

export const createApp = (): Express => {
  const app = express();

  // 1. Trust proxy if behind reverse proxy
  app.set('trust proxy', 1);

  // 2. Security Headers (Helmet), Compression & CORS
  app.use(compression());
  app.use(helmetMiddleware);
  app.use(corsMiddleware);

  // 3. Body parsers with safe payload limits
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // 4. Cookie parser
  app.use(cookieParser());

  // Prevent browser caching of authenticated API responses
  app.use('/api', (req: Request, res: Response, next) => {
    if (req.cookies?.[CONSTANTS.SESSION_COOKIE_NAME]) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
    }
    next();
  });

  // 5. Structured Request Logger (route metadata only; no request data)
  app.use(requestLogger);

  // 6. Friendly root endpoint for browser visits on port 5000
  app.get('/', (_req: Request, res: Response) => {
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bandhanika API</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; color: #0f172a; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
            .card { background: white; border-radius: 12px; padding: 32px; max-width: 480px; width: 100%; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; text-align: center; }
            h1 { font-size: 22px; margin-bottom: 8px; color: #be123c; font-weight: 700; }
            p { font-size: 14px; color: #64748b; margin-bottom: 24px; line-height: 1.5; }
            .btn { display: inline-block; background: #be123c; color: white; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; transition: background 0.2s; }
            .btn:hover { background: #9f1239; }
            .links { margin-top: 24px; font-size: 12px; color: #94a3b8; }
            .links a { color: #64748b; text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>Bandhanika</h1>
            <p>Where Every Heart Finds Its Connection.<br>The backend API server is running on port 5000.<br>The web portal is at <strong>localhost:5173</strong>.</p>
            <a href="http://localhost:5173" class="btn">Open Bandhanika Portal (localhost:5173)</a>
            <div class="links">
              API Health: <a href="/api/health">/api/health</a>
            </div>
          </div>
        </body>
      </html>
    `);
  });

  // 7. Health check endpoints (exempt from CSRF)
  app.get('/api/health', async (_req: Request, res: Response) => {
    const dbConnected = await pingDatabase();
    res.status(dbConnected ? 200 : 503).json({
      status: dbConnected ? 'ok' : 'database unavailable',
      service: 'bandhanika-api',
      database: dbConnected ? 'connected' : 'disconnected',
      mode: config.NODE_ENV,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health/full', async (req: Request, res: Response) => {
    const secretHeader = req.headers['x-health-secret'];
    const hasSecret = Boolean(config.HEALTH_SECRET && secretHeader === config.HEALTH_SECRET);
    let isAdmin = false;
    if (!hasSecret) {
      const adminCookieName = config.ADMIN_COOKIE_NAME || 'bandhanika_admin_session';
      const adminToken = req.cookies?.[adminCookieName];
      if (adminToken) {
        const session = await adminAuthService.validateSession(adminToken).catch(() => null);
        isAdmin = Boolean(session);
      }
    }
    if (!hasSecret && !isAdmin) {
      res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Admin session or health secret required.' },
      });
      return;
    }

    const dbConnected = await pingDatabase();
    let migrationsUpToDate = false;
    let latestMigration: string | null = null;
    if (dbConnected) {
      try {
        const rows = (await prisma.$queryRaw`
          SELECT migration_name FROM _prisma_migrations
          WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
          ORDER BY finished_at DESC LIMIT 1
        `) as Array<{ migration_name: string }>;
        latestMigration = rows[0]?.migration_name ?? null;
        const pending = (await prisma.$queryRaw`
          SELECT count(*)::int AS cnt FROM _prisma_migrations
          WHERE finished_at IS NULL AND rolled_back_at IS NULL
        `) as Array<{ cnt: number }>;
        migrationsUpToDate = Boolean(latestMigration) && (pending[0]?.cnt ?? 0) === 0;
      } catch {
        migrationsUpToDate = false;
      }
    }

    let storageReachable = false;
    if (config.STORAGE_PROVIDER === 'local') {
      try {
        const dir = path.resolve(process.cwd(), config.LOCAL_PRIVATE_UPLOAD_DIR);
        await fs.mkdir(dir, { recursive: true });
        await fs.access(dir);
        storageReachable = true;
      } catch {
        storageReachable = false;
      }
    } else {
      storageReachable = Boolean(config.S3_BUCKET && config.S3_ENDPOINT && config.S3_ACCESS_KEY_ID && config.S3_SECRET_ACCESS_KEY);
    }

    res.status(dbConnected && storageReachable ? 200 : 503).json({
      status: dbConnected && migrationsUpToDate && storageReachable ? 'ok' : 'degraded',
      mode: config.NODE_ENV,
      database: dbConnected ? 'connected' : 'disconnected',
      migrations: {
        upToDate: migrationsUpToDate,
        latestMigration,
      },
      storage: {
        provider: config.STORAGE_PROVIDER,
        reachable: storageReachable,
      },
      timestamp: new Date().toISOString(),
    });
  });

  // 7. General API rate limiting & CSRF Protection for state-modifying requests
  app.use('/api', apiRateLimiter);
  app.use(csrfProtection);

  // 8. API Modules
  app.use('/api/auth', authRouter);
  app.use('/api', bootstrapRouter);
  app.use('/api/verification', verificationRouter);
  app.use('/api/admin/verification', verificationAdminRouter);
  app.use('/api/delegates', delegateRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/photos', photoRouter);
  app.use('/api/photo-access', photoAccessRouter);
  app.use('/api/interests', interestRouter);
  app.use('/api/connections', connectionRouter);
  app.use('/api/contact-requests', contactRequestRouter);
  app.use('/api/messages', messageRouter);
  app.use('/api', channelRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/settings/privacy', privacyRouter);
  app.use('/api/account', accountRouter);
  app.use('/api/blocks', blockRouter);
  app.use('/api', searchRouter);
  app.use('/api', matchesRouter);
  app.use('/api', shortlistRouter);
  app.use('/api', referenceRouter);
  app.use('/api', paymentRouter);
  app.use('/api/admin', adminPaymentRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/support', publicSupportRouter);
  app.use('/api/cms', publicCmsRouter);

  // Start background jobs (skipped automatically in test env)
  startInterestExpiryScheduler();
  startVerificationRetentionScheduler();
  startAccountPurgeScheduler();
  startInactivityScheduler();
  startSubscriptionExpiryScheduler();

  // 9. 404 Handler
  app.use((_req: Request, _res: Response, next) => {
    next(new NotFoundError('The requested endpoint was not found'));
  });

  // 10. Central Error Handler
  app.use(errorHandler);

  return app;
};

