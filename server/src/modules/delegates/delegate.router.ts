import { NextFunction, Request, Response, Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { otpRateLimiter } from '../../middleware/rateLimiter.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { delegateService } from './delegate.service.js';

export const delegateRouter = Router();
delegateRouter.use(requireAuth);

function actorId(req: Request): string {
  if (!req.user) throw new UnauthorizedError();
  return req.user.id;
}

delegateRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await delegateService.list(actorId(req)) });
  } catch (error) {
    next(error);
  }
});

delegateRouter.get('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await delegateService.getOwnerSettings(actorId(req)) });
  } catch (error) {
    next(error);
  }
});

delegateRouter.post('/invite', otpRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await delegateService.invite(actorId(req), req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

delegateRouter.post(
  '/:delegateId/consent-code',
  otpRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.resendConsentCode(actorId(req), req.params.delegateId || '');
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.post(
  '/:delegateId/consent',
  otpRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.consent(
        actorId(req),
        req.params.delegateId || '',
        req.body
      );
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.patch(
  '/:delegateId/scopes',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.updateScopes(
        actorId(req),
        req.params.delegateId || '',
        req.body
      );
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.delete('/:delegateId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await delegateService.revoke(actorId(req), req.params.delegateId || '');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

delegateRouter.get('/acting', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, data: await delegateService.getActingGrants(actorId(req)) });
  } catch (error) {
    next(error);
  }
});

delegateRouter.get(
  '/acting/:ownerUserId/profile',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.getActingProfile(
        actorId(req),
        req.params.ownerUserId || ''
      );
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.put(
  '/acting/:ownerUserId/profile',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.editActingProfile(
        actorId(req),
        req.params.ownerUserId || '',
        req.body
      );
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.get(
  '/acting/:ownerUserId/interests',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.getActingInterests(
        actorId(req),
        req.params.ownerUserId || ''
      );
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.post(
  '/acting/:ownerUserId/interests/:interestId/respond',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.respondToInterest(
        actorId(req),
        req.params.ownerUserId || '',
        req.params.interestId || '',
        req.body
      );
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.patch(
  '/family-assisted-label',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.setFamilyAssistedLabel(actorId(req), req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.post(
  '/profile-consent/start',
  otpRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.startProfileConsent(actorId(req));
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

delegateRouter.post(
  '/profile-consent/confirm',
  otpRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await delegateService.confirmProfileConsent(actorId(req), req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);
