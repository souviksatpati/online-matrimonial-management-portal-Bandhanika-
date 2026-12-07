import { Router, Request, Response, NextFunction } from 'express';
import { adminAuthService } from './admin.auth.service.js';
import { adminDashboardService } from './admin.dashboard.service.js';
import { adminModerationService } from './admin.moderation.service.js';
import { adminReportsService } from './admin.reports.service.js';
import { adminSupportService } from './admin.support.service.js';
import { adminCmsService } from './admin.cms.service.js';
import { adminAuditService } from './admin.audit.service.js';
import {
  requireAdminAuth,
  requireAdminRole,
  preventChatSnooping,
  preventDocSnooping,
} from './admin.rbac.middleware.js';
import { ADMIN_ROLES } from './admin.roles.js';
import { config } from '../../config/index.js';
import { prisma } from '../../services/prisma.js';
import { googleOAuthService } from '../auth/googleOAuth.service.js';
import { loginRateLimiter } from '../../middleware/rateLimiter.js';

const ADMIN_GOOGLE_OAUTH_COOKIE = 'bandhanika_admin_google_oauth';

export const adminRouter = Router();

// ─── 1. Admin Authentication Endpoints (/api/admin/auth/*) ───────────────────
adminRouter.get('/auth/config', (_req: Request, res: Response) => {
  const demoEnabled = config.DEMO_LOGIN_ENABLED === true && Boolean(config.DEMO_ADMIN_PASSWORD);
  res.json({
    success: true,
    data: {
      googleEnabled: googleOAuthService.isConfigured(),
      demoLoginEnabled: demoEnabled,
      ...(demoEnabled
        ? {
            demoAdminEmail: 'demo.admin@bandhanika.com',
            demoAdminPassword: config.DEMO_ADMIN_PASSWORD,
          }
        : {}),
    },
  });
});

adminRouter.get('/auth/google', loginRateLimiter, (_req: Request, res: Response) => {
  if (!googleOAuthService.isConfigured()) {
    res.redirect(`${config.CLIENT_APP_URL}/admin/login?error=google_not_configured`);
    return;
  }

  const { authUrl, stateCookieValue } = googleOAuthService.createAuthorizationRequest(
    true,
    googleOAuthService.getAdminRedirectUri()
  );
  res.cookie(ADMIN_GOOGLE_OAUTH_COOKIE, stateCookieValue, {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/',
  });
  res.redirect(authUrl);
});

adminRouter.get('/auth/google/callback', loginRateLimiter, async (req: Request, res: Response) => {
  const stateCookie = req.cookies?.[ADMIN_GOOGLE_OAUTH_COOKIE] as string | undefined;
  res.clearCookie(ADMIN_GOOGLE_OAUTH_COOKIE, { path: '/' });

  if (req.query.error) {
    res.redirect(`${config.CLIENT_APP_URL}/admin/login?error=google_cancelled`);
    return;
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';

  if (!code || !state) {
    res.redirect(`${config.CLIENT_APP_URL}/admin/login?error=google_invalid_request`);
    return;
  }

  try {
    const { userInfo } = await googleOAuthService.exchangeCodeForUserInfo(
      code,
      state,
      stateCookie,
      googleOAuthService.getAdminRedirectUri()
    );
    const { token } = await adminAuthService.loginWithGoogleEmail(userInfo.email, req);

    const cookieName = config.ADMIN_COOKIE_NAME || 'bandhanika_admin_session';
    const ttlHours = config.ADMIN_SESSION_TTL_HOURS || 8;
    res.cookie(cookieName, token, {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ttlHours * 3600 * 1000,
      path: '/',
    });
    res.redirect(`${config.CLIENT_APP_URL}/admin/dashboard`);
  } catch (err: unknown) {
    const e = err as { message?: string; statusCode?: number };
    const isNotAdmin = e?.message === 'Not an admin account' || e?.statusCode === 403;
    res.redirect(`${config.CLIENT_APP_URL}/admin/login?error=${isNotAdmin ? 'not_an_admin' : 'google_auth_failed'}`);
  }
});

adminRouter.post('/auth/demo-login', loginRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    const { token, admin } = await adminAuthService.demoAdminLogin({
      email: email || '',
      password: password || '',
      req,
    });

    const cookieName = config.ADMIN_COOKIE_NAME || 'bandhanika_admin_session';
    const ttlHours = config.ADMIN_SESSION_TTL_HOURS || 8;

    res.cookie(cookieName, token, {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ttlHours * 3600 * 1000,
      path: '/',
    });

    res.json({
      success: true,
      message: 'Demo admin login successful',
      token,
      admin,
    });
  } catch (err) {
    next(err);
  }
});
adminRouter.post('/auth/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, totpCode } = req.body;
    const { token, admin } = await adminAuthService.login({
      email,
      password,
      totpCode,
      req,
    });

    const cookieName = config.ADMIN_COOKIE_NAME || 'bandhanika_admin_session';
    const ttlHours = config.ADMIN_SESSION_TTL_HOURS || 8;

    res.cookie(cookieName, token, {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ttlHours * 3600 * 1000,
      path: '/',
    });

    res.json({
      success: true,
      message: 'Admin login successful',
      token, // Also return in body for Authorization header / tests
      admin,
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auth/logout', requireAdminAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cookieName = config.ADMIN_COOKIE_NAME || 'bandhanika_admin_session';
    let token = req.cookies?.[cookieName];
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.substring(7);
    }

    if (token) {
      await adminAuthService.logout(token, req.adminUser?.id, req);
    }

    res.clearCookie(cookieName, { path: '/' });
    res.json({ success: true, message: 'Admin logged out successfully' });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/auth/me', requireAdminAuth, (req: Request, res: Response) => {
  res.json({ success: true, admin: req.adminUser });
});

// ─── 2. Admin Dashboard & Metrics (/api/admin/dashboard) ─────────────────────
adminRouter.get('/dashboard', requireAdminAuth, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const metrics = await adminDashboardService.getMetrics();
    res.json({ success: true, data: metrics });
  } catch (err) {
    next(err);
  }
});

// Metadata-only overview of interests & connections (D3: never exposes message bodies)
adminRouter.get(
  '/interactions-overview',
  requireAdminAuth,
  preventChatSnooping,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const [interests, connections] = await Promise.all([
        prisma.interestRequest.findMany({
          orderBy: { createdAt: 'desc' },
          take: 25,
          select: {
            id: true,
            senderId: true,
            recipientId: true,
            status: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        prisma.connection.findMany({
          orderBy: { createdAt: 'desc' },
          take: 25,
          select: {
            id: true,
            userA: true,
            userB: true,
            status: true,
            createdAt: true,
            endedAt: true,
          },
        }),
      ]);
      res.json({ success: true, data: { interests, connections } });
    } catch (err) {
      next(err);
    }
  }
);

// Super Admin user deletion (audited)
adminRouter.delete(
  '/users/:userId',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.SUPER_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetUserId = req.params.userId!;
      const reason = typeof req.body?.reason === 'string' && req.body.reason.trim()
        ? req.body.reason.trim()
        : 'Deleted by Super Admin';
      const existing = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, email: true, matrimonyId: true },
      });
      if (!existing) {
        res.status(404).json({ success: false, error: { message: 'User not found' } });
        return;
      }

      await prisma.user.delete({ where: { id: targetUserId } });
      await adminAuditService.log({
        adminId: req.adminUser!.id,
        action: 'admin_user_deleted',
        targetType: 'user',
        targetId: targetUserId,
        reason,
        details: { matrimonyId: existing.matrimonyId },
        req,
      });

      res.json({ success: true, data: { deleted: true, id: targetUserId } });
    } catch (err) {
      next(err);
    }
  }
);

// ─── 3. Moderation & Queues (/api/admin/moderation/*) ────────────────────────
adminRouter.get(
  '/moderation/profiles',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN, ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const result = await adminModerationService.getPendingProfiles({ page, limit });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get(
  '/moderation/profiles/:userId',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN, ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await adminModerationService.getProfileReviewDetails(req.params.userId!);
      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/moderation/profiles/:userId/approve',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await adminModerationService.approveProfile(req.adminUser!.id, req.params.userId!, req);
      res.json({ success: true, message: 'Profile approved and published', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/moderation/profiles/:userId/reject',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reason } = req.body;
      const updated = await adminModerationService.rejectProfile(req.adminUser!.id, req.params.userId!, reason, req);
      res.json({ success: true, message: 'Profile rejected with reason recorded', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/moderation/profiles/:userId/request-corrections',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { feedback } = req.body;
      const updated = await adminModerationService.requestCorrections(req.adminUser!.id, req.params.userId!, feedback, req);
      res.json({ success: true, message: 'Corrections requested from applicant', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get(
  '/moderation/photos',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN, ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const result = await adminModerationService.getPendingPhotos({ page, limit });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/moderation/photos/:photoId/review',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN, ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { action, reason } = req.body;
      const updated = await adminModerationService.reviewPhoto(
        req.adminUser!.id,
        req.params.photoId!,
        action,
        reason,
        req
      );
      res.json({ success: true, message: `Photo ${action}ed successfully`, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get(
  '/moderation/users',
  requireAdminAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const query = req.query.q as string | undefined;
      const status = req.query.status as string | undefined;

      const result = await adminModerationService.searchUsers({ query, status, page, limit });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/moderation/users/:userId/hide',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reason } = req.body;
      const result = await adminModerationService.hideProfile(req.adminUser!.id, req.params.userId!, reason, req);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/moderation/users/:userId/suspend',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { days, reason } = req.body;
      const result = await adminModerationService.suspendUser(
        req.adminUser!.id,
        req.params.userId!,
        parseInt(days, 10),
        reason,
        req
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/moderation/users/:userId/restore',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reason } = req.body;
      const result = await adminModerationService.restoreUser(req.adminUser!.id, req.params.userId!, reason, req);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/moderation/users/:userId/ban',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { secondaryAdminId, reason } = req.body;
      const result = await adminModerationService.banUser(
        req.adminUser!.id,
        req.params.userId!,
        secondaryAdminId,
        reason,
        req
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

// ─── 4. Reports & Thresholds (/api/admin/reports/*) ──────────────────────────
adminRouter.get(
  '/reports',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const status = req.query.status as string | undefined;
      const category = req.query.category as string | undefined;

      const result = await adminReportsService.getReports({ page, limit, status, category });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get(
  '/reports/:reportId',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const report = await adminReportsService.getReportById(req.params.reportId!);
      res.json({ success: true, data: report });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/reports/:reportId/status',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CONTENT_MODERATOR),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status, adminNotes, actionTaken } = req.body;
      const updated = await adminReportsService.updateReportStatus({
        reportId: req.params.reportId!,
        adminId: req.adminUser!.id,
        newStatus: status,
        adminNotes,
        actionTaken,
        req,
      });
      res.json({ success: true, message: 'Report status updated', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/reports/run-thresholds',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CONTENT_MODERATOR, ADMIN_ROLES.SUPER_ADMIN),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await adminReportsService.evaluateThresholds();
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

// ─── 5. Support Tickets (/api/admin/support/*) ────────────────────────────────
adminRouter.get(
  '/support/tickets',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CUSTOMER_SUPPORT_ADMIN, ADMIN_ROLES.PAYMENT_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const status = req.query.status as string | undefined;
      const category = req.query.category as string | undefined;
      const priority = req.query.priority as string | undefined;

      const result = await adminSupportService.getTickets({ page, limit, status, category, priority });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get(
  '/support/tickets/:ticketId',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CUSTOMER_SUPPORT_ADMIN, ADMIN_ROLES.PAYMENT_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ticket = await adminSupportService.getTicketById(req.params.ticketId!);
      res.json({ success: true, data: ticket });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/support/tickets/:ticketId/messages',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CUSTOMER_SUPPORT_ADMIN, ADMIN_ROLES.PAYMENT_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { message } = req.body;
      const msg = await adminSupportService.addMessage({
        ticketId: req.params.ticketId!,
        senderType: 'admin',
        senderId: req.adminUser!.id,
        senderName: req.adminUser!.fullName,
        message,
      });
      res.json({ success: true, message: 'Reply sent', data: msg });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/support/tickets/:ticketId/status',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.CUSTOMER_SUPPORT_ADMIN, ADMIN_ROLES.PAYMENT_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status, assignedAdminId } = req.body;
      const updated = await adminSupportService.updateTicketStatus({
        ticketId: req.params.ticketId!,
        adminId: req.adminUser!.id,
        status,
        assignedAdminId,
        req,
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// ─── 6. CMS & System Settings (/api/admin/cms/*, /api/admin/settings/*) ──────
adminRouter.get('/cms', requireAdminAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const contentType = req.query.contentType as string | undefined;
    const items = await adminCmsService.getCmsItems({ contentType });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/cms/:slug', requireAdminAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const item = await adminCmsService.getCmsBySlug(req.params.slug!);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/cms',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.SUPER_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { slug, contentType, title, body, metadata, isPublished } = req.body;
      const item = await adminCmsService.upsertCmsItem({
        slug,
        contentType,
        title,
        body,
        metadata,
        isPublished,
        authorAdminId: req.adminUser!.id,
        req,
      });
      res.json({ success: true, message: 'CMS content saved', data: item });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.delete(
  '/cms/:slug',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.SUPER_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await adminCmsService.deleteCmsItem(req.adminUser!.id, req.params.slug!, req);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get('/settings', requireAdminAuth, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await adminCmsService.getSystemSettings();
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
});

adminRouter.put(
  '/settings/:key',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.SUPER_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { value } = req.body;
      const updated = await adminCmsService.updateSystemSetting(req.adminUser!.id, req.params.key!, value, req);
      res.json({ success: true, message: 'System setting updated', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// ─── 7. Append-Only Audit Logs Viewer (/api/admin/audit-logs) ────────────────
adminRouter.get(
  '/audit-logs',
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.SUPER_ADMIN),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
      const adminId = req.query.adminId as string | undefined;
      const action = req.query.action as string | undefined;
      const targetType = req.query.targetType as string | undefined;

      const result = await adminAuditService.getLogs({ page, limit, adminId, action, targetType });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

// ─── 8. Privacy Guardrail Enforced Test Endpoints ───────────────────────────
/**
 * D3 Guardrail: Admins can NEVER read chat messages unless attached to a report.
 */
adminRouter.get(
  '/chat-inspection',
  requireAdminAuth,
  preventChatSnooping,
  (_req: Request, res: Response) => {
    res.json({ success: true, message: 'Evidence inspection granted' });
  }
);

/**
 * D3 Guardrail: Only Profile Verification Admin can view verification documents.
 */
adminRouter.get(
  '/verification-documents',
  requireAdminAuth,
  preventDocSnooping,
  (_req: Request, res: Response) => {
    res.json({ success: true, message: 'Verification document access granted' });
  }
);

// ─── Public Support Router (/api/support/*) for Help Page ────────────────────
export const publicSupportRouter = Router();

publicSupportRouter.post('/tickets', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { category, subject, description, priority, guestEmail, guestName } = req.body;
    const userId = req.user?.id; // optional if applicant logged in

    const ticket = await adminSupportService.createTicket({
      userId,
      guestEmail,
      guestName,
      category,
      subject,
      description,
      priority,
    });

    res.status(201).json({
      success: true,
      message: 'Support ticket submitted successfully',
      data: ticket,
    });
  } catch (err) {
    next(err);
  }
});

publicSupportRouter.get('/grievance-officer', (_req: Request, res: Response) => {
  const info = adminSupportService.getGrievanceOfficerInfo();
  res.json({ success: true, data: info });
});

// ─── Public CMS Router (/api/cms/*) ──────────────────────────────────────────
export const publicCmsRouter = Router();

publicCmsRouter.get('/content/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const item = await prisma.cmsContent.findFirst({
      where: { slug: req.params.slug, isPublished: true },
      select: {
        id: true,
        slug: true,
        contentType: true,
        title: true,
        body: true,
        metadata: true,
        publishedAt: true,
      },
    });
    if (!item) {
      res.status(404).json({ success: false, message: 'Content not found or not published' });
      return;
    }
    res.json({ success: true, data: item });
    return;
  } catch (err) {
    next(err);
  }
});

publicCmsRouter.get('/faqs', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const faqs = await prisma.cmsContent.findMany({
      where: { contentType: 'faq', isPublished: true },
      select: { id: true, slug: true, title: true, body: true, metadata: true },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ success: true, data: faqs });
  } catch (err) {
    next(err);
  }
});

publicCmsRouter.get('/success-stories', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const stories = await prisma.cmsContent.findMany({
      where: {
        contentType: 'success_story',
        isPublished: true,
      },
      select: { id: true, slug: true, title: true, body: true, metadata: true, publishedAt: true },
      orderBy: { publishedAt: 'desc' },
    });
    const consented = stories.filter((s: { metadata: unknown }) => {
      const meta = s.metadata as Record<string, unknown> | null;
      return Boolean(meta && meta.consentConfirmed === true);
    });
    res.json({ success: true, data: consented });
  } catch (err) {
    next(err);
  }
});
