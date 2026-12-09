import crypto from 'crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { AppError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { storageService } from './localPrivateStorage.js';
import { photoScanner } from './photoScanner.js';
import { processUploadedImage, hammingDistance, blurImageBuffer } from './imageProcessor.js';
import { signPhotoUrl, verifyPhotoSignature } from './signedUrl.js';
import { syncSearchProfile } from '../search/searchSync.service.js';

const MAX_PHOTOS_PER_USER = 6;
const DUPLICATE_HAMMING_THRESHOLD = 5;

const DEMO_PHOTO_MAP: Record<string, string> = {
  BNKDEM01: 'men/man1.png',
  BNKDEM02: 'men/man2.png',
  BNKDEM03: 'men/man3.png',
  BNKDEM04: 'men/man4.png',
  BNKDEM05: 'men/man5.png',
  BNKDEM06: 'women/woman1.png',
  BNKDEM07: 'women/woman2.png',
  BNKDEM08: 'women/woman3.png',
  BNKDEM09: 'women/woman4.png',
  BNKDEM10: 'women/woman5.png',
};

export const UploadMetaSchema = z.object({
  rightsConfirmed: z.preprocess(
    (v) => v === true || v === 'true',
    z.literal(true, {
      errorMap: () => ({ message: 'You must confirm photo ownership and consent before uploading.' }),
    })
  ),
  visibility: z.enum(['everyone', 'connections', 'private']).default('everyone'),
  isBlurred: z.preprocess((v) => v === true || v === 'true', z.boolean().default(false)),
});

export const UpdatePhotoSchema = z.object({
  visibility: z.enum(['everyone', 'connections', 'private']).optional(),
  isBlurred: z.boolean().optional(),
  isMain: z.boolean().optional(),
});

export const ReorderPhotosSchema = z.object({
  photoIds: z.array(z.string().uuid()).min(1).max(MAX_PHOTOS_PER_USER),
});

export class PhotoService {
  private formatPhotoForOwner(photo: {
    id: string;
    userId: string;
    isMain: boolean;
    displayOrder: number;
    visibility: string;
    isBlurred: boolean;
    status: string;
    scanNote: string | null;
    blurDataUrl?: string | null;
    fileSizeBytes: number;
    width: number;
    height: number;
    createdAt: Date;
    photoHash?: { duplicateFlagged: boolean } | null;
  }) {
    const signedUrl = signPhotoUrl(photo.id, photo.userId, 'large');
    const cardUrl = signPhotoUrl(photo.id, photo.userId, 'card');
    const thumbnailUrl = signPhotoUrl(photo.id, photo.userId, 'thumb');
    return {
      id: photo.id,
      dataUrl: cardUrl,
      url: signedUrl,
      cardUrl,
      thumbnailUrl,
      blurDataUrl: photo.blurDataUrl ?? null,
      isMain: photo.isMain,
      displayOrder: photo.displayOrder,
      visibility: photo.visibility as 'everyone' | 'connections' | 'private',
      isBlurred: photo.isBlurred,
      status: photo.status,
      scanNote: photo.scanNote,
      duplicateFlagged: photo.photoHash?.duplicateFlagged ?? false,
      fileSizeBytes: photo.fileSizeBytes,
      width: photo.width,
      height: photo.height,
      uploadedAt: photo.createdAt.toISOString(),
    };
  }

  async uploadPhoto(
    userId: string,
    fileBuffer: Buffer,
    rawMeta: unknown
  ) {
    const meta = UploadMetaSchema.parse(rawMeta);

    const existingCount = await prisma.profilePhoto.count({ where: { userId } });
    if (existingCount >= MAX_PHOTOS_PER_USER) {
      throw new AppError(`You can upload up to ${MAX_PHOTOS_PER_USER} photos only.`, 400);
    }

    // 1. Validate content with sharp, strip EXIF/GPS, encode WebP + thumbnail, compute dHash
    const processed = await processUploadedImage(fileBuffer);

    // 2. Check cross-account duplicate perceptual hash (flag only, never auto-ban)
    const otherHashes = await prisma.photoHash.findMany({
      where: { userId: { not: userId } },
      select: { photoId: true, phash: true },
      take: 500,
    });

    let duplicateFlagged = false;
    let matchedPhotoId: string | null = null;
    for (const h of otherHashes) {
      if (hammingDistance(processed.phash, h.phash) <= DUPLICATE_HAMMING_THRESHOLD) {
        duplicateFlagged = true;
        matchedPhotoId = h.photoId;
        break;
      }
    }

    // 3. Automated scan interface + AUTO_APPROVE_PHOTOS setting
    const scanResult = await photoScanner.scan(processed.mainBuffer);
    const finalStatus = config.AUTO_APPROVE_PHOTOS ? 'approved' : scanResult.status;
    const finalNote = config.AUTO_APPROVE_PHOTOS
      ? 'Auto-approved (pending admin moderation queue)'
      : scanResult.note;

    // 4. Store in private storage in 3 WebP sizes (large ~1280px, card ~480px, thumb ~160px)
    const fileUuid = crypto.randomUUID();
    const storageKey = `${userId}/${fileUuid}_large.webp`;
    const cardKey = `${userId}/${fileUuid}_card.webp`;
    const thumbnailKey = `${userId}/${fileUuid}_thumb.webp`;

    await Promise.all([
      storageService.putObject(storageKey, processed.mainBuffer, 'image/webp'),
      storageService.putObject(cardKey, processed.cardBuffer, 'image/webp'),
      storageService.putObject(thumbnailKey, processed.thumbnailBuffer, 'image/webp'),
    ]);

    // 5. Persist DB records in a transaction
    const isMain = existingCount === 0;
    const created = await prisma.$transaction(async (tx: typeof prisma) => {
      const photo = await tx.profilePhoto.create({
        data: {
          userId,
          storageKey,
          cardKey,
          thumbnailKey,
          blurDataUrl: processed.blurDataUrl,
          mimeType: 'image/webp',
          width: processed.width,
          height: processed.height,
          fileSizeBytes: processed.mainBuffer.length,
          isMain,
          displayOrder: existingCount,
          visibility: meta.visibility,
          isBlurred: meta.isBlurred,
          status: finalStatus,
          scanNote: finalNote,
          rightsConfirmed: true,
        },
      });

      const hash = await tx.photoHash.create({
        data: {
          photoId: photo.id,
          userId,
          phash: processed.phash,
          duplicateFlagged,
          matchedPhotoId,
        },
      });

      return { ...photo, photoHash: hash };
    });

    await syncSearchProfile(userId);
    return this.formatPhotoForOwner(created);
  }

  async getMyPhotos(userId: string) {
    const photos = await prisma.profilePhoto.findMany({
      where: { userId },
      include: { photoHash: { select: { duplicateFlagged: true } } },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return photos.map((p: Parameters<PhotoService['formatPhotoForOwner']>[0]) =>
      this.formatPhotoForOwner(p)
    );
  }

  async updatePhoto(userId: string, photoId: string, rawBody: unknown) {
    const body = UpdatePhotoSchema.parse(rawBody);
    const existing = await prisma.profilePhoto.findUnique({
      where: { id: photoId },
      include: { photoHash: { select: { duplicateFlagged: true } } },
    });

    if (!existing || existing.userId !== userId) {
      throw new ForbiddenError('You do not have permission to modify this photo.');
    }

    const updated = await prisma.$transaction(async (tx: typeof prisma) => {
      if (body.isMain === true) {
        await tx.profilePhoto.updateMany({
          where: { userId },
          data: { isMain: false },
        });
      }

      return tx.profilePhoto.update({
        where: { id: photoId },
        data: {
          ...(body.visibility !== undefined && { visibility: body.visibility }),
          ...(body.isBlurred !== undefined && { isBlurred: body.isBlurred }),
          ...(body.isMain !== undefined && { isMain: body.isMain }),
        },
        include: { photoHash: { select: { duplicateFlagged: true } } },
      });
    });

    await syncSearchProfile(userId);
    return this.formatPhotoForOwner(updated);
  }

  async reorderPhotos(userId: string, rawBody: unknown) {
    const { photoIds } = ReorderPhotosSchema.parse(rawBody);
    const owned = await prisma.profilePhoto.findMany({
      where: { userId },
      select: { id: true },
    });
    const ownedSet = new Set(owned.map((p: { id: string }) => p.id));

    for (const id of photoIds) {
      if (!ownedSet.has(id)) {
        throw new ForbiddenError('One or more photos do not belong to your account.');
      }
    }

    await prisma.$transaction(async (tx: typeof prisma) => {
      for (let i = 0; i < photoIds.length; i++) {
        await tx.profilePhoto.update({
          where: { id: photoIds[i] },
          data: { displayOrder: i },
        });
      }
    });

    await syncSearchProfile(userId);
    return this.getMyPhotos(userId);
  }

  async deletePhoto(userId: string, photoId: string) {
    const existing = await prisma.profilePhoto.findUnique({ where: { id: photoId } });
    if (!existing || existing.userId !== userId) {
      throw new ForbiddenError('You do not have permission to delete this photo.');
    }

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.profilePhoto.delete({ where: { id: photoId } });

      if (existing.isMain) {
        const nextPhoto = await tx.profilePhoto.findFirst({
          where: { userId },
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        });
        if (nextPhoto) {
          await tx.profilePhoto.update({
            where: { id: nextPhoto.id },
            data: { isMain: true },
          });
        }
      }
    });

    // Remove stored files from private storage
    await storageService.deleteObject(existing.storageKey);
    if (existing.cardKey) {
      await storageService.deleteObject(existing.cardKey);
    }
    await storageService.deleteObject(existing.thumbnailKey);

    await syncSearchProfile(userId);
    return { deleted: true, id: photoId };
  }

  /**
   * Serves a photo through an authorized, short-lived signed URL.
   * Enforces owner access, block rules, scan status, visibility, blur, and photo access requests.
   */
  async serveAuthorizedPhoto(
    photoId: string,
    viewerId: string,
    params: { exp?: string; thumb?: string; size?: string; sig?: string }
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const { exp = '', thumb = '0', size, sig = '' } = params;

    if (!verifyPhotoSignature(photoId, viewerId, exp, thumb, sig, size)) {
      throw new ForbiddenError('Photo link is invalid or has expired.');
    }

    const photo = await prisma.profilePhoto.findUnique({ where: { id: photoId } });
    if (!photo) {
      throw new NotFoundError('Photo not found.');
    }

    const isOwner = photo.userId === viewerId;
    let isConnected = false;

    if (!isOwner) {
      // Blocked users never see photos
      const block = await prisma.blockedUser.findFirst({
        where: {
          OR: [
            { blockerId: viewerId, blockedId: photo.userId },
            { blockerId: photo.userId, blockedId: viewerId },
          ],
        },
        select: { id: true },
      });
      if (block) {
        throw new ForbiddenError('You do not have permission to view this photo.');
      }

      const [uA, uB] = viewerId < photo.userId ? [viewerId, photo.userId] : [photo.userId, viewerId];
      const conn = await prisma.connection.findFirst({
        where: { userA: uA, userB: uB, status: 'ACTIVE' },
        select: { id: true },
      });
      isConnected = Boolean(conn);

      if (photo.status !== 'approved' && !(config.AUTO_APPROVE_PHOTOS && photo.status === 'pending_scan')) {
        throw new ForbiddenError('This photo is not available for viewing.');
      }

      if (photo.visibility === 'connections' && !isConnected) {
        throw new ForbiddenError('This photo is visible to accepted connections only.');
      }

      if (photo.visibility === 'private') {
        const access = await prisma.photoAccessRequest.findUnique({
          where: { requesterId_ownerId: { requesterId: viewerId, ownerId: photo.userId } },
        });
        if (!access || access.status !== 'APPROVED') {
          throw new ForbiddenError('Private gallery access has not been granted.');
        }
      }
    }

    const resolvedSize = size === 'thumb' || size === 'card' || size === 'large'
      ? size
      : thumb === '1'
        ? 'thumb'
        : 'large';

    const key =
      resolvedSize === 'thumb'
        ? photo.thumbnailKey
        : resolvedSize === 'card'
          ? photo.cardKey || photo.storageKey
          : photo.storageKey;
    let buffer: Buffer;
    try {
      buffer = await storageService.getObject(key);
    } catch (err) {
      if (key.endsWith('demo_main.webp') || key.endsWith('demo_thumb.webp')) {
        const owner = await prisma.user.findUnique({
          where: { id: photo.userId },
          select: { matrimonyId: true },
        });
        const relPath = owner ? DEMO_PHOTO_MAP[owner.matrimonyId] : undefined;
        if (!relPath) throw err;

        const candidates = [
          path.resolve(process.cwd(), '..', 'image', 'seed-photos', relPath),
          path.resolve(process.cwd(), 'image', 'seed-photos', relPath),
        ];
        let raw: Buffer | null = null;
        for (const p of candidates) {
          try {
            raw = await fs.readFile(p);
            break;
          } catch {
            // Try next path
          }
        }
        if (!raw) throw err;

        const processed = await processUploadedImage(raw);
        await Promise.all([
          storageService.putObject(photo.storageKey, processed.mainBuffer, 'image/webp'),
          ...(photo.cardKey
            ? [storageService.putObject(photo.cardKey, processed.cardBuffer, 'image/webp')]
            : []),
          storageService.putObject(photo.thumbnailKey, processed.thumbnailBuffer, 'image/webp'),
        ]);
        buffer =
          resolvedSize === 'thumb'
            ? processed.thumbnailBuffer
            : resolvedSize === 'card'
              ? processed.cardBuffer
              : processed.mainBuffer;
      } else {
        throw err;
      }
    }

    if (photo.isBlurred && !isOwner && !isConnected) {
      buffer = await blurImageBuffer(buffer);
    }

    await prisma.photoAccessLog.create({
      data: {
        photoId: photo.id,
        ownerId: photo.userId,
        actorId: viewerId,
        eventType: 'view',
      },
    });

    return { buffer, contentType: photo.mimeType || 'image/webp' };
  }

  // ─── Photo Access Requests (Private Gallery) ────────────────────────────────

  async requestPhotoAccess(requesterId: string, ownerId: string) {
    if (requesterId === ownerId) {
      throw new AppError('You cannot request access to your own photos.', 400);
    }

    const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { id: true } });
    if (!owner) {
      throw new NotFoundError('Target applicant not found.');
    }

    const reqRecord = await prisma.photoAccessRequest.upsert({
      where: { requesterId_ownerId: { requesterId, ownerId } },
      create: { requesterId, ownerId, status: 'PENDING' },
      update: { status: 'PENDING', decidedAt: null, revokedAt: null },
    });

    await prisma.photoAccessLog.create({
      data: { ownerId, actorId: requesterId, eventType: 'request' },
    });

    return reqRecord;
  }

  async getReceivedAccessRequests(ownerId: string) {
    return prisma.photoAccessRequest.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async decidePhotoAccess(
    ownerId: string,
    requestId: string,
    decision: 'approve' | 'deny' | 'revoke'
  ) {
    const existing = await prisma.photoAccessRequest.findUnique({ where: { id: requestId } });
    if (!existing || existing.ownerId !== ownerId) {
      throw new ForbiddenError('You do not have permission to manage this photo access request.');
    }

    const nextStatus =
      decision === 'approve' ? 'APPROVED' : decision === 'deny' ? 'DENIED' : 'REVOKED';

    const updated = await prisma.photoAccessRequest.update({
      where: { id: requestId },
      data: {
        status: nextStatus,
        ...(decision !== 'revoke' ? { decidedAt: new Date() } : { revokedAt: new Date() }),
      },
    });

    await prisma.photoAccessLog.create({
      data: { ownerId, actorId: ownerId, eventType: decision },
    });

    return updated;
  }
}

export const photoService = new PhotoService();
