import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { prisma } from '../../services/prisma.js';
import { ADMIN_ROLES } from '../../modules/admin/admin.roles.js';
import { adminAuthService } from '../../modules/admin/admin.auth.service.js';

describe('Step 7: Admin RBAC, Moderation, Audit & Privacy Guardrails', () => {
  const app = createApp();

  let superAdminToken: string;
  let verificationAdminToken: string;
  let supportAdminToken: string;
  let contentModToken: string;
  let paymentAdminToken: string;

  let superAdminId: string;
  let contentModId: string;

  beforeAll(async () => {
    await prisma.$connect();

    // Ensure all 5 roles exist
    const roles = Object.values(ADMIN_ROLES);
    for (const r of roles) {
      await prisma.adminRole.upsert({
        where: { name: r },
        create: { name: r, description: r },
        update: {},
      });
    }

    const superRole = await prisma.adminRole.findUnique({ where: { name: ADMIN_ROLES.SUPER_ADMIN } });
    const verifRole = await prisma.adminRole.findUnique({ where: { name: ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN } });
    const supportRole = await prisma.adminRole.findUnique({ where: { name: ADMIN_ROLES.CUSTOMER_SUPPORT_ADMIN } });
    const modRole = await prisma.adminRole.findUnique({ where: { name: ADMIN_ROLES.CONTENT_MODERATOR } });
    const payRole = await prisma.adminRole.findUnique({ where: { name: ADMIN_ROLES.PAYMENT_ADMIN } });

    const passwordHash = await adminAuthService.hashPassword('AdminTest123!');

    // 1. Super Admin
    const superUser = await prisma.adminUser.upsert({
      where: { email: 'test_super@bandhanika.com' },
      create: {
        email: 'test_super@bandhanika.com',
        fullName: 'Test Super Admin',
        passwordHash,
        roleId: superRole!.id,
        isActive: true,
      },
      update: { isActive: true, roleId: superRole!.id, passwordHash },
    });
    superAdminId = superUser.id;
    const loginSuper = await adminAuthService.login({ email: 'test_super@bandhanika.com', password: 'AdminTest123!' });
    superAdminToken = loginSuper.token;

    // 2. Verification Admin
    await prisma.adminUser.upsert({
      where: { email: 'test_verif@bandhanika.com' },
      create: {
        email: 'test_verif@bandhanika.com',
        fullName: 'Test Verification Admin',
        passwordHash,
        roleId: verifRole!.id,
        isActive: true,
      },
      update: { isActive: true, roleId: verifRole!.id, passwordHash },
    });
    const loginVerif = await adminAuthService.login({ email: 'test_verif@bandhanika.com', password: 'AdminTest123!' });
    verificationAdminToken = loginVerif.token;

    // 3. Support Admin
    await prisma.adminUser.upsert({
      where: { email: 'test_support@bandhanika.com' },
      create: {
        email: 'test_support@bandhanika.com',
        fullName: 'Test Support Admin',
        passwordHash,
        roleId: supportRole!.id,
        isActive: true,
      },
      update: { isActive: true, roleId: supportRole!.id, passwordHash },
    });
    const loginSupport = await adminAuthService.login({ email: 'test_support@bandhanika.com', password: 'AdminTest123!' });
    supportAdminToken = loginSupport.token;

    // 4. Content Moderator
    const modUser = await prisma.adminUser.upsert({
      where: { email: 'test_mod@bandhanika.com' },
      create: {
        email: 'test_mod@bandhanika.com',
        fullName: 'Test Content Moderator',
        passwordHash,
        roleId: modRole!.id,
        isActive: true,
      },
      update: { isActive: true, roleId: modRole!.id, passwordHash },
    });
    contentModId = modUser.id;
    const loginMod = await adminAuthService.login({ email: 'test_mod@bandhanika.com', password: 'AdminTest123!' });
    contentModToken = loginMod.token;

    // 5. Payment Admin
    await prisma.adminUser.upsert({
      where: { email: 'test_pay@bandhanika.com' },
      create: {
        email: 'test_pay@bandhanika.com',
        fullName: 'Test Payment Admin',
        passwordHash,
        roleId: payRole!.id,
        isActive: true,
      },
      update: { isActive: true, roleId: payRole!.id, passwordHash },
    });
    const loginPay = await adminAuthService.login({ email: 'test_pay@bandhanika.com', password: 'AdminTest123!' });
    paymentAdminToken = loginPay.token;
  });

  describe('1. Authentication & Session Security', () => {
    it('rejects invalid password', async () => {
      const res = await request(app)
        .post('/api/admin/auth/login')
        .set('x-skip-csrf-for-test', 'true')
        .send({ email: 'test_super@bandhanika.com', password: 'WrongPassword!' });
      expect(res.status).toBe(401);
    });

    it('denies protected admin endpoints without session cookie or token', async () => {
      const res = await request(app).get('/api/admin/dashboard');
      expect(res.status).toBe(401);
    });

    it('allows protected access with valid bearer token', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${superAdminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.users).toBeDefined();
    });
  });

  describe('2. Strict RBAC Enforcement (403 for Unauthorized Roles)', () => {
    it('allows Verification Admin to access pending profiles queue', async () => {
      const res = await request(app)
        .get('/api/admin/moderation/profiles')
        .set('Authorization', `Bearer ${verificationAdminToken}`);
      expect(res.status).toBe(200);
    });

    it('forbids Customer Support Admin from accessing profile review queue (403)', async () => {
      const res = await request(app)
        .get('/api/admin/moderation/profiles')
        .set('Authorization', `Bearer ${supportAdminToken}`);
      expect(res.status).toBe(403);
    });

    it('allows Content Moderator to view reports queue', async () => {
      const res = await request(app)
        .get('/api/admin/reports')
        .set('Authorization', `Bearer ${contentModToken}`);
      expect(res.status).toBe(200);
    });

    it('forbids Payment Admin from accessing reports queue (403)', async () => {
      const res = await request(app)
        .get('/api/admin/reports')
        .set('Authorization', `Bearer ${paymentAdminToken}`);
      expect(res.status).toBe(403);
    });

    it('forbids Customer Support Admin from modifying system settings (403)', async () => {
      const res = await request(app)
        .put('/api/admin/settings/manual_profile_approval_required')
        .set('Authorization', `Bearer ${supportAdminToken}`)
        .set('x-skip-csrf-for-test', 'true')
        .send({ value: true });
      expect(res.status).toBe(403);
    });
  });

  describe('3. D3 Privacy Guardrails: Chat Snooping & Document Isolation', () => {
    it('strictly forbids admin chat inspection without a report evidence attachment (403)', async () => {
      const res = await request(app)
        .get('/api/admin/chat-inspection')
        .set('Authorization', `Bearer ${superAdminToken}`);
      expect(res.status).toBe(403);
      const msg = res.body.error?.message || res.body.message;
      expect(msg).toContain('restricted to user-submitted report evidence');
    });

    it('allows chat inspection when report evidenceId is supplied', async () => {
      const res = await request(app)
        .get('/api/admin/chat-inspection?evidenceId=ev-test-1234')
        .set('Authorization', `Bearer ${superAdminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.message).toContain('Evidence inspection granted');
    });

    it('allows Profile Verification Admin to access verification documents', async () => {
      const res = await request(app)
        .get('/api/admin/verification-documents')
        .set('Authorization', `Bearer ${verificationAdminToken}`);
      expect(res.status).toBe(200);
    });

    it('forbids Content Moderator from viewing verification documents (403, D3)', async () => {
      const res = await request(app)
        .get('/api/admin/verification-documents')
        .set('Authorization', `Bearer ${contentModToken}`);
      expect(res.status).toBe(403);
    });

    it('allows only Profile Verification Admin to access the verification review queue', async () => {
      const allowed = await request(app)
        .get('/api/admin/verification/requests')
        .set('Authorization', `Bearer ${verificationAdminToken}`);
      expect(allowed.status).toBe(200);

      const supportDenied = await request(app)
        .get('/api/admin/verification/requests')
        .set('Authorization', `Bearer ${supportAdminToken}`);
      expect(supportDenied.status).toBe(403);

      const superAdminDenied = await request(app)
        .get('/api/admin/verification/requests')
        .set('Authorization', `Bearer ${superAdminToken}`);
      expect(superAdminDenied.status).toBe(403);
    });

    it('forbids unauthorized roles from opening even an unknown verification document', async () => {
      const res = await request(app)
        .get('/api/admin/verification/requests/not-a-request')
        .set('Authorization', `Bearer ${supportAdminToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('4. Enforcement Actions: Two-Reviewer Permanent Ban & Audit Logging', () => {
    let dummyUserId: string;

    beforeAll(async () => {
      const randSuffix = Math.floor(100000 + Math.random() * 900000);
      const u = await prisma.user.create({
        data: {
          matrimonyId: `BDBAN${randSuffix}`,
          fullName: 'Ban Test Candidate',
          email: `ban_test_${randSuffix}@bandhanika.com`,
          mobile: `+9198${randSuffix}`,
          passwordHash: 'dummy',
          gender: 'female',
          dateOfBirth: new Date('1998-05-10'),
          profileFor: 'self',
          accountStatus: 'active',
        },
      });
      dummyUserId = u.id;
    });

    it('rejects permanent ban if secondary reviewer is missing', async () => {
      const res = await request(app)
        .post(`/api/admin/moderation/users/${dummyUserId}/ban`)
        .set('Authorization', `Bearer ${contentModToken}`)
        .set('x-skip-csrf-for-test', 'true')
        .send({ reason: 'Severe fraud detected' });
      expect(res.status).toBe(400);
      const err = res.body.error?.message || res.body.message;
      expect(err).toContain('secondary co-signing reviewer');
    });

    it('rejects permanent ban if secondary reviewer is the same admin', async () => {
      const res = await request(app)
        .post(`/api/admin/moderation/users/${dummyUserId}/ban`)
        .set('Authorization', `Bearer ${contentModToken}`)
        .set('x-skip-csrf-for-test', 'true')
        .send({ secondaryAdminId: contentModId, reason: 'Severe fraud detected' });
      expect(res.status).toBe(400);
      const err = res.body.error?.message || res.body.message;
      expect(err).toContain('two distinct administrators');
    });

    it('executes permanent ban when two distinct reviewers co-sign (§10.3)', async () => {
      const res = await request(app)
        .post(`/api/admin/moderation/users/${dummyUserId}/ban`)
        .set('Authorization', `Bearer ${contentModToken}`)
        .set('x-skip-csrf-for-test', 'true')
        .send({ secondaryAdminId: superAdminId, reason: 'Confirmed identity fraud across multiple reports' });
      expect(res.status).toBe(200);
      const msg = res.body.data?.message || res.body.message;
      expect(msg).toContain('co-signed by two reviewers');

      // Verify user account status changed to banned
      const user = await prisma.user.findUnique({ where: { id: dummyUserId } });
      expect(user?.accountStatus).toBe('banned');
    });

    it('verifies append-only audit trail contains the action record (D3)', async () => {
      const auditLog = await prisma.adminAuditLog.findFirst({
        where: { action: 'account_permanent_ban', targetId: dummyUserId },
      });
      expect(auditLog).toBeDefined();
      expect(auditLog?.adminId).toBe(contentModId);
      expect(auditLog?.reason).toContain('Confirmed identity fraud');
    });
  });

  describe('5. PRD 10.4 Threshold Evaluation & CMS Consent Guardrail', () => {
    it('evaluates automated risk thresholds without error', async () => {
      const res = await request(app)
        .post('/api/admin/reports/run-thresholds')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .set('x-skip-csrf-for-test', 'true');
      expect(res.status).toBe(200);
      expect(res.body.data.profilesAutoHidden).toBeDefined();
    });

    it('rejects publishing a success story without explicit recorded user consent (D11)', async () => {
      const res = await request(app)
        .post('/api/admin/cms')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .set('x-skip-csrf-for-test', 'true')
        .send({
          slug: `story-unconsented-${Date.now()}`,
          contentType: 'success_story',
          title: 'A Beautiful Match',
          body: 'Story details...',
          isPublished: true,
          metadata: { consentConfirmed: false },
        });
      expect(res.status).toBe(400);
      const err = res.body.error?.message || res.body.message;
      expect(err).toContain('without recorded user consent');
    });

    it('allows publishing a success story when consent is confirmed', async () => {
      const res = await request(app)
        .post('/api/admin/cms')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .set('x-skip-csrf-for-test', 'true')
        .send({
          slug: `story-consented-${Date.now()}`,
          contentType: 'success_story',
          title: 'Rahul & Priya Love Story',
          body: 'We met on Bandhanika and got married!',
          isPublished: true,
          metadata: { consentConfirmed: true },
        });
      expect(res.status).toBe(200);
      expect(res.body.data.isPublished).toBe(true);
    });
  });

  describe('6. Public Support Ticket Submission (Help Page, §10.5)', () => {
    it('allows guest to submit a support inquiry', async () => {
      const res = await request(app)
        .post('/api/support/tickets')
        .set('x-skip-csrf-for-test', 'true')
        .send({
          guestEmail: 'guest@example.com',
          guestName: 'Guest Inquirer',
          category: 'technical',
          subject: 'Unable to upload photo',
          description: 'My picture is within 5MB but upload is slow.',
        });
      expect(res.status).toBe(201);
      expect(res.body.data.ticketNumber).toMatch(/^TKT-/);
    });

    it('provides Grievance Officer statutory contact details', async () => {
      const res = await request(app).get('/api/support/grievance-officer');
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Souvik Banerjee');
      expect(res.body.data.acknowledgementTargetHours).toBe(24);
    });
  });
});
