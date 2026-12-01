import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { antiScrapingGuard } from './antiScraping.js';
import { searchService } from './search.service.js';

export const searchRouter = Router();

searchRouter.get(
  '/search/profiles',
  requireAuth,
  antiScrapingGuard('search'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const data = await searchService.searchProfiles(req.user.id, req.query);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

searchRouter.get(
  '/search/by-id/:matrimonyId',
  requireAuth,
  antiScrapingGuard('lookup'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const data = await searchService.lookupByMatrimonyId(req.user.id, req.params.matrimonyId || '');
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

searchRouter.get(
  '/profiles/:matrimonyId',
  requireAuth,
  antiScrapingGuard('profile_view'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const data = await searchService.getPublicProfile(req.user.id, req.params.matrimonyId || '');
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

searchRouter.post('/searches', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await searchService.saveSearch(req.user.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

searchRouter.get('/searches', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await searchService.getSavedSearches(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

searchRouter.delete('/searches/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await searchService.deleteSavedSearch(req.user.id, req.params.id || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});
