import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { AppError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { validateContent } from '../profile/contentModeration.js';
import { toSearchCard } from '../search/search.service.js';
import { inAppNotificationService } from '../notifications/inAppNotification.service.js';

export const SendMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty.')
    .max(2000, 'Message must be 2000 characters or fewer.')
    .superRefine((val, ctx) => {
      const res = validateContent(val);
      if (!res.isValid) {
        res.issues.forEach((msg) => ctx.addIssue({ code: z.ZodIssueCode.custom, message: msg }));
      }
    }),
});

export class ChatService {
  private async verifyActiveConnection(userId: string, connectionId: string) {
    const conn = await prisma.connection.findUnique({ where: { id: connectionId } });
    if (!conn) throw new NotFoundError('Connection not found.');
    if (conn.userA !== userId && conn.userB !== userId) {
      throw new ForbiddenError('You do not have access to this conversation.');
    }
    if (conn.status !== 'ACTIVE') {
      throw new ForbiddenError('This connection is no longer active.');
    }

    const otherId = conn.userA === userId ? conn.userB : conn.userA;
    const blocked = await prisma.blockedUser.findFirst({
      where: {
        OR: [
          { blockerId: userId, blockedId: otherId },
          { blockerId: otherId, blockedId: userId },
        ],
      },
      select: { id: true },
    });
    if (blocked) {
      throw new ForbiddenError('Chat is unavailable because one user has blocked the other.');
    }

    return { conn, otherId };
  }

  private async ensureConversation(connectionId: string, userA: string, userB: string) {
    const existing = await prisma.conversation.findUnique({
      where: { connectionId },
      include: { members: true },
    });
    if (existing) return existing;

    return prisma.$transaction(async (tx: typeof prisma) => {
      const conv = await tx.conversation.create({
        data: {
          connectionId,
          status: 'ACTIVE',
          members: {
            create: [{ userId: userA }, { userId: userB }],
          },
        },
        include: { members: true },
      });
      return conv;
    });
  }

  async listConversations(userId: string) {
    const connections = await prisma.connection.findMany({
      where: {
        status: 'ACTIVE',
        OR: [{ userA: userId }, { userB: userId }],
      },
      orderBy: { updatedAt: 'desc' },
    });

    if (connections.length === 0) return [];

    const otherIds = connections.map((c: { userA: string; userB: string }) =>
      c.userA === userId ? c.userB : c.userA
    );
    const connIds = connections.map((c: { id: string }) => c.id);

    const [profiles, conversations] = await Promise.all([
      prisma.searchProfile.findMany({ where: { userId: { in: otherIds } } }),
      prisma.conversation.findMany({
        where: { connectionId: { in: connIds } },
        include: {
          members: { where: { userId } },
          messages: { orderBy: { seqNo: 'desc' }, take: 1 },
        },
      }),
    ]);

    const profileMap = new Map(profiles.map((p: { userId: string }) => [p.userId, p]));
    const convByConn = new Map(conversations.map((c: { connectionId: string }) => [c.connectionId, c]));

    const result = [];
    for (const conn of connections) {
      const otherId = conn.userA === userId ? conn.userB : conn.userA;
      const prof = profileMap.get(otherId);
      const conv = convByConn.get(conn.id) as
        | {
            id: string;
            members: Array<{ lastReadSeq: number | null }>;
            messages: Array<{ seqNo: number; body: string | null; senderId: string; createdAt: Date }>;
          }
        | undefined;

      const lastMsg = conv?.messages?.[0] || null;
      const lastReadSeq = conv?.members?.[0]?.lastReadSeq ?? 0;

      let unreadCount = 0;
      if (conv && lastMsg && lastMsg.seqNo > lastReadSeq) {
        unreadCount = await prisma.message.count({
          where: {
            conversationId: conv.id,
            senderId: { not: userId },
            seqNo: { gt: lastReadSeq },
          },
        });
      }

      result.push({
        connectionId: conn.id,
        conversationId: conv?.id || null,
        profile: prof
          ? toSearchCard({ ...(prof as Parameters<typeof toSearchCard>[0]), isConnected: true }, userId)
          : null,
        lastMessage: lastMsg
          ? {
              body: lastMsg.body,
              senderId: lastMsg.senderId,
              createdAt: lastMsg.createdAt.toISOString(),
            }
          : null,
        unreadCount,
      });
    }

    return result;
  }

  async getMessages(userId: string, connectionId: string) {
    const { conn, otherId } = await this.verifyActiveConnection(userId, connectionId);
    const conv = await this.ensureConversation(connectionId, conn.userA, conn.userB);

    const messages = await prisma.message.findMany({
      where: { conversationId: conv.id, deletedAt: null },
      orderBy: { seqNo: 'asc' },
      take: 200,
    });

    // Mark incoming messages as read
    const maxSeq = messages.length > 0 ? messages[messages.length - 1]!.seqNo : 0;
    const unreadIncoming = messages.filter(
      (m: { senderId: string; status: string }) => m.senderId !== userId && m.status !== 'READ'
    );

    if (unreadIncoming.length > 0) {
      await prisma.$transaction(async (tx: typeof prisma) => {
        await tx.message.updateMany({
          where: {
            conversationId: conv.id,
            senderId: otherId,
            status: { not: 'READ' },
          },
          data: { status: 'READ' },
        });
        await tx.conversationMember.updateMany({
          where: { conversationId: conv.id, userId },
          data: { lastReadSeq: maxSeq, lastReadAt: new Date() },
        });
      });
    } else if (maxSeq > 0) {
      await prisma.conversationMember.updateMany({
        where: { conversationId: conv.id, userId },
        data: { lastReadSeq: maxSeq, lastReadAt: new Date() },
      });
    }

    return {
      conversationId: conv.id,
      connectionId,
      messages: messages.map((m: {
        id: string;
        senderId: string;
        seqNo: number;
        messageType: string;
        body: string | null;
        status: string;
        createdAt: Date;
      }) => ({
        id: m.id,
        senderId: m.senderId,
        isMine: m.senderId === userId,
        seqNo: m.seqNo,
        messageType: m.messageType,
        body: m.body || '',
        status: m.senderId !== userId ? 'READ' : m.status,
        createdAt: m.createdAt.toISOString(),
      })),
    };
  }

  async sendMessage(userId: string, connectionId: string, rawBody: unknown) {
    const { body } = SendMessageSchema.parse(rawBody);
    const { conn, otherId } = await this.verifyActiveConnection(userId, connectionId);
    const conv = await this.ensureConversation(connectionId, conn.userA, conn.userB);

    const created = await prisma.$transaction(async (tx: typeof prisma) => {
      const last = await tx.message.findFirst({
        where: { conversationId: conv.id },
        orderBy: { seqNo: 'desc' },
        select: { seqNo: true },
      });
      const nextSeq = (last?.seqNo ?? 0) + 1;

      if (nextSeq === 1 && conn.firstMessageRule === 'recipient_only' && conn.interestId) {
        const interest = await tx.interestRequest.findUnique({
          where: { id: conn.interestId },
          select: { senderId: true },
        });
        if (interest && interest.senderId === userId) {
          throw new AppError('Only the recipient of the interest can send the first message.', 403);
        }
      }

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

      await tx.conversationMember.updateMany({
        where: { conversationId: conv.id, userId },
        data: { lastReadSeq: nextSeq, lastReadAt: new Date() },
      });

      return msg;
    });

    await inAppNotificationService.notify(
      otherId,
      'new_message',
      'New message received',
      'You have a new message in your connections chat.',
      `/connections?chat=${connectionId}`
    );

    return {
      id: created.id,
      senderId: created.senderId,
      isMine: true,
      seqNo: created.seqNo,
      messageType: created.messageType,
      body: created.body || '',
      status: created.status,
      createdAt: created.createdAt.toISOString(),
    };
  }
}

export const chatService = new ChatService();
