import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { messageService } from './message.service.js';

export const messageRouter = Router();
messageRouter.use(requireAuth);

messageRouter.get('/conversations', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const conversations = await messageService.listConversations(req.user.id);
    res.json({ success: true, data: conversations });
  } catch (error) {
    next(error);
  }
});

messageRouter.get('/unread-count', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const unreadCount = await messageService.getUnreadCount(req.user.id);
    res.json({ success: true, data: { unreadCount } });
  } catch (error) {
    next(error);
  }
});

messageRouter.get('/:connectionId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const afterSeq = req.query.afterSeq !== undefined ? parseInt(String(req.query.afterSeq), 10) : undefined;
    const beforeSeq = req.query.beforeSeq !== undefined ? parseInt(String(req.query.beforeSeq), 10) : undefined;
    const data = await messageService.getMessages(req.user.id, req.params.connectionId || '', afterSeq, beforeSeq);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

messageRouter.post('/:connectionId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await messageService.sendMessage(req.user.id, req.params.connectionId || '', req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

messageRouter.post('/:connectionId/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await messageService.markAsRead(req.user.id, req.params.connectionId || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});
