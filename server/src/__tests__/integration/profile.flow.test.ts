import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { config } from '../../config/index.js';

const { store, prismaMock } = vi.hoisted(() => {
  const s = {
    users: new Map<string, any>(),
    sessions: new Map<string, any>(),
    profiles: new Map<string, any>(),
    personalDetails: new Map<string, any>(),
    educationDetails: new Map<string, any[]>(),
    careerDetails: new Map<string, any[]>(),
    familyDetails: new Map<string, any>(),
    addresses: new Map<string, any>(),
    preferences: new Map<string, any>(),
    preferenceValues: new Map<string, any[]>(),
    privacySettings: new Map<string, any>(),
    horoscopes: new Map<string, any>(),
  };

  const pm: any = {
    $transaction: async (fn: any) => fn(pm),
    user: {
      findUnique: async ({ where, include }: any) => {
        const u = s.users.get(where.id);
        if (!u) return null;
        if (!include) return u;
        const pref = s.preferences.get(u.id) || null;
        return {
          ...u,
          profile: s.profiles.get(u.id) || null,
          personalDetail: s.personalDetails.get(u.id) || null,
          educationDetails: s.educationDetails.get(u.id) || [],
          careerDetails: s.careerDetails.get(u.id) || [],
          familyDetail: s.familyDetails.get(u.id) || null,
          address: s.addresses.get(u.id) || null,
          partnerPreference: pref
            ? { ...pref, values: s.preferenceValues.get(pref.id) || [] }
            : null,
          privacySetting: s.privacySettings.get(u.id) || null,
          horoscopeDetail: s.horoscopes.get(u.id) || null,
          photos: [],
        };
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
      update: async ({ where, data }: any) => {
        const sess = s.sessions.get(where.id);
        if (sess) Object.assign(sess, data);
        return sess;
      },
    },
    profile: {
      findUnique: async ({ where }: any) => s.profiles.get(where.userId) || null,
      create: async ({ data }: any) => {
        const rec = { id: `prof_${data.userId}`, createdAt: new Date(), updatedAt: new Date(), ...data };
        s.profiles.set(data.userId, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const rec = s.profiles.get(where.userId);
        Object.assign(rec, data, { updatedAt: new Date() });
        return rec;
      },
    },
    personalDetail: {
      findUnique: async ({ where }: any) => s.personalDetails.get(where.userId) || null,
      upsert: async ({ where, create, update }: any) => {
        const existing = s.personalDetails.get(where.userId);
        const next = existing ? { ...existing, ...update } : { id: `pd_${where.userId}`, ...create };
        s.personalDetails.set(where.userId, next);
        return next;
      },
    },
    profileHoroscopeDetail: {
      findUnique: async ({ where }: any) => s.horoscopes.get(where.userId) || null,
      upsert: async ({ where, create, update }: any) => {
        const existing = s.horoscopes.get(where.userId);
        const next = existing ? { ...existing, ...update } : { id: `horo_${where.userId}`, ...create };
        s.horoscopes.set(where.userId, next);
        return next;
      },
    },
    educationDetail: {
      deleteMany: async ({ where }: any) => s.educationDetails.set(where.userId, []),
      createMany: async ({ data }: any) => {
        const uid = data[0]?.userId;
        if (uid) {
          s.educationDetails.set(
            uid,
            data.map((d: any, i: number) => ({ id: `edu_${i}`, ...d }))
          );
        }
      },
      count: async ({ where }: any) => (s.educationDetails.get(where.userId) || []).length,
    },
    careerDetail: {
      deleteMany: async ({ where }: any) => s.careerDetails.set(where.userId, []),
      createMany: async ({ data }: any) => {
        const uid = data[0]?.userId;
        if (uid) {
          s.careerDetails.set(
            uid,
            data.map((d: any, i: number) => ({ id: `car_${i}`, ...d }))
          );
        }
      },
      count: async ({ where }: any) => (s.careerDetails.get(where.userId) || []).length,
    },
    familyDetail: {
      findUnique: async ({ where }: any) => s.familyDetails.get(where.userId) || null,
      upsert: async ({ where, create, update }: any) => {
        const existing = s.familyDetails.get(where.userId);
        const next = existing ? { ...existing, ...update } : { id: `fd_${where.userId}`, ...create };
        s.familyDetails.set(where.userId, next);
        return next;
      },
    },
    userAddress: {
      findUnique: async ({ where }: any) => s.addresses.get(where.userId) || null,
      upsert: async ({ where, create, update }: any) => {
        const existing = s.addresses.get(where.userId);
        const next = existing ? { ...existing, ...update } : { id: `addr_${where.userId}`, ...create };
        s.addresses.set(where.userId, next);
        return next;
      },
    },
    privacySetting: {
      upsert: async ({ where, create, update }: any) => {
        const existing = s.privacySettings.get(where.userId);
        const next = existing ? { ...existing, ...update } : { id: `priv_${where.userId}`, ...create };
        s.privacySettings.set(where.userId, next);
        return next;
      },
    },
    partnerPreference: {
      findUnique: async ({ where, include }: any) => {
        const p = s.preferences.get(where.userId);
        if (!p) return null;
        return include ? { ...p, values: s.preferenceValues.get(p.id) || [] } : p;
      },
      upsert: async ({ where, create, update }: any) => {
        const existing = s.preferences.get(where.userId);
        const next = existing ? { ...existing, ...update } : { id: `pref_${where.userId}`, ...create };
        s.preferences.set(where.userId, next);
        return next;
      },
    },
    preferenceValue: {
      deleteMany: async ({ where }: any) => {
        const arr = s.preferenceValues.get(where.preferenceId) || [];
        s.preferenceValues.set(
          where.preferenceId,
          arr.filter((v) => v.fieldName !== where.fieldName)
        );
      },
      createMany: async ({ data }: any) => {
        const pid = data[0]?.preferenceId;
        if (pid) {
          const arr = s.preferenceValues.get(pid) || [];
          s.preferenceValues.set(pid, [...arr, ...data.map((d: any, i: number) => ({ id: `pv_${i}`, ...d }))]);
        }
      },
    },
    profilePhoto: {
      findMany: async () => [],
    },
    searchProfile: {
      upsert: async () => ({}),
    },
  };

  return { store: s, prismaMock: pm };
});

vi.mock('../../services/prisma.js', () => ({
  prisma: prismaMock,
  isDatabaseConnected: () => true,
}));

import { createApp } from '../../app.js';
import crypto from 'crypto';

const app = createApp();

function seedSession(userId: string, token: string, gender = 'male') {
  store.users.set(userId, {
    id: userId,
    matrimonyId: `MTR_${userId}`,
    fullName: `User ${userId}`,
    email: `${userId}@example.com`,
    mobile: `+9198765432${userId.slice(-2)}`,
    gender,
    dateOfBirth: new Date('1995-05-15T00:00:00Z'),
    profileFor: 'self',
    accountStatus: 'active',
    verificationLevel: 1,
    emailVerified: true,
    mobileVerified: true,
  });
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  store.sessions.set(`sess_${userId}`, {
    id: `sess_${userId}`,
    userId,
    sessionTokenHash: tokenHash,
    expiresAt: new Date(Date.now() + 86400000),
    lastActiveAt: new Date(),
    revokedAt: null,
  });
}

describe('Step 2 Profile API Integration Tests', () => {
  beforeEach(() => {
    Object.values(store).forEach((m) => m.clear());
    seedSession('userA', 'token_A_123456', 'male');
    seedSession('userB', 'token_B_654321', 'female');
    config.REQUIRE_MANUAL_PROFILE_APPROVAL = false;
  });

  it('rejects unauthenticated requests to /api/profile', async () => {
    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(401);
  });

  it('saves draft, encrypts birthTime/birthPlace, enforces visibility defaults, and resumes for owner only', async () => {
    const saveRes = await request(app)
      .put('/api/profile/draft')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        maritalStatus: 'never_married',
        heightCm: 175,
        religion: 'hindu',
        motherTongue: 'Bengali',
        diet: 'vegetarian',
        aboutYourself: 'Software engineer living in Kolkata, passionate about music and family values.',
        birthTime: '08:15 AM',
        birthPlace: 'Kolkata',
        educationList: [
          {
            highestEducation: 'Bachelors',
            degree: 'B.Tech',
            college: 'Jadavpur University',
          },
        ],
        careerList: [
          {
            occupation: 'Software / IT',
            employmentType: 'private',
            companyName: 'Tech Pvt Ltd',
            designation: 'Engineer',
            annualIncome: '₹10 - 15 Lakhs',
            workLocation: 'Kolkata',
          },
        ],
        familyType: 'nuclear',
        familyStatus: 'Middle Class',
        familyValues: 'moderate',
        country: 'India',
        state: 'West Bengal',
        district: 'Kolkata',
        city: 'Salt Lake',
        residenceType: 'own',
        partnerAgeMin: 23,
        partnerAgeMax: 29,
        partnerReligions: ['hindu'],
      });

    expect(saveRes.status).toBe(200);
    expect(saveRes.body.data.completenessPercent).toBe(100);
    expect(saveRes.body.data.birthTime).toBe('08:15 AM');
    expect(saveRes.body.data.birthVisibility).toBe('only_me');

    // Verify encrypted in storage
    const storedHoro = store.horoscopes.get('userA');
    expect(storedHoro.birthTimeEnc).not.toContain('08:15 AM');

    // Verify User B cannot read User A's profile (gets User B's own empty profile instead)
    const userBRes = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Bearer token_B_654321');
    expect(userBRes.status).toBe(200);
    expect(userBRes.body.data.matrimonyId).toBe('MTR_userB');
    expect(userBRes.body.data.aboutYourself).toBe('');
  });

  it('blocks dowry text and conditional violations on save', async () => {
    const dowryRes = await request(app)
      .put('/api/profile/draft')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        aboutYourself: 'Looking for a bride with car demand and dowry.',
      });
    expect(dowryRes.status).toBe(400);

    const childrenRes = await request(app)
      .patch('/api/profile/section/personal')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        maritalStatus: 'divorced',
        heightCm: 175,
        religion: 'hindu',
        motherTongue: 'Bengali',
        manglikStatus: 'no',
        diet: 'vegetarian',
        smoking: 'no',
        drinking: 'no',
        aboutYourself: 'Software engineer living in Kolkata, passionate about music and family values.',
        hasChildren: '',
      });
    expect(childrenRes.status).toBe(400);
  });

  it('publishes to ACTIVE when manual approval is false and PENDING_APPROVAL when true', async () => {
    await request(app)
      .put('/api/profile/draft')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        maritalStatus: 'never_married',
        heightCm: 175,
        religion: 'hindu',
        motherTongue: 'Bengali',
        manglikStatus: 'no',
        diet: 'vegetarian',
        smoking: 'no',
        drinking: 'no',
        aboutYourself: 'Software engineer living in Kolkata, passionate about music and family values.',
        educationList: [{ highestEducation: 'Bachelors', degree: 'B.Tech', college: 'JU' }],
        careerList: [
          {
            occupation: 'IT',
            employmentType: 'private',
            designation: 'Engineer',
            annualIncome: '₹10 - 15 Lakhs',
            workLocation: 'Kolkata',
          },
        ],
        familyType: 'nuclear',
        familyStatus: 'Middle Class',
        familyValues: 'moderate',
        country: 'India',
        state: 'West Bengal',
        district: 'Kolkata',
        city: 'Salt Lake',
        residenceType: 'own',
        partnerAgeMin: 23,
        partnerAgeMax: 29,
        partnerHeightMinCm: 155,
        partnerHeightMaxCm: 180,
        partnerReligions: ['hindu'],
      });

    const pubActive = await request(app)
      .post('/api/profile/publish')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({ accuracyConfirmed: true });
    expect(pubActive.status).toBe(200);
    expect(pubActive.body.data.status).toBe('ACTIVE');

    // Toggle configurable approval setting
    config.REQUIRE_MANUAL_PROFILE_APPROVAL = true;
    const pubPending = await request(app)
      .post('/api/profile/publish')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({ accuracyConfirmed: true });
    expect(pubPending.status).toBe(200);
    expect(pubPending.body.data.status).toBe('PENDING_APPROVAL');
  });

  it('keeps a family-managed profile unpublished until adult owner consent is recorded', async () => {
    store.users.get('userA').profileFor = 'daughter';
    await request(app)
      .put('/api/profile/draft')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({
        maritalStatus: 'never_married',
        heightCm: 175,
        religion: 'hindu',
        motherTongue: 'Bengali',
        manglikStatus: 'no',
        diet: 'vegetarian',
        smoking: 'no',
        drinking: 'no',
        aboutYourself: 'Software engineer living in Kolkata, passionate about music and family values.',
        educationList: [{ highestEducation: 'Bachelors', degree: 'B.Tech', college: 'JU' }],
        careerList: [{
          occupation: 'IT',
          employmentType: 'private',
          designation: 'Engineer',
          annualIncome: '₹10 - 15 Lakhs',
          workLocation: 'Kolkata',
        }],
        familyType: 'nuclear',
        familyStatus: 'Middle Class',
        familyValues: 'moderate',
        country: 'India',
        state: 'West Bengal',
        district: 'Kolkata',
        city: 'Salt Lake',
        residenceType: 'own',
        partnerAgeMin: 23,
        partnerAgeMax: 29,
        partnerHeightMinCm: 155,
        partnerHeightMaxCm: 180,
        partnerReligions: ['hindu'],
      });

    expect(store.profiles.get('userA').ownerConsentStatus).toBe('pending_owner_consent');
    const blocked = await request(app)
      .post('/api/profile/publish')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({ accuracyConfirmed: true });
    expect(blocked.status).toBe(400);

    store.profiles.get('userA').ownerConsentStatus = 'consented';
    const published = await request(app)
      .post('/api/profile/publish')
      .set('Authorization', 'Bearer token_A_123456')
      .set('x-skip-csrf-for-test', 'true')
      .send({ accuracyConfirmed: true });
    expect(published.status).toBe(200);
  });

  it('returns reference data and dependent location hierarchy', async () => {
    const refRes = await request(app).get('/api/reference-data');
    expect(refRes.status).toBe(200);
    expect(refRes.body.data.religions.length).toBeGreaterThan(5);

    const locRes = await request(app).get('/api/locations?country=India&state=West%20Bengal&district=Kolkata');
    expect(locRes.status).toBe(200);
    expect(locRes.body.data.cities).toContain('Salt Lake');
  });
});
