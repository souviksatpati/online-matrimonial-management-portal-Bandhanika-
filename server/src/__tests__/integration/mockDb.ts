// In-memory test store simulating Prisma database for integration tests
export class MockDatabase {
  users: any[] = [];
  sessions: any[] = [];
  otps: any[] = [];
  consents: any[] = [];
  activities: any[] = [];
  verifications: any[] = [];

  clear() {
    this.users = [];
    this.sessions = [];
    this.otps = [];
    this.consents = [];
    this.activities = [];
    this.verifications = [];
  }

  getPrismaMock() {
    const db = this;

    const mockTx = {
      user: {
        create: async ({ data }: any) => {
          const user = {
            id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...data,
            failedLoginAttempts: 0,
            lockoutUntil: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          db.users.push(user);
          return user;
        },
      },
      userConsent: {
        create: async ({ data }: any) => {
          const record = { id: `cs_${Date.now()}`, ...data, createdAt: new Date() };
          db.consents.push(record);
          return record;
        },
      },
      accountActivity: {
        create: async ({ data }: any) => {
          const record = { id: `act_${Date.now()}`, ...data, createdAt: new Date() };
          db.activities.push(record);
          return record;
        },
      },
    };

    return {
      $transaction: async (fn: any) => fn(mockTx),
      user: {
        findUnique: async ({ where }: any) => {
          if (where.id) return db.users.find((u) => u.id === where.id) || null;
          if (where.email) return db.users.find((u) => u.email === where.email) || null;
          if (where.mobile) return db.users.find((u) => u.mobile === where.mobile) || null;
          if (where.matrimonyId) return db.users.find((u) => u.matrimonyId === where.matrimonyId) || null;
          return null;
        },
        findFirst: async ({ where }: any) => {
          if (where.OR) {
            return (
              db.users.find((u) =>
                where.OR.some(
                  (cond: any) =>
                    (cond.email && u.email === cond.email) ||
                    (cond.mobile && u.mobile === cond.mobile)
                )
              ) || null
            );
          }
          if (where.email) return db.users.find((u) => u.email === where.email) || null;
          if (where.mobile) return db.users.find((u) => u.mobile === where.mobile) || null;
          return null;
        },
        create: mockTx.user.create,
        update: async ({ where, data }: any) => {
          const idx = db.users.findIndex((u) => u.id === where.id);
          if (idx === -1) throw new Error('User not found');
          db.users[idx] = { ...db.users[idx], ...data, updatedAt: new Date() };
          return db.users[idx];
        },
      },
      accountSession: {
        create: async ({ data }: any) => {
          const session = {
            id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...data,
            createdAt: new Date(),
          };
          db.sessions.push(session);
          return session;
        },
        findFirst: async ({ where, include }: any) => {
          const session = db.sessions.find((s) => {
            if (s.revokedAt) return false;
            if (where.sessionTokenHash && s.sessionTokenHash !== where.sessionTokenHash) return false;
            if (where.userId && s.userId !== where.userId) return false;
            if (where.expiresAt?.gt && s.expiresAt <= where.expiresAt.gt) return false;
            return true;
          });
          if (!session) return null;
          if (include?.user) {
            const user = db.users.find((u) => u.id === session.userId);
            return { ...session, user };
          }
          return session;
        },
        findMany: async ({ where }: any) => {
          return db.sessions.filter((s) => {
            if (where.userId && s.userId !== where.userId) return false;
            if (where.revokedAt === null && s.revokedAt) return false;
            return true;
          });
        },
        update: async ({ where, data }: any) => {
          const idx = db.sessions.findIndex((s) => s.id === where.id);
          if (idx !== -1) {
            db.sessions[idx] = { ...db.sessions[idx], ...data };
            return db.sessions[idx];
          }
          return null;
        },
        updateMany: async ({ where, data }: any) => {
          let count = 0;
          for (const s of db.sessions) {
            if (where.userId && s.userId !== where.userId) continue;
            if (where.id && s.id !== where.id) continue;
            if (where.revokedAt === null && s.revokedAt) continue;
            Object.assign(s, data);
            count++;
          }
          return { count };
        },
      },
      otpVerification: {
        create: async ({ data }: any) => {
          const otp = {
            id: `otp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...data,
            attemptCount: 0,
            usedAt: null,
            createdAt: new Date(),
          };
          db.otps.push(otp);
          return otp;
        },
        findFirst: async ({ where }: any) => {
          return (
            db.otps
              .slice()
              .reverse()
              .find((o) => {
                if (where.userId && o.userId !== where.userId) return false;
                if (where.purpose && o.purpose !== where.purpose) return false;
                if (where.usedAt === null && o.usedAt !== null) return false;
                return true;
              }) || null
          );
        },
        update: async ({ where, data }: any) => {
          const idx = db.otps.findIndex((o) => o.id === where.id);
          if (idx !== -1) {
            if (data.attemptCount?.increment) {
              db.otps[idx].attemptCount += data.attemptCount.increment;
            } else {
              db.otps[idx] = { ...db.otps[idx], ...data };
            }
            return db.otps[idx];
          }
          return null;
        },
        updateMany: async ({ where, data }: any) => {
          let count = 0;
          for (const o of db.otps) {
            if (where.userId && o.userId !== where.userId) continue;
            if (where.purpose && o.purpose !== where.purpose) continue;
            if (where.usedAt === null && o.usedAt !== null) continue;
            Object.assign(o, data);
            count++;
          }
          return { count };
        },
      },
      userConsent: mockTx.userConsent,
      accountActivity: mockTx.accountActivity,
      userVerification: {
        create: async ({ data }: any) => {
          const rec = { id: `uv_${Date.now()}`, ...data, verifiedAt: new Date() };
          db.verifications.push(rec);
          return rec;
        },
      },
    };
  }
}

export const mockDb = new MockDatabase();
