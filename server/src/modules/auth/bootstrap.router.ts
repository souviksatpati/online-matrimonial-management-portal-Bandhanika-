import { Router, Request, Response, NextFunction } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { prisma } from '../../services/prisma.js';
import { UnauthorizedError } from '../../utils/errors.js';
import { messageService } from '../messages/message.service.js';

export const bootstrapRouter = Router();

bootstrapRouter.get('/bootstrap', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user;
    if (!user) throw new UnauthorizedError();

    const [
      profile,
      personalDetail,
      address,
      educationCount,
      careerCount,
      photoCount,
      unreadNotifications,
      unreadMessages,
      shortlistCount,
      pendingReceivedInterests,
      activeConnections,
    ] = await Promise.all([
      prisma.profile.findUnique({
        where: { userId: user.id },
        select: { status: true, completenessPercent: true },
      }),
      prisma.personalDetail.findUnique({
        where: { userId: user.id },
        select: { maritalStatus: true, heightCm: true, religion: true, motherTongue: true },
      }),
      prisma.userAddress.findUnique({
        where: { userId: user.id },
        select: { state: true, city: true },
      }),
      prisma.educationDetail.count({ where: { userId: user.id } }),
      prisma.careerDetail.count({ where: { userId: user.id } }),
      prisma.profilePhoto.count({ where: { userId: user.id } }),
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
      messageService.getUnreadCount(user.id),
      prisma.shortlistedProfile.count({ where: { userId: user.id } }),
      prisma.interestRequest.count({ where: { recipientId: user.id, status: 'PENDING' } }),
      prisma.connection.count({
        where: { status: 'ACTIVE', OR: [{ userA: user.id }, { userB: user.id }] },
      }),
    ]);

    const profileStatus = profile?.status || 'DRAFT';
    const ready = Boolean(
      user.gender &&
        user.dateOfBirth &&
        personalDetail?.maritalStatus &&
        personalDetail?.heightCm &&
        personalDetail?.religion &&
        personalDetail?.motherTongue &&
        educationCount > 0 &&
        careerCount > 0 &&
        address?.state &&
        address?.city &&
        photoCount > 0
    );

    res.json({
      success: true,
      data: {
        member: {
          id: user.id,
          matrimonyId: user.matrimonyId,
          fullName: user.fullName,
          email: user.email,
          mobile: user.mobile,
          gender: user.gender,
          verificationLevel: user.verificationLevel,
          emailVerified: user.emailVerified,
          mobileVerified: user.mobileVerified,
          accountStatus: user.accountStatus,
          hasPassword: user.hasPassword,
          hasGoogle: Boolean(user.googleId),
        },
        profile: {
          status: profileStatus,
          completenessPercent: profile?.completenessPercent ?? 0,
          canPublishNow: ready && !['ACTIVE', 'PENDING_APPROVAL', 'APPROVED'].includes(profileStatus),
        },
        counts: {
          unreadNotifications,
          unreadMessages,
          shortlistCount,
          pendingReceivedInterests,
          activeConnections,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});
