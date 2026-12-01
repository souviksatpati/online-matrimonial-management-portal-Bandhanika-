import crypto from 'crypto';
import { Request } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { otpService } from '../otp/otp.service.js';
import { adminAuditService } from '../admin/admin.audit.service.js';
import { storageService } from '../photos/localPrivateStorage.js';
import { processUploadedImage } from '../photos/imageProcessor.js';
import { syncSearchProfile } from '../search/searchSync.service.js';
import {
  verificationProvider,
  VerificationProvider,
} from './verification.provider.js';

export const IdVerificationSchema = z.object({
  documentType: z.enum(['aadhaar', 'passport', 'voter_id', 'driving_licence']),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'You must consent to optional ID verification.' }),
  }),
}).strict();

const PhotoVerificationConsentSchema = z.object({ consent: z.literal(true) }).strict();

export const AppealSchema = z.object({
  message: z.string().trim().min(10).max(1000),
});

export const ReviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  matchResult: z.enum(['matched', 'not_matched']),
  reason: z.string().trim().max(500).optional(),
});

const MobileChangeSchema = z.object({
  mobile: z.string().trim().regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid mobile number.'),
});

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function badgeForLevel(level: number): string {
  if (level >= 4) return 'Work email verified';
  if (level === 3) return 'ID verified';
  if (level === 2) return 'Photo verified';
  if (level === 1) return 'Contact verified';
  return '';
}

export class VerificationService {
  constructor(private readonly provider: VerificationProvider = verificationProvider) {}

  private async requireContactVerified(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, emailVerified: true, mobileVerified: true },
    });
    if (!user) throw new NotFoundError('Applicant account not found.');
    if (!user.emailVerified || !user.mobileVerified) {
      throw new ForbiddenError('Verify your email and mobile before requesting photo or ID verification.');
    }
    return user;
  }

  private async ensureNoPendingRequest(userId: string, level: number) {
    const pending = await prisma.verificationRequest.findFirst({
      where: { userId, level, status: { in: ['PENDING', 'APPEALED'] } },
      select: { id: true },
    });
    if (pending) throw new ConflictError('A verification request is already waiting for review.');
  }

  async submitPhoto(userId: string, originalBuffer: Buffer, rawConsent: unknown) {
    PhotoVerificationConsentSchema.parse(rawConsent);
    await this.requireContactVerified(userId);
    await this.ensureNoPendingRequest(userId, 2);

    const image = await processUploadedImage(originalBuffer, config.VERIFICATION_SELFIE_MAX_BYTES);
    const id = crypto.randomUUID();
    const storageKey = `verification/${userId}/${id}.webp`;
    await storageService.putObject(storageKey, image.mainBuffer, 'image/webp');

    try {
      const providerResult = await this.provider.submitPhoto(id);
      const request = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        await tx.userConsent.create({
          data: {
            userId,
            consentType: 'photo_verification',
            version: config.PRIVACY_VERSION,
            accepted: true,
            acceptedAt: new Date(),
          },
        });
        return tx.verificationRequest.create({
          data: {
            id,
            userId,
            level: 2,
            status: 'PENDING',
            provider: config.VERIFICATION_PROVIDER,
            providerReference: providerResult.reference,
            storageKey,
            fileExpiresAt: config.VERIFICATION_SELFIE_RETENTION_HOURS > 0
              ? new Date(Date.now() + config.VERIFICATION_SELFIE_RETENTION_HOURS * 60 * 60 * 1000)
              : null,
          },
          select: { id: true, level: true, status: true, createdAt: true },
        });
      });
      return request;
    } catch (error) {
      await storageService.deleteObject(storageKey);
      throw error;
    }
  }

  async submitId(userId: string, rawBody: unknown) {
    await this.requireContactVerified(userId);
    await this.ensureNoPendingRequest(userId, 3);
    const input = IdVerificationSchema.parse(rawBody);
    const id = crypto.randomUUID();
    const providerResult = await this.provider.submitId(id);
    const request = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.userConsent.create({
        data: {
          userId,
          consentType: 'id_verification',
          version: config.PRIVACY_VERSION,
          accepted: true,
          acceptedAt: new Date(),
        },
      });
      return tx.verificationRequest.create({
        data: {
          id,
          userId,
          level: 3,
          status: 'PENDING',
          provider: config.VERIFICATION_PROVIDER,
          providerReference: providerResult.reference,
          documentType: input.documentType,
        },
        select: { id: true, level: true, status: true, documentType: true, createdAt: true },
      });
    });
    return request;
  }

  async getStatus(userId: string) {
    const now = new Date();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        verificationLevel: true,
        emailVerified: true,
        mobileVerified: true,
        profile: { select: { ownerConsentStatus: true } },
      },
    });
    if (!user) throw new NotFoundError('Applicant account not found.');

    await prisma.verificationRequest.updateMany({
      where: { userId, status: 'APPROVED', expiresAt: { lte: now } },
      data: { status: 'EXPIRED' },
    });
    const verifiedRows = await prisma.userVerification.findMany({
      where: {
        userId,
        result: 'passed',
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: { level: true, verifiedAt: true, expiresAt: true },
      orderBy: { verifiedAt: 'desc' },
    });
    const verifiedLevels = new Set<number>(
      verifiedRows.map((row: { level: number }) => row.level)
    );
    if (user.emailVerified && user.mobileVerified) verifiedLevels.add(1);
    const level = Math.max(0, ...verifiedLevels);
    if (level !== user.verificationLevel) {
      await prisma.user.update({ where: { id: userId }, data: { verificationLevel: level } });
      await syncSearchProfile(userId);
    }

    const requests = await prisma.verificationRequest.findMany({
      where: { userId },
      select: {
        id: true,
        level: true,
        status: true,
        documentType: true,
        matchResult: true,
        decisionReason: true,
        appealedAt: true,
        verifiedAt: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    const badges = [...verifiedLevels].sort().map(badgeForLevel).filter(Boolean);

    return {
      level,
      badges,
      contact: { emailVerified: user.emailVerified, mobileVerified: user.mobileVerified },
      ownerConsentStatus: user.profile?.ownerConsentStatus ?? 'not_started',
      requests,
      reverifyAfterMonths: config.VERIFICATION_REVERIFY_MONTHS,
    };
  }

  async appeal(userId: string, requestId: string, rawBody: unknown) {
    const { message } = AppealSchema.parse(rawBody);
    const request = await prisma.verificationRequest.findUnique({ where: { id: requestId } });
    if (!request || request.userId !== userId) {
      throw new NotFoundError('Verification request not found.');
    }
    if (request.status !== 'REJECTED' || request.appealedAt) {
      throw new AppError('Only a rejected request can be appealed, and each request can be appealed once.', 400);
    }
    return prisma.verificationRequest.update({
      where: { id: requestId },
      data: { status: 'APPEALED', appealedAt: new Date(), appealText: message },
      select: { id: true, level: true, status: true, appealedAt: true },
    });
  }

  async getReviewQueue() {
    return prisma.verificationRequest.findMany({
      where: { status: { in: ['PENDING', 'APPEALED'] } },
      select: {
        id: true,
        level: true,
        status: true,
        documentType: true,
        matchResult: true,
        appealText: true,
        createdAt: true,
        user: { select: { id: true, matrimonyId: true, fullName: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getReviewDetails(requestId: string) {
    const request = await prisma.verificationRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        level: true,
        status: true,
        documentType: true,
        matchResult: true,
        appealText: true,
        createdAt: true,
        user: { select: { id: true, matrimonyId: true, fullName: true } },
      },
    });
    if (!request) throw new NotFoundError('Verification request not found.');
    return request;
  }

  createSelfieUrl(requestId: string, adminId: string) {
    const expiresAt = Math.floor(Date.now() / 1000) + config.VERIFICATION_SELFIE_LINK_TTL_SECONDS;
    const signature = this.signSelfieLink(requestId, adminId, expiresAt);
    return `/api/admin/verification/requests/${encodeURIComponent(requestId)}/selfie?expiresAt=${expiresAt}&signature=${signature}`;
  }

  private signSelfieLink(requestId: string, adminId: string, expiresAt: number) {
    return crypto
      .createHmac('sha256', config.VERIFICATION_LINK_SIGNING_SECRET)
      .update(`${requestId}:${adminId}:${expiresAt}`)
      .digest('hex');
  }

  async getSelfie(
    requestId: string,
    adminId: string,
    expiresAtValue: unknown,
    signatureValue: unknown
  ) {
    const expiresAt = Number(expiresAtValue);
    const signature = typeof signatureValue === 'string' ? signatureValue : '';
    const expected = this.signSelfieLink(requestId, adminId, expiresAt);
    const actualBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (
      !Number.isSafeInteger(expiresAt) ||
      expiresAt < Math.floor(Date.now() / 1000) ||
      actualBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(actualBuffer, expectedBuffer)
    ) {
      throw new ForbiddenError('Verification selfie link is invalid or has expired.');
    }

    const request = await prisma.verificationRequest.findUnique({
      where: { id: requestId },
      select: { level: true, storageKey: true },
    });
    if (!request || request.level !== 2 || !request.storageKey) {
      throw new NotFoundError('This verification selfie is no longer available.');
    }
    return storageService.getObject(request.storageKey);
  }

  async reviewRequest(adminId: string, requestId: string, rawBody: unknown, req?: Request) {
    const input = ReviewSchema.parse(rawBody);
    if (input.decision === 'APPROVED' && input.matchResult !== 'matched') {
      throw new AppError('A verification can only be approved when the submitted details match.', 400);
    }
    const existing = await prisma.verificationRequest.findUnique({ where: { id: requestId } });
    if (!existing || ![2, 3].includes(existing.level)) {
      throw new NotFoundError('Verification request not found.');
    }
    if (!['PENDING', 'APPEALED'].includes(existing.status)) {
      throw new AppError('This verification request has already been decided.', 409);
    }
    if (existing.level === 2 && !existing.storageKey) {
      throw new AppError('The selfie file is no longer available for review.', 409);
    }

    const now = new Date();
    const expiresAt = addMonths(now, config.VERIFICATION_REVERIFY_MONTHS);
    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const result = await tx.verificationRequest.update({
        where: { id: requestId },
        data: {
          status: input.decision,
          matchResult: input.matchResult,
          decisionReason: input.reason,
          decidedAt: now,
          ...(input.decision === 'APPROVED' && { verifiedAt: now, expiresAt }),
          fileExpiresAt: new Date(
            now.getTime() + config.VERIFICATION_SELFIE_RETENTION_HOURS * 60 * 60 * 1000
          ),
        },
        select: { id: true, userId: true, level: true, status: true, expiresAt: true },
      });

      if (input.decision === 'APPROVED') {
        const user = await tx.user.findUnique({
          where: { id: existing.userId },
          select: { verificationLevel: true },
        });
        if (!user) throw new NotFoundError('Applicant account not found.');
        await tx.userVerification.create({
          data: {
            userId: existing.userId,
            level: existing.level,
            method: existing.level === 2 ? 'manual_selfie_review' : 'manual_id_review',
            result: 'passed',
            vendorRef: existing.providerReference,
            verifiedAt: now,
            expiresAt,
          },
        });
        await tx.user.update({
          where: { id: existing.userId },
          data: { verificationLevel: Math.max(user.verificationLevel, existing.level) },
        });
      }

      return result;
    });

    if (existing.storageKey && config.VERIFICATION_SELFIE_RETENTION_HOURS === 0) {
      await storageService.deleteObject(existing.storageKey);
      await prisma.verificationRequest.update({
        where: { id: requestId },
        data: { storageKey: null, filePurgedAt: now },
      });
    }
    await syncSearchProfile(existing.userId);
    await adminAuditService.log({
      adminId,
      action: `verification_${input.decision.toLowerCase()}`,
      targetType: 'verification_request',
      targetId: requestId,
      details: { level: existing.level, matchResult: input.matchResult },
      reason: input.reason,
      req,
    });
    return updated;
  }

  async purgeExpiredSelfies() {
    const expired = await prisma.verificationRequest.findMany({
      where: { storageKey: { not: null }, fileExpiresAt: { lte: new Date() } },
      select: { id: true, storageKey: true, status: true },
    });
    let purged = 0;
    for (const request of expired) {
      if (!request.storageKey) continue;
      await storageService.deleteObject(request.storageKey);
      await prisma.verificationRequest.updateMany({
        where: { id: request.id, storageKey: request.storageKey, status: request.status },
        data: {
          storageKey: null,
          filePurgedAt: new Date(),
          ...(request.status === 'PENDING' || request.status === 'APPEALED' ? { status: 'EXPIRED' } : {}),
        },
      });
      purged++;
    }
    return purged;
  }

  async startMobileChange(userId: string, rawBody: unknown) {
    const { mobile } = MobileChangeSchema.parse(rawBody);
    const duplicate = await prisma.user.findFirst({
      where: { mobile, id: { not: userId } },
      select: { id: true },
    });
    if (duplicate) throw new ConflictError('That mobile number is already linked to an account.');
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { mobile: true },
    });
    if (!user) throw new NotFoundError('Applicant account not found.');
    if (user.mobile === mobile) throw new AppError('Enter a different mobile number.', 400);

    await prisma.user.update({ where: { id: userId }, data: { pendingMobile: mobile } });
    return otpService.createAndSendOtp({
      userId,
      purpose: 'mobile_change',
      channel: 'sms',
      recipient: mobile,
    });
  }

  async confirmMobileChange(userId: string, rawBody: unknown) {
    const schema = z.object({ otp: z.string().regex(/^\d{6}$/) });
    const { otp } = schema.parse(rawBody);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { pendingMobile: true, emailVerified: true },
    });
    if (!user?.pendingMobile) throw new AppError('Request a mobile verification code first.', 400);

    await otpService.verifyOtp(userId, 'mobile_change', otp);
    const now = new Date();
    const level = user.emailVerified ? 1 : 0;
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.userVerification.updateMany({
        where: { userId, result: 'passed', OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        data: { expiresAt: now },
      });
      await tx.verificationRequest.updateMany({
        where: { userId, level: { in: [2, 3] }, status: { in: ['PENDING', 'APPEALED', 'APPROVED'] } },
        data: { status: 'EXPIRED', expiresAt: now },
      });
      await tx.user.update({
        where: { id: userId },
        data: { mobile: user.pendingMobile, pendingMobile: null, mobileVerified: true, verificationLevel: level },
      });
      if (level === 1) {
        await tx.userVerification.create({
          data: {
            userId,
            level: 1,
            method: 'mobile_change_otp',
            result: 'passed',
            verifiedAt: now,
          },
        });
      }
    });
    await syncSearchProfile(userId);
    return { mobileVerified: true, verificationLevel: level };
  }
}

export const verificationService = new VerificationService();
