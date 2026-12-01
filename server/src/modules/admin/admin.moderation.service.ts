import { Request } from 'express';
import { prisma } from '../../services/prisma.js';
import { adminAuditService } from './admin.audit.service.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';

export class AdminModerationService {
  /**
   * Profile Review Queue (§4.5, D9)
   */
  async getPendingProfiles(params: { page?: number; limit?: number }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where = {
      status: { in: ['PENDING_APPROVAL', 'PENDING_VERIFICATION'] },
    };

    const [total, profiles] = await Promise.all([
      prisma.profile.count({ where }),
      prisma.profile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'asc' }, // oldest pending first
        include: {
          user: {
            select: {
              id: true,
              matrimonyId: true,
              fullName: true,
              gender: true,
              dateOfBirth: true,
              verificationLevel: true,
              accountStatus: true,
              createdAt: true,
              photos: {
                where: { status: 'approved' },
                select: { id: true, isMain: true },
              },
            },
          },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), profiles };
  }

  async getProfileReviewDetails(userId: string) {
    const profile = await prisma.profile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            matrimonyId: true,
            fullName: true,
            gender: true,
            dateOfBirth: true,
            verificationLevel: true,
            accountStatus: true,
            personalDetail: true,
            educationDetails: true,
            careerDetails: true,
            familyDetail: true,
            address: true,
            partnerPreference: true,
            photos: true,
          },
        },
      },
    });

    if (!profile) {
      throw new NotFoundError('Profile not found');
    }

    return profile;
  }

  async approveProfile(adminId: string, userId: string, req?: Request) {
    const profile = await prisma.profile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundError('Profile not found');

    const updated = await prisma.$transaction(async (tx: typeof prisma) => {
      const p = await tx.profile.update({
        where: { userId },
        data: {
          status: 'ACTIVE',
          publishedAt: profile.publishedAt || new Date(),
        },
      });

      // Update search profile status
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'ACTIVE', publishedAt: new Date() },
      });

      // Update user account status if pending
      await tx.user.updateMany({
        where: { id: userId, accountStatus: 'pending_verification' },
        data: { accountStatus: 'active' },
      });

      return p;
    });

    await adminAuditService.log({
      adminId,
      action: 'profile_approve',
      targetType: 'profile',
      targetId: userId,
      details: { newStatus: 'ACTIVE' },
      req,
    });

    return updated;
  }

  async rejectProfile(adminId: string, userId: string, reason: string, req?: Request) {
    if (!reason || !reason.trim()) {
      throw new BadRequestError('A specific rejection reason is required');
    }

    const updated = await prisma.$transaction(async (tx: typeof prisma) => {
      const p = await tx.profile.update({
        where: { userId },
        data: { status: 'REJECTED' },
      });

      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'REJECTED' },
      });

      // Send notification to user explaining rejection
      await tx.notification.create({
        data: {
          userId,
          eventType: 'profile_rejected',
          title: 'Profile Needs Updates',
          body: `Your profile submission was not approved: ${reason.trim().substring(0, 150)}`,
          linkUrl: '/dashboard',
        },
      });

      return p;
    });

    await adminAuditService.log({
      adminId,
      action: 'profile_reject',
      targetType: 'profile',
      targetId: userId,
      reason,
      req,
    });

    return updated;
  }

  async requestCorrections(adminId: string, userId: string, feedback: string, req?: Request) {
    if (!feedback || !feedback.trim()) {
      throw new BadRequestError('Correction feedback is required');
    }

    const updated = await prisma.$transaction(async (tx: typeof prisma) => {
      const p = await tx.profile.update({
        where: { userId },
        data: { status: 'DRAFT' },
      });

      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'DRAFT' },
      });

      await tx.notification.create({
        data: {
          userId,
          eventType: 'profile_correction_requested',
          title: 'Corrections Requested for Profile',
          body: feedback.trim().substring(0, 180),
          linkUrl: '/dashboard',
        },
      });

      return p;
    });

    await adminAuditService.log({
      adminId,
      action: 'profile_request_corrections',
      targetType: 'profile',
      targetId: userId,
      reason: feedback,
      req,
    });

    return updated;
  }

  /**
   * Photo Review Queue (Step 3 / Step 7)
   */
  async getPendingPhotos(params: { page?: number; limit?: number }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where = { status: 'pending_scan' };
    const [total, photos] = await Promise.all([
      prisma.profilePhoto.count({ where }),
      prisma.profilePhoto.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'asc' },
        include: {
          user: {
            select: { id: true, matrimonyId: true, fullName: true, gender: true },
          },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), photos };
  }

  async reviewPhoto(adminId: string, photoId: string, action: 'approve' | 'reject', reason?: string, req?: Request) {
    const photo = await prisma.profilePhoto.findUnique({ where: { id: photoId } });
    if (!photo) throw new NotFoundError('Photo not found');

    const newStatus = action === 'approve' ? 'approved' : 'rejected';

    const updated = await prisma.$transaction(async (tx: typeof prisma) => {
      const p = await tx.profilePhoto.update({
        where: { id: photoId },
        data: {
          status: newStatus,
          scanNote: reason || (action === 'approve' ? 'Approved by Admin' : 'Rejected by Admin'),
        },
      });

      // If approved and isMain, update search profile
      if (action === 'approve' && photo.isMain) {
        await tx.searchProfile.updateMany({
          where: { userId: photo.userId },
          data: { hasApprovedPhoto: true, mainPhotoId: photo.id },
        });
      }

      return p;
    });

    await adminAuditService.log({
      adminId,
      action: `photo_${action}`,
      targetType: 'profile_photo',
      targetId: photoId,
      reason,
      details: { userId: photo.userId, newStatus },
      req,
    });

    return updated;
  }

  /**
   * Account Enforcement Actions (Hide, Suspend, Restore, Permanent Ban)
   */
  async hideProfile(adminId: string, userId: string, reason: string, req?: Request) {
    if (!reason) throw new BadRequestError('Reason is required');

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.profile.update({
        where: { userId },
        data: { status: 'PAUSED' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'PAUSED' },
      });
      await tx.moderationAction.create({
        data: {
          targetUserId: userId,
          adminId,
          actionType: 'hide_profile',
          reason,
        },
      });
    });

    await adminAuditService.log({
      adminId,
      action: 'account_hide_profile',
      targetType: 'user',
      targetId: userId,
      reason,
      req,
    });

    return { success: true, message: 'Profile hidden successfully' };
  }

  async suspendUser(adminId: string, userId: string, days: number, reason: string, req?: Request) {
    if (!days || days < 1) throw new BadRequestError('Duration in days is required (>= 1)');
    if (!reason) throw new BadRequestError('Reason is required');

    const expiresAt = new Date(Date.now() + days * 24 * 3600 * 1000);

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: 'suspended' },
      });
      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'SUSPENDED' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'SUSPENDED' },
      });
      // Revoke all sessions
      await tx.accountSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'admin_suspended' },
      });
      await tx.moderationAction.create({
        data: {
          targetUserId: userId,
          adminId,
          actionType: 'suspend_account',
          durationDays: days,
          expiresAt,
          reason,
        },
      });
    });

    await adminAuditService.log({
      adminId,
      action: 'account_suspend',
      targetType: 'user',
      targetId: userId,
      reason,
      details: { durationDays: days, expiresAt },
      req,
    });

    return { success: true, message: `Account suspended for ${days} days` };
  }

  async restoreUser(adminId: string, userId: string, reason: string, req?: Request) {
    if (!reason) throw new BadRequestError('Reason is required');

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: 'active' },
      });
      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'ACTIVE' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'ACTIVE' },
      });
      await tx.moderationAction.create({
        data: {
          targetUserId: userId,
          adminId,
          actionType: 'restore_account',
          reason,
        },
      });
    });

    await adminAuditService.log({
      adminId,
      action: 'account_restore',
      targetType: 'user',
      targetId: userId,
      reason,
      req,
    });

    return { success: true, message: 'Account restored successfully' };
  }

  /**
   * Permanent Ban (§10.3 requirement: Two reviewers required)
   */
  async banUser(adminId: string, userId: string, secondaryAdminId: string, reason: string, req?: Request) {
    if (!reason) throw new BadRequestError('Reason is required for permanent ban');
    if (!secondaryAdminId) {
      throw new BadRequestError('Permanent ban requires a secondary co-signing reviewer (§10.3)');
    }
    if (adminId === secondaryAdminId) {
      throw new BadRequestError('Primary reviewer and secondary reviewer must be two distinct administrators');
    }

    const secondaryAdmin = await prisma.adminUser.findUnique({
      where: { id: secondaryAdminId },
    });
    if (!secondaryAdmin || !secondaryAdmin.isActive) {
      throw new BadRequestError('Invalid or inactive secondary reviewer');
    }

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: 'banned' },
      });
      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'DELETED' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'DELETED' },
      });
      await tx.accountSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'banned' },
      });
      await tx.moderationAction.create({
        data: {
          targetUserId: userId,
          adminId,
          secondaryAdminId,
          actionType: 'ban_account',
          reason,
        },
      });
    });

    await adminAuditService.log({
      adminId,
      action: 'account_permanent_ban',
      targetType: 'user',
      targetId: userId,
      reason,
      details: { secondaryAdminId },
      req,
    });

    return { success: true, message: 'User permanently banned (co-signed by two reviewers)' };
  }

  /**
   * Search Users for Admin view
   */
  async searchUsers(params: {
    query?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (params.status) {
      where.accountStatus = params.status;
    }
    if (params.query) {
      const q = params.query.trim();
      where.OR = [
        { email: { contains: q, mode: 'insensitive' } },
        { matrimonyId: { contains: q, mode: 'insensitive' } },
        { fullName: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q } },
      ];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          matrimonyId: true,
          fullName: true,
          email: true,
          mobile: true,
          gender: true,
          dateOfBirth: true,
          accountStatus: true,
          verificationLevel: true,
          createdAt: true,
          profile: { select: { status: true, completenessPercent: true } },
          riskScore: { select: { score: true } },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), users };
  }
}

export const adminModerationService = new AdminModerationService();
