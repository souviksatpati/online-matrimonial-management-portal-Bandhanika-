import { prisma } from '../../services/prisma.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';

interface BlockedRecord {
  id: string;
  createdAt: Date;
  blocked: {
    id: string;
    matrimonyId: string;
    gender: string;
    dateOfBirth: Date | null;
    accountStatus: string;
  };
}

export class BlockService {
  /**
   * List blocked profiles
   */
  async listBlocked(userId: string) {
    const blocks = await prisma.blockedUser.findMany({
      where: { blockerId: userId },
      include: {
        blocked: {
          select: {
            id: true,
            matrimonyId: true,
            gender: true,
            dateOfBirth: true,
            accountStatus: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return (blocks as BlockedRecord[]).map((b) => {
      const age = b.blocked.dateOfBirth
        ? Math.floor((Date.now() - new Date(b.blocked.dateOfBirth).getTime()) / (365.25 * 24 * 3600 * 1000))
        : undefined;

      return {
        id: b.id,
        targetUserId: b.blocked.id,
        matrimonyId: b.blocked.matrimonyId,
        gender: b.blocked.gender,
        age,
        blockedAt: b.createdAt,
      };
    });
  }

  /**
   * Block a user: terminates connections, closes pending interests, and prevents all future visibility
   */
  async blockUser(userId: string, targetUserId: string) {
    if (userId === targetUserId) {
      throw new BadRequestError('You cannot block your own profile');
    }

    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) throw new NotFoundError('User not found');

    const result = await prisma.$transaction(async (tx: typeof prisma) => {
      // 1. Create block record (ignore if already exists)
      const block = await tx.blockedUser.upsert({
        where: {
          blockerId_blockedId: { blockerId: userId, blockedId: targetUserId },
        },
        create: { blockerId: userId, blockedId: targetUserId },
        update: {},
      });

      // 2. Terminate connection if active
      const userA = userId < targetUserId ? userId : targetUserId;
      const userB = userId < targetUserId ? targetUserId : userId;

      const connection = await tx.connection.findUnique({
        where: { userA_userB: { userA, userB } },
      });

      if (connection) {
        await tx.connection.update({
          where: { id: connection.id },
          data: { status: 'BLOCKED' },
        });

        await tx.connectionHistory.create({
          data: {
            connectionId: connection.id,
            eventType: 'blocked',
            actorId: userId,
            note: 'Connection blocked by user',
          },
        });

        // Also update conversation to BLOCKED
        await tx.conversation.updateMany({
          where: { connectionId: connection.id },
          data: { status: 'BLOCKED' },
        });
      }

      // 3. Close pending interests neutrally
      const pairKey = `${userA}:${userB}`;
      await tx.interestRequest.updateMany({
        where: {
          pairKey,
          status: 'PENDING',
        },
        data: {
          status: 'DECLINED',
          quietDecline: true,
        },
      });

      return block;
    });

    return { success: true, message: 'User blocked successfully', data: result };
  }

  /**
   * Unblock a user
   */
  async unblockUser(userId: string, targetUserId: string) {
    const existing = await prisma.blockedUser.findUnique({
      where: {
        blockerId_blockedId: { blockerId: userId, blockedId: targetUserId },
      },
    });

    if (!existing) {
      throw new NotFoundError('Block record not found');
    }

    await prisma.blockedUser.delete({
      where: { id: existing.id },
    });

    return { success: true, message: 'User unblocked successfully' };
  }
}

export const blockService = new BlockService();
