import { Request, Response, NextFunction, CookieOptions } from 'express';
import { authService } from './auth.service.js';
import {
  googleOAuthService,
  GOOGLE_OAUTH_COOKIE,
  PENDING_GOOGLE_COOKIE,
} from './googleOAuth.service.js';
import { sessionService } from '../session/session.service.js';
import { adminAuthService } from '../admin/admin.auth.service.js';
import { AuthorizationError, ConflictError, BadRequestError } from '../../utils/errors.js';
import { config } from '../../config/index.js';
import { prisma } from '../../services/prisma.js';
import { hashPassword } from '../../utils/password.js';
import { generateMatrimonyId } from '../../utils/matrimonyId.js';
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

  // 1b. Simple Email + Password Registration (creates account & signs in immediately)
  async emailRegister(req: Request, res: Response, next: NextFunction) {
    try {
      const { fullName, email, password, termsAccepted, privacyAccepted } = req.body as {
        fullName?: string;
        email?: string;
        password?: string;
        termsAccepted?: boolean;
        privacyAccepted?: boolean;
      };

      if (!termsAccepted || !privacyAccepted) {
        throw new BadRequestError('Please tick both consent checkboxes before registering.');
      }
      const cleanName = (fullName || '').trim();
      const cleanEmail = (email || '').trim().toLowerCase();
      if (cleanName.length < 2) {
        throw new BadRequestError('Full name must be at least 2 characters.');
      }
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        throw new BadRequestError('Please enter a valid email address.');
      }
      if (!password || password.length < 8) {
        throw new BadRequestError('Password must be at least 8 characters long.');
      }

      const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (existing) {
        throw new ConflictError('An account with this email already exists. Please sign in instead.');
      }

      const passwordHash = await hashPassword(password);
      const matrimonyId = generateMatrimonyId();
      const now = new Date();
      const ipAddress = req.ip || req.socket.remoteAddress;
      const userAgent = req.get('user-agent');
      const ipHash = ipAddress ? hashSha256(ipAddress) : null;
      const userAgentHash = userAgent ? hashSha256(userAgent) : null;

      const created = await prisma.$transaction(async (tx: typeof prisma) => {
        const u = await tx.user.create({
          data: {
            matrimonyId,
            fullName: cleanName,
            email: cleanEmail,
            passwordHash,
            accountStatus: 'ACTIVE',
            emailVerified: true,
            mobileVerified: false,
            verificationLevel: 1,
            lastLoginAt: now,
          },
        });
        await tx.userConsent.createMany({
          data: [
            {
              userId: u.id,
              consentType: 'terms',
              version: config.TERMS_VERSION,
              accepted: true,
              acceptedAt: now,
              ipHash,
              userAgentHash,
            },
            {
              userId: u.id,
              consentType: 'privacy',
              version: config.PRIVACY_VERSION,
              accepted: true,
              acceptedAt: now,
              ipHash,
              userAgentHash,
            },
          ],
        });
        return u;
      });

      const deviceInfo = getDeviceInfo(req);
      const session = await sessionService.createSession(created.id, deviceInfo);
      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, session.sessionToken, getSessionCookieOptions());
      res.status(201).json({
        success: true,
        data: { expiresAt: session.expiresAt },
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
        hasPassword: user.hasPassword,
        hasGoogle: Boolean(user.googleId),
      },
    });
  }

  // 14b. Set or change password for authenticated user
  async setPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, error: { message: 'Unauthorized' } });
        return;
      }
      const { password } = req.body as { password?: string };
      const data = await authService.setAccountPassword(req.user.id, password || '');
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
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
        devLoginEnabled: googleOAuthService.isDevLoginEnabled(),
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

    const { authUrl, stateCookieValue } = googleOAuthService.createAuthorizationRequest(consentAccepted);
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
      const { userInfo, consentAccepted, flow } = await googleOAuthService.exchangeCodeForUserInfo(
        code,
        state,
        stateCookie
      );

      if (flow === 'admin') {
        try {
          const { token } = await adminAuthService.loginWithGoogle(userInfo.email, userInfo.name, req);
          const cookieName = config.ADMIN_COOKIE_NAME || 'bandhanika_admin_session';
          const ttlHours = config.ADMIN_SESSION_TTL_HOURS || 8;
          res.cookie(cookieName, token, {
            httpOnly: true,
            secure: config.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: ttlHours * 3600 * 1000,
            path: '/',
          });
          res.redirect(`${config.CLIENT_APP_URL}/admin/dashboard`);
        } catch (adminErr) {
          const errCode = adminErr instanceof AuthorizationError ? 'not_admin_account' : 'google_auth_failed';
          res.redirect(`${config.CLIENT_APP_URL}/admin/login?error=${errCode}`);
        }
        return;
      }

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

      if (result.status === 'NEEDS_CONSENT') {
        const pendingCookieVal = googleOAuthService.signPendingGoogleUser(userInfo);
        res.cookie(PENDING_GOOGLE_COOKIE, pendingCookieVal, {
          httpOnly: true,
          secure: config.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 10 * 60 * 1000,
          path: '/',
        });
        res.redirect(`${config.CLIENT_APP_URL}/login?welcome=google`);
        return;
      }

      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, result.sessionToken, getSessionCookieOptions());
      res.redirect(
        result.needsPasswordPrompt
          ? `${config.CLIENT_APP_URL}/dashboard?setupPassword=1`
          : `${config.CLIENT_APP_URL}/dashboard`
      );
    } catch {
      res.redirect(`${config.CLIENT_APP_URL}/login?error=google_auth_failed`);
    }
  }

  // 18b. Complete New Google Account Consent (POST /api/auth/google/complete)
  async googleCompleteConsent(req: Request, res: Response, next: NextFunction) {
    try {
      const pendingToken = req.cookies?.[PENDING_GOOGLE_COOKIE] as string | undefined;
      const pendingUser = googleOAuthService.verifyPendingGoogleUser(pendingToken);
      if (!pendingUser) {
        throw new BadRequestError('Google verification session expired. Please click Continue with Google again.');
      }

      const { termsAccepted, privacyAccepted } = req.body as {
        termsAccepted?: boolean;
        privacyAccepted?: boolean;
      };
      if (!termsAccepted || !privacyAccepted) {
        throw new BadRequestError('Please accept both Terms of Service and Privacy Notice to create your account.');
      }

      const deviceInfo = getDeviceInfo(req);
      const result = await googleOAuthService.handleGoogleUser(pendingUser, deviceInfo, {
        consentAccepted: true,
        ipAddress: req.ip || req.socket.remoteAddress,
        userAgent: req.get('user-agent'),
      });

      res.clearCookie(PENDING_GOOGLE_COOKIE, { path: '/' });

      if (result.status !== 'LOGGED_IN') {
        throw new BadRequestError('Could not complete Google registration.');
      }

      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, result.sessionToken, getSessionCookieOptions());
      res.status(201).json({
        success: true,
        data: {
          isNewUser: true,
          needsPasswordPrompt: true,
          expiresAt: result.expiresAt,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // 19. Demo Accounts List (GET /api/auth/demo-accounts)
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
      const result = await googleOAuthService.demoLogin(
        email || '',
        password || '',
        Boolean(termsAccepted && privacyAccepted),
        deviceInfo,
        req.ip || req.socket.remoteAddress,
        req.get('user-agent')
      );

      res.cookie(CONSTANTS.SESSION_COOKIE_NAME, result.sessionToken, getSessionCookieOptions());
      res.json({
        success: true,
        data: { expiresAt: result.expiresAt },
      });
    } catch (error) {
      next(error);
    }
  }

  // 21. Dev-Only User Picker (GET /api/auth/dev-users)
  async getDevUsers(_req: Request, res: Response, next: NextFunction) {
    try {
      const users = await googleOAuthService.listDevUsers();
      res.json({ success: true, data: users });
    } catch (error) {
      next(error);
    }
  }

  // 20. Dev-Only Login (POST /api/auth/dev-login)
  async devLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const { target, termsAccepted, privacyAccepted } = req.body as {
        target?: string;
        termsAccepted?: boolean;
        privacyAccepted?: boolean;
      };
      const deviceInfo = getDeviceInfo(req);
      const result = await googleOAuthService.devLogin(
        target || '',
        Boolean(termsAccepted && privacyAccepted),
        deviceInfo,
        req.ip || req.socket.remoteAddress,
        req.get('user-agent')
      );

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
