import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { matchingService } from './matching.service.js';

export const matchesRouter = Router();

matchesRouter.get('/matches/recommended', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await matchingService.getRecommendedMatches(req.user.id, false);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

matchesRouter.get('/matches/daily', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await matchingService.getDailyRecommendations(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

matchesRouter.get('/matches/mutual', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await matchingService.getRecommendedMatches(req.user.id, true);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

matchesRouter.get('/matches/lists', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const type = (req.query.type as 'latest' | 'recently_joined' | 'verified' | 'recently_active') || 'latest';
    const data = await matchingService.getDiscoveryList(req.user.id, type);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

matchesRouter.post('/feedback/not-interested', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await matchingService.recordNotInterested(req.user.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});
