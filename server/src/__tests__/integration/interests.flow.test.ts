import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';

const { store, prismaMock } = vi.hoisted(() => {
  const s = {
    users: new Map<string, any>(),
    sessions: new Map<string, any>(),
    searchProfiles: new Map<string, any>(),
    blockedUsers: [] as Array<{ blockerId: string; blockedId: string }>,
    hiddenRules: [] as Array<{ userId: string; ruleType: string; matchValue: string }>,
    entitlements: new Map<string, any>(),
    interests: new Map<string, any>(),
    connections: new Map<string, any>(),
    connectionHistories: [] as any[],
    contactShareReqs: new Map<string, any>(),
    contactShareLogs: [] as any[],
    notifications: new Map<string, any>(),
    notifPrefs: new Map<string, any>(),
  };

  const matchWhere = (item: any, where: any): boolean => {
    if (!where) return true;
    for (const [k, v] of Object.entries(where)) {
      if (k === 'OR' && Array.isArray(v)) {
        if (!v.some((sub) => matchWhere(item, sub))) return false;
        continue;
      }
      if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
        const val = item[k];
        if ('gte' in v && !(val >= (v as any).gte)) return false;
        if ('gt' in v && !(val > (v as any).gt)) return false;
        if ('lte' in v && !(val <= (v as any).lte)) return false;
        if ('in' in v && !(v as any).in.includes(val)) return false;
        continue;
      }
      if (item[k] !== v) return false;
    }
    return true;
  };

  const pm: any = {
    $transaction: async (fn: any) => fn(pm),
    user: {
      findUnique: async ({ where, include, select }: any) => {
        const u = s.users.get(where.id);
        if (!u) return null;
        if (include) {
          return {
            ...u,
            profile: u.profile || { status: 'ACTIVE' },
            personalDetail: u.personalDetail || { gender: 'male', dateOfBirth: new Date('1995-01-01') },
          };
        }
        if (select) return u;
        return u;
      },
      findMany: async ({ where }: any) => {
        const ids: string[] = where?.id?.in || [];
        return ids.map((id) => s.users.get(id)).filter(Boolean);
      },
    },
    accountSession: {
      findFirst: async ({ where }: any) => {
        for (const sess of s.sessions.values()) {
          if (sess.sessionTokenHash === where.sessionTokenHash && !sess.revokedAt) {
            return { ...sess, user: s.users.get(sess.userId) };
          }
        }
        return null;
      },
      update: async () => ({}),
    },
    blockedUser: {
      findMany: async ({ where }: any) => {
        const uid = where.OR[0].blockerId;
        return s.blockedUsers.filter((b) => b.blockerId === uid || b.blockedId === uid);
      },
    },
    hiddenFromRule: {
      findMany: async () => [],
    },
    searchProfile: {
      findMany: async ({ where }: any) => {
        const ids: string[] = where?.userId?.in || [];
        return ids.map((id) => s.searchProfiles.get(id)).filter(Boolean);
      },
    },
    entitlement: {
      findUnique: async ({ where }: any) => s.entitlements.get(where.userId) || null,
    },
    interestRequest: {
      findUnique: async ({ where }: any) => s.interests.get(where.id) || null,
      findFirst: async ({ where, orderBy }: any) => {
        const list = [...s.interests.values()].filter((i) => matchWhere(i, where));
        if (orderBy?.createdAt === 'desc') {
          list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return list[0] || null;
      },
      findMany: async ({ where, orderBy, take }: any) => {
        const list = [...s.interests.values()].filter((i) => matchWhere(i, where));
        if (orderBy?.createdAt === 'desc') {
          list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        }
        return take ? list.slice(0, take) : list;
      },
      count: async ({ where }: any) => [...s.interests.values()].filter((i) => matchWhere(i, where)).length,
      create: async ({ data }: any) => {
        // Enforce unique partial index uq_interest_pending_pair on (pairKey) WHERE status='PENDING'
        if (data.status === 'PENDING') {
          const dup = [...s.interests.values()].find(
            (i) => i.pairKey === data.pairKey && i.status === 'PENDING'
          );
          if (dup) {
            const err: any = new Error('Unique constraint failed');
            err.code = 'P2002';
            throw err;
          }
        }
        const id = data.id || crypto.randomUUID();
        const rec = { id, createdAt: new Date(), day7ReminderSent: false, threeDayReminderSent: false, ...data };
        s.interests.set(id, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const existing = s.interests.get(where.id);
        if (!existing) throw new Error('Not found');
        const updated = { ...existing, ...data };
        s.interests.set(where.id, updated);
        return updated;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const [id, item] of s.interests.entries()) {
          if (matchWhere(item, where)) {
            s.interests.set(id, { ...item, ...data });
            count++;
          }
        }
        return { count };
      },
    },
    connection: {
      findUnique: async ({ where, include }: any) => {
        let conn: any = null;
        if (where.id) {
          conn = s.connections.get(where.id) || null;
        } else if (where.userA_userB) {
          conn =
            [...s.connections.values()].find(
              (c) => c.userA === where.userA_userB.userA && c.userB === where.userA_userB.userB
            ) || null;
        }
        if (!conn) return null;
        if (include?.contactShareReqs) {
          return {
            ...conn,
            contactShareReqs: [...s.contactShareReqs.values()].filter((r) => r.connectionId === conn.id),
          };
        }
        return conn;
      },
      findMany: async ({ where, include }: any) => {
        const list = [...s.connections.values()].filter((c) => matchWhere(c, where));
        if (include?.contactShareReqs) {
          return list.map((c) => ({
            ...c,
            contactShareReqs: [...s.contactShareReqs.values()].filter((r) => r.connectionId === c.id),
          }));
        }
        return list;
      },
      upsert: async ({ where, create, update }: any) => {
        const existing = [...s.connections.values()].find(
          (c) => c.userA === where.userA_userB.userA && c.userB === where.userA_userB.userB
        );
        if (existing) {
          const updated = { ...existing, ...update, updatedAt: new Date() };
          s.connections.set(existing.id, updated);
          return updated;
        }
        const id = crypto.randomUUID();
        const rec = { id, createdAt: new Date(), updatedAt: new Date(), firstMessageRule: 'either', ...create };
        s.connections.set(id, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const existing = s.connections.get(where.id);
        const updated = { ...existing, ...data, updatedAt: new Date() };
        s.connections.set(where.id, updated);
        return updated;
      },
    },
    connectionHistory: {
      create: async ({ data }: any) => {
        const rec = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        s.connectionHistories.push(rec);
        return rec;
      },
      findMany: async ({ where }: any) =>
        s.connectionHistories.filter((h) => matchWhere(h, where)),
    },
    contactShareRequest: {
      findFirst: async ({ where }: any) =>
        [...s.contactShareReqs.values()].find((r) => matchWhere(r, where)) || null,
      findUnique: async ({ where, include }: any) => {
        const req = s.contactShareReqs.get(where.id);
        if (!req) return null;
        if (include?.connection) {
          return { ...req, connection: s.connections.get(req.connectionId) };
        }
        return req;
      },
      create: async ({ data }: any) => {
        const id = crypto.randomUUID();
        const rec = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
        s.contactShareReqs.set(id, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const existing = s.contactShareReqs.get(where.id);
        const updated = { ...existing, ...data, updatedAt: new Date() };
        s.contactShareReqs.set(where.id, updated);
        return updated;
      },
      upsert: async ({ where, create, update }: any) => {
        const key = where.connectionId_requesterId_fieldType;
        const existing = [...s.contactShareReqs.values()].find(
          (r) =>
            r.connectionId === key.connectionId &&
            r.requesterId === key.requesterId &&
            r.fieldType === key.fieldType
        );
        if (existing) {
          const updated = { ...existing, ...update, updatedAt: new Date() };
          s.contactShareReqs.set(existing.id, updated);
          return updated;
        }
        const id = crypto.randomUUID();
        const rec = { id, createdAt: new Date(), updatedAt: new Date(), ...create };
        s.contactShareReqs.set(id, rec);
        return rec;
      },
    },
    contactShareLog: {
      create: async ({ data }: any) => {
        const rec = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        s.contactShareLogs.push(rec);
        return rec;
      },
    },
    notification: {
      create: async ({ data }: any) => {
        const id = crypto.randomUUID();
        const rec = { id, isRead: false, readAt: null, createdAt: new Date(), ...data };
        s.notifications.set(id, rec);
        return rec;
      },
      findMany: async ({ where, take }: any) => {
        const list = [...s.notifications.values()]
          .filter((n) => matchWhere(n, where))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        return take ? list.slice(0, take) : list;
      },
      count: async ({ where }: any) =>
        [...s.notifications.values()].filter((n) => matchWhere(n, where)).length,
      findUnique: async ({ where }: any) => s.notifications.get(where.id) || null,
      update: async ({ where, data }: any) => {
        const existing = s.notifications.get(where.id);
        const updated = { ...existing, ...data };
        s.notifications.set(where.id, updated);
        return updated;
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const [id, item] of s.notifications.entries()) {
          if (matchWhere(item, where)) {
            s.notifications.set(id, { ...item, ...data });
            count++;
          }
        }
        return { count };
      },
      delete: async ({ where }: any) => {
        const existing = s.notifications.get(where.id);
        s.notifications.delete(where.id);
        return existing;
      },
    },
    notificationPreference: {
      findUnique: async ({ where }: any) => s.notifPrefs.get(where.userId) || null,
      upsert: async ({ where, create, update }: any) => {
        const existing = s.notifPrefs.get(where.userId);
        const rec = existing ? { ...existing, ...update } : { ...create };
        s.notifPrefs.set(where.userId, rec);
        return rec;
      },
    },
    privacySetting: {
      findUnique: async () => null,
      findFirst: async () => null,
    },
  };

  return { store: s, prismaMock: pm };
});

vi.mock('../../services/prisma.js', () => ({
  prisma: prismaMock,
  isDatabaseConnected: () => true,
}));

import { createApp } from '../../app.js';
import { config } from '../../config/index.js';
import { runInterestExpiryJob } from '../../modules/jobs/interestExpiry.job.js';

const app = createApp();

function seedUser(
  id: string,
  opts: {
    matrimonyId?: string;
    fullName?: string;
    gender?: string;
    dob?: Date;
    status?: string;
    verificationLevel?: number;
    email?: string;
    mobile?: string;
  } = {}
) {
  const token = `tok-${id}-${crypto.randomUUID()}`;
  const matrimonyId = opts.matrimonyId || `BND-${id.slice(0, 6).toUpperCase()}`;
  store.users.set(id, {
    id,
    matrimonyId,
    fullName: opts.fullName ?? `User ${id}`,
    email: opts.email || `${id}@example.com`,
    mobile: opts.mobile || `+9198000000${id.slice(-2)}`,
    gender: opts.gender ?? 'male',
    dateOfBirth: opts.dob ?? new Date('1994-05-15'),
    role: 'USER',
    accountStatus: 'ACTIVE',
    verificationLevel: opts.verificationLevel ?? 1,
    profile: { status: opts.status ?? 'ACTIVE' },
    personalDetail: {
      gender: opts.gender ?? 'male',
      dateOfBirth: opts.dob ?? new Date('1994-05-15'),
      fullName: opts.fullName ?? `User ${id}`,
    },
  });
  store.searchProfiles.set(id, {
    userId: id,
    matrimonyId,
    fullName: opts.fullName ?? `User ${id}`,
    gender: opts.gender ?? 'male',
    age: 30,
    heightCm: 170,
    religion: 'Hindu',
    community: 'Brahmin',
    motherTongue: 'Hindi',
    city: 'Mumbai',
    state: 'Maharashtra',
    highestDegree: 'B.Tech',
    occupation: 'Engineer',
    annualIncomeRange: '15-20 LPA',
    diet: 'vegetarian',
    verificationLevel: opts.verificationLevel ?? 1,
    primaryPhotoKey: null,
  });
  store.sessions.set(id, {
    id: `sess-${id}`,
    userId: id,
    sessionTokenHash: crypto.createHash('sha256').update(token).digest('hex'),
    revokedAt: null,
    expiresAt: new Date(Date.now() + 86400_000),
    lastActiveAt: new Date(),
  });
  return `Bearer ${token}`;
}

describe('Step 5: Interests, Connections, Contact Sharing & Notifications', () => {
  beforeEach(() => {
    store.users.clear();
    store.sessions.clear();
    store.searchProfiles.clear();
    store.blockedUsers = [];
    store.hiddenRules = [];
    store.entitlements.clear();
    store.interests.clear();
    store.connections.clear();
    store.connectionHistories = [];
    store.contactShareReqs.clear();
    store.contactShareLogs = [];
    store.notifications.clear();
    store.notifPrefs.clear();
  });

  it('sends interest with optional note, enforces content filter, and creates connection on accept without exposing contact info', async () => {
    const cookieA = seedUser('user-a1', { fullName: 'Aarav Sharma', email: 'aarav.secret@example.com', mobile: '+919999911111' });
    const cookieB = seedUser('user-b1', { fullName: 'Priya Verma', gender: 'female', email: 'priya.secret@example.com', mobile: '+918888822222' });

    // Content filter rejects phone numbers in optional note
    const badNoteRes = await request(app)
      .post('/api/interests')
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-b1', note: 'Call me at 9876543210' });
    expect(badNoteRes.status).toBe(400);

    // Valid interest with polite note
    const sendRes = await request(app)
      .post('/api/interests')
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-b1', note: 'Hello Priya, our families share similar values.' });
    expect(sendRes.status).toBe(201);
    expect(sendRes.body.data.interest.status).toBe('PENDING');

    const interestId = sendRes.body.data.interest.id;

    // Duplicate pending interest from same sender is rejected
    const dupRes = await request(app)
      .post('/api/interests')
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-b1' });
    expect(dupRes.status).toBe(409);

    // Recipient B received notification without PII
    const notifB = await request(app).get('/api/notifications').set('Authorization', cookieB);
    expect(notifB.status).toBe(200);
    expect(notifB.body.data.unreadCount).toBe(1);
    expect(JSON.stringify(notifB.body.data.items[0])).not.toContain('aarav.secret@example.com');
    expect(JSON.stringify(notifB.body.data.items[0])).not.toContain('+919999911111');

    // Sender A cannot accept their own sent interest (IDOR / ownership check)
    const selfAccept = await request(app)
      .patch(`/api/interests/${interestId}/accept`)
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true');
    expect(selfAccept.status).toBe(403);

    // Recipient B accepts -> creates 1 ACTIVE connection
    const acceptRes = await request(app)
      .patch(`/api/interests/${interestId}/accept`)
      .set('Authorization', cookieB)
      .set('x-skip-csrf-for-test', 'true');
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.connection.status).toBe('ACTIVE');

    // Connection list NEVER reveals phone or email automatically on accept
    const connRes = await request(app).get('/api/connections').set('Authorization', cookieA);
    expect(connRes.status).toBe(200);
    expect(connRes.body.data).toHaveLength(1);
    expect(connRes.body.data[0].sharedContact.phone).toBeNull();
    expect(connRes.body.data[0].sharedContact.email).toBeNull();
  });

  it('auto-accepts simultaneous mutual interest into ONE connection instead of two', async () => {
    const cookieA = seedUser('user-a2', { fullName: 'Rohan' });
    const cookieB = seedUser('user-b2', { fullName: 'Meera', gender: 'female' });

    const r1 = await request(app)
      .post('/api/interests')
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-b2' });
    expect(r1.status).toBe(201);
    expect(r1.body.data.type).toBe('pending');

    // B sends interest to A while A->B is PENDING -> auto-accepts into 1 connection
    const r2 = await request(app)
      .post('/api/interests')
      .set('Authorization', cookieB)
      .set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-a2' });
    expect(r2.status).toBe(201);
    expect(r2.body.data.type).toBe('connected');
    expect(store.connections.size).toBe(1);
  });

  it('enforces decline (neutral + quiet) and withdraw cooldowns', async () => {
    const cookieA = seedUser('user-a3');
    seedUser('user-b3', { gender: 'female' });
    const cookieC = seedUser('user-c3', { gender: 'female' });

    // 1. Withdraw -> 7 day cooldown
    const send1 = await request(app).post('/api/interests').set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-b3' });
    const withdrawRes = await request(app)
      .patch(`/api/interests/${send1.body.data.interest.id}/withdraw`)
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true');
    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.data.status).toBe('WITHDRAWN');

    const retryAfterWithdraw = await request(app)
      .post('/api/interests')
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-b3' });
    expect(retryAfterWithdraw.status).toBe(429);

    // 2. Decline (quiet: true -> no decline notification sent to sender) -> 90 day cooldown
    const send2 = await request(app).post('/api/interests').set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-c3' });
    const declineRes = await request(app)
      .patch(`/api/interests/${send2.body.data.interest.id}/reject`)
      .set('Authorization', cookieC)
      .set('x-skip-csrf-for-test', 'true')
      .send({ quiet: true });
    expect(declineRes.status).toBe(200);
    expect(declineRes.body.data.status).toBe('DECLINED');

    const notifsA = await request(app).get('/api/notifications').set('Authorization', cookieA);
    expect(notifsA.body.data.items.some((n: any) => n.eventType === 'interest_declined')).toBe(false);

    const retryAfterDecline = await request(app)
      .post('/api/interests')
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-c3' });
    expect(retryAfterDecline.status).toBe(429);
  });

  it('enforces daily limits, blocked users, inactive profiles, and under-21 marriage-age rule', async () => {
    const prevAgeFlag = config.MARRIAGE_AGE_MALE_RESTRICTION;
    config.MARRIAGE_AGE_MALE_RESTRICTION = true;
    const cookieA = seedUser('user-a4', { verificationLevel: 0 });
    seedUser('user-b4', { status: 'PAUSED', gender: 'female' });
    seedUser('user-c4', { gender: 'male', dob: new Date(Date.now() - 19 * 365.25 * 24 * 3600 * 1000) }); // under 21
    seedUser('user-d4', { gender: 'female' });
    seedUser('user-e4', { gender: 'female' });
    store.blockedUsers.push({ blockerId: 'user-a4', blockedId: 'user-d4' });

    // Inactive profile
    const resInactive = await request(app).post('/api/interests').set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-b4' });
    expect(resInactive.status).toBe(404);

    // Under 21 marriage age
    const resUnder21 = await request(app).post('/api/interests').set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-c4' });
    expect(resUnder21.status).toBe(403);

    // Blocked user
    const resBlocked = await request(app).post('/api/interests').set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-d4' });
    expect(resBlocked.status).toBe(403);

    // Daily limit via entitlement override = 1
    store.entitlements.set('user-a4', { userId: 'user-a4', planCode: 'FREE', dailyInterestLimit: 1, pendingInterestLimit: 100 });
    const resOk = await request(app).post('/api/interests').set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-e4' });
    expect(resOk.status).toBe(201);

    seedUser('user-f4', { gender: 'female' });
    const resLimit = await request(app).post('/api/interests').set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true')
      .send({ recipientId: 'user-f4' });
    expect(resLimit.status).toBe(429);
    config.MARRIAGE_AGE_MALE_RESTRICTION = prevAgeFlag;
  });

  it('supports contact sharing request -> approve -> reveal -> revoke and ending connection', async () => {
    const cookieA = seedUser('user-a5', { email: 'a5@example.com', mobile: '+919111111111' });
    const cookieB = seedUser('user-b5', { gender: 'female', email: 'b5@example.com', mobile: '+919222222222' });

    const s = await request(app).post('/api/interests').set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true').send({ recipientId: 'user-b5' });
    const acc = await request(app).patch(`/api/interests/${s.body.data.interest.id}/accept`).set('Authorization', cookieB).set('x-skip-csrf-for-test', 'true');
    const connId = acc.body.data.connection.id;

    // A requests B's phone
    const reqPhone = await request(app)
      .post(`/api/connections/${connId}/contact-requests`)
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true')
      .send({ fieldType: 'phone' });
    expect(reqPhone.status).toBe(201);
    const reqId = reqPhone.body.data.request.id;

    // A cannot approve their own request (IDOR)
    const badApprove = await request(app)
      .patch(`/api/contact-requests/${reqId}/approve`)
      .set('Authorization', cookieA)
      .set('x-skip-csrf-for-test', 'true');
    expect(badApprove.status).toBe(403);

    // B approves -> A sees B's phone, NOT B's email
    const approveRes = await request(app)
      .patch(`/api/contact-requests/${reqId}/approve`)
      .set('Authorization', cookieB)
      .set('x-skip-csrf-for-test', 'true');
    expect(approveRes.status).toBe(200);

    const connAfterApprove = await request(app).get('/api/connections').set('Authorization', cookieA);
    expect(connAfterApprove.body.data[0].sharedContact.phone).toBe('+919222222222');
    expect(connAfterApprove.body.data[0].sharedContact.email).toBeNull();

    // B revokes -> A no longer sees phone
    const revokeRes = await request(app)
      .patch(`/api/contact-requests/${reqId}/revoke`)
      .set('Authorization', cookieB)
      .set('x-skip-csrf-for-test', 'true');
    expect(revokeRes.status).toBe(200);

    const connAfterRevoke = await request(app).get('/api/connections').set('Authorization', cookieA);
    expect(connAfterRevoke.body.data[0].sharedContact.phone).toBeNull();

    // End connection
    const endRes = await request(app).delete(`/api/connections/${connId}`).set('Authorization', cookieA).set('x-skip-csrf-for-test', 'true');
    expect(endRes.status).toBe(200);
    expect(endRes.body.data.status).toBe('ENDED');
  });

  it('runs expiry job for day-7, 3-day-before reminders and 30-day expiry, and respects notification preferences', async () => {
    seedUser('user-a6');
    const cookieB = seedUser('user-b6', { gender: 'female' });

    // User B disables interest_expiring notifications
    await request(app)
      .put('/api/notifications/preferences')
      .set('Authorization', cookieB)
      .set('x-skip-csrf-for-test', 'true')
      .send({ interestExpiring: false });

    const now = new Date('2026-12-01T00:00:00Z');
    const idDay7 = 'int-day7';
    const idExpired = 'int-expired';
    store.interests.set(idDay7, {
      id: idDay7,
      senderId: 'user-a6',
      recipientId: 'user-b6',
      pairKey: 'user-a6:user-b6',
      status: 'PENDING',
      day7ReminderSent: false,
      threeDayReminderSent: false,
      createdAt: new Date(now.getTime() - 8 * 86400_000),
      expiresAt: new Date(now.getTime() + 22 * 86400_000),
    });
    store.interests.set(idExpired, {
      id: idExpired,
      senderId: 'user-a6',
      recipientId: 'user-b6',
      pairKey: 'user-a6:user-b6-2',
      status: 'PENDING',
      day7ReminderSent: true,
      threeDayReminderSent: true,
      createdAt: new Date(now.getTime() - 31 * 86400_000),
      expiresAt: new Date(now.getTime() - 1000),
    });

    const jobResult = await runInterestExpiryJob(now);
    expect(jobResult.expiredCount).toBe(1);
    expect(jobResult.day7Reminders).toBe(1);
    expect(store.interests.get(idExpired).status).toBe('EXPIRED');
    // Preference disabled -> no notification created
    expect(store.notifications.size).toBe(0);
  });
});
