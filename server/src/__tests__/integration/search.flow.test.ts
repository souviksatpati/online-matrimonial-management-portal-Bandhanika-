import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';

const { store, prismaMock } = vi.hoisted(() => {
  const s = {
    users: new Map<string, any>(),
    sessions: new Map<string, any>(),
    searchProfiles: new Map<string, any>(),
    preferences: new Map<string, any>(),
    blockedUsers: [] as Array<{ blockerId: string; blockedId: string }>,
    hiddenRules: [] as Array<{ userId: string; ruleType: string; matchValue: string }>,
    shortlists: new Map<string, any>(),
    views: [] as Array<{ id: string; profileId: string; viewerId: string; viewedAt: Date }>,
    privacySettings: new Map<string, any>(),
    activities: [] as any[],
    fullProfiles: new Map<string, any>(),
  };

  const pm: any = {
    user: {
      findUnique: async ({ where, select, include }: any) => {
        const u = where.id
          ? s.users.get(where.id)
          : [...s.users.values()].find((x) => x.matrimonyId === where.matrimonyId);
        if (!u) return null;
        if (select) {
          const full = s.fullProfiles.get(u.id) || {};
          return {
            id: u.id,
            matrimonyId: u.matrimonyId,
            address: full.address || null,
            careerDetails: full.careerDetails || [],
            hiddenFromRules: s.hiddenRules.filter((r) => r.userId === u.id),
          };
        }
        if (include) {
          const full = s.fullProfiles.get(u.id) || {};
          return {
            ...u,
            profile: full.profile || { status: 'ACTIVE', familyManaged: false, updatedAt: new Date() },
            personalDetail: full.personalDetail || {},
            educationDetails: full.educationDetails || [],
            careerDetails: full.careerDetails || [],
            familyDetail: full.familyDetail || null,
            address: full.address || null,
            privacySetting: s.privacySettings.get(u.id) || null,
            photos: full.photos || [],
          };
        }
        return u;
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
    accountActivity: {
      create: async ({ data }: any) => {
        s.activities.push(data);
        return data;
      },
    },
    partnerPreference: {
      findUnique: async ({ where }: any) => s.preferences.get(where.userId) || null,
    },
    blockedUser: {
      findMany: async ({ where }: any) => {
        const uid = where.OR[0].blockerId;
        return s.blockedUsers.filter((b) => b.blockerId === uid || b.blockedId === uid);
      },
    },
    hiddenFromRule: {
      findMany: async ({ where }: any) => {
        const conds = where.OR || [];
        return s.hiddenRules.filter((r) =>
          conds.some(
            (c: any) =>
              c.ruleType === r.ruleType &&
              c.matchValue.equals.toLowerCase() === r.matchValue.toLowerCase()
          )
        );
      },
    },
    careerDetail: {
      findMany: async ({ where }: any) => {
        const val = where.companyName.equals.toLowerCase();
        const res: Array<{ userId: string }> = [];
        for (const [uid, full] of s.fullProfiles.entries()) {
          if ((full.careerDetails || []).some((c: any) => c.companyName?.toLowerCase() === val)) {
            res.push({ userId: uid });
          }
        }
        return res;
      },
    },
    searchProfile: {
      findUnique: async ({ where }: any) => {
        if (where.userId) return s.searchProfiles.get(where.userId) || null;
        return [...s.searchProfiles.values()].find((p) => p.matrimonyId === where.matrimonyId) || null;
      },
      findMany: async ({ where, skip = 0, take = 12 }: any) => {
        const notIn = new Set(where?.userId?.notIn || []);
        const inArr = where?.userId?.in ? new Set(where.userId.in) : null;
        const list = [...s.searchProfiles.values()].filter((p) => {
          if (where.status && p.status !== where.status) return false;
          if (notIn.has(p.userId)) return false;
          if (inArr && !inArr.has(p.userId)) return false;
          if (where.gender && p.gender !== where.gender) return false;
          if (where.religion && p.religion !== where.religion) return false;
          if (where.verificationLevel?.gte && p.verificationLevel < where.verificationLevel.gte) return false;
          if (where.hasApprovedPhoto !== undefined && p.hasApprovedPhoto !== where.hasApprovedPhoto) return false;
          if (where.city?.equals && p.city?.toLowerCase() !== where.city.equals.toLowerCase()) return false;
          if (where.age?.gte && p.age < where.age.gte) return false;
          if (where.age?.lte && p.age > where.age.lte) return false;
          return true;
        });
        return list.slice(skip, skip + take);
      },
      count: async ({ where }: any) => {
        const notIn = new Set(where?.userId?.notIn || []);
        return [...s.searchProfiles.values()].filter(
          (p) => (!where.status || p.status === where.status) && !notIn.has(p.userId)
        ).length;
      },
    },
    shortlistedProfile: {
      findUnique: async ({ where }: any) => {
        const { userId, shortlistedUserId } = where.userId_shortlistedUserId;
        return s.shortlists.get(`${userId}:${shortlistedUserId}`) || null;
      },
      upsert: async ({ where, create, update }: any) => {
        const { userId, shortlistedUserId } = where.userId_shortlistedUserId;
        const key = `${userId}:${shortlistedUserId}`;
        const existing = s.shortlists.get(key);
        const rec = existing ? { ...existing, ...update } : { id: `sl_${key}`, createdAt: new Date(), ...create };
        s.shortlists.set(key, rec);
        return rec;
      },
      deleteMany: async ({ where }: any) => {
        s.shortlists.delete(`${where.userId}:${where.shortlistedUserId}`);
      },
      findMany: async ({ where }: any) =>
        [...s.shortlists.values()].filter((x) => x.userId === where.userId),
    },
    profileView: {
      findFirst: async ({ where }: any) =>
        s.views.find(
          (v) => v.profileId === where.profileId && v.viewerId === where.viewerId && v.viewedAt >= where.viewedAt.gte
        ) || null,
      create: async ({ data }: any) => {
        const rec = { id: `pv_${s.views.length + 1}`, viewedAt: new Date(), ...data };
        s.views.push(rec);
        return rec;
      },
      count: async ({ where }: any) =>
        s.views.filter((v) => v.profileId === where.profileId && !where.viewerId.notIn.includes(v.viewerId)).length,
      findMany: async ({ where }: any) =>
        s.views.filter((v) => {
          if (where.viewerId && typeof where.viewerId === 'string') return v.viewerId === where.viewerId;
          if (where.profileId) return v.profileId === where.profileId && !where.viewerId.notIn.includes(v.viewerId);
          return false;
        }),
    },
    privacySetting: {
      findUnique: async ({ where }: any) => s.privacySettings.get(where.userId) || null,
      findMany: async ({ where }: any) =>
        (where.userId.in as string[]).map((id) => s.privacySettings.get(id)).filter(Boolean),
    },
  };

  return { store: s, prismaMock: pm };
});

vi.mock('../../services/prisma.js', () => ({
  prisma: prismaMock,
  isDatabaseConnected: () => true,
}));

import { createApp } from '../../app.js';
import { resetAntiScrapingCounters } from '../../modules/search/antiScraping.js';

const app = createApp();

function seedApplicant(id: string, token: string, opts: Partial<any> = {}) {
  const matrimonyId = `MTR_${id.toUpperCase()}`;
  store.users.set(id, {
    id,
    matrimonyId,
    fullName: opts.fullName || `Applicant ${id}`,
    email: `${id}@secret-email.com`,
    mobile: `+91987650000${id.slice(-1)}`,
    gender: opts.gender || 'female',
    dateOfBirth: new Date('1996-06-15T00:00:00Z'),
    verificationLevel: opts.verificationLevel ?? 1,
    createdAt: new Date(Date.now() - 30 * 86400000),
  });
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  store.sessions.set(`s_${id}`, {
    id: `s_${id}`,
    userId: id,
    sessionTokenHash: tokenHash,
    expiresAt: new Date(Date.now() + 86400000),
    lastActiveAt: new Date(),
    revokedAt: null,
  });
  store.searchProfiles.set(id, {
    userId: id,
    matrimonyId,
    fullName: opts.fullName || `Applicant ${id}`,
    gender: opts.gender || 'female',
    age: opts.age ?? 28,
    heightCm: 165,
    maritalStatus: 'never_married',
    religion: opts.religion || 'hindu',
    motherTongue: 'Bengali',
    highestEducation: 'Masters / Post Graduate',
    occupation: 'Software / IT',
    city: opts.city || 'Kolkata',
    state: 'West Bengal',
    diet: 'vegetarian',
    verificationLevel: opts.verificationLevel ?? 1,
    hasApprovedPhoto: opts.hasApprovedPhoto ?? true,
    mainPhotoId: null,
    status: opts.status || 'ACTIVE',
  });
  store.fullProfiles.set(id, {
    profile: { status: opts.status || 'ACTIVE', familyManaged: false, updatedAt: new Date() },
    personalDetail: { maritalStatus: 'never_married', religion: opts.religion || 'hindu', aboutYourself: 'Bio text' },
    educationDetails: [],
    careerDetails: [
      {
        id: 'c1',
        occupation: 'IT',
        employmentType: 'private',
        companyName: 'SecretCorp',
        designation: 'Engineer',
        annualIncome: '₹15 - 25 Lakhs',
        workLocation: 'Kolkata',
        showIndustryOnly: true,
        revealIncomeToAcceptedOnly: true,
      },
    ],
    address: { country: 'India', state: 'West Bengal', district: 'Kolkata', city: opts.city || 'Kolkata', pinCode: '700091', areaLocality: 'Secret Lane' },
  });
}

describe('Step 4 Search, Privacy, Shortlist & Profile Views Integration Tests', () => {
  beforeEach(() => {
    resetAntiScrapingCounters();
    store.users.clear();
    store.sessions.clear();
    store.searchProfiles.clear();
    store.preferences.clear();
    store.blockedUsers.length = 0;
    store.hiddenRules.length = 0;
    store.shortlists.clear();
    store.views.length = 0;
    store.privacySettings.clear();
    store.activities.length = 0;
    store.fullProfiles.clear();

    seedApplicant('viewer', 'tok_viewer', { gender: 'male', age: 29 });
    seedApplicant('target1', 'tok_t1', { gender: 'female', religion: 'hindu', verificationLevel: 2 });
    seedApplicant('target2', 'tok_t2', { gender: 'female', religion: 'muslim', verificationLevel: 0, hasApprovedPhoto: false });
    seedApplicant('draftUser', 'tok_draft', { gender: 'female', status: 'DRAFT' });
  });

  it('filters active profiles, enforces max pagination depth, and never leaks private fields', async () => {
    const res = await request(app)
      .get('/api/search/profiles?religion=hindu&verifiedOnly=true')
      .set('Authorization', 'Bearer tok_viewer');

    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].matrimonyId).toBe('MTR_TARGET1');
    // Private fields must never exist in search response
    expect(res.body.data.items[0].email).toBeUndefined();
    expect(res.body.data.items[0].mobile).toBeUndefined();
    expect(res.body.data.items[0].pinCode).toBeUndefined();

    // Max depth (> 200) rejected
    const deep = await request(app)
      .get('/api/search/profiles?page=11&limit=20')
      .set('Authorization', 'Bearer tok_viewer');
    expect(deep.status).toBe(400);

    // Public profile view hides email, mobile, pinCode, areaLocality, companyName (showIndustryOnly), annualIncome (revealIncomeToAcceptedOnly)
    const detail = await request(app)
      .get('/api/profiles/MTR_TARGET1')
      .set('Authorization', 'Bearer tok_viewer');
    expect(detail.status).toBe(200);
    expect(detail.body.data.email).toBeUndefined();
    expect(detail.body.data.mobile).toBeUndefined();
    expect(detail.body.data.location.pinCode).toBeUndefined();
    expect(detail.body.data.location.areaLocality).toBeUndefined();
    expect(detail.body.data.careerList[0].companyName).toBeNull();
    expect(detail.body.data.careerList[0].annualIncome).toBeNull();
  });

  it('excludes blocked users and hidden-from-rules silently and mutually', async () => {
    store.blockedUsers.push({ blockerId: 'target1', blockedId: 'viewer' });
    store.hiddenRules.push({ userId: 'target2', ruleType: 'matrimony_id', matchValue: 'MTR_VIEWER' });

    const res = await request(app)
      .get('/api/search/profiles')
      .set('Authorization', 'Bearer tok_viewer');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(0);

    const lookupBlocked = await request(app)
      .get('/api/search/by-id/MTR_TARGET1')
      .set('Authorization', 'Bearer tok_viewer');
    expect(lookupBlocked.status).toBe(404);
  });

  it('enforces anti-scraping rate limits and logs anomaly', async () => {
    await request(app)
      .get('/api/search/profiles')
      .set('Authorization', 'Bearer tok_viewer')
      .set('x-test-scraping-limit', '1');

    const blocked = await request(app)
      .get('/api/search/profiles')
      .set('Authorization', 'Bearer tok_viewer')
      .set('x-test-scraping-limit', '1');
    expect(blocked.status).toBe(429);
    expect(store.activities.some((a) => a.eventType === 'bulk_search_limit_exceeded')).toBe(true);
  });

  it('manages shortlist without duplicates and enforces Who Viewed Me reciprocal visibility', async () => {
    // Add twice -> upserts cleanly (no duplicate)
    await request(app)
      .post('/api/shortlists/target1')
      .set('Authorization', 'Bearer tok_viewer')
      .set('x-skip-csrf-for-test', 'true')
      .send({ privateNote: 'Great profile' });

    await request(app)
      .post('/api/shortlists/target1')
      .set('Authorization', 'Bearer tok_viewer')
      .set('x-skip-csrf-for-test', 'true');

    const sl = await request(app).get('/api/shortlists').set('Authorization', 'Bearer tok_viewer');
    expect(sl.status).toBe(200);
    expect(sl.body.data).toHaveLength(1);
    expect(sl.body.data[0].privateNote).toBe('Great profile');

    // Viewer visits target1 -> recorded
    await request(app).get('/api/profiles/MTR_TARGET1').set('Authorization', 'Bearer tok_viewer');

    // Target1 disables profileViewVisibility -> gets count only, items=[]
    store.privacySettings.set('target1', { userId: 'target1', profileViewVisibility: false });
    const viewersHidden = await request(app)
      .get('/api/profile-views?type=viewers')
      .set('Authorization', 'Bearer tok_t1');
    expect(viewersHidden.status).toBe(200);
    expect(viewersHidden.body.data.reciprocalHidden).toBe(true);
    expect(viewersHidden.body.data.count).toBe(1);
    expect(viewersHidden.body.data.items).toHaveLength(0);
  });
});
