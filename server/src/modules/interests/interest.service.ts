import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { validateContent } from '../profile/contentModeration.js';
import { getExcludedUserIds } from '../search/visibilityHelper.js';
import { inAppNotificationService } from '../notifications/inAppNotification.service.js';
import { toSearchCard } from '../search/search.service.js';

export const SendInterestSchema = z.object({
  recipientId: z.string().min(1, 'Recipient is required'),
  note: z
    .string()
    .max(200, 'Optional note must be 200 characters or fewer')
    .optional()
    .superRefine((val, ctx) => {
      if (!val) return;
      const res = validateContent(val);
      if (!res.isValid) {
        res.issues.forEach((msg) =>
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg })
        );
      }
    }),
});

export const DeclineInterestSchema = z.object({
  quiet: z.boolean().optional().default(false),
});

export function canonicalPair(a: string, b: string): { userA: string; userB: string; pairKey: string } {
  return a < b ? { userA: a, userB: b, pairKey: `${a}:${b}` } : { userA: b, userB: a, pairKey: `${b}:${a}` };
}

function getAgeYears(dob: Date): number {
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) age--;
  return age;
}

export class InterestService {
  async getLimits(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { verificationLevel: true },
    });
    const entitlement = await prisma.entitlement.findUnique({ where: { userId } });

    const defaultDaily =
      (user?.verificationLevel ?? 0) >= 1
        ? config.FREE_DAILY_INTEREST_VERIFIED
        : config.FREE_DAILY_INTEREST_UNVERIFIED;

    const dailyLimit = entitlement?.dailyInterestLimit ?? defaultDaily;
    const pendingLimit = entitlement?.pendingInterestLimit ?? config.FREE_MAX_PENDING_INTERESTS;

    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const [dailyUsed, pendingUsed] = await Promise.all([
      prisma.interestRequest.count({
        where: { senderId: userId, createdAt: { gte: startOfDay } },
      }),
      prisma.interestRequest.count({
        where: { senderId: userId, status: 'PENDING' },
      }),
    ]);

    return {
      planCode: entitlement?.planCode || 'FREE',
      dailyUsed,
      dailyLimit,
      pendingUsed,
      pendingLimit,
    };
  }

  async sendInterest(senderId: string, rawBody: unknown) {
    const { recipientId, note } = SendInterestSchema.parse(rawBody);

    if (senderId === recipientId) {
      throw new AppError('You cannot express interest in your own profile.', 400);
    }

    // 1. Check blocks, hidden-from rules & demo isolation
    const excluded = await getExcludedUserIds(senderId);
    if (excluded.has(recipientId)) {
      throw new ForbiddenError('You cannot send an interest to this profile.');
    }

    const [senderUser, recipientUser] = await Promise.all([
      prisma.user.findUnique({ where: { id: senderId }, select: { isDemo: true } }),
      prisma.user.findUnique({ where: { id: recipientId }, select: { isDemo: true } }),
    ]);
    if (senderUser && recipientUser && senderUser.isDemo !== recipientUser.isDemo) {
      throw new ForbiddenError('Demo accounts can only interact with other demo accounts.');
    }

    // 2. Validate both accounts and profiles are ACTIVE
    const [sender, recipient] = await Promise.all([
      prisma.user.findUnique({
        where: { id: senderId },
        include: { profile: { select: { status: true } } },
      }),
      prisma.user.findUnique({
        where: { id: recipientId },
        include: { profile: { select: { status: true } } },
      }),
    ]);

    if (!sender || !sender.profile || sender.profile.status !== 'ACTIVE') {
      throw new AppError('Please publish an active profile before sending interests.', 400);
    }
    if (!recipient || !recipient.profile || recipient.profile.status !== 'ACTIVE') {
      throw new NotFoundError('Target profile is not active or available.');
    }

    // 2b. Check recipient's privacy preferences (pauseInterests, whoCanSendInterests - PRD §12.8)
    const recipientPrivacy = prisma.privacySetting?.findUnique
      ? await prisma.privacySetting.findUnique({
          where: { userId: recipientId },
        })
      : null;
    if (recipientPrivacy?.pauseInterests) {
      throw new ForbiddenError('This member has paused receiving new interest requests.');
    }
    if (recipientPrivacy?.whoCanSendInterests === 'verified_only' && (sender.verificationLevel ?? 0) < 1) {
      throw new ForbiddenError('This member only accepts interest requests from verified profiles.');
    }

    // 3. Enforce configurable minimum marriage-age policy (PRD §2.4 Option B)
    if (config.MARRIAGE_AGE_MALE_RESTRICTION) {
      if (sender.gender === 'male' && getAgeYears(sender.dateOfBirth) < 21) {
        throw new ForbiddenError(
          'Under our legal marriage-age policy, male applicants under 21 cannot send or receive interest requests.'
        );
      }
      if (recipient.gender === 'male' && getAgeYears(recipient.dateOfBirth) < 21) {
        throw new ForbiddenError(
          'This applicant is not yet eligible to receive interest requests under our marriage-age policy.'
        );
      }
    }

    const { userA, userB, pairKey } = canonicalPair(senderId, recipientId);

    // 4. Check existing active connection
    const existingConn = await prisma.connection.findUnique({
      where: { userA_userB: { userA, userB } },
    });
    if (existingConn && existingConn.status === 'ACTIVE') {
      throw new ConflictError('You are already connected with this applicant.');
    }
    if (existingConn && existingConn.status === 'BLOCKED') {
      throw new ForbiddenError('Communication with this profile is blocked.');
    }

    // 5. Check cooldown from prior declined / expired / withdrawn request
    const recentClosed = await prisma.interestRequest.findFirst({
      where: {
        senderId,
        recipientId,
        status: { in: ['DECLINED', 'EXPIRED', 'WITHDRAWN'] },
        cooldownUntil: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (recentClosed?.cooldownUntil) {
      throw new AppError(
        `Please wait until ${recentClosed.cooldownUntil.toISOString().split('T')[0]} before sending another interest to this profile.`,
        429,
        'COOLDOWN_ACTIVE'
      );
    }

    // 6. Enforce sender daily & pending limits + recipient daily inbound cap
    const limits = await this.getLimits(senderId);
    if (limits.dailyUsed >= limits.dailyLimit) {
      throw new AppError(
        `Daily interest limit reached (${limits.dailyLimit}/day).`,
        429,
        'DAILY_LIMIT_REACHED'
      );
    }
    if (limits.pendingUsed >= limits.pendingLimit) {
      throw new AppError(
        `Maximum pending interest requests reached (${limits.pendingLimit}).`,
        429,
        'PENDING_LIMIT_REACHED'
      );
    }

    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const inboundToday = await prisma.interestRequest.count({
      where: { recipientId, createdAt: { gte: startOfDay } },
    });
    if (inboundToday >= config.DAILY_INBOUND_INTEREST_CAP) {
      throw new AppError(
        'This profile has reached its daily inbound interest cap. Please try again tomorrow.',
        429,
        'INBOUND_CAP_REACHED'
      );
    }

    // 7. Transaction: handle simultaneous mutual request -> single connection OR create PENDING
    const expiresAt = new Date(Date.now() + config.INTEREST_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    const outcome = await prisma.$transaction(async (tx: typeof prisma) => {
      const existingPending = await tx.interestRequest.findFirst({
        where: { pairKey, status: 'PENDING' },
      });

      if (existingPending) {
        if (existingPending.senderId === senderId) {
          throw new ConflictError('You already have a pending interest request with this applicant.');
        }

        // Simultaneous mutual interest: recipient already sent pending interest to senderId!
        const accepted = await tx.interestRequest.update({
          where: { id: existingPending.id },
          data: { status: 'ACCEPTED', respondedAt: new Date() },
        });

        const conn = await tx.connection.upsert({
          where: { userA_userB: { userA, userB } },
          create: {
            userA,
            userB,
            interestId: accepted.id,
            status: 'ACTIVE',
          },
          update: {
            status: 'ACTIVE',
            interestId: accepted.id,
            endedAt: null,
            endedBy: null,
          },
        });

        await tx.connectionHistory.create({
          data: {
            connectionId: conn.id,
            eventType: 'created',
            actorId: senderId,
            note: 'Simultaneous mutual interest accepted into one connection',
          },
        });

        return { type: 'connected' as const, interest: accepted, connection: conn };
      }

      const created = await tx.interestRequest.create({
        data: {
          senderId,
          recipientId,
          pairKey,
          status: 'PENDING',
          note: note?.trim() || null,
          expiresAt,
        },
      });

      return { type: 'pending' as const, interest: created, connection: null };
    });

    if (outcome.type === 'connected') {
      await Promise.all([
        inAppNotificationService.notify(
          recipientId,
          'interest_accepted',
          'New Connection Created',
          `${sender.matrimonyId} also expressed interest. You are now connected!`,
          '/connections'
        ),
        inAppNotificationService.notify(
          senderId,
          'interest_accepted',
          'New Connection Created',
          `You and ${recipient.matrimonyId} are now connected!`,
          '/connections'
        ),
      ]);
    } else {
      await inAppNotificationService.notify(
        recipientId,
        'interest_received',
        'New Interest Request',
        `Applicant ${sender.matrimonyId} sent you an interest request.`,
        '/interests'
      );
    }

    return outcome;
  }

  async acceptInterest(
    recipientId: string,
    interestId: string,
    actor?: { actorUserId: string; actorLabel: string }
  ) {
    const existing = await prisma.interestRequest.findUnique({ where: { id: interestId } });
    if (!existing || existing.recipientId !== recipientId) {
      throw new ForbiddenError('Interest request not found or not addressed to you.');
    }
    if (existing.status !== 'PENDING') {
      throw new AppError(`Cannot accept an interest that is ${existing.status}.`, 400);
    }

    const { userA, userB } = canonicalPair(existing.senderId, existing.recipientId);

    const result = await prisma.$transaction(async (tx: typeof prisma) => {
      const updated = await tx.interestRequest.update({
        where: { id: interestId },
        data: {
          status: 'ACCEPTED',
          respondedAt: new Date(),
          ...(actor && {
            responseActorUserId: actor.actorUserId,
            responseActorLabel: actor.actorLabel,
          }),
        },
      });

      const conn = await tx.connection.upsert({
        where: { userA_userB: { userA, userB } },
        create: {
          userA,
          userB,
          interestId: updated.id,
          status: 'ACTIVE',
        },
        update: {
          status: 'ACTIVE',
          interestId: updated.id,
          endedAt: null,
          endedBy: null,
        },
      });

      await tx.connectionHistory.create({
        data: {
          connectionId: conn.id,
          eventType: 'created',
          actorId: actor?.actorUserId || recipientId,
          note: actor?.actorLabel
            ? `${actor.actorLabel} accepted interest (phone and email remain private)`
            : 'Interest accepted (phone & email remain private)',
        },
      });

      return { interest: updated, connection: conn };
    });

    const [sender, recipient] = await Promise.all([
      prisma.user.findUnique({ where: { id: existing.senderId }, select: { matrimonyId: true } }),
      prisma.user.findUnique({ where: { id: existing.recipientId }, select: { matrimonyId: true } }),
    ]);

    await Promise.all([
      inAppNotificationService.notify(
        existing.senderId,
        'interest_accepted',
        'Interest Accepted',
        actor?.actorLabel
          ? `${actor.actorLabel} accepted your interest request.`
          : `${recipient?.matrimonyId || 'An applicant'} accepted your interest request.`,
        '/connections'
      ),
      inAppNotificationService.notify(
        existing.recipientId,
        'interest_accepted',
        'Connection Active',
        actor?.actorLabel
          ? `You are now connected with ${sender?.matrimonyId || 'an applicant'}. ${actor.actorLabel}.`
          : `You are now connected with ${sender?.matrimonyId || 'an applicant'}.`,
        '/connections'
      ),
    ]);

    return result;
  }

  async declineInterest(
    recipientId: string,
    interestId: string,
    rawBody: unknown,
    actor?: { actorUserId: string; actorLabel: string }
  ) {
    const { quiet } = DeclineInterestSchema.parse(rawBody || {});
    const existing = await prisma.interestRequest.findUnique({ where: { id: interestId } });
    if (!existing || existing.recipientId !== recipientId) {
      throw new ForbiddenError('Interest request not found or not addressed to you.');
    }
    if (existing.status !== 'PENDING') {
      throw new AppError(`Cannot decline an interest that is ${existing.status}.`, 400);
    }

    const cooldownUntil = new Date(
      Date.now() + config.INTEREST_DECLINE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000
    );

    const updated = await prisma.interestRequest.update({
      where: { id: interestId },
      data: {
        status: 'DECLINED',
        quietDecline: quiet,
        respondedAt: new Date(),
        cooldownUntil,
        ...(actor && {
          responseActorUserId: actor.actorUserId,
          responseActorLabel: actor.actorLabel,
        }),
      },
    });

    if (!quiet) {
      await inAppNotificationService.notify(
        existing.senderId,
        'interest_declined',
        'Interest Request Update',
        actor?.actorLabel
          ? `${actor.actorLabel} declined your interest request.`
          : 'One of your sent interest requests was not accepted.',
        '/interests'
      );
    }

    return updated;
  }

  async withdrawInterest(senderId: string, interestId: string) {
    const existing = await prisma.interestRequest.findUnique({ where: { id: interestId } });
    if (!existing || existing.senderId !== senderId) {
      throw new ForbiddenError('Interest request not found or not owned by you.');
    }
    if (existing.status !== 'PENDING') {
      throw new AppError(`Cannot withdraw an interest that is ${existing.status}.`, 400);
    }

    const cooldownUntil = new Date(
      Date.now() + config.INTEREST_WITHDRAW_COOLDOWN_DAYS * 24 * 60 * 60 * 1000
    );

    return prisma.interestRequest.update({
      where: { id: interestId },
      data: {
        status: 'WITHDRAWN',
        respondedAt: new Date(),
        cooldownUntil,
      },
    });
  }

  async listInterests(userId: string, direction: 'sent' | 'received', statusFilter?: string) {
    const where: Record<string, unknown> =
      direction === 'sent' ? { senderId: userId } : { recipientId: userId };

    if (statusFilter && statusFilter !== 'ALL') {
      where.status = statusFilter;
    }

    const rows = await prisma.interestRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const otherIds = rows.map((r: { senderId: string; recipientId: string }) =>
      direction === 'sent' ? r.recipientId : r.senderId
    );
    const profiles = await prisma.searchProfile.findMany({
      where: { userId: { in: otherIds } },
    });
    const map = new Map(profiles.map((p: { userId: string }) => [p.userId, p]));

    return rows.map((r: {
      id: string;
      senderId: string;
      recipientId: string;
      status: string;
      quietDecline: boolean;
      note: string | null;
      expiresAt: Date;
      createdAt: Date;
    }) => {
      const otherId = direction === 'sent' ? r.recipientId : r.senderId;
      const prof = map.get(otherId);
      // Quiet decline shows as PENDING/EXPIRED neutrally to sender
      const visibleStatus =
        direction === 'sent' && r.status === 'DECLINED' && r.quietDecline ? 'EXPIRED' : r.status;

      return {
        id: r.id,
        status: visibleStatus,
        note: r.note,
        expiresAt: r.expiresAt.toISOString(),
        createdAt: r.createdAt.toISOString(),
        profile: prof ? toSearchCard(prof as Parameters<typeof toSearchCard>[0], userId) : null,
      };
    });
  }
}

export const interestService = new InterestService();
