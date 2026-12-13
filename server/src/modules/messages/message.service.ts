import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { AppError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { inAppNotificationService } from '../notifications/inAppNotification.service.js';
import { signPhotoUrl } from '../photos/signedUrl.js';

export const SendMessageSchema = z.object({
  body: z.string().trim().min(1, 'Message cannot be empty').max(2000, 'Message must be 2000 characters or fewer'),
});

// Optional Socket.IO emitter hook (set by server.ts when running long-lived HTTP server)
let realtimeEmitter: ((userId: string, event: string, payload: unknown) => void) | null = null;
export function setRealtimeEmitter(fn: (userId: string, event: string, payload: unknown) => void) {
  realtimeEmitter = fn;
}

export class MessageService {
  private async getAuthorizedConnection(userId: string, connectionId: string) {
    const conn = await prisma.connection.findUnique({ where: { id: connectionId } });
    if (!conn || (conn.userA !== userId && conn.userB !== userId)) {
      throw new ForbiddenError('You do not have access to this conversation.');
    }
    if (conn.status !== 'ACTIVE') {
      throw new AppError('Chat is only available for active connections.', 400);
    }

    const otherId = conn.userA === userId ? conn.userB : conn.userA;
    const block = await prisma.blockedUser.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: otherId },
          { blockerId: otherId, blockedId: userId },
        ],
      },
      select: { id: true },
    });
    if (block) {
      throw new ForbiddenError('Messaging is unavailable because one user has blocked the other.');
    }

    return { conn, otherId };
  }

  private async ensureConversation(connectionId: string, userA: string, userB: string) {
    let conv = await prisma.conversation.findUnique({ where: { connectionId } });
    if (!conv) {
      conv = await prisma.conversation.create({
        data: {
          connectionId,
          status: 'ACTIVE',
          members: {
            create: [{ userId: userA }, { userId: userB }],
          },
        },
      });
    }
    return conv;
  }

  async listConversations(userId: string) {
    const connections = await prisma.connection.findMany({
      where: {
        status: 'ACTIVE',
        OR: [{ userA: userId }, { userB: userId }],
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (connections.length === 0) {
      return [];
    }

    const otherIds = connections.map((c: { userA: string; userB: string }) =>
      c.userA === userId ? c.userB : c.userA
    );
    const connIds = connections.map((c: { id: string }) => c.id);

    const [profiles, users, conversations] = await Promise.all([
      prisma.searchProfile.findMany({
        where: { userId: { in: otherIds } },
        select: { userId: true, fullName: true, matrimonyId: true, mainPhotoId: true, age: true, city: true },
      }),
      prisma.user.findMany({
        where: { id: { in: otherIds } },
        select: {
          id: true,
          fullName: true,
          matrimonyId: true,
          lastLoginAt: true,
          privacySetting: { select: { showLastSeen: true } },
        },
      }),
      prisma.conversation.findMany({
        where: { connectionId: { in: connIds } },
        include: {
          members: { where: { userId }, select: { lastReadSeq: true } },
          messages: {
            where: { deletedAt: null },
            orderBy: { seqNo: 'desc' },
            take: 1,
            select: { id: true, body: true, senderId: true, seqNo: true, createdAt: true },
          },
        },
      }),
    ]);

    const photoIds = profiles
      .map((p: { mainPhotoId: string | null }) => p.mainPhotoId)
      .filter((id: string | null): id is string => Boolean(id));
    const photos =
      photoIds.length > 0
        ? await prisma.profilePhoto.findMany({
            where: { id: { in: photoIds } },
            select: { id: true, blurDataUrl: true },
          })
        : [];
    const blurMap = new Map<string, string | null>(
      photos.map((p: { id: string; blurDataUrl: string | null }) => [p.id, p.blurDataUrl])
    );
    const profMap = new Map<
      string,
      { userId: string; fullName: string; matrimonyId: string; mainPhotoId: string | null; age: number; city: string | null }
    >(profiles.map((p: { userId: string; fullName: string; matrimonyId: string; mainPhotoId: string | null; age: number; city: string | null }) => [p.userId, p]));
    const userMap = new Map<
      string,
      { id: string; fullName: string; matrimonyId: string; lastLoginAt: Date | null; privacySetting: { showLastSeen: boolean } | null }
    >(users.map((u: { id: string; fullName: string; matrimonyId: string; lastLoginAt: Date | null; privacySetting: { showLastSeen: boolean } | null }) => [u.id, u]));
    const convMap = new Map<
      string,
      {
        id: string;
        members: Array<{ lastReadSeq: number | null }>;
        messages: Array<{ id: string; body: string | null; senderId: string; seqNo: number; createdAt: Date }>;
      }
    >(conversations.map((cv: { connectionId: string; id: string; members: Array<{ lastReadSeq: number | null }>; messages: Array<{ id: string; body: string | null; senderId: string; seqNo: number; createdAt: Date }> }) => [cv.connectionId, cv]));

    const unreadCounts = await Promise.all(
      connections.map(async (c: { id: string }) => {
        const cv = convMap.get(c.id);
        if (!cv) return 0;
        const lastReadSeq = cv.members[0]?.lastReadSeq ?? 0;
        return prisma.message.count({
          where: {
            conversationId: cv.id,
            senderId: { not: userId },
            seqNo: { gt: lastReadSeq },
            deletedAt: null,
          },
        });
      })
    );

    const items = connections.map((c: { id: string; userA: string; userB: string; createdAt: Date }, idx: number) => {
      const otherId = c.userA === userId ? c.userB : c.userA;
      const prof = profMap.get(otherId);
      const usr = userMap.get(otherId);
      const cv = convMap.get(c.id);
      const lastMsg = cv?.messages[0] ?? null;
      const showLastActive = usr?.privacySetting?.showLastSeen !== false;

      return {
        connectionId: c.id,
        conversationId: cv?.id ?? null,
        otherUser: {
          userId: otherId,
          fullName: prof?.fullName || usr?.fullName || 'Connection',
          matrimonyId: prof?.matrimonyId || usr?.matrimonyId || '',
          age: prof?.age ?? null,
          city: prof?.city ?? null,
          mainPhotoUrl: prof?.mainPhotoId ? signPhotoUrl(prof.mainPhotoId, userId, 'card') : null,
          mainPhotoBlurUrl: prof?.mainPhotoId ? (blurMap.get(prof.mainPhotoId) ?? null) : null,
          lastActiveAt: showLastActive && usr?.lastLoginAt ? usr.lastLoginAt.toISOString() : null,
        },
        lastMessage: lastMsg
          ? {
              id: lastMsg.id,
              body: lastMsg.body || '',
              senderId: lastMsg.senderId,
              createdAt: lastMsg.createdAt.toISOString(),
            }
          : null,
        unreadCount: unreadCounts[idx] || 0,
        sortTime: (lastMsg?.createdAt ?? c.createdAt).getTime(),
      };
    });

    items.sort((a: { sortTime: number }, b: { sortTime: number }) => b.sortTime - a.sortTime);
    return items.map(({ sortTime: _st, ...rest }: { sortTime: number; [key: string]: unknown }) => rest);
  }

  async getMessages(userId: string, connectionId: string, afterSeq?: number, beforeSeq?: number) {
    const { conn } = await this.getAuthorizedConnection(userId, connectionId);
    const conv = await this.ensureConversation(connectionId, conn.userA, conn.userB);

    const limit = 50;
    const isBefore = beforeSeq !== undefined && !Number.isNaN(beforeSeq);
    const isAfter = afterSeq !== undefined && !Number.isNaN(afterSeq);

    const rawMessages = await prisma.message.findMany({
      where: {
        conversationId: conv.id,
        deletedAt: null,
        ...(isAfter ? { seqNo: { gt: afterSeq } } : {}),
        ...(isBefore ? { seqNo: { lt: beforeSeq } } : {}),
      },
      orderBy: { seqNo: isAfter ? 'asc' : 'desc' },
      take: limit + 1,
      include: {
        readReceipts: { select: { userId: true, readAt: true } },
      },
    });

    const hasMore = rawMessages.length > limit;
    const sliced = hasMore ? rawMessages.slice(0, limit) : rawMessages;
    const messages = isAfter ? sliced : [...sliced].reverse();

    return {
      conversationId: conv.id,
      hasMore,
      messages: messages.map((m: {
        id: string;
        senderId: string;
        seqNo: number;
        messageType: string;
        body: string | null;
        status: string;
        createdAt: Date;
        readReceipts: Array<{ userId: string; readAt: Date }>;
      }) => ({
        id: m.id,
        senderId: m.senderId,
        seqNo: m.seqNo,
        messageType: m.messageType,
        body: m.body || '',
        status: m.status,
        readByOther: m.readReceipts.some((r) => r.userId !== m.senderId),
        createdAt: m.createdAt.toISOString(),
      })),
    };
  }

  async sendMessage(userId: string, connectionId: string, rawBody: unknown) {
    const { body } = SendMessageSchema.parse(rawBody);
    const { conn, otherId } = await this.getAuthorizedConnection(userId, connectionId);
    const conv = await this.ensureConversation(connectionId, conn.userA, conn.userB);

    const created = await prisma.$transaction(async (tx: typeof prisma) => {
      const last = await tx.message.findFirst({
        where: { conversationId: conv.id },
        orderBy: { seqNo: 'desc' },
        select: { seqNo: true },
      });
      const nextSeq = (last?.seqNo ?? 0) + 1;

      const msg = await tx.message.create({
        data: {
          conversationId: conv.id,
          senderId: userId,
          seqNo: nextSeq,
          messageType: 'TEXT',
          body,
          status: 'SENT',
        },
      });

      await tx.conversation.update({
        where: { id: conv.id },
        data: { updatedAt: new Date() },
      });

      return msg;
    });

    void prisma.user
      .findUnique({ where: { id: userId }, select: { fullName: true } })
      .then((sender: { fullName: string } | null) =>
        inAppNotificationService.notify(
          otherId,
          'new_message',
          'New message received',
          `${sender?.fullName || 'Your connection'} sent you a new message.`,
          `/messages?connectionId=${connectionId}`
        )
      )
      .catch(() => {});

    const dto = {
      id: created.id,
      senderId: created.senderId,
      seqNo: created.seqNo,
      messageType: created.messageType,
      body: created.body || '',
      status: created.status,
      readByOther: false,
      createdAt: created.createdAt.toISOString(),
    };

    if (realtimeEmitter) {
      realtimeEmitter(otherId, 'message:new', { connectionId, message: dto });
    }

    return dto;
  }

  async markAsRead(userId: string, connectionId: string) {
    const { conn } = await this.getAuthorizedConnection(userId, connectionId);
    const conv = await prisma.conversation.findUnique({ where: { connectionId: conn.id } });
    if (!conv) throw new NotFoundError('Conversation not found.');

    const unread = await prisma.message.findMany({
      where: {
        conversationId: conv.id,
        senderId: { not: userId },
        status: { not: 'READ' },
      },
      select: { id: true, seqNo: true },
    });

    if (unread.length > 0) {
      const maxSeq = Math.max(...unread.map((u: { seqNo: number }) => u.seqNo));
      await prisma.$transaction(async (tx: typeof prisma) => {
        for (const u of unread) {
          await tx.messageReadReceipt.upsert({
            where: { messageId_userId: { messageId: u.id, userId } },
            create: { messageId: u.id, userId },
            update: { readAt: new Date() },
          });
        }
        await tx.message.updateMany({
          where: { id: { in: unread.map((u: { id: string }) => u.id) } },
          data: { status: 'READ' },
        });
        await tx.conversationMember.updateMany({
          where: { conversationId: conv.id, userId },
          data: { lastReadAt: new Date(), lastReadSeq: maxSeq },
        });
      });
    }

    return { markedRead: unread.length };
  }

  async getUnreadCount(userId: string): Promise<number> {
    const memberships = await prisma.conversationMember.findMany({
      where: { userId, conversation: { status: 'ACTIVE' } },
      select: { conversationId: true, lastReadSeq: true },
    });
    if (memberships.length === 0) return 0;

    let total = 0;
    for (const m of memberships) {
      const count = await prisma.message.count({
        where: {
          conversationId: m.conversationId,
          senderId: { not: userId },
          seqNo: { gt: m.lastReadSeq ?? 0 },
          deletedAt: null,
        },
      });
      total += count;
    }
    return total;
  }
}

export const messageService = new MessageService();
