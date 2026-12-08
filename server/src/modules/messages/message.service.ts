import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { AppError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { inAppNotificationService } from '../notifications/inAppNotification.service.js';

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

  async getMessages(userId: string, connectionId: string, afterSeq?: number) {
    const { conn } = await this.getAuthorizedConnection(userId, connectionId);
    const conv = await this.ensureConversation(connectionId, conn.userA, conn.userB);

    const messages = await prisma.message.findMany({
      where: {
        conversationId: conv.id,
        deletedAt: null,
        ...(afterSeq !== undefined && !Number.isNaN(afterSeq) ? { seqNo: { gt: afterSeq } } : {}),
      },
      orderBy: { seqNo: 'asc' },
      take: 100,
      include: {
        readReceipts: { select: { userId: true, readAt: true } },
      },
    });

    return {
      conversationId: conv.id,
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

    await inAppNotificationService.notify(
      otherId,
      'new_message',
      'New message received',
      'You have a new message from a connection.',
      '/connections'
    );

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
