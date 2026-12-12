import { Router } from 'express';
import { authController } from './auth.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import {
  registerRateLimiter,
  loginRateLimiter,
  otpRateLimiter,
  passwordResetRateLimiter,
} from '../../middleware/rateLimiter.js';

export const authRouter = Router();

// CSRF Token endpoint
authRouter.get('/csrf-token', (req, res) => authController.getCsrfToken(req, res));

// Registration & Verification
authRouter.post('/register', registerRateLimiter, (req, res, next) => authController.register(req, res, next));
authRouter.post('/email-register', registerRateLimiter, (req, res, next) => authController.emailRegister(req, res, next));
authRouter.post('/resend-otp', otpRateLimiter, (req, res, next) => authController.resendOtp(req, res, next));
authRouter.post('/verify-email', otpRateLimiter, (req, res, next) => authController.verifyEmail(req, res, next));
authRouter.post('/verify-mobile', otpRateLimiter, (req, res, next) => authController.verifyMobile(req, res, next));

// Login & Authentication
authRouter.get('/config', (req, res) => authController.getAuthConfig(req, res));
authRouter.post('/login', loginRateLimiter, (req, res, next) => authController.login(req, res, next));
authRouter.get('/google', loginRateLimiter, (req, res) => authController.googleAuthStart(req, res));
authRouter.get('/google/callback', loginRateLimiter, (req, res) =>
  authController.googleAuthCallback(req, res)
);
authRouter.post('/google/complete', registerRateLimiter, (req, res, next) =>
  authController.googleCompleteConsent(req, res, next)
);
authRouter.get('/demo-accounts', (req, res, next) => authController.getDemoAccounts(req, res, next));
authRouter.post('/demo-login', loginRateLimiter, (req, res, next) =>
  authController.demoLogin(req, res, next)
);
authRouter.get('/dev-users', (req, res, next) => authController.getDevUsers(req, res, next));
authRouter.post('/dev-login', loginRateLimiter, (req, res, next) =>
  authController.devLogin(req, res, next)
);
authRouter.post('/login-otp/request', otpRateLimiter, (req, res, next) =>
  authController.requestMobileLoginOtp(req, res, next)
);
authRouter.post('/login-otp/verify', otpRateLimiter, (req, res, next) =>
  authController.verifyMobileLoginOtp(req, res, next)
);

// Password Management
authRouter.post('/forgot-password', passwordResetRateLimiter, (req, res, next) =>
  authController.forgotPassword(req, res, next)
);
authRouter.post('/reset-password', passwordResetRateLimiter, (req, res, next) =>
  authController.resetPassword(req, res, next)
);

// Session & Account Controls (Requires Authentication)
authRouter.get('/me', requireAuth, (req, res) => authController.getMe(req, res));
authRouter.post('/set-password', requireAuth, passwordResetRateLimiter, (req, res, next) =>
  authController.setPassword(req, res, next)
);
authRouter.post('/logout', requireAuth, (req, res, next) => authController.logout(req, res, next));
authRouter.get('/sessions', requireAuth, (req, res, next) => authController.getSessions(req, res, next));
authRouter.delete('/sessions/:sessionId', requireAuth, (req, res, next) =>
  authController.revokeSession(req, res, next)
);
authRouter.delete('/sessions', requireAuth, (req, res, next) =>
  authController.revokeAllOtherSessions(req, res, next)
);

