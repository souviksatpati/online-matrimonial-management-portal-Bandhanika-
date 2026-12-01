import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { privacyService } from './privacy.service.js';

export const privacyRouter = Router();
privacyRouter.use(requireAuth);

/**
 * Get privacy settings
 */
privacyRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await privacyService.getPrivacySettings(req.user!.id);
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
});

/**
 * Update privacy settings
 */
privacyRouter.put('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await privacyService.updatePrivacySettings(req.user!.id, req.body);
    res.json({ success: true, message: 'Privacy settings updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
});

/**
 * Get "Hide my profile from" rules
 */
privacyRouter.get('/hidden-from', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rules = await privacyService.getHiddenFromRules(req.user!.id);
    res.json({ success: true, data: rules });
  } catch (err) {
    next(err);
  }
});

/**
 * Add "Hide my profile from" rule
 */
privacyRouter.post('/hidden-from', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ruleType, matchValue } = req.body;
    const rule = await privacyService.addHiddenFromRule(req.user!.id, ruleType, matchValue);
    res.status(201).json({ success: true, message: 'Profile hide rule created', data: rule });
  } catch (err) {
    next(err);
  }
});

/**
 * Delete "Hide my profile from" rule
 */
privacyRouter.delete('/hidden-from/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await privacyService.deleteHiddenFromRule(req.user!.id, req.params.id!);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
