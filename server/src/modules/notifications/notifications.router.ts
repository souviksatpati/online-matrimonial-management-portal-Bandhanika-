import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { inAppNotificationService } from './inAppNotification.service.js';

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await inAppNotificationService.listNotifications(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.patch('/read-all', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await inAppNotificationService.markAllRead(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.patch('/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await inAppNotificationService.markRead(req.user.id, req.params.id || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await inAppNotificationService.deleteNotification(req.user.id, req.params.id || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.get('/preferences', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await inAppNotificationService.getPreferences(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.put('/preferences', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await inAppNotificationService.updatePreferences(req.user.id, req.body);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});
