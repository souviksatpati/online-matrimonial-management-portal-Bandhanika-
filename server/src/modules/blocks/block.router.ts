import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { blockService } from './block.service.js';

export const blockRouter = Router();
blockRouter.use(requireAuth);

/**
 * List blocked users
 */
blockRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const list = await blockService.listBlocked(req.user!.id);
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

/**
 * Block a user
 */
blockRouter.post('/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await blockService.blockUser(req.user!.id, req.params.userId!);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * Unblock a user
 */
blockRouter.delete('/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await blockService.unblockUser(req.user!.id, req.params.userId!);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
