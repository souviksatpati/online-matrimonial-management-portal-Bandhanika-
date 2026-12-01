import { NextFunction, Request, Response, Router } from 'express';
import { requireAdminAuth, preventDocSnooping } from '../admin/admin.rbac.middleware.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { verificationService } from './verification.service.js';

export const verificationAdminRouter = Router();
verificationAdminRouter.use(requireAdminAuth, preventDocSnooping);

verificationAdminRouter.get('/requests', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await verificationService.getReviewQueue() });
  } catch (error) {
    next(error);
  }
});

verificationAdminRouter.get(
  '/requests/:requestId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.adminUser) throw new UnauthorizedError('Admin authentication required.');
      const requestId = req.params.requestId || '';
      const data = await verificationService.getReviewDetails(requestId);
      res.json({
        success: true,
        data: {
          ...data,
          selfieUrl: data.level === 2 ? verificationService.createSelfieUrl(requestId, req.adminUser.id) : null,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

verificationAdminRouter.get(
  '/requests/:requestId/selfie',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.adminUser) throw new UnauthorizedError('Admin authentication required.');
      const buffer = await verificationService.getSelfie(
        req.params.requestId || '',
        req.adminUser.id,
        req.query.expiresAt,
        req.query.signature
      );
      res.setHeader('Cache-Control', 'private, no-store');
      res.type('image/webp').send(buffer);
    } catch (error) {
      next(error);
    }
  }
);

verificationAdminRouter.post(
  '/requests/:requestId/decision',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.adminUser) throw new UnauthorizedError('Admin authentication required.');
      const data = await verificationService.reviewRequest(
        req.adminUser.id,
        req.params.requestId || '',
        req.body,
        req
      );
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);
