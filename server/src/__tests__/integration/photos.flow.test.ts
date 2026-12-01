import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const { store, prismaMock } = vi.hoisted(() => {
  const s = {
    users: new Map<string, any>(),
    sessions: new Map<string, any>(),
    photos: new Map<string, any>(),
    hashes: new Map<string, any>(),
    accessRequests: new Map<string, any>(),
    accessLogs: [] as any[],
  };

  const pm: any = {
    $transaction: async (fn: any) => fn(pm),
    user: {
      findUnique: async ({ where }: any) => s.users.get(where.id) || null,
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
    profilePhoto: {
      count: async ({ where }: any) => {
        let c = 0;
        for (const p of s.photos.values()) if (p.userId === where.userId) c++;
        return c;
      },
      create: async ({ data }: any) => {
        const id = crypto.randomUUID();
        const rec = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
        s.photos.set(id, rec);
        return rec;
      },
      findUnique: async ({ where, include }: any) => {
        const p = s.photos.get(where.id);
        if (!p) return null;
        if (!include) return p;
        const hash = [...s.hashes.values()].find((h) => h.photoId === p.id) || null;
        return { ...p, photoHash: hash };
      },
      findFirst: async ({ where }: any) => {
        for (const p of s.photos.values()) {
          if (p.userId === where.userId) return p;
        }
        return null;
      },
      findMany: async ({ where }: any) => {
        const list = [...s.photos.values()].filter((p) => p.userId === where.userId);
        return list.map((p) => ({
          ...p,
          photoHash: [...s.hashes.values()].find((h) => h.photoId === p.id) || null,
        }));
      },
      update: async ({ where, data, include }: any) => {
        const p = s.photos.get(where.id);
        Object.assign(p, data, { updatedAt: new Date() });
        if (!include) return p;
        const hash = [...s.hashes.values()].find((h) => h.photoId === p.id) || null;
        return { ...p, photoHash: hash };
      },
      updateMany: async ({ where, data }: any) => {
        for (const p of s.photos.values()) {
          if (p.userId === where.userId) Object.assign(p, data);
        }
      },
      delete: async ({ where }: any) => {
        s.photos.delete(where.id);
      },
    },
    photoHash: {
      findMany: async ({ where }: any) => {
        const notUid = where?.userId?.not;
        return [...s.hashes.values()].filter((h) => h.userId !== notUid);
      },
      create: async ({ data }: any) => {
        const id = crypto.randomUUID();
        const rec = { id, createdAt: new Date(), ...data };
        s.hashes.set(id, rec);
        return rec;
      },
    },
    photoAccessRequest: {
      findUnique: async ({ where }: any) => {
        if (where.id) return s.accessRequests.get(where.id) || null;
        if (where.requesterId_ownerId) {
          const { requesterId, ownerId } = where.requesterId_ownerId;
          for (const r of s.accessRequests.values()) {
            if (r.requesterId === requesterId && r.ownerId === ownerId) return r;
          }
        }
        return null;
      },
      findMany: async ({ where }: any) =>
        [...s.accessRequests.values()].filter((r) => r.ownerId === where.ownerId),
      upsert: async ({ where, create, update }: any) => {
        const { requesterId, ownerId } = where.requesterId_ownerId;
        for (const r of s.accessRequests.values()) {
          if (r.requesterId === requesterId && r.ownerId === ownerId) {
            Object.assign(r, update, { updatedAt: new Date() });
            return r;
          }
        }
        const id = crypto.randomUUID();
        const rec = { id, createdAt: new Date(), updatedAt: new Date(), ...create };
        s.accessRequests.set(id, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const r = s.accessRequests.get(where.id);
        Object.assign(r, data, { updatedAt: new Date() });
        return r;
      },
    },
    photoAccessLog: {
      create: async ({ data }: any) => {
        s.accessLogs.push({ id: crypto.randomUUID(), createdAt: new Date(), ...data });
      },
    },
  };

  return { store: s, prismaMock: pm };
});

vi.mock('../../services/prisma.js', () => ({
  prisma: prismaMock,
  isDatabaseConnected: () => true,
}));

import { createApp } from '../../app.js';
import { signPhotoUrl } from '../../modules/photos/signedUrl.js';
import { config } from '../../config/index.js';

const app = createApp();

function seedUser(userId: string, token: string) {
  store.users.set(userId, {
    id: userId,
    matrimonyId: `MTR_${userId}`,
    fullName: `User ${userId}`,
    email: `${userId}@example.com`,
    mobile: `+9198765432${userId.slice(-2)}`,
    gender: 'male',
    dateOfBirth: new Date('1995-05-15T00:00:00Z'),
    profileFor: 'self',
    accountStatus: 'active',
    verificationLevel: 1,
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

async function createTestImage(width = 450, height = 450, withExif = false): Promise<Buffer> {
  let pipeline = sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 190, g: 45, b: 75 },
    },
  }).jpeg({ quality: 85 });

  if (withExif) {
    pipeline = pipeline.withMetadata({
      exif: {
        IFD0: {
          Make: 'SecretCamera',
          Model: 'GPSModel99',
        },
      },
    });
  }
  return pipeline.toBuffer();
}

describe('Step 3 Photos & Private Storage Integration Tests', () => {
  beforeEach(() => {
    store.users.clear();
    store.sessions.clear();
    store.photos.clear();
    store.hashes.clear();
    store.accessRequests.clear();
    store.accessLogs.length = 0;
    seedUser('userA', 'token_photo_A');
    seedUser('userB', 'token_photo_B');
  });

  afterAll(async () => {
    const uploadDir = path.resolve(process.cwd(), config.LOCAL_PRIVATE_UPLOAD_DIR);
    await fs.rm(path.join(uploadDir, 'userA'), { recursive: true, force: true });
    await fs.rm(path.join(uploadDir, 'userB'), { recursive: true, force: true });
  });

  it('rejects invalid file type, fake .jpg extension, tiny image, oversized file, and missing consent', async () => {
    // 1. Missing consent
    const validImg = await createTestImage(450, 450);
    const noConsent = await request(app)
      .post('/api/photos')
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true')
      .field('rightsConfirmed', 'false')
      .attach('photo', validImg, 'valid.jpg');
    expect(noConsent.status).toBe(400);

    // 2. Fake extension (.jpg containing plain text)
    const fakeJpg = await request(app)
      .post('/api/photos')
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true')
      .field('rightsConfirmed', 'true')
      .attach('photo', Buffer.from('not really an image'), 'fake.jpg');
    expect(fakeJpg.status).toBe(400);

    // 3. Tiny image (< 400x400)
    const tinyImg = await createTestImage(200, 200);
    const tinyRes = await request(app)
      .post('/api/photos')
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true')
      .field('rightsConfirmed', 'true')
      .attach('photo', tinyImg, 'tiny.jpg');
    expect(tinyRes.status).toBe(400);

    // 4. Oversized file (> 5 MB)
    const hugeBuffer = Buffer.alloc(5 * 1024 * 1024 + 100, 1);
    const hugeRes = await request(app)
      .post('/api/photos')
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true')
      .field('rightsConfirmed', 'true')
      .attach('photo', hugeBuffer, 'huge.jpg');
    expect(hugeRes.status).toBe(400);
  });

  it('strips EXIF metadata, serves owner via signed URL, rejects expired links & unauthorized IDOR', async () => {
    const exifImg = await createTestImage(500, 500, true);
    const inputMeta = await sharp(exifImg).metadata();
    expect(inputMeta.exif).toBeDefined();

    const uploadRes = await request(app)
      .post('/api/photos')
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true')
      .field('rightsConfirmed', 'true')
      .field('visibility', 'everyone')
      .attach('photo', exifImg, 'portrait.jpg');

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.status).toBe('pending_scan');
    expect(uploadRes.body.data.isMain).toBe(true);
    const signedUrl: string = uploadRes.body.data.url;
    const photoId: string = uploadRes.body.data.id;

    // Owner can view via signed URL, and EXIF is stripped
    const viewRes = await request(app)
      .get(signedUrl)
      .set('Authorization', 'Bearer token_photo_A');
    expect(viewRes.status).toBe(200);
    const servedMeta = await sharp(viewRes.body).metadata();
    expect(servedMeta.format).toBe('webp');
    expect(servedMeta.exif).toBeUndefined();

    // Expired link rejected
    const expiredUrl = signPhotoUrl(photoId, 'userA', false, -60);
    const expRes = await request(app)
      .get(expiredUrl)
      .set('Authorization', 'Bearer token_photo_A');
    expect(expRes.status).toBe(403);

    // Unauthenticated rejected
    const unauthRes = await request(app).get(signedUrl);
    expect(unauthRes.status).toBe(401);

    // User B cannot modify or delete User A's photo (IDOR)
    const idorPatch = await request(app)
      .patch(`/api/photos/${photoId}`)
      .set('Authorization', 'Bearer token_photo_B')
      .set('x-skip-csrf-for-test', 'true')
      .send({ visibility: 'everyone' });
    expect(idorPatch.status).toBe(403);

    const idorDelete = await request(app)
      .delete(`/api/photos/${photoId}`)
      .set('Authorization', 'Bearer token_photo_B')
      .set('x-skip-csrf-for-test', 'true');
    expect(idorDelete.status).toBe(403);
  });

  it('enforces visibility rules and private photo access requests (request -> approve -> view -> revoke)', async () => {
    const img = await createTestImage(450, 450);
    const uploadRes = await request(app)
      .post('/api/photos')
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true')
      .field('rightsConfirmed', 'true')
      .field('visibility', 'private')
      .attach('photo', img, 'private.jpg');

    const photoId = uploadRes.body.data.id;
    // Simulate admin approval (Step 7)
    store.photos.get(photoId).status = 'approved';

    const userBUrl = signPhotoUrl(photoId, 'userB', false);

    // User B denied before approval
    const deniedBefore = await request(app)
      .get(userBUrl)
      .set('Authorization', 'Bearer token_photo_B');
    expect(deniedBefore.status).toBe(403);

    // User B requests access
    const reqAccess = await request(app)
      .post('/api/photo-access/userA')
      .set('Authorization', 'Bearer token_photo_B')
      .set('x-skip-csrf-for-test', 'true');
    expect(reqAccess.status).toBe(201);
    const requestId = reqAccess.body.data.id;

    // User A approves
    const approveRes = await request(app)
      .patch(`/api/photo-access/${requestId}/approve`)
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true');
    expect(approveRes.status).toBe(200);

    // Now User B can view
    const allowedAfter = await request(app)
      .get(userBUrl)
      .set('Authorization', 'Bearer token_photo_B');
    expect(allowedAfter.status).toBe(200);

    // User A revokes
    await request(app)
      .patch(`/api/photo-access/${requestId}/revoke`)
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true');

    // User B denied again
    const deniedAfterRevoke = await request(app)
      .get(userBUrl)
      .set('Authorization', 'Bearer token_photo_B');
    expect(deniedAfterRevoke.status).toBe(403);
  });

  it('flags cross-account duplicate pHash without banning and removes stored files on delete', async () => {
    const img = await createTestImage(450, 450);

    const upA = await request(app)
      .post('/api/photos')
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true')
      .field('rightsConfirmed', 'true')
      .attach('photo', img, 'a.jpg');
    expect(upA.status).toBe(201);
    const photoAId = upA.body.data.id;
    const storedPhotoA = store.photos.get(photoAId);
    const uploadDir = path.resolve(process.cwd(), config.LOCAL_PRIVATE_UPLOAD_DIR);
    const filePathA = path.join(uploadDir, storedPhotoA.storageKey);

    // Confirm file exists on disk in private folder
    const statBefore = await fs.stat(filePathA);
    expect(statBefore.isFile()).toBe(true);

    // User B uploads identical photo -> flagged as duplicate, NOT banned
    const upB = await request(app)
      .post('/api/photos')
      .set('Authorization', 'Bearer token_photo_B')
      .set('x-skip-csrf-for-test', 'true')
      .field('rightsConfirmed', 'true')
      .attach('photo', img, 'b.jpg');
    expect(upB.status).toBe(201);
    expect(upB.body.data.duplicateFlagged).toBe(true);
    expect(store.users.get('userB').accountStatus).toBe('active');

    // Delete User A photo -> removes file from disk
    const delA = await request(app)
      .delete(`/api/photos/${photoAId}`)
      .set('Authorization', 'Bearer token_photo_A')
      .set('x-skip-csrf-for-test', 'true');
    expect(delA.status).toBe(200);

    await expect(fs.stat(filePathA)).rejects.toThrow();
  });
});
