import { Request, Response, NextFunction, CookieOptions } from 'express';
import { authService } from './auth.service.js';
import {
  googleOAuthService,
  GOOGLE_OAUTH_COOKIE,
} from './googleOAuth.service.js';
import { sessionService } from '../session/session.service.js';
import { config } from '../../config/index.js';
import { CONSTANTS } from '../../config/constants.js';
import { generateCsrfToken } from '../../middleware/csrf.js';
import { hashSha256 } from '../../utils/crypto.js';
import {
  RegisterSchema,
  LoginSchema,
  MobileLoginRequestSchema,
  MobileLoginVerifySchema,
  VerifyEmailSchema,
  VerifyMobileSchema,
  ResendOtpSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from './auth.schema.js';

const getSessionCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: config.SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
  path: '/',
});

const getDeviceInfo = (req: Request) => {
  const userAgent = req.get('user-agent') || 'Unknown';
  const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
  return {
    userAgent,
    ipHash: hashSha256(ipAddress),
  };
};

export class AuthController {
  // 1. Register
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedInput = RegisterSchema.parse(req.body);
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = req.get('user-agent');

      const result = await authService.register(validatedInput, ipAddress, userAgent);

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // 2. Resend OTP
  async resendOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { channel } = ResendOtpSchema.parse(req.body);
      const userId = req.body.userId || req.user?.id;
      if (!userId) {
        res.status(400).json({
          success: false,
          error: { code: 'USER_ID_REQUIRED', message: 'User ID is required to resend verification code' },
        });
        return;
      }

      const result = await authService.resendOtp(userId, channel);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // 3. Verify Email OTP
  async verifyEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { otp } = VerifyEmailSchema.parse(req.body);
      const userId = req.body.userId || req.user?.id;
      if (!userId) {
        res.status(400).json({
          success: false,
          error: { code: 'USER_ID_REQUIRED', message: 'User ID is required to verify email' },
        });
        return;
      }

      const result = await authService.verifyEmail(userId, otp);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // 4. Verify Mobile OTP
  async verifyMobile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { otp } = VerifyMobileSchema.parse(req.body);
      const userId = req.body.userId || req.user?.id;
      if (!userId) {
        res.status(400).json({
          success: false,
          error: { code: 'USER_ID_REQUIRED', message: 'User ID is required to verify mobile' },
        });
        return;
      }

      const result = await authService.verifyMobile(userId, otp);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // 5. Password Login
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedInput = LoginSchema.parse(req.body);
      const deviceInfo = getDeviceInfo(req);

      const result = await authService.login(validatedInput, deviceInfo);

      // Set HttpOnly, SameSite session cookie
      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, result.sessionToken, getSessionCookieOptions());

      res.json({
        success: true,
        data: {
          user: result.user,
          expiresAt: result.expiresAt,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // 6. Mobile Login OTP Request
  async requestMobileLoginOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { mobile } = MobileLoginRequestSchema.parse(req.body);
      const result = await authService.requestMobileLoginOtp(mobile);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // 7. Verify Mobile Login OTP
  async verifyMobileLoginOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const { mobile, otp } = MobileLoginVerifySchema.parse(req.body);
      const deviceInfo = getDeviceInfo(req);

      const result = await authService.verifyMobileLoginOtp(mobile, otp, deviceInfo);

      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, result.sessionToken, getSessionCookieOptions());

      res.json({
        success: true,
        data: {
          user: result.user,
          expiresAt: result.expiresAt,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // 8. Logout
  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.session && req.user) {
        await sessionService.revokeSession(req.session.id, req.user.id, 'logout');
      }

      res.clearCookie(CONSTANTS.SESSION_COOKIE_NAME, { path: '/' });
      res.json({
        success: true,
        message: 'Successfully logged out.',
      });
    } catch (error) {
      next(error);
    }
  }

  // 9. Forgot Password
  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { identifier } = ForgotPasswordSchema.parse(req.body);
      const result = await authService.forgotPassword(identifier);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  // 10. Reset Password
  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedInput = ResetPasswordSchema.parse(req.body);
      const deviceInfo = getDeviceInfo(req);

      const result = await authService.resetPassword(validatedInput, deviceInfo);

      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, result.sessionToken, getSessionCookieOptions());

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  }

  // 11. List Active Sessions
  async getSessions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
        return;
      }
      const sessions = await sessionService.listUserSessions(req.user.id, req.session?.id);
      res.json({ success: true, data: sessions });
    } catch (error) {
      next(error);
    }
  }

  // 12. Revoke a Specific Session
  async revokeSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
        return;
      }
      const { sessionId } = req.params;
      if (!sessionId) {
        res.status(400).json({ success: false, error: { message: 'Session ID is required' } });
        return;
      }

      await sessionService.revokeSession(sessionId, req.user.id, 'manual');

      // If user revoked their current session, clear their cookie
      if (req.session?.id === sessionId) {
        res.clearCookie(CONSTANTS.SESSION_COOKIE_NAME, { path: '/' });
      }

      res.json({ success: true, message: 'Session revoked successfully.' });
    } catch (error) {
      next(error);
    }
  }

  // 13. Revoke All Other Sessions
  async revokeAllOtherSessions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
        return;
      }
      await sessionService.revokeAllSessions(req.user.id, 'manual');
      res.clearCookie(CONSTANTS.SESSION_COOKIE_NAME, { path: '/' });
      res.json({ success: true, message: 'All sessions revoked. Please log in again.' });
    } catch (error) {
      next(error);
    }
  }

  // 14. Current Authenticated User (GET /api/auth/me)
  async getMe(req: Request, res: Response): Promise<void> {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
      return;
    }
    res.json({
      success: true,
      data: {
        id: user.id,
        matrimonyId: user.matrimonyId,
        fullName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        verificationLevel: user.verificationLevel,
        emailVerified: user.emailVerified,
        mobileVerified: user.mobileVerified,
        accountStatus: user.accountStatus,
      },
    });
  }

  // 15. CSRF Token
  getCsrfToken(req: Request, res: Response) {
    const csrfToken = generateCsrfToken(req, res);
    res.json({
      success: true,
      csrfToken,
    });
  }

  // 16. Auth UI Config (GET /api/auth/config)
  getAuthConfig(_req: Request, res: Response) {
    res.json({
      success: true,
      data: {
        googleEnabled: googleOAuthService.isConfigured(),
        demoLoginEnabled: googleOAuthService.isDemoLoginEnabled(),
      },
    });
  }

  // 17. Google OAuth Start (GET /api/auth/google)
  googleAuthStart(req: Request, res: Response) {
    if (!googleOAuthService.isConfigured()) {
      res.redirect(`${config.CLIENT_APP_URL}/login?error=google_not_configured`);
      return;
    }

    const consentAccepted =
      req.query.termsAccepted === 'true' && req.query.privacyAccepted === 'true';

    if (!consentAccepted) {
      res.redirect(`${config.CLIENT_APP_URL}/login?error=consent_required`);
      return;
    }

    const { authUrl, stateCookieValue } = googleOAuthService.createAuthorizationRequest(true);
    res.cookie(GOOGLE_OAUTH_COOKIE, stateCookieValue, {
      httpOnly: true,
      secure: config.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 10 * 60 * 1000,
      path: '/',
    });
    res.redirect(authUrl);
  }

  // 18. Google OAuth Callback (GET /api/auth/google/callback)
  async googleAuthCallback(req: Request, res: Response) {
    const stateCookie = req.cookies?.[GOOGLE_OAUTH_COOKIE] as string | undefined;
    res.clearCookie(GOOGLE_OAUTH_COOKIE, { path: '/' });

    if (req.query.error) {
      res.redirect(`${config.CLIENT_APP_URL}/login?error=google_cancelled`);
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';

    if (!code || !state) {
      res.redirect(`${config.CLIENT_APP_URL}/login?error=google_invalid_request`);
      return;
    }

    try {
      const { userInfo, consentAccepted } = await googleOAuthService.exchangeCodeForUserInfo(
        code,
        state,
        stateCookie
      );
      const deviceInfo = getDeviceInfo(req);
      const result = await googleOAuthService.handleGoogleUser(userInfo, deviceInfo, {
        consentAccepted,
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent'),
      });

      if (result.status === 'RESTRICTED') {
        res.redirect(`${config.CLIENT_APP_URL}/login?error=account_restricted`);
        return;
      }

      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, result.sessionToken, getSessionCookieOptions());
      res.redirect(`${config.CLIENT_APP_URL}/dashboard`);
    } catch {
      res.redirect(`${config.CLIENT_APP_URL}/login?error=google_auth_failed`);
    }
  }

  // 19. Demo Accounts Picker (GET /api/auth/demo-accounts)
  async getDemoAccounts(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await googleOAuthService.listDemoAccounts();
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  // 20. Demo Credentials Login (POST /api/auth/demo-login)
  async demoLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, termsAccepted, privacyAccepted } = req.body as {
        email?: string;
        password?: string;
        termsAccepted?: boolean;
        privacyAccepted?: boolean;
      };
      const deviceInfo = getDeviceInfo(req);
      const result = await googleOAuthService.demoLogin({
        email: email || '',
        password: password || '',
        termsAccepted: Boolean(termsAccepted),
        privacyAccepted: Boolean(privacyAccepted),
        deviceInfo,
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent'),
      });

      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, result.sessionToken, getSessionCookieOptions());
      res.json({
        success: true,
        data: { expiresAt: result.expiresAt },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
