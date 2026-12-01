import crypto from 'crypto';
import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import argon2 from 'argon2';
import { createApp } from '../../app.js';
import { prisma } from '../../services/prisma.js';
import { sessionService } from '../../modules/session/session.service.js';
import { paymentService } from '../../modules/payments/payment.service.js';
import { runSubscriptionExpiryJob } from '../../modules/jobs/subscriptionExpiry.job.js';
import { MockPaymentGateway } from '../../modules/payments/gateways/mock.gateway.js';
import { ADMIN_ROLES } from '../../modules/admin/admin.roles.js';

describe('PART A: Plans, Entitlements & Payments Integration', () => {
  const app = createApp();

  let userAId: string;
  let userAToken: string;
  let userAMatrimonyId: string;

  let adminToken: string;
  let silverPlan: any;
  let goldPlan: any;
  let freePlan: any;

  beforeAll(async () => {
    await prisma.$connect();
    paymentService.setGateway(new MockPaymentGateway());

    const rand = Math.floor(100000 + Math.random() * 900000);
    userAMatrimonyId = `BDPAY${rand}`;

    const pwdHash = await argon2.hash('PayTest123!');

    // 1. Create applicant User A
    const uA = await prisma.user.create({
      data: {
        matrimonyId: userAMatrimonyId,
        fullName: 'Payment Tester',
        email: `paytest_${rand}@bandhanika.com`,
        mobile: `+9198${rand}`,
        passwordHash: pwdHash,
        gender: 'male',
        dateOfBirth: new Date('1997-01-01'),
        profileFor: 'self',
        accountStatus: 'active',
      },
    });
    userAId = uA.id;

    const sessA = await sessionService.createSession(userAId);
    userAToken = sessA.sessionToken;

    await prisma.profile.create({
      data: { userId: userAId, status: 'ACTIVE', completenessPercent: 85 },
    });

    // 2. Create an admin user with PAYMENT_ADMIN role
    const payRole = await prisma.adminRole.upsert({
      where: { name: ADMIN_ROLES.PAYMENT_ADMIN },
      create: { name: ADMIN_ROLES.PAYMENT_ADMIN, description: 'Payment Administrator' },
      update: {},
    });

    const admin = await prisma.adminUser.create({
      data: {
        email: `payadmin_${rand}@bandhanika.com`,
        fullName: 'Payment Administrator',
        passwordHash: pwdHash,
        roleId: payRole.id,
        isActive: true,
      },
    });

    const rawAdminToken = `adm_raw_${Date.now()}_${Math.random()}`;
    const tokenHash = crypto.createHash('sha256').update(rawAdminToken).digest('hex');
    await prisma.adminSession.create({
      data: {
        adminId: admin.id,
        sessionTokenHash: tokenHash,
        expiresAt: new Date(Date.now() + 8 * 3600 * 1000),
      },
    });
    adminToken = rawAdminToken;

    // Load plans from database
    const plans = await paymentService.getPlans();
    freePlan = plans.find((p: any) => p.code === 'FREE');
    silverPlan = plans.find((p: any) => p.code === 'SILVER');
    goldPlan = plans.find((p: any) => p.code === 'GOLD');
  });

  describe('1. Membership Plans & Entitlement Defaults (§13, §27)', () => {
    it('returns all active editable membership plans from database', async () => {
      const res = await request(app).get('/api/plans');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(4);

      const codes = res.body.data.map((p: any) => p.code);
      expect(codes).toContain('FREE');
      expect(codes).toContain('SILVER');
      expect(codes).toContain('GOLD');
      expect(codes).toContain('PLATINUM');
    });

    it('initializes user on FREE plan with accurate usage meter', async () => {
      const res = await request(app)
        .get('/api/entitlements/usage')
        .set('Cookie', [`matrimony_session=${userAToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.data.planCode).toBe('FREE');
      expect(res.body.data.dailyInterests.limit).toBe(freePlan.dailyInterestLimit);
      expect(res.body.data.features.advancedFilters).toBe(false);
      expect(res.body.data.features.featuredPlacement).toBe(false);
    });
  });

  describe('2. Order Creation & Server-Side Signature Verification (§13, D4, D7)', () => {
    it('rejects order creation for the Free plan', async () => {
      const res = await request(app)
        .post('/api/payments/create-order')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({ planId: freePlan.id });

      expect(res.status).toBe(400);
      expect(res.body.error?.message || res.body.message).toContain('Free plan does not require checkout');
    });

    it('creates an order and stores CREATED transaction for Silver plan', async () => {
      const res = await request(app)
        .post('/api/payments/create-order')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({ planId: silverPlan.id });

      expect(res.status).toBe(201);
      expect(res.body.data.orderId).toBeDefined();
      expect(res.body.data.amountInr).toBe(silverPlan.priceInr);
      expect(res.body.data.gateway).toBe('MOCK');

      const tx = await prisma.paymentTransaction.findUnique({
        where: { orderId: res.body.data.orderId },
      });
      expect(tx).toBeDefined();
      expect(tx?.status).toBe('CREATED');
    });

    it('rejects verification when cryptographic signature is invalid', async () => {
      const orderRes = await request(app)
        .post('/api/payments/create-order')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({ planId: silverPlan.id });

      const res = await request(app)
        .post('/api/payments/verify')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({
          orderId: orderRes.body.data.orderId,
          paymentId: 'pay_mock_123',
          signature: 'forged_invalid_signature',
        });

      expect(res.status).toBe(400);
      expect(res.body.error?.message || res.body.message).toContain('signature verification failed');

      const tx = await prisma.paymentTransaction.findUnique({
        where: { orderId: orderRes.body.data.orderId },
      });
      expect(tx?.status).toBe('FAILED');
    });

    it('verifies valid signature, activates subscription, updates entitlements, and issues invoice with GST breakdown', async () => {
      const orderRes = await request(app)
        .post('/api/payments/create-order')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({ planId: silverPlan.id });

      const orderId = orderRes.body.data.orderId;
      const paymentId = `pay_mock_${Date.now()}`;
      const validSig = `mock_sig_${orderId}_${paymentId}`;

      const res = await request(app)
        .post('/api/payments/verify')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({
          orderId,
          paymentId,
          signature: validSig,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.invoiceNumber).toMatch(/^INV-\d{4}-\d{5}$/);

      // Verify subscription is ACTIVE
      const sub = await prisma.subscription.findUnique({
        where: { id: res.body.subscriptionId },
      });
      expect(sub?.status).toBe('ACTIVE');
      expect(sub?.planCode).toBe('SILVER');
      expect(sub?.autoRenew).toBe(false); // No dark patterns (D4)

      // Verify entitlements upgraded
      const entitlement = await prisma.entitlement.findUnique({ where: { userId: userAId } });
      expect(entitlement?.planCode).toBe('SILVER');
      expect(entitlement?.dailyInterestLimit).toBe(silverPlan.dailyInterestLimit);
      expect(entitlement?.advancedFilters).toBe(true);

      // Verify invoice generated with GST breakdown
      const invoice = await prisma.invoice.findUnique({
        where: { invoiceNumber: res.body.invoiceNumber },
      });
      expect(invoice).toBeDefined();
      expect(invoice?.totalInr).toBe(silverPlan.priceInr);
      expect(invoice?.taxInr).toBeGreaterThan(0);
      expect(invoice?.amountInr + invoice!.taxInr).toBe(silverPlan.priceInr);
    });
  });

  describe('3. Webhook Idempotency & "Browser Closed" Recovery (§13)', () => {
    it('handles idempotent webhook: duplicate event does not double-activate', async () => {
      const eventId = `evt_test_${Date.now()}`;
      const payload = {
        id: eventId,
        event: 'payment.captured',
        payment: { id: 'pay_wh_dup_123', order_id: 'ord_wh_dup_456' },
      };

      // First webhook call
      const res1 = await request(app)
        .post('/api/payments/webhook')
        .set('x-mock-signature', 'mock_webhook_valid_sig')
        .send(payload);

      expect(res1.status).toBe(200);
      expect(res1.body.success).toBe(true);
      expect(res1.body.idempotent).toBeUndefined();

      // Duplicate webhook call with same event ID
      const res2 = await request(app)
        .post('/api/payments/webhook')
        .set('x-mock-signature', 'mock_webhook_valid_sig')
        .send(payload);

      expect(res2.status).toBe(200);
      expect(res2.body.idempotent).toBe(true);
    });

    it('activates subscription via webhook if browser was closed during checkout', async () => {
      // User creates Gold order
      const orderRes = await request(app)
        .post('/api/payments/create-order')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({ planId: goldPlan.id });

      const orderId = orderRes.body.data.orderId;
      const paymentId = `pay_closed_browser_${Date.now()}`;

      // Simulate provider webhook arriving when browser was closed before verify
      const webhookPayload = {
        id: `evt_browser_closed_${Date.now()}`,
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: paymentId,
              order_id: orderId,
            },
          },
        },
      };

      const whRes = await request(app)
        .post('/api/payments/webhook')
        .set('x-mock-signature', 'mock_webhook_valid_sig')
        .send(webhookPayload);

      expect(whRes.status).toBe(200);

      // Verify transaction was activated into Gold plan
      const tx = await prisma.paymentTransaction.findUnique({
        where: { orderId },
      });
      expect(tx?.status).toBe('SUCCESS');

      const entitlement = await prisma.entitlement.findUnique({ where: { userId: userAId } });
      expect(entitlement?.planCode).toBe('GOLD');
      expect(entitlement?.featuredPlacement).toBe(true);
    });
  });

  describe('4. Payment History, Invoice Download & Clean Cancellation (§13, D4)', () => {
    it('returns payment and invoice history for applicant', async () => {
      const res = await request(app)
        .get('/api/payments/history')
        .set('Cookie', [`matrimony_session=${userAToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.data.activeSubscription).toBeDefined();
      expect(res.body.data.activeSubscription.planCode).toBe('GOLD');
      expect(res.body.data.transactions.length).toBeGreaterThan(0);
      expect(res.body.data.invoices.length).toBeGreaterThan(0);
    });

    it('downloads printable tax invoice HTML', async () => {
      const historyRes = await request(app)
        .get('/api/payments/history')
        .set('Cookie', [`matrimony_session=${userAToken}`]);

      const invoiceId = historyRes.body.data.invoices[0].id;
      const res = await request(app)
        .get(`/api/payments/invoices/${invoiceId}/download`)
        .set('Cookie', [`matrimony_session=${userAToken}`]);

      expect(res.status).toBe(200);
      expect(res.text).toContain('TAX INVOICE');
      expect(res.text).toContain('Bandhanika');
      expect(res.text).toContain('GSTIN');
    });

    it('cancels subscription cleanly without hidden penalties', async () => {
      const res = await request(app)
        .post('/api/payments/cancel-subscription')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const sub = await prisma.subscription.findFirst({
        where: { userId: userAId, status: 'ACTIVE' },
      });
      expect(sub?.autoRenew).toBe(false);
      expect(sub?.cancelledAt).toBeDefined();
    });
  });

  describe('5. Admin Management, Refunds & Revenue Summary (§13)', () => {
    it('returns revenue summary to payment admin', async () => {
      const res = await request(app)
        .get('/api/admin/payments/revenue-summary')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.grossRevenueInr).toBeGreaterThan(0);
      expect(res.body.data.activeSubscriptionsCount).toBeGreaterThanOrEqual(1);
    });

    it('processes admin refund and resets entitlements on full refund', async () => {
      // Find a successful transaction
      const tx = await prisma.paymentTransaction.findFirst({
        where: { userId: userAId, status: 'SUCCESS' },
      });

      const res = await request(app)
        .post(`/api/admin/payments/${tx?.id}/refund`)
        .set('Authorization', `Bearer ${adminToken}`)
        .set('x-skip-csrf-for-test', 'true')
        .send({ reason: 'Customer requested refund within policy' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('REFUNDED');

      // Check transaction updated
      const updatedTx = await prisma.paymentTransaction.findUnique({ where: { id: tx?.id } });
      expect(updatedTx?.status).toBe('REFUNDED');

      // Check entitlements reset back to free
      const entitlement = await prisma.entitlement.findUnique({ where: { userId: userAId } });
      expect(entitlement?.planCode).toBe('FREE');
      expect(entitlement?.advancedFilters).toBe(false);
    });
  });

  describe('6. Subscription Expiry Background Job (§13, §27)', () => {
    it('runs expiry job and resets expired subscription to FREE plan', async () => {
      // Create user with expired Gold subscription
      const randExp = Math.floor(100000 + Math.random() * 900000);
      const expUser = await prisma.user.create({
        data: {
          matrimonyId: `BDEXP${randExp}`,
          fullName: 'Expired Sub Tester',
          email: `exp_${randExp}@bandhanika.com`,
          mobile: `+9197${randExp}`,
          passwordHash: 'dummy',
          gender: 'female',
          dateOfBirth: new Date('1998-01-01'),
          profileFor: 'self',
        },
      });

      await prisma.subscription.create({
        data: {
          userId: expUser.id,
          planId: goldPlan.id,
          planCode: 'GOLD',
          status: 'ACTIVE',
          startsAt: new Date(Date.now() - 100 * 24 * 3600 * 1000),
          expiresAt: new Date(Date.now() - 10 * 24 * 3600 * 1000), // Expired 10 days ago
        },
      });

      await prisma.entitlement.create({
        data: {
          userId: expUser.id,
          planCode: 'GOLD',
          dailyInterestLimit: goldPlan.dailyInterestLimit,
          pendingInterestLimit: goldPlan.pendingInterestLimit,
          dailyProfileViewLimit: goldPlan.dailyProfileViewLimit,
          advancedFilters: true,
          featuredPlacement: true,
          prioritySupport: false,
        },
      });

      const { expiredCount } = await runSubscriptionExpiryJob();
      expect(expiredCount).toBeGreaterThanOrEqual(1);

      // Verify entitlements reset to FREE
      const entitlement = await prisma.entitlement.findUnique({ where: { userId: expUser.id } });
      expect(entitlement?.planCode).toBe('FREE');
      expect(entitlement?.advancedFilters).toBe(false);
    });
  });
});
