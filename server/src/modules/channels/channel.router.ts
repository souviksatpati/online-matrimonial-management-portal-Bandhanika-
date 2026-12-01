import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { channelService } from './channel.service.js';

export const channelRouter = Router();

/**
 * Public 1-click unsubscribe endpoint (§11.3)
 */
channelRouter.get(
  '/notifications/unsubscribe',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.query.token as string;
      const result = await channelService.unsubscribeByToken(token);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

// /notifications/preferences is handled by notificationsRouter with full in-app + channel schema support

/**
 * Get notification delivery logs for applicant (requires auth)
 */
channelRouter.get(
  '/notifications/delivery-logs',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const result = await channelService.getDeliveryLogs(req.user!.id, page, limit);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);
