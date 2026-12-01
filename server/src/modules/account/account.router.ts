import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { accountService } from './account.service.js';

export const accountRouter = Router();

// ─── Public Recovery Endpoints (Safe 72h Cooling-Off) ─────────────────────────
accountRouter.post('/recovery/request', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    const result = await accountService.requestAccountRecovery(email);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/recovery/complete', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { recoveryId, token, newPassword } = req.body;
    const result = await accountService.completeAccountRecovery(recoveryId, token, newPassword);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ─── Protected Account Endpoints (Require Auth) ──────────────────────────────
accountRouter.use(requireAuth);

accountRouter.post('/change-password', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await accountService.changePassword(req.user!.id, currentPassword, newPassword);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/2fa/setup', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await accountService.setupTotp(req.user!.id);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/2fa/enable', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { secret, code } = req.body;
    const result = await accountService.enableTotp(req.user!.id, secret, code);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/2fa/disable', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { currentPassword } = req.body;
    const result = await accountService.disableTotp(req.user!.id, currentPassword);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/pause', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await accountService.pauseProfile(req.user!.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/reactivate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await accountService.reactivateProfile(req.user!.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/deactivate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reason } = req.body;
    const result = await accountService.deactivateAccount(req.user!.id, reason);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/deletion-request', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { password, reason } = req.body;
    const result = await accountService.requestAccountDeletion(req.user!.id, password, reason);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/deletion-cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await accountService.cancelAccountDeletion(req.user!.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/mark-matched', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { outcome, successStoryConsent, storyText } = req.body;
    const result = await accountService.markFoundMatch(req.user!.id, outcome, successStoryConsent, storyText);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

accountRouter.get('/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await accountService.exportPersonalData(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

accountRouter.post('/consent-withdraw', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { consentType } = req.body;
    const result = await accountService.withdrawConsent(req.user!.id, consentType);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
