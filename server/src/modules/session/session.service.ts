import { AccountSession, User } from '@prisma/client';
import { prisma } from '../../services/prisma.js';
import { generateSecureToken, hashSha256 } from '../../utils/crypto.js';
import { config } from '../../config/index.js';

export interface DeviceInfo {
  userAgent?: string;
  ipHash?: string;
  platform?: string;
  browser?: string;
}

export class SessionService {
  /**
   * Create a new session record in account_sessions and return the raw session token
   */
  async createSession(userId: string, deviceInfo?: DeviceInfo): Promise<{
    sessionId: string;
    sessionToken: string;
    expiresAt: Date;
    isNewDevice: boolean;
  }> {
    const rawToken = generateSecureToken(32);
    const tokenHash = hashSha256(rawToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + config.SESSION_EXPIRY_DAYS);

    // Check if this device (or user agent) was seen before for this user
    let isNewDevice = false;
    if (deviceInfo?.userAgent) {
      const existingSession = await prisma.accountSession.findFirst({
        where: {
          userId,
          deviceInfo: {
            path: ['userAgent'],
            equals: deviceInfo.userAgent,
          },
        },
      });
      isNewDevice = !existingSession;
    }

    const session = await prisma.accountSession.create({
      data: {
        userId,
        sessionTokenHash: tokenHash,
        deviceInfo: deviceInfo ? JSON.parse(JSON.stringify(deviceInfo)) : undefined,
        ipHash: deviceInfo?.ipHash,
        isNewDevice,
        expiresAt,
        lastActiveAt: new Date(),
      },
    });

    return {
      sessionId: session.id,
      sessionToken: rawToken,
      expiresAt,
      isNewDevice,
    };
  }

  /**
   * Validate a raw session token against the database
   */
  async validateSession(rawToken: string): Promise<{
    session: AccountSession;
    user: User;
  } | null> {
    const tokenHash = hashSha256(rawToken);

    const session = await prisma.accountSession.findFirst({
      where: {
        sessionTokenHash: tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: true,
      },
    });

    if (!session || !session.user) {
      return null;
    }

    // Touch lastActiveAt if older than 5 minutes
    const now = new Date();
    if (now.getTime() - session.lastActiveAt.getTime() > 5 * 60 * 1000) {
      await prisma.accountSession.update({
        where: { id: session.id },
        data: { lastActiveAt: now },
      });
    }

    return { session, user: session.user };
  }

  /**
   * Revoke a single session
   */
  async revokeSession(sessionId: string, userId: string, reason: string = 'logout'): Promise<boolean> {
    const updated = await prisma.accountSession.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokeReason: reason,
      },
    });

    return updated.count > 0;
  }

  /**
   * Revoke all active sessions for a user (e.g. on password change or remote logout)
   */
  async revokeAllSessions(userId: string, reason: string = 'password_change'): Promise<number> {
    const updated = await prisma.accountSession.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
        revokeReason: reason,
      },
    });

    return updated.count;
  }

  /**
   * List all active sessions for a user
   */
  async listUserSessions(userId: string, currentSessionId?: string) {
    const sessions = await prisma.accountSession.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActiveAt: 'desc' },
      select: {
        id: true,
        deviceInfo: true,
        createdAt: true,
        lastActiveAt: true,
        isNewDevice: true,
      },
    });

    return (sessions as Array<{ id: string; deviceInfo: unknown; createdAt: Date; lastActiveAt: Date }>).map((s) => ({
      id: s.id,
      deviceInfo: s.deviceInfo,
      createdAt: s.createdAt,
      lastActiveAt: s.lastActiveAt,
      isCurrent: s.id === currentSessionId,
    }));
  }
}

export const sessionService = new SessionService();
