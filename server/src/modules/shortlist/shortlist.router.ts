import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { shortlistService } from './shortlist.service.js';

export const shortlistRouter = Router();

shortlistRouter.post('/shortlists/:profileId', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await shortlistService.addShortlist(
      req.user.id,
      req.params.profileId || '',
      req.body?.privateNote
    );
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

shortlistRouter.delete('/shortlists/:profileId', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await shortlistService.removeShortlist(req.user.id, req.params.profileId || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

shortlistRouter.get('/shortlists', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await shortlistService.getShortlists(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

shortlistRouter.get('/profile-views', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const type = req.query.type === 'viewers' ? 'viewers' : 'visited';
    const data = await shortlistService.getProfileViews(req.user.id, type);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});
