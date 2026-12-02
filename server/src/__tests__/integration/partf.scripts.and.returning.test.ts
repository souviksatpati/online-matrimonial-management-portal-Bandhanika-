import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import { createApp } from '../../app.js';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import {
  GOOGLE_OAUTH_COOKIE,
} from '../../modules/auth/googleOAuth.service.js';
import { seedDemoProfiles } from '../../scripts/seedDemoProfiles.js';
import { cleanDemoProfiles } from '../../scripts/cleanDemoProfiles.js';

const app = createApp();

describe('Part F: Google Callback (Mocked), Returning-User Profile & Demo Seed Scripts', () => {
  const suffix = Date.now().toString().slice(-6);
  const testEmail = `mock_cb_${suffix}@bandhanika.test`;
  const testSub = `mock_sub_${suffix}`;
  let createdUserId: string | undefined;

  beforeAll(async () => {
    await prisma.$connect();
    if (!config.GOOGLE_CLIENT_ID) config.GOOGLE_CLIENT_ID = 'mock-client-id.apps.googleusercontent.com';
    if (!config.GOOGLE_CLIENT_SECRET) config.GOOGLE_CLIENT_SECRET = 'mock-client-secret';
  });

  afterAll(async () => {
    if (createdUserId) {
      await prisma.user.deleteMany({ where: { id: createdUserId } });
    }
    vi.restoreAllMocks();
    await prisma.$disconnect();
  });

  it('completes mocked Google OAuth callback (PKCE + state + nonce + RS256 ID token), creates user with consent, and redirects to /dashboard', async () => {
    // Generate RSA keypair for mocking Google JWKS & RS256 id_token
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = publicKey.export({ format: 'jwk' });
    const kid = 'mock-google-kid-1';

    // 1. Start OAuth to get state cookie & nonce
    const startRes = await request(app).get(
      '/api/auth/google?termsAccepted=true&privacyAccepted=true'
    );
    expect(startRes.status).toBe(302);
    const location = startRes.headers.location as string;
    const urlObj = new URL(location);
    const state = urlObj.searchParams.get('state')!;
    const nonce = urlObj.searchParams.get('nonce')!;

    const cookies = Array.isArray(startRes.headers['set-cookie'])
      ? startRes.headers['set-cookie']
      : [startRes.headers['set-cookie']];
    const stateCookieLine = cookies.find((c: string) => c.startsWith(`${GOOGLE_OAUTH_COOKIE}=`))!;
    const stateCookieHeader = stateCookieLine.split(';')[0]!;

    // Sign valid RS256 ID token
    const headerB64 = Buffer.from(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' })).toString('base64url');
    const payloadB64 = Buffer.from(
      JSON.stringify({
        iss: 'https://accounts.google.com',
        aud: config.GOOGLE_CLIENT_ID,
        sub: testSub,
        email: testEmail,
        email_verified: true,
        name: 'Mocked Google User',
        nonce,
        exp: Math.floor(Date.now() / 1000) + 300,
      })
    ).toString('base64url');
    const sig = crypto
      .sign('RSA-SHA256', Buffer.from(`${headerB64}.${payloadB64}`), privateKey)
      .toString('base64url');
    const idToken = `${headerB64}.${payloadB64}.${sig}`;

    // Mock global fetch for token exchange and Google JWKS
    vi.stubGlobal('fetch', async (input: string | URL) => {
      const target = input.toString();
      if (target.includes('oauth2.googleapis.com/token')) {
        return new Response(JSON.stringify({ id_token: idToken }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (target.includes('googleapis.com/oauth2/v3/certs')) {
        return new Response(JSON.stringify({ keys: [{ ...jwk, kid, alg: 'RS256' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`Unexpected fetch in test: ${target}`);
    });

    const cbRes = await request(app)
      .get(`/api/auth/google/callback?code=mock_code&state=${encodeURIComponent(state)}`)
      .set('Cookie', stateCookieHeader);

    expect(cbRes.status).toBe(302);
    expect(cbRes.headers.location).toContain('/dashboard');

    const cbCookies = Array.isArray(cbRes.headers['set-cookie'])
      ? cbRes.headers['set-cookie']
      : [cbRes.headers['set-cookie']];
    const sessionCookie = cbCookies.find((c: string) => c.includes('HttpOnly') && !c.includes('Max-Age=0'));
    expect(sessionCookie).toBeDefined();

    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    expect(user).toBeDefined();
    createdUserId = user!.id;
    expect(user!.emailVerified).toBe(true);

    // Check returning-user profile status (ACTIVE -> frontend shows ONLY "Change Your Details")
    await prisma.profile.create({
      data: {
        userId: user!.id,
        status: 'ACTIVE',
        completenessPercent: 100,
        accuracyConfirmed: true,
      },
    });

    const profRes = await request(app)
      .get('/api/profile')
      .set('Cookie', sessionCookie!.split(';')[0]!);
    expect(profRes.status).toBe(200);
    expect(profRes.body.data.status).toBe('ACTIVE');
  });

  it('refuses db:seed-demo and db:clean-demo when NODE_ENV is production', async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    await expect(seedDemoProfiles()).rejects.toThrow(/forbidden in production/i);
    await expect(cleanDemoProfiles()).rejects.toThrow(/forbidden in production/i);
    process.env.NODE_ENV = prevEnv;
  });

  it('seeds 10 demo profiles idempotently without duplicates and cleans only demo data', async () => {
    const first = await seedDemoProfiles();
    expect(first.length).toBe(10);

    const second = await seedDemoProfiles();
    expect(second.length).toBe(10);

    const demoCount = await prisma.$queryRaw<Array<{ cnt: bigint }>>`
      SELECT COUNT(*)::bigint AS cnt FROM users WHERE is_demo = true
    `;
    expect(Number(demoCount[0]?.cnt)).toBe(10);

    const removed = await cleanDemoProfiles();
    expect(removed).toBe(10);

    const afterClean = await prisma.$queryRaw<Array<{ cnt: bigint }>>`
      SELECT COUNT(*)::bigint AS cnt FROM users WHERE is_demo = true
    `;
    expect(Number(afterClean[0]?.cnt)).toBe(0);
  });
});
