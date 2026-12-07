import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { chatService } from './chat.service.js';
import { UnauthorizedError } from '../../utils/errors.js';

export const chatRouter = Router();

chatRouter.get('/conversations', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required.');
    const data = await chatService.listConversations(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

chatRouter.get('/connections/:connectionId/messages', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required.');
    const data = await chatService.getMessages(req.user.id, req.params.connectionId || '');
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

chatRouter.post('/connections/:connectionId/messages', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError('Authentication required.');
    const data = await chatService.sendMessage(req.user.id, req.params.connectionId || '', req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});
