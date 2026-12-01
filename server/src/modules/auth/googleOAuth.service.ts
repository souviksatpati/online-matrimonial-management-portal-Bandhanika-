import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { CONSTANTS } from '../../config/constants.js';
import { hashPassword } from '../../utils/password.js';
import { generateMatrimonyId } from '../../utils/matrimonyId.js';
import { hashSha256 } from '../../utils/crypto.js';
import { sessionService, DeviceInfo } from '../session/session.service.js';
import {
  ConflictError,
  UnauthorizedError,
  AppError,
} from '../../utils/errors.js';
import { GoogleCompleteSignupInput } from './auth.schema.js';

export const GOOGLE_OAUTH_COOKIE = 'bandhanika_google_oauth';
export const GOOGLE_PENDING_COOKIE = 'bandhanika_google_pending';

export interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
}

interface SignedPendingPayload {
  googleId: string;
  email: string;
  fullName: string;
  exp: number;
}

interface SignedStatePayload {
  state: string;
  codeVerifier: string;
  exp: number;
}

export class GoogleOAuthService {
  isConfigured(): boolean {
    return Boolean(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET);
  }

  private signPayload(payload: object): string {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', config.SESSION_SECRET)
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  private verifySignedPayload<T extends { exp: number }>(token?: string): T | null {
    if (!token || !token.includes('.')) return null;
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', config.SESSION_SECRET)
      .update(encoded)
      .digest('base64url');

    const sigBuf = Buffer.from(sig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
      if (!parsed.exp || Date.now() > parsed.exp) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  createAuthorizationRequest(): { authUrl: string; stateCookieValue: string } {
    if (!this.isConfigured()) {
      throw new AppError('Google Sign-In is not configured on this server', 503, 'GOOGLE_NOT_CONFIGURED');
    }

    const state = crypto.randomBytes(24).toString('hex');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

    const stateCookieValue = this.signPayload({
      state,
      codeVerifier,
      exp: Date.now() + 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: config.GOOGLE_CLIENT_ID,
      redirect_uri: config.GOOGLE_CALLBACK_URL,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });

    return {
      authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      stateCookieValue,
    };
  }

  async exchangeCodeForUserInfo(code: string, state: string, stateCookie?: string): Promise<GoogleUserInfo> {
    const saved = this.verifySignedPayload<SignedStatePayload>(stateCookie);
    if (!saved || saved.state !== state) {
      throw new UnauthorizedError('Invalid or expired Google OAuth state. Please try again.');
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.GOOGLE_CLIENT_ID,
        client_secret: config.GOOGLE_CLIENT_SECRET,
        redirect_uri: config.GOOGLE_CALLBACK_URL,
        grant_type: 'authorization_code',
        code_verifier: saved.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      throw new UnauthorizedError('Failed to verify Google authorization code');
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new UnauthorizedError('Google did not return an access token');
    }

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      throw new UnauthorizedError('Failed to fetch Google user profile');
    }

    const userInfo = (await userRes.json()) as GoogleUserInfo;
    if (!userInfo.sub || !userInfo.email || !userInfo.email_verified) {
      throw new UnauthorizedError('Your Google account email must be verified to continue.');
    }

    return userInfo;
  }

  async handleGoogleUser(userInfo: GoogleUserInfo, deviceInfo: DeviceInfo) {
    const email = userInfo.email.toLowerCase();
    const matchedByGoogle = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM users WHERE google_id = ${userInfo.sub} LIMIT 1
    `;
    const existing = matchedByGoogle[0]
      ? await prisma.user.findUnique({ where: { id: matchedByGoogle[0].id } })
      : await prisma.user.findUnique({ where: { email } });

    if (!existing) {
      const pendingToken = this.signPayload({
        googleId: userInfo.sub,
        email,
        fullName: (userInfo.name || email.split('@')[0] || 'Applicant').slice(0, 100),
        exp: Date.now() + 15 * 60 * 1000,
      });
      return { status: 'NEW_USER' as const, pendingToken };
    }

    if (['suspended', 'banned', 'deactivated'].includes(existing.accountStatus.toLowerCase())) {
      return { status: 'RESTRICTED' as const };
    }

    // Link google_id & mark emailVerified if not yet linked
    await prisma.$executeRaw`
      UPDATE users SET google_id = COALESCE(google_id, ${userInfo.sub}) WHERE id = ${existing.id}
    `;

    if (!existing.emailVerified) {
      const shouldActivate =
        existing.mobileVerified && existing.accountStatus === CONSTANTS.ACCOUNT_STATUS.PENDING_VERIFICATION;
      const newLevel =
        existing.mobileVerified && existing.verificationLevel < CONSTANTS.VERIFICATION_LEVELS.CONTACT_VERIFIED
          ? CONSTANTS.VERIFICATION_LEVELS.CONTACT_VERIFIED
          : existing.verificationLevel;

      await prisma.user.update({
        where: { id: existing.id },
        data: {
          emailVerified: true,
          verificationLevel: newLevel,
          accountStatus: shouldActivate ? CONSTANTS.ACCOUNT_STATUS.ACTIVE : existing.accountStatus,
        },
      });
    }

    await prisma.user.update({
      where: { id: existing.id },
      data: { lastLoginAt: new Date() },
    });

    const session = await sessionService.createSession(existing.id, deviceInfo);

    await prisma.accountActivity.create({
      data: {
        userId: existing.id,
        eventType: 'google_login_success',
        ipHash: deviceInfo.ipHash,
        deviceInfo: { userAgent: deviceInfo.userAgent },
      },
    });

    return {
      status: 'LOGGED_IN' as const,
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
    };
  }

  getPendingSignup(pendingCookie?: string): { email: string; fullName: string } {
    const parsed = this.verifySignedPayload<SignedPendingPayload>(pendingCookie);
    if (!parsed) {
      throw new UnauthorizedError('Your Google sign-up session has expired. Please click Continue with Google again.');
    }
    return { email: parsed.email, fullName: parsed.fullName };
  }

  async completeGoogleSignup(
    pendingCookie: string | undefined,
    input: GoogleCompleteSignupInput,
    deviceInfo: DeviceInfo,
    ipAddress?: string,
    userAgent?: string
  ) {
    const pending = this.verifySignedPayload<SignedPendingPayload>(pendingCookie);
    if (!pending) {
      throw new UnauthorizedError('Your Google sign-up session has expired. Please click Continue with Google again.');
    }

    const email = pending.email.toLowerCase();
    const existingGoogle = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM users WHERE google_id = ${pending.googleId} LIMIT 1
    `;
    const existing = existingGoogle[0]
      ? await prisma.user.findUnique({ where: { id: existingGoogle[0].id } })
      : await prisma.user.findFirst({
          where: {
            OR: [{ email }, { mobile: input.mobile }],
          },
        });

    if (existing) {
      if (existing.mobile === input.mobile) {
        throw new ConflictError('An account with this mobile number already exists.');
      }
      throw new ConflictError('An account with this email or Google account already exists. Please sign in.');
    }

    // Generate strong unguessable password hash for OAuth-created account
    const randomSecret = crypto.randomBytes(32).toString('hex') + 'A1!';
    const passwordHash = await hashPassword(randomSecret);

    let matrimonyId = generateMatrimonyId();
    let collision = await prisma.user.findUnique({ where: { matrimonyId } });
    while (collision) {
      matrimonyId = generateMatrimonyId();
      collision = await prisma.user.findUnique({ where: { matrimonyId } });
    }

    const ipHash = ipAddress ? hashSha256(ipAddress) : undefined;
    const userAgentHash = userAgent ? hashSha256(userAgent) : undefined;

    const user = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = await tx.user.create({
        data: {
          matrimonyId,
          fullName: input.fullName,
          email,
          mobile: input.mobile,
          passwordHash,
          gender: input.gender,
          dateOfBirth: new Date(input.dateOfBirth),
          profileFor: input.profileFor,
          accountStatus: CONSTANTS.ACCOUNT_STATUS.PENDING_VERIFICATION,
          verificationLevel: CONSTANTS.VERIFICATION_LEVELS.REGISTERED,
          emailVerified: true,
          mobileVerified: false,
          lastLoginAt: new Date(),
        },
      });

      await tx.$executeRaw`
        UPDATE users SET google_id = ${pending.googleId} WHERE id = ${created.id}
      `;

      await tx.userConsent.createMany({
        data: [
          {
            userId: created.id,
            consentType: 'terms',
            version: config.TERMS_VERSION,
            accepted: true,
            acceptedAt: new Date(),
            ipHash,
            userAgentHash,
          },
          {
            userId: created.id,
            consentType: 'privacy',
            version: config.PRIVACY_VERSION,
            accepted: true,
            acceptedAt: new Date(),
            ipHash,
            userAgentHash,
          },
        ],
      });

      await tx.accountActivity.create({
        data: {
          userId: created.id,
          eventType: 'google_register_completed',
          ipHash,
          deviceInfo: userAgent ? { userAgent } : undefined,
        },
      });

      return created;
    });

    const session = await sessionService.createSession(user.id, deviceInfo);

    return {
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
      user: {
        id: user.id,
        matrimonyId: user.matrimonyId,
        fullName: user.fullName,
        email: user.email,
        accountStatus: user.accountStatus,
        verificationLevel: user.verificationLevel,
        emailVerified: user.emailVerified,
        mobileVerified: user.mobileVerified,
      },
    };
  }
}

export const googleOAuthService = new GoogleOAuthService();
