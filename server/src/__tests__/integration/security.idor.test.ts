import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import sharp from 'sharp';
import { createApp } from '../../app.js';
import { prisma } from '../../services/prisma.js';
import { hashPassword } from '../../utils/password.js';

const app = createApp();

describe('Part C: Security Headers, Upload Abuse & Cross-Module IDOR Tests', () => {
  const runSuffix = Date.now().toString().slice(-6);
  let userAId: string;
  let userBId: string;
  let userCId: string;
  let cookieA: string;
  let cookieB: string;
  let cookieC: string;
  let userAPhotoId: string;
  let interestId: string;
  let connectionId: string;
  let invoiceId: string;

  const loginUser = async (email: string, password: string): Promise<string> => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('x-skip-csrf-for-test', 'true')
      .send({ identifier: email, password });
    expect(res.status).toBe(200);
    const setCookie = res.headers['set-cookie'];
    const cookieArr = Array.isArray(setCookie) ? setCookie : [setCookie];
    return cookieArr.filter(Boolean).map((c: string) => c.split(';')[0]).join('; ');
  };

  beforeAll(async () => {
    await prisma.$connect();

    const pwHash = await hashPassword('SecurityTest@123');
    const createTestUser = async (tag: string, gender: string, mobileLast: string) => {
      return prisma.user.create({
        data: {
          matrimonyId: `BS${runSuffix.slice(-4)}${tag}`,
          fullName: `Security User ${tag}`,
          email: `sec_${tag.toLowerCase()}_${runSuffix}@bandhanika.test`,
          mobile: `+919900${runSuffix.slice(0, 2)}${mobileLast}`,
          passwordHash: pwHash,
          gender,
          dateOfBirth: new Date('1995-05-15'),
          profileFor: 'self',
          accountStatus: 'ACTIVE',
          emailVerified: true,
          mobileVerified: true,
          verificationLevel: 1,
          profile: {
            create: {
              status: 'ACTIVE',
              completenessPercent: 80,
            },
          },
          privacySetting: {
            create: {
              profileVisibility: 'everyone',
              whoCanSendInterests: 'all',
            },
          },
        },
      });
    };

    const userA = await createTestUser('A', 'female', '1001');
    const userB = await createTestUser('B', 'male', '1002');
    const userC = await createTestUser('C', 'male', '1003');
    userAId = userA.id;
    userBId = userB.id;
    userCId = userC.id;

    cookieA = await loginUser(userA.email, 'SecurityTest@123');
    cookieB = await loginUser(userB.email, 'SecurityTest@123');
    cookieC = await loginUser(userC.email, 'SecurityTest@123');

    // Seed a private photo owned by User A
    const photo = await prisma.profilePhoto.create({
      data: {
        userId: userAId,
        storageKey: `test/${userAId}/private_${runSuffix}.webp`,
        thumbnailKey: `test/${userAId}/private_${runSuffix}_thumb.webp`,
        mimeType: 'image/webp',
        fileSizeBytes: 12345,
        width: 600,
        height: 600,
        visibility: 'private',
        status: 'approved',
        rightsConfirmed: true,
        isMain: true,
        displayOrder: 0,
      },
    });
    userAPhotoId = photo.id;

    // Seed an interest from User A -> User B
    const [pairA, pairB] = [userAId, userBId].sort();
    const interest = await prisma.interestRequest.create({
      data: {
        senderId: userAId,
        recipientId: userBId,
        pairKey: `${pairA}:${pairB}`,
        status: 'PENDING',
        expiresAt: new Date(Date.now() + 30 * 86400000),
      },
    });
    interestId = interest.id;

    // Seed a connection between User A and User B
    const conn = await prisma.connection.create({
      data: {
        userA: pairA!,
        userB: pairB!,
        status: 'ACTIVE',
      },
    });
    connectionId = conn.id;

    // Seed a payment transaction & invoice for User A
    const plan = await prisma.membershipPlan.findFirst();
    if (plan) {
      const tx = await prisma.paymentTransaction.create({
        data: {
          userId: userAId,
          planId: plan.id,
          gateway: 'mock',
          orderId: `ord_sec_${runSuffix}`,
          amountInr: 999,
          status: 'CAPTURED',
        },
      });
      const inv = await prisma.invoice.create({
        data: {
          invoiceNumber: `INV-SEC-${runSuffix}`,
          userId: userAId,
          transactionId: tx.id,
          amountInr: 847,
          taxInr: 152,
          totalInr: 999,
          customerName: userA.fullName,
          customerEmail: userA.email,
        },
      });
      invoiceId = inv.id;
    }
  });

  afterAll(async () => {
    try {
      await prisma.invoice.deleteMany({ where: { userId: userAId } });
      await prisma.paymentTransaction.deleteMany({ where: { userId: userAId } });
      await prisma.connection.deleteMany({ where: { id: connectionId } });
      await prisma.interestRequest.deleteMany({ where: { id: interestId } });
      await prisma.profilePhoto.deleteMany({ where: { userId: userAId } });
      await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId, userCId] } } });
    } catch {
      // ignore cleanup errors
    }
    await prisma.$disconnect();
  });

  describe('1. Security Headers & CORS Enforcement', () => {
    it('returns Helmet security headers (nosniff, DENY framing, CSP, HSTS)', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('DENY');
      expect(res.headers['content-security-policy']).toContain("default-src 'self'");
      expect(res.headers['strict-transport-security']).toContain('max-age=');
    });

    it('rejects requests from an untrusted CORS origin', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', 'https://evil-attacker.example.com');
      expect(res.status).toBe(500);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('2. File Upload Abuse Prevention', () => {
    it('rejects a plain-text payload disguised with a .jpg extension', async () => {
      const fakeJpg = Buffer.from('This is not a real JPEG image, just malicious text!');
      const res = await request(app)
        .post('/api/photos')
        .set('Cookie', cookieA)
        .set('x-skip-csrf-for-test', 'true')
        .field('consentConfirmed', 'true')
        .attach('photo', fakeJpg, { filename: 'exploit.jpg', contentType: 'image/jpeg' });
      expect(res.status).toBe(400);
    });

    it('rejects an image smaller than minimum 400x400 dimensions', async () => {
      const tinyPng = await sharp({
        create: { width: 100, height: 100, channels: 3, background: { r: 200, g: 100, b: 100 } },
      })
        .png()
        .toBuffer();

      const res = await request(app)
        .post('/api/photos')
        .set('Cookie', cookieA)
        .set('x-skip-csrf-for-test', 'true')
        .field('consentConfirmed', 'true')
        .attach('photo', tinyPng, { filename: 'tiny.png', contentType: 'image/png' });
      expect(res.status).toBe(400);
    });
  });

  describe('3. Cross-Module IDOR Protection', () => {
    it('forbids User B from modifying or deleting User A photos', async () => {
      const patchRes = await request(app)
        .patch(`/api/photos/${userAPhotoId}`)
        .set('Cookie', cookieB)
        .set('x-skip-csrf-for-test', 'true')
        .send({ visibility: 'everyone' });
      expect([403, 404]).toContain(patchRes.status);

      const delRes = await request(app)
        .delete(`/api/photos/${userAPhotoId}`)
        .set('Cookie', cookieB)
        .set('x-skip-csrf-for-test', 'true');
      expect([403, 404]).toContain(delRes.status);
    });

    it('forbids User B from viewing User A private_gallery photo without granted access', async () => {
      const viewRes = await request(app)
        .get(`/api/photos/view/${userAPhotoId}`)
        .set('Cookie', cookieB);
      expect([403, 404]).toContain(viewRes.status);
    });

    it('forbids User C from accepting, rejecting, or withdrawing User A -> User B interest', async () => {
      const acceptRes = await request(app)
        .patch(`/api/interests/${interestId}/accept`)
        .set('Cookie', cookieC)
        .set('x-skip-csrf-for-test', 'true');
      expect([403, 404]).toContain(acceptRes.status);

      const rejectRes = await request(app)
        .patch(`/api/interests/${interestId}/reject`)
        .set('Cookie', cookieC)
        .set('x-skip-csrf-for-test', 'true');
      expect([403, 404]).toContain(rejectRes.status);

      const withdrawRes = await request(app)
        .patch(`/api/interests/${interestId}/withdraw`)
        .set('Cookie', cookieC)
        .set('x-skip-csrf-for-test', 'true');
      expect([403, 404]).toContain(withdrawRes.status);
    });

    it('forbids User C from ending or altering User A <-> User B connection', async () => {
      const endRes = await request(app)
        .delete(`/api/connections/${connectionId}`)
        .set('Cookie', cookieC)
        .set('x-skip-csrf-for-test', 'true');
      expect([403, 404]).toContain(endRes.status);

      const ruleRes = await request(app)
        .patch(`/api/connections/${connectionId}/first-message-rule`)
        .set('Cookie', cookieC)
        .set('x-skip-csrf-for-test', 'true')
        .send({ firstMessageRule: 'initiator_only' });
      expect([403, 404]).toContain(ruleRes.status);
    });

    it('forbids User B from downloading User A tax invoice', async () => {
      if (!invoiceId) return;
      const res = await request(app)
        .get(`/api/payments/invoices/${invoiceId}/download`)
        .set('Cookie', cookieB);
      expect([403, 404]).toContain(res.status);
    });

    it('forbids applicant users from accessing admin dashboard or verification documents', async () => {
      const dashRes = await request(app)
        .get('/api/admin/dashboard')
        .set('Cookie', cookieA);
      expect(dashRes.status).toBe(401);

      const docRes = await request(app)
        .get('/api/admin/verification-documents')
        .set('Cookie', cookieA);
      expect(docRes.status).toBe(401);
    });

    it('forbids unauthenticated access to protected applicant endpoints', async () => {
      const randomUuid = crypto.randomUUID();
      const res = await request(app).get(`/api/payments/invoices/${randomUuid}/download`);
      expect(res.status).toBe(401);
    });
  });
});
