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

const SESSION_CACHE_TTL_MS = 30_000;
const SESSION_CACHE_MAX = 2000;

export class SessionService {
  private sessionCache = new Map<string, { session: AccountSession; user: User; cachedAt: number }>();

  private evictCacheForUser(userId: string, sessionId?: string) {
    for (const [k, entry] of this.sessionCache.entries()) {
      if (entry.session.userId === userId && (!sessionId || entry.session.id === sessionId)) {
        this.sessionCache.delete(k);
      }
    }
  }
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
   * Validate a raw session token (30s in-memory cache + 30-day sliding expiry)
   */
  async validateSession(rawToken: string): Promise<{
    session: AccountSession;
    user: User;
  } | null> {
    const tokenHash = hashSha256(rawToken);
    const nowMs = Date.now();

    const cached = this.sessionCache.get(tokenHash);
    if (
      cached &&
      nowMs - cached.cachedAt < SESSION_CACHE_TTL_MS &&
      !cached.session.revokedAt &&
      cached.session.expiresAt.getTime() > nowMs
    ) {
      return { session: cached.session, user: cached.user };
    }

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
      this.sessionCache.delete(tokenHash);
      return null;
    }

    // Touch lastActiveAt & slide expiry if past 5 minutes / halfway to expiry
    const now = new Date();
    const expiryWindowMs = config.SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
    const needsSlide = session.expiresAt.getTime() - nowMs < expiryWindowMs / 2;
    const needsTouch = nowMs - session.lastActiveAt.getTime() > 5 * 60 * 1000;

    if (needsTouch || needsSlide) {
      const nextExpiry = needsSlide ? new Date(nowMs + expiryWindowMs) : session.expiresAt;
      session.lastActiveAt = now;
      session.expiresAt = nextExpiry;
      prisma.accountSession
        .update({
          where: { id: session.id },
          data: {
            lastActiveAt: now,
            ...(needsSlide ? { expiresAt: nextExpiry } : {}),
          },
        })
        .catch(() => {});
    }

    if (this.sessionCache.size >= SESSION_CACHE_MAX) {
      const firstKey = this.sessionCache.keys().next().value;
      if (firstKey) this.sessionCache.delete(firstKey);
    }
    this.sessionCache.set(tokenHash, { session, user: session.user, cachedAt: nowMs });

    return { session, user: session.user };
  }

  /**
   * Revoke a single session
   */
  async revokeSession(sessionId: string, userId: string, reason: string = 'logout'): Promise<boolean> {
    this.evictCacheForUser(userId, sessionId);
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
    this.evictCacheForUser(userId);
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
