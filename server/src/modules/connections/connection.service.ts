import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { AppError, ForbiddenError } from '../../utils/errors.js';
import { inAppNotificationService } from '../notifications/inAppNotification.service.js';
import { toSearchCard, enrichSearchCards, SearchCardDto } from '../search/search.service.js';

export const RequestContactShareSchema = z.object({
  fieldType: z.enum(['phone', 'email', 'whatsapp']),
  expiresInDays: z.number().int().min(1).max(365).optional(),
});

export const FirstMessageRuleSchema = z.object({
  firstMessageRule: z.enum(['either', 'initiator_only', 'recipient_only']),
});

export const SAFE_MEETING_TIPS = [
  'Always meet in a well-lit public place (like a café or family restaurant) for initial meetings.',
  'Inform a trusted family member or friend about the time, location, and person you are meeting.',
  'Never transfer money, share bank/OTP details, or pay visa/travel fees to anyone online.',
];

export class ConnectionService {
  async listConnections(userId: string) {
    const connections = await prisma.connection.findMany({
      where: {
        status: 'ACTIVE',
        OR: [{ userA: userId }, { userB: userId }],
      },
      include: {
        contactShareReqs: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    const otherIds = connections.map((c: { userA: string; userB: string }) =>
      c.userA === userId ? c.userB : c.userA
    );

    const [profiles, users, enrichedCards] = await Promise.all([
      prisma.searchProfile.findMany({ where: { userId: { in: otherIds } } }),
      prisma.user.findMany({
        where: { id: { in: otherIds } },
        select: { id: true, email: true, mobile: true, whatsappNumber: true },
      }),
      prisma.searchProfile
        .findMany({ where: { userId: { in: otherIds } } })
        .then((rows: Array<Parameters<typeof toSearchCard>[0]>) => enrichSearchCards(rows, userId)),
    ]);

    const profileMap = new Map(profiles.map((p: { userId: string }) => [p.userId, p]));
    const enrichedMap = new Map(enrichedCards.map((c: SearchCardDto) => [c.userId, c]));
    const userMap = new Map(
      users.map((u: { id: string; email: string; mobile: string; whatsappNumber: string | null }) => [u.id, u])
    );

    const now = new Date();

    return connections.map((conn: {
      id: string;
      userA: string;
      userB: string;
      status: string;
      firstMessageRule: string;
      createdAt: Date;
      contactShareReqs: Array<{
        id: string;
        requesterId: string;
        ownerId: string;
        fieldType: string;
        status: string;
        expiresAt: Date | null;
      }>;
    }) => {
      const otherId = conn.userA === userId ? conn.userB : conn.userA;
      const prof = profileMap.get(otherId);
      const otherUser = userMap.get(otherId) as { email: string; mobile: string; whatsappNumber: string | null } | undefined;

      // Only reveal phone, email, or whatsapp if explicit APPROVED & unexpired contact_share_request exists!
      const approvedPhone = conn.contactShareReqs.find(
        (r) =>
          r.requesterId === userId &&
          r.ownerId === otherId &&
          r.fieldType === 'phone' &&
          r.status === 'APPROVED' &&
          (!r.expiresAt || r.expiresAt > now)
      );
      const approvedEmail = conn.contactShareReqs.find(
        (r) =>
          r.requesterId === userId &&
          r.ownerId === otherId &&
          r.fieldType === 'email' &&
          r.status === 'APPROVED' &&
          (!r.expiresAt || r.expiresAt > now)
      );
      const approvedWhatsapp = conn.contactShareReqs.find(
        (r) =>
          r.requesterId === userId &&
          r.ownerId === otherId &&
          r.fieldType === 'whatsapp' &&
          r.status === 'APPROVED' &&
          (!r.expiresAt || r.expiresAt > now)
      );

      return {
        id: conn.id,
        status: conn.status,
        firstMessageRule: conn.firstMessageRule,
        createdAt: conn.createdAt.toISOString(),
        profile:
          enrichedMap.get(otherId) ??
          (prof ? toSearchCard(prof as Parameters<typeof toSearchCard>[0], userId, { isConnected: true }) : null),
        sharedContact: {
          phone: approvedPhone && otherUser ? otherUser.mobile : null,
          email: approvedEmail && otherUser ? otherUser.email : null,
          whatsapp: approvedWhatsapp && otherUser ? otherUser.whatsappNumber : null,
        },
        contactRequests: conn.contactShareReqs.map((r) => ({
          id: r.id,
          requesterId: r.requesterId,
          ownerId: r.ownerId,
          fieldType: r.fieldType,
          status: r.status,
          expiresAt: r.expiresAt?.toISOString() || null,
        })),
      };
    });
  }

  async endConnection(userId: string, connectionId: string) {
    const conn = await prisma.connection.findUnique({ where: { id: connectionId } });
    if (!conn || (conn.userA !== userId && conn.userB !== userId)) {
      throw new ForbiddenError('Connection not found.');
    }
    if (conn.status !== 'ACTIVE') {
      throw new AppError(`Connection is already ${conn.status}.`, 400);
    }

    const otherId = conn.userA === userId ? conn.userB : conn.userA;

    const updated = await prisma.$transaction(async (tx: typeof prisma) => {
      const c = await tx.connection.update({
        where: { id: connectionId },
        data: { status: 'ENDED', endedBy: userId, endedAt: new Date() },
      });
      await tx.connectionHistory.create({
        data: {
          connectionId,
          eventType: 'ended',
          actorId: userId,
          note: 'Connection ended by participant',
        },
      });
      return c;
    });

    await inAppNotificationService.notify(
      otherId,
      'connection_ended',
      'Connection Ended',
      'An active connection was ended by the other participant.',
      '/connections'
    );

    return updated;
  }

  async updateFirstMessageRule(userId: string, connectionId: string, rawBody: unknown) {
    const { firstMessageRule } = FirstMessageRuleSchema.parse(rawBody);
    const conn = await prisma.connection.findUnique({ where: { id: connectionId } });
    if (!conn || (conn.userA !== userId && conn.userB !== userId)) {
      throw new ForbiddenError('Connection not found.');
    }
    return prisma.connection.update({
      where: { id: connectionId },
      data: { firstMessageRule },
    });
  }

  // ─── Contact Sharing Flow (PRD §8.10) ────────────────────────────────────────

  async requestContactShare(requesterId: string, connectionId: string, rawBody: unknown) {
    const { fieldType, expiresInDays } = RequestContactShareSchema.parse(rawBody);

    const conn = await prisma.connection.findUnique({ where: { id: connectionId } });
    if (!conn || (conn.userA !== requesterId && conn.userB !== requesterId)) {
      throw new ForbiddenError('Connection not found.');
    }
    if (conn.status !== 'ACTIVE') {
      throw new AppError('Contact sharing is only available on active connections.', 400);
    }

    const ownerId = conn.userA === requesterId ? conn.userB : conn.userA;
    const expiresAt = expiresInDays
      ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
      : null;

    const reqRecord = await prisma.contactShareRequest.upsert({
      where: {
        connectionId_requesterId_fieldType: { connectionId, requesterId, fieldType },
      },
      create: {
        connectionId,
        requesterId,
        ownerId,
        fieldType,
        status: 'PENDING',
        expiresAt,
      },
      update: {
        status: 'PENDING',
        expiresAt,
        decidedAt: null,
        revokedAt: null,
      },
    });

    await prisma.contactShareLog.create({
      data: {
        connectionId,
        actorId: requesterId,
        ownerId,
        fieldType,
        eventType: 'request',
      },
    });

    const requesterUser = await prisma.user.findUnique({
      where: { id: requesterId },
      select: { matrimonyId: true },
    });

    await inAppNotificationService.notify(
      ownerId,
      'contact_share_request',
      'Contact Share Request',
      `${requesterUser?.matrimonyId || 'A connection'} requested access to your ${fieldType}.`,
      '/connections'
    );

    return {
      request: reqRecord,
      safeMeetingTips: SAFE_MEETING_TIPS,
    };
  }

  async decideContactShare(
    ownerId: string,
    requestId: string,
    decision: 'approve' | 'decline' | 'revoke'
  ) {
    const existing = await prisma.contactShareRequest.findUnique({ where: { id: requestId } });
    if (!existing || existing.ownerId !== ownerId) {
      throw new ForbiddenError('Contact share request not found or not owned by you.');
    }

    const nextStatus =
      decision === 'approve' ? 'APPROVED' : decision === 'decline' ? 'DECLINED' : 'REVOKED';

    const updated = await prisma.contactShareRequest.update({
      where: { id: requestId },
      data: {
        status: nextStatus,
        ...(decision !== 'revoke' ? { decidedAt: new Date() } : { revokedAt: new Date() }),
      },
    });

    await prisma.contactShareLog.create({
      data: {
        connectionId: existing.connectionId,
        actorId: ownerId,
        ownerId,
        fieldType: existing.fieldType,
        eventType: decision,
      },
    });

    return updated;
  }
}

export const connectionService = new ConnectionService();
