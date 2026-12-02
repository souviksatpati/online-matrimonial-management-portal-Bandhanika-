import { Request, Response, NextFunction } from 'express';
import { profileService } from './profile.service.js';
import { PublishProfileSchema, MobileOtpRequestSchema, MobileOtpVerifySchema } from './profile.validation.js';
import { UnauthorizedError } from '../../utils/errors.js';

export class ProfileController {
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const data = await profileService.getProfile(req.user.id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async saveDraft(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const data = await profileService.saveDraft(req.user.id, req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async saveSection(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const section = req.params.section || '';
      const data = await profileService.saveSection(req.user.id, section, req.body);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getCompleteness(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const data = await profileService.getCompleteness(req.user.id);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async publish(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const parsed = PublishProfileSchema.parse(req.body || {});
      const data = await profileService.publishProfile(req.user.id, parsed.accuracyConfirmed);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async requestMobileOtp(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const { mobile } = MobileOtpRequestSchema.parse(req.body);
      const data = await profileService.requestMobileOtp(req.user.id, mobile);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async verifyMobileOtp(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) throw new UnauthorizedError('Authentication required.');
      const { otp } = MobileOtpVerifySchema.parse(req.body);
      const data = await profileService.verifyMobileOtp(req.user.id, otp);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}

export const profileController = new ProfileController();
