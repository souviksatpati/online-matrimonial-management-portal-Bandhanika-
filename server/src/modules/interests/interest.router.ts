import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { interestService } from './interest.service.js';

export const interestRouter = Router();
interestRouter.use(requireAuth);

interestRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await interestService.sendInterest(req.user.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

interestRouter.get('/sent', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const status = req.query.status as string | undefined;
    const data = await interestService.listInterests(req.user.id, 'sent', status);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

interestRouter.get('/received', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const status = req.query.status as string | undefined;
    const data = await interestService.listInterests(req.user.id, 'received', status);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

interestRouter.get('/limits', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await interestService.getLimits(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

interestRouter.patch('/:id/accept', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await interestService.acceptInterest(req.user.id, req.params.id || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

interestRouter.patch('/:id/reject', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await interestService.declineInterest(req.user.id, req.params.id || '', req.body);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

interestRouter.patch('/:id/withdraw', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await interestService.withdrawInterest(req.user.id, req.params.id || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});
