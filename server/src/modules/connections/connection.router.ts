import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { AppError, UnauthorizedError } from '../../utils/errors.js';
import { connectionService } from './connection.service.js';

export const connectionRouter = Router();
connectionRouter.use(requireAuth);

connectionRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await connectionService.listConnections(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

connectionRouter.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await connectionService.endConnection(req.user.id, req.params.id || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

connectionRouter.patch('/:id/first-message-rule', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await connectionService.updateFirstMessageRule(
      req.user.id,
      req.params.id || '',
      req.body
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

connectionRouter.post('/:id/contact-requests', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await connectionService.requestContactShare(
      req.user.id,
      req.params.id || '',
      req.body
    );
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

export const contactRequestRouter = Router();
contactRequestRouter.use(requireAuth);

contactRequestRouter.patch('/:id/:decision', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const decision = req.params.decision as 'approve' | 'decline' | 'revoke';
    if (!['approve', 'decline', 'revoke'].includes(decision)) {
      throw new AppError('Invalid contact share decision.', 400);
    }
    const data = await connectionService.decideContactShare(
      req.user.id,
      req.params.id || '',
      decision
    );
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});
