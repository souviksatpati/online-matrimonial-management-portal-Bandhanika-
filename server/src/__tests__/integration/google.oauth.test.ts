import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import {
  googleOAuthService,
  GOOGLE_OAUTH_COOKIE,
  GOOGLE_PENDING_COOKIE,
} from '../../modules/auth/googleOAuth.service.js';

const app = createApp();

describe('Google OAuth 2.0 Login & Sign-Up Flow', () => {
  const suffix = Date.now().toString().slice(-6);
  const testEmail = `google_user_${suffix}@bandhanika.test`;
  const testGoogleId = `google_sub_${suffix}`;
  const testMobile = `+919811${suffix}`;
  let createdUserId: string | undefined;
  let pendingCookieValue: string;

  beforeAll(async () => {
    await prisma.$connect();
    // Ensure OAuth config is populated for test assertions
    if (!config.GOOGLE_CLIENT_ID) config.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
    if (!config.GOOGLE_CLIENT_SECRET) config.GOOGLE_CLIENT_SECRET = 'test-client-secret';
  });

  afterAll(async () => {
    if (createdUserId) {
      await prisma.user.deleteMany({ where: { id: createdUserId } });
    }
    await prisma.$disconnect();
  });

  it('redirects GET /api/auth/google to Google consent screen with PKCE & state cookie', async () => {
    const res = await request(app).get('/api/auth/google');
    expect(res.status).toBe(302);
    const location = res.headers.location as string;
    expect(location).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(location).toContain('code_challenge_method=S256');
    expect(location).toContain('state=');

    const cookies = Array.isArray(res.headers['set-cookie'])
      ? res.headers['set-cookie']
      : [res.headers['set-cookie']];
    const oauthCookie = cookies.find((c: string) => c.startsWith(`${GOOGLE_OAUTH_COOKIE}=`));
    expect(oauthCookie).toBeDefined();
    expect(oauthCookie).toContain('HttpOnly');
  });

  it('rejects callback with tampered or missing state cookie', async () => {
    const res = await request(app).get('/api/auth/google/callback?code=fake_code&state=bad_state');
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/login?error=google_auth_failed');
  });

  it('issues signed pending cookie for new Google user and returns profile on /google/pending', async () => {
    const result = await googleOAuthService.handleGoogleUser(
      {
        sub: testGoogleId,
        email: testEmail,
        email_verified: true,
        name: 'Aarav Sen',
      },
      { userAgent: 'Vitest', ipHash: 'testhash' }
    );

    expect(result.status).toBe('NEW_USER');
    if (result.status !== 'NEW_USER') return;
    pendingCookieValue = result.pendingToken;

    const pendingRes = await request(app)
      .get('/api/auth/google/pending')
      .set('Cookie', `${GOOGLE_PENDING_COOKIE}=${pendingCookieValue}`);

    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.data.email).toBe(testEmail);
    expect(pendingRes.body.data.fullName).toBe('Aarav Sen');
  });

  it('rejects /google/complete-signup if user is under 18 or missing consents', async () => {
    const res = await request(app)
      .post('/api/auth/google/complete-signup')
      .set('Cookie', `${GOOGLE_PENDING_COOKIE}=${pendingCookieValue}`)
      .set('x-skip-csrf-for-test', 'true')
      .send({
        fullName: 'Aarav Sen',
        mobile: testMobile,
        gender: 'male',
        dateOfBirth: '2015-01-01',
        profileFor: 'self',
        termsAccepted: true,
        privacyAccepted: true,
      });

    expect(res.status).toBe(400);
  });

  it('completes Google sign-up, marks emailVerified=true, sets HttpOnly session cookie, and logs in returning user', async () => {
    const completeRes = await request(app)
      .post('/api/auth/google/complete-signup')
      .set('Cookie', `${GOOGLE_PENDING_COOKIE}=${pendingCookieValue}`)
      .set('x-skip-csrf-for-test', 'true')
      .send({
        fullName: 'Aarav Sen',
        mobile: testMobile,
        gender: 'male',
        dateOfBirth: '1994-06-15',
        profileFor: 'self',
        termsAccepted: true,
        privacyAccepted: true,
      });

    expect(completeRes.status).toBe(201);
    expect(completeRes.body.success).toBe(true);
    expect(completeRes.body.data.user.email).toBe(testEmail);
    expect(completeRes.body.data.user.emailVerified).toBe(true);
    createdUserId = completeRes.body.data.user.id;

    const cookies = Array.isArray(completeRes.headers['set-cookie'])
      ? completeRes.headers['set-cookie']
      : [completeRes.headers['set-cookie']];
    const sessionCookie = cookies.find((c: string) => c.includes('HttpOnly') && !c.includes('Max-Age=0'));
    expect(sessionCookie).toBeDefined();

    // Returning Google user logs straight in
    const loginResult = await googleOAuthService.handleGoogleUser(
      {
        sub: testGoogleId,
        email: testEmail,
        email_verified: true,
        name: 'Aarav Sen',
      },
      { userAgent: 'Vitest', ipHash: 'testhash' }
    );

    expect(loginResult.status).toBe('LOGGED_IN');
    if (loginResult.status === 'LOGGED_IN') {
      expect(loginResult.sessionToken).toBeTruthy();
    }
  });
});
