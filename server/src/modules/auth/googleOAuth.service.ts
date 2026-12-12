import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { CONSTANTS } from '../../config/constants.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { generateMatrimonyId } from '../../utils/matrimonyId.js';
import { hashSha256 } from '../../utils/crypto.js';
import { sessionService, DeviceInfo } from '../session/session.service.js';
import {
  BadRequestError,
  UnauthorizedError,
  AppError,
  ForbiddenError,
  NotFoundError,
} from '../../utils/errors.js';

export const GOOGLE_OAUTH_COOKIE = 'bandhanika_google_oauth';
export const PENDING_GOOGLE_COOKIE = 'bandhanika_pending_google';

export interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
}

interface SignedStatePayload {
  state: string;
  nonce: string;
  codeVerifier: string;
  consentAccepted: boolean;
  flow?: 'applicant' | 'admin';
  exp: number;
}

interface GoogleJwk {
  kid: string;
  kty: string;
  alg?: string;
  n?: string;
  e?: string;
}

interface IdTokenPayload {
  iss?: string;
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  nonce?: string;
  exp?: number;
}

export class GoogleOAuthService {
  getRedirectUri(): string {
    return config.GOOGLE_REDIRECT_URI || config.GOOGLE_CALLBACK_URL;
  }

  isConfigured(): boolean {
    return Boolean(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET);
  }

  isDevLoginEnabled(): boolean {
    return config.NODE_ENV === 'development' && config.ENABLE_DEV_LOGIN === true;
  }

  isDemoLoginEnabled(): boolean {
    return config.DEMO_LOGIN_ENABLED === true && Boolean(config.DEMO_SHARED_PASSWORD);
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

  signPendingGoogleUser(userInfo: GoogleUserInfo): string {
    return this.signPayload({
      sub: userInfo.sub,
      email: userInfo.email.trim().toLowerCase(),
      email_verified: true,
      name: userInfo.name,
      exp: Date.now() + 10 * 60 * 1000,
    });
  }

  verifyPendingGoogleUser(token?: string): GoogleUserInfo | null {
    const parsed = this.verifySignedPayload<GoogleUserInfo & { exp: number }>(token);
    if (!parsed || !parsed.sub || !parsed.email) return null;
    return {
      sub: parsed.sub,
      email: parsed.email.trim().toLowerCase(),
      email_verified: true,
      name: parsed.name,
    };
  }

  createAuthorizationRequest(
    consentAccepted: boolean,
    flow: 'applicant' | 'admin' = 'applicant'
  ): { authUrl: string; stateCookieValue: string } {
    if (!this.isConfigured()) {
      throw new AppError('Google Sign-In is not configured on this server', 503, 'GOOGLE_NOT_CONFIGURED');
    }

    const state = crypto.randomBytes(24).toString('hex');
    const nonce = crypto.randomBytes(24).toString('hex');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

    const stateCookieValue = this.signPayload({
      state,
      nonce,
      codeVerifier,
      consentAccepted,
      flow,
      exp: Date.now() + 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: config.GOOGLE_CLIENT_ID,
      redirect_uri: this.getRedirectUri(),
      response_type: 'code',
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });

    return {
      authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      stateCookieValue,
    };
  }

  async verifyIdToken(idToken: string, expectedNonce: string): Promise<GoogleUserInfo> {
    const parts = idToken.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedError('Invalid Google ID token format');
    }

    const [headerB64, payloadB64, sigB64] = parts as [string, string, string];
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      kid?: string;
      alg?: string;
    };

    if (header.alg !== 'RS256' || !header.kid) {
      throw new UnauthorizedError('Unsupported Google ID token algorithm');
    }

    const jwksRes = await fetch('https://www.googleapis.com/oauth2/v3/certs');
    if (!jwksRes.ok) {
      throw new UnauthorizedError('Failed to retrieve Google public keys');
    }

    const jwks = (await jwksRes.json()) as { keys?: GoogleJwk[] };
    const matchingKey = jwks.keys?.find((k) => k.kid === header.kid);
    if (!matchingKey) {
      throw new UnauthorizedError('Google signing key not found');
    }

    const publicKey = crypto.createPublicKey({
      key: matchingKey as unknown as crypto.JsonWebKey,
      format: 'jwk',
    });

    const isValidSig = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${headerB64}.${payloadB64}`, 'utf8'),
      publicKey,
      Buffer.from(sigB64, 'base64url')
    );

    if (!isValidSig) {
      throw new UnauthorizedError('Invalid Google ID token signature');
    }

    const claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as IdTokenPayload;
    const validIssuers = ['https://accounts.google.com', 'accounts.google.com'];

    if (!claims.iss || !validIssuers.includes(claims.iss)) {
      throw new UnauthorizedError('Invalid Google ID token issuer');
    }
    if (claims.aud !== config.GOOGLE_CLIENT_ID) {
      throw new UnauthorizedError('Invalid Google ID token audience');
    }
    if (!claims.exp || claims.exp * 1000 <= Date.now()) {
      throw new UnauthorizedError('Google ID token has expired');
    }
    if (claims.nonce !== expectedNonce) {
      throw new UnauthorizedError('Google ID token nonce mismatch');
    }
    if (!claims.sub || !claims.email || claims.email_verified !== true) {
      throw new UnauthorizedError('Your Google account email must be verified to continue.');
    }

    return {
      sub: claims.sub,
      email: claims.email,
      email_verified: true,
      name: claims.name,
    };
  }

  async exchangeCodeForUserInfo(
    code: string,
    state: string,
    stateCookie?: string
  ): Promise<{ userInfo: GoogleUserInfo; consentAccepted: boolean; flow: 'applicant' | 'admin' }> {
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
        redirect_uri: this.getRedirectUri(),
        grant_type: 'authorization_code',
        code_verifier: saved.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      throw new UnauthorizedError('Failed to verify Google authorization code');
    }

    const tokenData = (await tokenRes.json()) as { id_token?: string };
    if (!tokenData.id_token) {
      throw new UnauthorizedError('Google did not return an ID token');
    }

    const userInfo = await this.verifyIdToken(tokenData.id_token, saved.nonce);
    // Tokens are never stored
    return { userInfo, consentAccepted: saved.consentAccepted, flow: saved.flow || 'applicant' };
  }

  async handleGoogleUser(
    userInfo: GoogleUserInfo,
    deviceInfo: DeviceInfo,
    options?: { consentAccepted?: boolean; ipAddress?: string; userAgent?: string }
  ) {
    const email = userInfo.email.trim().toLowerCase();
    const matchedByGoogle = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM users WHERE google_id = ${userInfo.sub} LIMIT 1
    `;
    const matchedByEmail = matchedByGoogle[0]
      ? []
      : await prisma.$queryRaw<{ id: string }[]>`
          SELECT id FROM users WHERE LOWER(TRIM(email)) = ${email} LIMIT 1
        `;
    const matchedId = matchedByGoogle[0]?.id || matchedByEmail[0]?.id;
    const existing = matchedId
      ? await prisma.user.findUnique({ where: { id: matchedId } })
      : null;

    if (existing) {
      if (['suspended', 'banned', 'deactivated'].includes(existing.accountStatus.toLowerCase())) {
        return { status: 'RESTRICTED' as const };
      }

      await prisma.$executeRaw`
        UPDATE users SET google_id = COALESCE(google_id, ${userInfo.sub}) WHERE id = ${existing.id}
      `;

      if (!existing.emailVerified) {
        const shouldActivate =
          existing.accountStatus === CONSTANTS.ACCOUNT_STATUS.PENDING_VERIFICATION;
        const newLevel = Math.max(
          existing.verificationLevel,
          CONSTANTS.VERIFICATION_LEVELS.REGISTERED
        );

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
        isNewUser: false,
        needsPasswordPrompt: !existing.hasPassword,
        sessionToken: session.sessionToken,
        expiresAt: session.expiresAt,
      };
    }

    // New user: require explicit consent screen before creating the account
    if (!options?.consentAccepted) {
      return {
        status: 'NEEDS_CONSENT' as const,
      };
    }

    const randomSecret = crypto.randomBytes(32).toString('hex') + 'A1!';
    const passwordHash = await hashPassword(randomSecret);

    let matrimonyId = generateMatrimonyId();
    let collision = await prisma.user.findUnique({ where: { matrimonyId } });
    while (collision) {
      matrimonyId = generateMatrimonyId();
      collision = await prisma.user.findUnique({ where: { matrimonyId } });
    }

    const ipHash = options.ipAddress ? hashSha256(options.ipAddress) : deviceInfo.ipHash;
    const userAgentHash = options.userAgent ? hashSha256(options.userAgent) : undefined;
    const displayName = (userInfo.name || email.split('@')[0] || 'Applicant').slice(0, 100);

    const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const userId = crypto.randomUUID();
      const now = new Date();
      await tx.$executeRaw`
        INSERT INTO users (
          id, matrimony_id, full_name, email, google_id, password_hash, has_password,
          account_status, verification_level, email_verified, mobile_verified,
          last_login_at, created_at, updated_at
        ) VALUES (
          ${userId}, ${matrimonyId}, ${displayName}, ${email}, ${userInfo.sub}, ${passwordHash}, false,
          ${CONSTANTS.ACCOUNT_STATUS.ACTIVE}, ${CONSTANTS.VERIFICATION_LEVELS.CONTACT_VERIFIED},
          true, false, ${now}, ${now}, ${now}
        )
      `;

      await tx.userConsent.createMany({
        data: [
          {
            userId,
            consentType: 'terms',
            version: config.TERMS_VERSION,
            accepted: true,
            acceptedAt: now,
            ipHash,
            userAgentHash,
          },
          {
            userId,
            consentType: 'privacy',
            version: config.PRIVACY_VERSION,
            accepted: true,
            acceptedAt: now,
            ipHash,
            userAgentHash,
          },
        ],
      });

      await tx.accountActivity.create({
        data: {
          userId,
          eventType: 'google_register_completed',
          ipHash,
          deviceInfo: options.userAgent ? { userAgent: options.userAgent } : undefined,
        },
      });

      return { id: userId };
    });

    const session = await sessionService.createSession(created.id, deviceInfo);

    return {
      status: 'LOGGED_IN' as const,
      isNewUser: true,
      needsPasswordPrompt: true,
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
    };
  }

  // ─── Demo Credentials Login (Part B) ────────────────────────────────────────

  async listDemoAccounts() {
    if (!this.isDemoLoginEnabled()) {
      throw new NotFoundError('Demo login is not available.');
    }

    const demoUsers = await prisma.$queryRaw<
      Array<{ id: string; full_name: string; email: string; gender: string | null; matrimony_id: string }>
    >`
      SELECT id, full_name, email, gender, matrimony_id
      FROM users
      WHERE is_demo = true
      ORDER BY CASE WHEN matrimony_id = 'BNKDEM00' THEN 1 ELSE 0 END ASC, gender ASC, full_name ASC
    `;

    return {
      demoPassword: config.DEMO_SHARED_PASSWORD,
      accounts: demoUsers.map(
        (u: { id: string; full_name: string; email: string; gender: string | null; matrimony_id: string }) => ({
          id: u.id,
          fullName: u.full_name,
          email: u.email,
          gender: u.gender,
          matrimonyId: u.matrimony_id,
        })
      ),
    };
  }

  async demoLogin(
    emailInput: string,
    passwordInput: string,
    consentAccepted: boolean,
    deviceInfo: DeviceInfo,
    ipAddress?: string,
    userAgent?: string
  ) {
    if (!this.isDemoLoginEnabled()) {
      throw new NotFoundError('Demo login is not available.');
    }
    if (!consentAccepted) {
      throw new BadRequestError('Please tick both consent checkboxes before signing in.');
    }

    const email = emailInput.trim().toLowerCase();
    if (!email || !passwordInput) {
      throw new BadRequestError('Please enter both demo email and password.');
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isDemo) {
      throw new UnauthorizedError('Invalid demo email or password.');
    }

    if (['suspended', 'banned', 'deactivated'].includes(user.accountStatus.toLowerCase())) {
      throw new ForbiddenError('This demo account is currently restricted.');
    }

    const passwordValid = await verifyPassword(user.passwordHash, passwordInput);
    if (!passwordValid) {
      throw new UnauthorizedError('Invalid demo email or password.');
    }

    const ipHash = ipAddress ? hashSha256(ipAddress) : null;
    const userAgentHash = userAgent ? hashSha256(userAgent) : null;
    const now = new Date();

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: now },
    });

    const existingTerms = await prisma.userConsent.findFirst({
      where: { userId: user.id, consentType: 'terms', accepted: true },
    });
    if (!existingTerms) {
      await prisma.userConsent.createMany({
        data: [
          {
            userId: user.id,
            consentType: 'terms',
            version: config.TERMS_VERSION,
            accepted: true,
            acceptedAt: now,
            ipHash,
            userAgentHash,
          },
          {
            userId: user.id,
            consentType: 'privacy',
            version: config.PRIVACY_VERSION,
            accepted: true,
            acceptedAt: now,
            ipHash,
            userAgentHash,
          },
        ],
      });
    }

    const session = await sessionService.createSession(user.id, deviceInfo);
    return {
      status: 'LOGGED_IN' as const,
      isNewUser: false,
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
    };
  }

  // ─── Development-Only Login Helper ──────────────────────────────────────────

  async listDevUsers() {
    if (!this.isDevLoginEnabled()) {
      throw new ForbiddenError('Development login is disabled.');
    }

    const demoUsers = await prisma.$queryRaw<
      Array<{ id: string; full_name: string; email: string; gender: string | null; matrimony_id: string }>
    >`
      SELECT id, full_name, email, gender, matrimony_id
      FROM users
      WHERE is_demo = true
      ORDER BY gender ASC, full_name ASC
    `;

    return [
      ...demoUsers.map((u: { id: string; full_name: string; email: string; gender: string | null; matrimony_id: string }) => ({
        id: u.id,
        fullName: u.full_name,
        email: u.email,
        gender: u.gender,
        matrimonyId: u.matrimony_id,
        isNew: false,
      })),
      {
        id: 'blank_new_user',
        fullName: 'Blank New User (Test First-Time Onboarding)',
        email: 'new-dev-user@example.com',
        gender: null,
        matrimonyId: 'NEW',
        isNew: true,
      },
    ];
  }

  async devLogin(
    target: string,
    consentAccepted: boolean,
    deviceInfo: DeviceInfo,
    ipAddress?: string,
    userAgent?: string
  ) {
    if (!this.isDevLoginEnabled()) {
      throw new ForbiddenError('Development login is disabled.');
    }
    if (!consentAccepted) {
      throw new BadRequestError('Please tick both consent checkboxes before signing in.');
    }

    if (target === 'blank_new_user') {
      const uniqueSuffix = `${Date.now().toString().slice(-6)}${crypto.randomBytes(2).toString('hex')}`;
      const result = await this.handleGoogleUser(
        {
          sub: `dev_blank_${uniqueSuffix}`,
          email: `dev_new_${uniqueSuffix}@example.com`,
          email_verified: true,
          name: 'New Dev Applicant',
        },
        deviceInfo,
        { consentAccepted: true, ipAddress, userAgent }
      );
      if (result.status !== 'LOGGED_IN') {
        throw new ForbiddenError('Account restricted');
      }
      return result;
    }

    const demoUsers = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM users WHERE id = ${target} AND is_demo = true LIMIT 1
    `;
    if (!demoUsers[0]) {
      throw new UnauthorizedError('Selected demo user was not found.');
    }

    const user = await prisma.user.findUnique({ where: { id: demoUsers[0].id } });
    if (!user) throw new UnauthorizedError('Demo user not found.');

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const session = await sessionService.createSession(user.id, deviceInfo);
    return {
      status: 'LOGGED_IN' as const,
      isNewUser: false,
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
    };
  }
}

export const googleOAuthService = new GoogleOAuthService();
