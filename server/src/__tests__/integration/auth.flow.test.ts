import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { mockDb } from './mockDb.js';

// Mock the prisma database singleton
vi.mock('../../services/prisma.js', () => ({
  prisma: mockDb.getPrismaMock(),
}));

// Mock the notification provider to capture OTPs for testing
const dispatchedOtps: Array<{ channel: string; recipient: string; otp: string; purpose: string }> = [];

vi.mock('../../modules/notification/notification.service.js', () => ({
  notificationService: {
    sendOtp: async (params: any) => {
      dispatchedOtps.push({ ...params });
      return { success: true, messageId: 'test-msg-1' };
    },
    sendSecurityAlert: async () => ({ success: true }),
  },
}));

import { createApp } from '../../app.js';
const app = createApp();

describe('End-to-End Authentication Integration Flow', () => {
  beforeEach(() => {
    mockDb.clear();
    dispatchedOtps.length = 0;
  });

  const validRegistrationPayload = {
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    mobile: '+919876543210',
    password: 'SuperSecure@2026',
    confirmPassword: 'SuperSecure@2026',
    gender: 'male',
    dateOfBirth: '1995-05-15',
    profileFor: 'self',
    termsAccepted: true,
    privacyAccepted: true,
  };

  it('1. should register a new applicant and reject duplicates without leaking data', async () => {
    // 1. Initial Registration
    const res = await request(app)
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .send(validRegistrationPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.userId).toBeDefined();
    expect(res.body.data.matrimonyId).toBeDefined();
    expect(res.body.data.matrimonyId.startsWith('MTR')).toBe(true);

    // Verify user stored in DB with pending_verification and verification_level = 0
    const storedUser = mockDb.users.find((u) => u.email === validRegistrationPayload.email);
    expect(storedUser).toBeDefined();
    expect(storedUser.accountStatus).toBe('pending_verification');
    expect(storedUser.verificationLevel).toBe(0);
    expect(storedUser.passwordHash).not.toEqual(validRegistrationPayload.password);

    // Verify terms and privacy consents were stored with versions
    expect(mockDb.consents).toHaveLength(2);
    expect(mockDb.consents.some((c) => c.consentType === 'terms')).toBe(true);
    expect(mockDb.consents.some((c) => c.consentType === 'privacy')).toBe(true);

    // 2. Duplicate Email Registration Attempt
    const dupEmailRes = await request(app)
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        ...validRegistrationPayload,
        mobile: '+919999988888',
      });

    expect(dupEmailRes.status).toBe(409);
    expect(dupEmailRes.body.success).toBe(false);

    // 3. Duplicate Mobile Registration Attempt
    const dupMobileRes = await request(app)
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        ...validRegistrationPayload,
        email: 'another.email@example.com',
      });

    expect(dupMobileRes.status).toBe(409);
    expect(dupMobileRes.body.success).toBe(false);
  });

  it('2. should verify email and mobile OTPs and upgrade verification level to 1 (Contact verified)', async () => {
    // Register triggers email_verify and mobile_verify OTP dispatch
    const regRes = await request(app)
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .send(validRegistrationPayload);

    const userId = regRes.body.data.userId;

    const emailOtpObj = dispatchedOtps.find((o) => o.purpose === 'email_verify');
    expect(emailOtpObj).toBeDefined();

    // Verify Email
    const verifyEmailRes = await request(app)
      .post('/api/auth/verify-email')
      .set('x-skip-csrf-for-test', 'true')
      .send({ userId, otp: emailOtpObj!.otp });

    expect(verifyEmailRes.status).toBe(200);
    expect(verifyEmailRes.body.data.emailVerified).toBe(true);
    // Level is still 0 because mobile is not yet verified
    expect(verifyEmailRes.body.data.verificationLevel).toBe(0);

    const mobileOtpObj = dispatchedOtps.find((o) => o.purpose === 'mobile_verify');
    expect(mobileOtpObj).toBeDefined();

    // Verify Mobile
    const verifyMobileRes = await request(app)
      .post('/api/auth/verify-mobile')
      .set('x-skip-csrf-for-test', 'true')
      .send({ userId, otp: mobileOtpObj!.otp });

    expect(verifyMobileRes.status).toBe(200);
    expect(verifyMobileRes.body.data.mobileVerified).toBe(true);
    // Now both are verified: level MUST be 1 (Contact verified) and status ACTIVE
    expect(verifyMobileRes.body.data.verificationLevel).toBe(1);
    expect(verifyMobileRes.body.data.accountStatus).toBe('active');
  });

  it('3. should authenticate with password, set session cookie, allow me inspection, and revoke on logout', async () => {
    const agent = request.agent(app);

    // Register
    await agent
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .send(validRegistrationPayload);

    // Login
    const loginRes = await agent
      .post('/api/auth/login')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        identifier: validRegistrationPayload.email,
        password: validRegistrationPayload.password,
      });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.user.email).toBe(validRegistrationPayload.email);

    const cookies = loginRes.headers['set-cookie'] as string[];
    expect(cookies).toBeDefined();
    const sessionCookie = cookies.find((c: string) => c.startsWith('matrimony_session='));
    expect(sessionCookie).toBeDefined();
    const cookieHeader = sessionCookie!.split(';')[0];

    // Inspect /me endpoint using the session cookie
    const meRes = await agent
      .get('/api/auth/me')
      .set('Cookie', cookieHeader!);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe(validRegistrationPayload.email);

    // Check sessions list
    const sessionsRes = await agent
      .get('/api/auth/sessions')
      .set('Cookie', cookieHeader!);

    expect(sessionsRes.status).toBe(200);
    expect(sessionsRes.body.data).toHaveLength(1);
    expect(sessionsRes.body.data[0].isCurrent).toBe(true);

    // Logout
    const logoutRes = await agent
      .post('/api/auth/logout')
      .set('x-skip-csrf-for-test', 'true')
      .set('Cookie', cookieHeader!);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.message).toContain('logged out');

    // Attempting /me again with revoked session should fail
    const revokedMeRes = await agent
      .get('/api/auth/me')
      .set('Cookie', cookieHeader!);
    expect(revokedMeRes.status).toBe(401);
  });

  it('4. should lock account after consecutive failed login attempts', async () => {
    // Register
    await request(app)
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .send(validRegistrationPayload);

    // 4 failed attempts (threshold is 5)
    for (let i = 0; i < 4; i++) {
      const failedRes = await request(app)
        .post('/api/auth/login')
        .set('x-skip-csrf-for-test', 'true')
        .send({
          identifier: validRegistrationPayload.email,
          password: 'IncorrectPassword@123',
        });

      expect(failedRes.status).toBe(401);
      expect(failedRes.body.error.code).toBe('INVALID_CREDENTIALS');
    }

    // 5th failed attempt triggers lockout (423 Locked)
    const lockRes = await request(app)
      .post('/api/auth/login')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        identifier: validRegistrationPayload.email,
        password: 'IncorrectPassword@123',
      });

    expect(lockRes.status).toBe(423);
    expect(lockRes.body.error.code).toBe('ACCOUNT_LOCKED');
    expect(lockRes.body.error.message).toContain('temporarily locked');
  });

  it('5. should support mobile OTP login end-to-end', async () => {
    // Register
    await request(app)
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .send(validRegistrationPayload);

    // Request mobile OTP login
    const reqRes = await request(app)
      .post('/api/auth/login-otp/request')
      .set('x-skip-csrf-for-test', 'true')
      .send({ mobile: validRegistrationPayload.mobile });

    expect(reqRes.status).toBe(200);
    expect(reqRes.body.success).toBe(true);

    const loginOtpObj = dispatchedOtps.find((o) => o.purpose === 'mobile_login');
    expect(loginOtpObj).toBeDefined();

    // Verify OTP login
    const verifyRes = await request(app)
      .post('/api/auth/login-otp/verify')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        mobile: validRegistrationPayload.mobile,
        otp: loginOtpObj!.otp,
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.user.mobile).toBe(validRegistrationPayload.mobile);
    expect(verifyRes.headers['set-cookie']).toBeDefined();
  });

  it('6. should execute password reset flow and revoke existing sessions', async () => {
    const agent = request.agent(app);

    // Register and login to create an active session
    await agent
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .send(validRegistrationPayload);

    const loginRes = await agent
      .post('/api/auth/login')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        identifier: validRegistrationPayload.email,
        password: validRegistrationPayload.password,
      });

    expect(loginRes.status).toBe(200);

    const oldCookies = loginRes.headers['set-cookie'] as string[];
    const oldSessionCookie = oldCookies.find((c: string) => c.startsWith('matrimony_session='));
    const oldCookieHeader = oldSessionCookie!.split(';')[0];

    // Trigger forgot password
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .set('x-skip-csrf-for-test', 'true')
      .send({ identifier: validRegistrationPayload.email });

    expect(forgotRes.status).toBe(200);
    // Generic response (no account enumeration)
    expect(forgotRes.body.data.message).toContain('If an account matches');

    const resetOtpObj = dispatchedOtps.find((o) => o.purpose === 'password_reset');
    expect(resetOtpObj).toBeDefined();

    // Reset password
    const newPassword = 'BrandNewPassword@2026';
    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        identifier: validRegistrationPayload.email,
        otp: resetOtpObj!.otp,
        newPassword,
        confirmNewPassword: newPassword,
      });

    expect(resetRes.status).toBe(200);

    // Old session should now be revoked (PRD §17.1)
    const oldMeRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', oldCookieHeader!);
    expect(oldMeRes.status).toBe(401);

    // Can log in with new password
    const newLoginRes = await request(app)
      .post('/api/auth/login')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        identifier: validRegistrationPayload.email,
        password: newPassword,
      });

    expect(newLoginRes.status).toBe(200);
  });

  it('7. should enforce CSRF protection when x-skip-csrf-for-test is not provided', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(validRegistrationPayload);

    // Should reject with 403 CSRF error
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_ERROR');
  });

  it('8. should enforce rate limiting when x-test-rate-limit is enabled', async () => {
    // 5 attempts are allowed by default per RATE_LIMIT_REGISTER_MAX
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/auth/register')
        .set('x-skip-csrf-for-test', 'true')
        .set('x-test-rate-limit', 'true')
        .send({
          ...validRegistrationPayload,
          email: `unique_${i}@example.com`,
          mobile: `+91987654321${i}`,
        });
    }

    // 6th attempt must trigger rate limit 429
    const rateLimitRes = await request(app)
      .post('/api/auth/register')
      .set('x-skip-csrf-for-test', 'true')
      .set('x-test-rate-limit', 'true')
      .send({
        ...validRegistrationPayload,
        email: 'blocked@example.com',
        mobile: '+919999999999',
      });

    expect(rateLimitRes.status).toBe(429);
    expect(rateLimitRes.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
