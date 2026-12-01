import { NextFunction, Request, Response, Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../../middleware/auth.js';
import { otpRateLimiter } from '../../middleware/rateLimiter.js';
import { config } from '../../config/index.js';
import { AppError, UnauthorizedError } from '../../utils/errors.js';
import { verificationService } from './verification.service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.VERIFICATION_SELFIE_MAX_BYTES, files: 1 },
});

function handleSelfieUpload(req: Request, res: Response, next: NextFunction) {
  upload.single('selfie')(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      return next(
        new AppError(
          error.code === 'LIMIT_FILE_SIZE'
            ? `Selfie image must be ${Math.ceil(config.VERIFICATION_SELFIE_MAX_BYTES / (1024 * 1024))} MB or less.`
            : 'A single selfie image is required.',
          400
        )
      );
    }
    if (error) return next(error);
    next();
  });
}

export const verificationRouter = Router();
verificationRouter.use(requireAuth);

verificationRouter.get('/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    res.json({ success: true, data: await verificationService.getStatus(req.user.id) });
  } catch (error) {
    next(error);
  }
});

verificationRouter.post(
  '/photo/start',
  handleSelfieUpload,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new UnauthorizedError();
      if (!req.file) throw new AppError('Choose a selfie image to submit.', 400);
      const data = await verificationService.submitPhoto(req.user.id, req.file.buffer, req.body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

verificationRouter.post('/id/start', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = await verificationService.submitId(req.user.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

verificationRouter.post(
  '/requests/:requestId/appeal',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const data = await verificationService.appeal(req.user.id, req.params.requestId || '', req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

verificationRouter.post(
  '/mobile-change/start',
  otpRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const data = await verificationService.startMobileChange(req.user.id, req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

verificationRouter.post(
  '/mobile-change/confirm',
  otpRateLimiter,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const data = await verificationService.confirmMobileChange(req.user.id, req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);
