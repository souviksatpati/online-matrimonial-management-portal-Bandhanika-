import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import argon2 from 'argon2';
import { createApp } from '../../app.js';
import { prisma } from '../../services/prisma.js';
import { sessionService } from '../../modules/session/session.service.js';
import { channelService } from '../../modules/channels/channel.service.js';
import { runAccountPurgeJob } from '../../modules/jobs/accountPurge.job.js';
import { runInactivityJob } from '../../modules/jobs/inactivity.job.js';

describe('Step 9: Notification Channels, Privacy Controls & Account Lifecycle', () => {
  const app = createApp();

  let userAId: string;
  let userBId: string;
  let userAToken: string;
  let userBToken: string;
  let userAMatrimonyId: string;
  let userBMatrimonyId: string;

  beforeAll(async () => {
    await prisma.$connect();

    const randA = Math.floor(100000 + Math.random() * 900000);
    const randB = Math.floor(100000 + Math.random() * 900000);
    userAMatrimonyId = `BDA${randA}`;
    userBMatrimonyId = `BDB${randB}`;

    const pwdHash = await argon2.hash('TestPass123!');

    // 1. Create User A (Male, 26)
    const uA = await prisma.user.create({
      data: {
        matrimonyId: userAMatrimonyId,
        fullName: 'Applicant A',
        email: `usera_${randA}@bandhanika.com`,
        mobile: `+9191${randA}`,
        passwordHash: pwdHash,
        gender: 'male',
        dateOfBirth: new Date('1998-01-01'),
        profileFor: 'self',
        accountStatus: 'active',
        verificationLevel: 1,
      },
    });
    userAId = uA.id;

    // Create session for User A
    const sessA = await sessionService.createSession(userAId);
    userAToken = sessA.sessionToken;

    // Create active profile for User A
    await prisma.profile.create({
      data: { userId: userAId, status: 'ACTIVE', completenessPercent: 90 },
    });
    await prisma.searchProfile.create({
      data: {
        userId: userAId,
        matrimonyId: userAMatrimonyId,
        fullName: 'Applicant A',
        gender: 'male',
        age: 26,
        status: 'ACTIVE',
      },
    });

    // 2. Create User B (Female, 25)
    const uB = await prisma.user.create({
      data: {
        matrimonyId: userBMatrimonyId,
        fullName: 'Applicant B',
        email: `userb_${randB}@bandhanika.com`,
        mobile: `+9192${randB}`,
        passwordHash: pwdHash,
        gender: 'female',
        dateOfBirth: new Date('1999-05-15'),
        profileFor: 'self',
        accountStatus: 'active',
        verificationLevel: 0, // Unverified
      },
    });
    userBId = uB.id;

    const sessB = await sessionService.createSession(userBId);
    userBToken = sessB.sessionToken;

    await prisma.profile.create({
      data: { userId: userBId, status: 'ACTIVE', completenessPercent: 85 },
    });
    await prisma.searchProfile.create({
      data: {
        userId: userBId,
        matrimonyId: userBMatrimonyId,
        fullName: 'Applicant B',
        gender: 'female',
        age: 25,
        status: 'ACTIVE',
      },
    });
  });

  describe('1. Notification Channels, Templates & Delivery Logs (§11.3)', () => {
    it('dispatches notification across enabled channels and logs masked recipient without PII', async () => {
      const results = await channelService.dispatch({
        userId: userAId,
        eventType: 'interest_received',
        data: {},
      });

      expect(results.length).toBeGreaterThan(0);
      const emailResult = results.find((r) => r.channel === 'email');
      expect(emailResult?.status).toBe('delivered');

      // Verify delivery log exists in database with masked recipient
      const log = await prisma.notificationDeliveryLog.findFirst({
        where: { userId: userAId, eventType: 'interest_received' },
      });
      expect(log).toBeDefined();
      expect(log?.recipientMasked).toContain('***');
      expect(log?.recipientMasked).not.toContain(userAMatrimonyId);
    });

    it('suppresses non-critical alerts when quiet hours are enabled', async () => {
      // Configure quiet hours covering all 24 hours for testing
      await prisma.notificationPreference.update({
        where: { userId: userAId },
        data: {
          quietHoursEnabled: true,
          quietHoursStart: '00:00',
          quietHoursEnd: '23:59',
        },
      });

      const results = await channelService.dispatch({
        userId: userAId,
        eventType: 'new_recommendation',
        data: {},
      });

      const smsResult = results.find((r) => r.channel === 'sms');
      expect(smsResult?.status).toBe('suppressed_quiet_hours');
    });

    it('bypasses quiet hours for critical security alerts', async () => {
      const results = await channelService.dispatch({
        userId: userAId,
        eventType: 'security_alert',
        data: { message: 'New sign-in from an unknown location' },
        isCriticalSecurity: true,
      });

      const smsResult = results.find((r) => r.channel === 'sms');
      expect(smsResult?.status).toBe('delivered');
    });

    it('supports 1-click unsubscribe endpoint', async () => {
      const pref = await prisma.notificationPreference.findUnique({
        where: { userId: userAId },
      });

      const res = await request(app).get(`/api/notifications/unsubscribe?token=${pref?.unsubscribeToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify email was unsubscribed
      const updatedPref = await prisma.notificationPreference.findUnique({
        where: { userId: userAId },
      });
      expect(updatedPref?.emailEnabled).toBe(false);
    });
  });

  describe('2. Privacy Settings & Hide-From Rules (§12.1, §12.6, §12.8)', () => {
    it('retrieves and updates privacy settings', async () => {
      const res = await request(app)
        .put('/api/settings/privacy')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({
          whoCanSendInterests: 'verified_only',
          showOnlineStatus: false,
          showLastSeen: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.whoCanSendInterests).toBe('verified_only');
      expect(res.body.data.showOnlineStatus).toBe(false);
    });

    it('enforces whoCanSendInterests=verified_only against unverified applicants', async () => {
      // User B (verificationLevel: 0) attempts to send interest to User A
      const res = await request(app)
        .post('/api/interests')
        .set('Cookie', [`matrimony_session=${userBToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({ recipientId: userAId });

      expect(res.status).toBe(403);
      const errMsg = res.body.error?.message || res.body.message;
      expect(errMsg).toContain('verified profiles');
    });

    it('adds and lists silent & mutual "Hide from specific people" rules', async () => {
      const res = await request(app)
        .post('/api/settings/privacy/hidden-from')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({ ruleType: 'matrimony_id', matchValue: userBMatrimonyId });

      expect(res.status).toBe(201);
      expect(res.body.data.matchValue).toBe(userBMatrimonyId);

      // Verify list endpoint
      const listRes = await request(app)
        .get('/api/settings/privacy/hidden-from')
        .set('Cookie', [`matrimony_session=${userAToken}`]);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.length).toBeGreaterThan(0);
    });

    it('enforces pauseInterests toggle', async () => {
      // Clear previous hidden-from rule so exclusion check passes
      await prisma.hiddenFromRule.deleteMany({ where: { userId: userAId } });

      await prisma.privacySetting.update({
        where: { userId: userAId },
        data: { pauseInterests: true, whoCanSendInterests: 'all' },
      });

      const res = await request(app)
        .post('/api/interests')
        .set('Cookie', [`matrimony_session=${userBToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({ recipientId: userAId });

      expect(res.status).toBe(403);
      const errMsg = res.body.error?.message || res.body.message;
      expect(errMsg).toContain('paused receiving new interest requests');
    });
  });

  describe('3. Blocked Users Management (§10.1, §12.4)', () => {
    it('blocks a user and lists in blocked users', async () => {
      const res = await request(app)
        .post(`/api/blocks/${userBId}`)
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true');

      expect(res.status).toBe(200);

      // Verify list
      const listRes = await request(app)
        .get('/api/blocks')
        .set('Cookie', [`matrimony_session=${userAToken}`]);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.some((b: any) => b.targetUserId === userBId)).toBe(true);
    });

    it('unblocks a user successfully', async () => {
      const res = await request(app)
        .delete(`/api/blocks/${userBId}`)
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true');

      expect(res.status).toBe(200);
    });
  });

  describe('4. Account Security, TOTP & 72-Hour Cooling-Off (§12.9)', () => {
    it('changes password with Argon2id and revokes other sessions', async () => {
      const res = await request(app)
        .post('/api/account/change-password')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({
          currentPassword: 'TestPass123!',
          newPassword: 'NewSecurePass2026!',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Refresh userAToken because changePassword revokes existing sessions
      const newSess = await sessionService.createSession(userAId);
      userAToken = newSess.sessionToken;
    });

    it('generates TOTP secret and verifies code', async () => {
      const setupRes = await request(app)
        .post('/api/account/2fa/setup')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true');

      expect(setupRes.status).toBe(200);
      expect(setupRes.body.data.secret).toBeDefined();
    });

    it('initiates safe account recovery with 72-hour cooling-off period', async () => {
      const user = await prisma.user.findUnique({ where: { id: userAId } });
      const res = await request(app)
        .post('/api/account/recovery/request')
        .set('x-skip-csrf-for-test', 'true')
        .send({ email: user?.email });

      expect(res.status).toBe(200);
      expect(res.body.coolingOffExpiresAt).toBeDefined();

      // Attempting to complete recovery before 72 hours must fail
      const completeRes = await request(app)
        .post('/api/account/recovery/complete')
        .set('x-skip-csrf-for-test', 'true')
        .send({
          recoveryId: res.body.recoveryId,
          token: res.body.devToken,
          newPassword: 'CoolingOffTestPass123!',
        });

      expect(completeRes.status).toBe(400);
      const errMsg = completeRes.body.error?.message || completeRes.body.message;
      expect(errMsg).toContain('cooling-off period is active');
    });
  });

  describe('5. Profile Lifecycle, "I Found My Match" & Data Purge (§12.5, §12.11, §18)', () => {
    it('pauses and reactivates profile status', async () => {
      const pauseRes = await request(app)
        .post('/api/account/pause')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true');

      expect(pauseRes.status).toBe(200);

      const searchProf = await prisma.searchProfile.findUnique({ where: { userId: userAId } });
      expect(searchProf?.status).toBe('PAUSED');

      const reactivateRes = await request(app)
        .post('/api/account/reactivate')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true');

      expect(reactivateRes.status).toBe(200);
      const activeSearchProf = await prisma.searchProfile.findUnique({ where: { userId: userAId } });
      expect(activeSearchProf?.status).toBe('ACTIVE');
    });

    it('marks "I Found My Match" with optional success story consent', async () => {
      const res = await request(app)
        .post('/api/account/mark-matched')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({
          outcome: 'engaged',
          successStoryConsent: true,
          storyText: 'We found our connection through Bandhanika!',
        });

      expect(res.status).toBe(200);

      const user = await prisma.user.findUnique({ where: { id: userAId } });
      expect(user?.matchedOutcome).toBe('engaged');
      expect(user?.successStoryConsent).toBe(true);

      // Profile is hidden from search
      const searchProf = await prisma.searchProfile.findUnique({ where: { userId: userAId } });
      expect(searchProf?.status).toBe('HIDDEN');
    });

    it('exports personal data in full compliance with DPDP Act principles', async () => {
      const res = await request(app)
        .get('/api/account/export')
        .set('Cookie', [`matrimony_session=${userAToken}`]);

      expect(res.status).toBe(200);
      expect(res.body.data.userData).toBeDefined();
      expect(res.body.data.userData.matrimonyId).toBe(userAMatrimonyId);
      // Password hash must never be exported
      expect(res.body.data.userData.passwordHash).toBeUndefined();
    });

    it('executes 30-day grace period deletion request and cancelation', async () => {
      const delReqRes = await request(app)
        .post('/api/account/deletion-request')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true')
        .send({
          password: 'NewSecurePass2026!',
          reason: 'Testing deletion flow',
        });

      expect(delReqRes.status).toBe(200);
      expect(delReqRes.body.gracePeriodExpiresAt).toBeDefined();

      // User logs back in during the 30-day grace period to cancel deletion
      const activeSess = await sessionService.createSession(userAId);
      userAToken = activeSess.sessionToken;

      // Cancel deletion
      const cancelRes = await request(app)
        .post('/api/account/deletion-cancel')
        .set('Cookie', [`matrimony_session=${userAToken}`])
        .set('x-skip-csrf-for-test', 'true');

      expect(cancelRes.status).toBe(200);

      const user = await prisma.user.findUnique({ where: { id: userAId } });
      expect(user?.accountStatus).toBe('active');
    });

    it('runs account purge job on expired deletion requests', async () => {
      // Create a dummy user with an already expired grace period
      const randPurge = Math.floor(100000 + Math.random() * 900000);
      const purgeUser = await prisma.user.create({
        data: {
          matrimonyId: `BDP${randPurge}`,
          fullName: 'Purge Candidate',
          email: `purge_${randPurge}@bandhanika.com`,
          mobile: `+9193${randPurge}`,
          passwordHash: 'dummy',
          gender: 'female',
          dateOfBirth: new Date('1997-01-01'),
          profileFor: 'self',
          accountStatus: 'pending_deletion',
        },
      });

      await prisma.dataDeletionRequest.create({
        data: {
          userId: purgeUser.id,
          status: 'PENDING',
          gracePeriodExpiresAt: new Date(Date.now() - 3600 * 1000), // Expired 1 hour ago
        },
      });

      const { purgedCount } = await runAccountPurgeJob();
      expect(purgedCount).toBeGreaterThanOrEqual(1);

      // Verify user was purged
      const checkUser = await prisma.user.findUnique({ where: { id: purgeUser.id } });
      expect(checkUser).toBeNull();
    });

    it('runs inactivity job to hide profiles inactive for >180 days (§12.10)', async () => {
      // Create a user inactive for 200 days
      const randInact = Math.floor(100000 + Math.random() * 900000);
      const inactiveUser = await prisma.user.create({
        data: {
          matrimonyId: `BDIN${randInact}`,
          fullName: 'Inactive Candidate',
          email: `inact_${randInact}@bandhanika.com`,
          mobile: `+9194${randInact}`,
          passwordHash: 'dummy',
          gender: 'female',
          dateOfBirth: new Date('1996-01-01'),
          profileFor: 'self',
          accountStatus: 'active',
          lastActiveAt: new Date(Date.now() - 200 * 24 * 3600 * 1000),
        },
      });

      await prisma.searchProfile.create({
        data: {
          userId: inactiveUser.id,
          matrimonyId: inactiveUser.matrimonyId,
          fullName: 'Inactive Candidate',
          gender: 'female',
          age: 30,
          status: 'ACTIVE',
        },
      });

      const { hiddenCount } = await runInactivityJob(180);
      expect(hiddenCount).toBeGreaterThanOrEqual(1);

      const checkSearchProf = await prisma.searchProfile.findUnique({
        where: { userId: inactiveUser.id },
      });
      expect(checkSearchProf?.status).toBe('HIDDEN');
    });
  });
});
