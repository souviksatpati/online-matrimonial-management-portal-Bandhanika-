import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { profileController } from './profile.controller.js';

export const profileRouter = Router();

// All profile routes require authentication and operate strictly on req.user.id
profileRouter.use(requireAuth);

profileRouter.get('/', (req, res, next) => profileController.getProfile(req, res, next));
profileRouter.put('/', (req, res, next) => profileController.saveDraft(req, res, next));
profileRouter.put('/draft', (req, res, next) => profileController.saveDraft(req, res, next));
profileRouter.patch('/section/:section', (req, res, next) => profileController.saveSection(req, res, next));
profileRouter.get('/completeness', (req, res, next) => profileController.getCompleteness(req, res, next));
profileRouter.post('/publish', (req, res, next) => profileController.publish(req, res, next));
profileRouter.post('/mobile-otp/request', (req, res, next) => profileController.requestMobileOtp(req, res, next));
profileRouter.post('/mobile-otp/verify', (req, res, next) => profileController.verifyMobileOtp(req, res, next));
