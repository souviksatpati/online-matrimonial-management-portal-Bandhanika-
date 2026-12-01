/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-this-alias */
import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger.js';

function getDevDbPath(): string {
  // If running from server directory: prisma/dev-db.json
  const pathInServer = path.resolve(process.cwd(), 'prisma/dev-db.json');
  if (fs.existsSync(pathInServer) || fs.existsSync(path.resolve(process.cwd(), 'prisma'))) {
    return pathInServer;
  }
  // If running from monorepo root: server/prisma/dev-db.json
  return path.resolve(process.cwd(), 'server/prisma/dev-db.json');
}

interface DbData {
  users: any[];
  sessions: any[];
  otps: any[];
  consents: any[];
  activities: any[];
  verifications: any[];
}

export class FileBackedDevDb {
  private filePath: string;
  private data: DbData;

  constructor() {
    this.filePath = getDevDbPath();
    this.data = this.loadData();
  }

  private loadData(): DbData {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        return JSON.parse(raw);
      }
    } catch (err: any) {
      logger.warn({ msg: 'Could not load dev-db.json, starting fresh', error: err.message });
    }
    return {
      users: [],
      sessions: [],
      otps: [],
      consents: [],
      activities: [],
      verifications: [],
    };
  }

  private saveData(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err: any) {
      logger.error({ msg: 'Failed to write dev-db.json', error: err.message });
    }
  }

  getPrismaInterface() {
    const db = this;

    const mockTx = {
      user: {
        create: async ({ data }: any) => {
          const user = {
            id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...data,
            failedLoginAttempts: 0,
            lockoutUntil: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          db.data.users.push(user);
          db.saveData();
          return {
            ...user,
            createdAt: new Date(user.createdAt),
            updatedAt: new Date(user.updatedAt),
            dateOfBirth: new Date(user.dateOfBirth),
          };
        },
        findUnique: async ({ where }: any) => {
          const u = db.data.users.find((user: any) => {
            if (where.id && user.id === where.id) return true;
            if (where.email && user.email === where.email) return true;
            if (where.mobile && user.mobile === where.mobile) return true;
            if (where.matrimonyId && user.matrimonyId === where.matrimonyId) return true;
            return false;
          });
          if (!u) return null;
          return {
            ...u,
            createdAt: new Date(u.createdAt),
            updatedAt: new Date(u.updatedAt),
            dateOfBirth: new Date(u.dateOfBirth),
            lockoutUntil: u.lockoutUntil ? new Date(u.lockoutUntil) : null,
          };
        },
        update: async ({ where, data }: any) => {
          const idx = db.data.users.findIndex((u: any) => u.id === where.id);
          if (idx === -1) throw new Error('User not found');
          const current = db.data.users[idx];
          const updated = { ...current, ...data, updatedAt: new Date().toISOString() };
          db.data.users[idx] = updated;
          db.saveData();
          return { ...updated, createdAt: new Date(updated.createdAt), updatedAt: new Date(updated.updatedAt), dateOfBirth: new Date(updated.dateOfBirth) };
        },
      },
      userConsent: {
        create: async ({ data }: any) => {
          const record = { id: `cs_${Date.now()}`, ...data, createdAt: new Date().toISOString() };
          db.data.consents.push(record);
          db.saveData();
          return record;
        },
      },
      accountActivity: {
        create: async ({ data }: any) => {
          const record = { id: `act_${Date.now()}`, ...data, createdAt: new Date().toISOString() };
          db.data.activities.push(record);
          db.saveData();
          return record;
        },
      },
      otpVerification: {
        create: async ({ data }: any) => {
          const otp = {
            id: `otp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...data,
            attemptCount: 0,
            usedAt: null,
            createdAt: new Date().toISOString(),
            expiresAt: data.expiresAt instanceof Date ? data.expiresAt.toISOString() : data.expiresAt,
            nextResendAt: data.nextResendAt ? (data.nextResendAt instanceof Date ? data.nextResendAt.toISOString() : data.nextResendAt) : null,
          };
          db.data.otps.push(otp);
          db.saveData();
          return { ...otp, createdAt: new Date(otp.createdAt), expiresAt: new Date(otp.expiresAt), nextResendAt: otp.nextResendAt ? new Date(otp.nextResendAt) : null };
        },
        updateMany: async ({ where, data }: any) => {
          let count = 0;
          for (const o of db.data.otps) {
            if (where.userId && o.userId !== where.userId) continue;
            if (where.purpose && o.purpose !== where.purpose) continue;
            if (where.usedAt === null && o.usedAt !== null) continue;
            if (data.usedAt) o.usedAt = data.usedAt instanceof Date ? data.usedAt.toISOString() : data.usedAt;
            count++;
          }
          db.saveData();
          return { count };
        },
      },
      userVerification: {
        create: async ({ data }: any) => {
          const rec = { id: `uv_${Date.now()}`, ...data, verifiedAt: new Date().toISOString() };
          db.data.verifications.push(rec);
          db.saveData();
          return { ...rec, verifiedAt: new Date(rec.verifiedAt) };
        },
      },
    };

    return {
      $transaction: async (fn: any) => fn(mockTx),
      $connect: async () => {},
      user: {
        findUnique: async ({ where }: any) => {
          const u = db.data.users.find((user) => {
            if (where.id && user.id === where.id) return true;
            if (where.email && user.email === where.email) return true;
            if (where.mobile && user.mobile === where.mobile) return true;
            if (where.matrimonyId && user.matrimonyId === where.matrimonyId) return true;
            return false;
          });
          if (!u) return null;
          return {
            ...u,
            createdAt: new Date(u.createdAt),
            updatedAt: new Date(u.updatedAt),
            dateOfBirth: new Date(u.dateOfBirth),
            lockoutUntil: u.lockoutUntil ? new Date(u.lockoutUntil) : null,
            lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt) : null,
            passwordChangedAt: u.passwordChangedAt ? new Date(u.passwordChangedAt) : null,
          };
        },
        findFirst: async ({ where }: any) => {
          const u = db.data.users.find((user) => {
            if (where.OR) {
              return where.OR.some(
                (cond: any) =>
                  (cond.email && user.email === cond.email) ||
                  (cond.mobile && user.mobile === cond.mobile)
              );
            }
            if (where.email && user.email === where.email) return true;
            if (where.mobile && user.mobile === where.mobile) return true;
            return false;
          });
          if (!u) return null;
          return {
            ...u,
            createdAt: new Date(u.createdAt),
            updatedAt: new Date(u.updatedAt),
            dateOfBirth: new Date(u.dateOfBirth),
            lockoutUntil: u.lockoutUntil ? new Date(u.lockoutUntil) : null,
            lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt) : null,
            passwordChangedAt: u.passwordChangedAt ? new Date(u.passwordChangedAt) : null,
          };
        },
        create: mockTx.user.create,
        update: async ({ where, data }: any) => {
          const idx = db.data.users.findIndex((u) => u.id === where.id);
          if (idx === -1) throw new Error('User not found');
          const current = db.data.users[idx];
          const updated = {
            ...current,
            ...data,
            updatedAt: new Date().toISOString(),
            lockoutUntil: data.lockoutUntil ? data.lockoutUntil.toISOString() : data.lockoutUntil,
            lastLoginAt: data.lastLoginAt ? data.lastLoginAt.toISOString() : current.lastLoginAt,
            passwordChangedAt: data.passwordChangedAt
              ? data.passwordChangedAt.toISOString()
              : current.passwordChangedAt,
          };
          db.data.users[idx] = updated;
          db.saveData();
          return {
            ...updated,
            createdAt: new Date(updated.createdAt),
            updatedAt: new Date(updated.updatedAt),
            dateOfBirth: new Date(updated.dateOfBirth),
            lockoutUntil: updated.lockoutUntil ? new Date(updated.lockoutUntil) : null,
            lastLoginAt: updated.lastLoginAt ? new Date(updated.lastLoginAt) : null,
            passwordChangedAt: updated.passwordChangedAt ? new Date(updated.passwordChangedAt) : null,
          };
        },
      },
      accountSession: {
        create: async ({ data }: any) => {
          const session = {
            id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            ...data,
            createdAt: new Date().toISOString(),
            expiresAt: data.expiresAt.toISOString(),
            lastActiveAt: data.lastActiveAt ? data.lastActiveAt.toISOString() : new Date().toISOString(),
          };
          db.data.sessions.push(session);
          db.saveData();
          return {
            ...session,
            createdAt: new Date(session.createdAt),
            expiresAt: new Date(session.expiresAt),
            lastActiveAt: new Date(session.lastActiveAt),
          };
        },
        findFirst: async ({ where, include }: any) => {
          const s = db.data.sessions.find((sess) => {
            if (sess.revokedAt) return false;
            if (where.sessionTokenHash && sess.sessionTokenHash !== where.sessionTokenHash) return false;
            if (where.userId && sess.userId !== where.userId) return false;
            if (where.expiresAt?.gt && new Date(sess.expiresAt) <= where.expiresAt.gt) return false;
            return true;
          });
          if (!s) return null;
          const sessionObj = {
            ...s,
            createdAt: new Date(s.createdAt),
            expiresAt: new Date(s.expiresAt),
            lastActiveAt: new Date(s.lastActiveAt),
            revokedAt: s.revokedAt ? new Date(s.revokedAt) : null,
          };
          if (include?.user) {
            const rawUser = db.data.users.find((u) => u.id === s.userId);
            if (!rawUser) return null;
            const user = {
              ...rawUser,
              createdAt: new Date(rawUser.createdAt),
              updatedAt: new Date(rawUser.updatedAt),
              dateOfBirth: new Date(rawUser.dateOfBirth),
              lockoutUntil: rawUser.lockoutUntil ? new Date(rawUser.lockoutUntil) : null,
              lastLoginAt: rawUser.lastLoginAt ? new Date(rawUser.lastLoginAt) : null,
            };
            return { ...sessionObj, user };
          }
          return sessionObj;
        },
        findMany: async ({ where }: any) => {
          const list = db.data.sessions.filter((s) => {
            if (where.userId && s.userId !== where.userId) return false;
            if (where.revokedAt === null && s.revokedAt) return false;
            if (where.expiresAt?.gt && new Date(s.expiresAt) <= where.expiresAt.gt) return false;
            return true;
          });
          return list.map((s) => ({
            ...s,
            createdAt: new Date(s.createdAt),
            expiresAt: new Date(s.expiresAt),
            lastActiveAt: new Date(s.lastActiveAt),
            revokedAt: s.revokedAt ? new Date(s.revokedAt) : null,
          }));
        },
        update: async ({ where, data }: any) => {
          const idx = db.data.sessions.findIndex((s) => s.id === where.id);
          if (idx !== -1) {
            db.data.sessions[idx] = {
              ...db.data.sessions[idx],
              ...data,
              lastActiveAt: data.lastActiveAt ? data.lastActiveAt.toISOString() : db.data.sessions[idx].lastActiveAt,
            };
            db.saveData();
            const s = db.data.sessions[idx];
            return {
              ...s,
              createdAt: new Date(s.createdAt),
              expiresAt: new Date(s.expiresAt),
              lastActiveAt: new Date(s.lastActiveAt),
            };
          }
          return null;
        },
        updateMany: async ({ where, data }: any) => {
          let count = 0;
          for (const s of db.data.sessions) {
            if (where.userId && s.userId !== where.userId) continue;
            if (where.id && s.id !== where.id) continue;
            if (where.revokedAt === null && s.revokedAt) continue;
            s.revokedAt = data.revokedAt ? data.revokedAt.toISOString() : s.revokedAt;
            s.revokeReason = data.revokeReason || s.revokeReason;
            count++;
          }
          db.saveData();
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
            createdAt: new Date().toISOString(),
            expiresAt: data.expiresAt.toISOString(),
            nextResendAt: data.nextResendAt ? data.nextResendAt.toISOString() : null,
          };
          db.data.otps.push(otp);
          db.saveData();
          return {
            ...otp,
            createdAt: new Date(otp.createdAt),
            expiresAt: new Date(otp.expiresAt),
            nextResendAt: otp.nextResendAt ? new Date(otp.nextResendAt) : null,
          };
        },
        findFirst: async ({ where }: any) => {
          const list = db.data.otps.slice().reverse();
          const o = list.find((item) => {
            if (where.userId && item.userId !== where.userId) return false;
            if (where.purpose && item.purpose !== where.purpose) return false;
            if (where.usedAt === null && item.usedAt !== null) return false;
            return true;
          });
          if (!o) return null;
          return {
            ...o,
            createdAt: new Date(o.createdAt),
            expiresAt: new Date(o.expiresAt),
            nextResendAt: o.nextResendAt ? new Date(o.nextResendAt) : null,
            usedAt: o.usedAt ? new Date(o.usedAt) : null,
          };
        },
        update: async ({ where, data }: any) => {
          const idx = db.data.otps.findIndex((o) => o.id === where.id);
          if (idx !== -1) {
            if (data.attemptCount?.increment) {
              db.data.otps[idx].attemptCount += data.attemptCount.increment;
            } else if (data.usedAt) {
              db.data.otps[idx].usedAt = data.usedAt.toISOString();
            } else {
              Object.assign(db.data.otps[idx], data);
            }
            db.saveData();
            const o = db.data.otps[idx];
            return {
              ...o,
              createdAt: new Date(o.createdAt),
              expiresAt: new Date(o.expiresAt),
              usedAt: o.usedAt ? new Date(o.usedAt) : null,
            };
          }
          return null;
        },
        updateMany: async ({ where, data }: any) => {
          let count = 0;
          for (const o of db.data.otps) {
            if (where.userId && o.userId !== where.userId) continue;
            if (where.purpose && o.purpose !== where.purpose) continue;
            if (where.usedAt === null && o.usedAt !== null) continue;
            if (data.usedAt) o.usedAt = data.usedAt.toISOString();
            count++;
          }
          db.saveData();
          return { count };
        },
      },
      userConsent: mockTx.userConsent,
      accountActivity: mockTx.accountActivity,
      userVerification: {
        create: async ({ data }: any) => {
          const rec = { id: `uv_${Date.now()}`, ...data, verifiedAt: new Date().toISOString() };
          db.data.verifications.push(rec);
          db.saveData();
          return {
            ...rec,
            verifiedAt: new Date(rec.verifiedAt),
          };
        },
      },
    };
  }
}

export const devDb = new FileBackedDevDb();
