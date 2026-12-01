import argon2 from 'argon2';
import crypto from 'crypto';
import { Request } from 'express';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { AuthenticationError, AuthorizationError, BadRequestError } from '../../utils/errors.js';
import { adminAuditService } from './admin.audit.service.js';
import { verifyTotp } from '../../utils/totp.js';

export interface AdminSessionData {
  id: string;
  email: string;
  fullName: string;
  role: string;
  permissions: string[];
}

export class AdminAuthService {
  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456, // 19 MiB
      timeCost: 2,
      parallelism: 1,
    });
  }

  async verifyPassword(hash: string, plain: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false;
    }
  }

  async login(params: {
    email: string;
    password: string;
    totpCode?: string;
    req?: Request;
  }): Promise<{ token: string; admin: AdminSessionData }> {
    const email = params.email.trim().toLowerCase();

    const admin = await prisma.adminUser.findUnique({
      where: { email },
      include: {
        role: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!admin) {
      throw new AuthenticationError('Invalid email or password');
    }

    if (!admin.isActive) {
      throw new AuthorizationError('Admin account has been deactivated');
    }

    // Check lockout
    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      const waitMin = Math.ceil((admin.lockedUntil.getTime() - Date.now()) / 60000);
      throw new AuthorizationError(`Account locked due to excessive failed attempts. Try again in ${waitMin} minutes.`);
    }

    // Verify password
    const isPwValid = await this.verifyPassword(admin.passwordHash, params.password);
    if (!isPwValid) {
      const failed = admin.failedAttempts + 1;
      let lockedUntil: Date | null = null;
      if (failed >= 5) {
        lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lock
        await adminAuditService.log({
          adminId: admin.id,
          action: 'admin_login_lockout',
          targetType: 'admin_user',
          targetId: admin.id,
          reason: '5 consecutive failed password attempts',
          req: params.req,
        });
      }
      await prisma.adminUser.update({
        where: { id: admin.id },
        data: { failedAttempts: failed, lockedUntil },
      });
      throw new AuthenticationError('Invalid email or password');
    }

    // Verify TOTP 2FA if enabled or enforced
    const totpRequired = admin.totpEnabled || config.ADMIN_TOTP_ENFORCED;
    if (totpRequired) {
      if (!admin.totpSecret) {
        throw new AuthorizationError('TOTP 2FA is required but not configured for this account. Contact Super Admin.');
      }
      if (!params.totpCode) {
        throw new BadRequestError('TOTP 2FA code is required');
      }
      const isTotpValid = verifyTotp(params.totpCode, admin.totpSecret);
      if (!isTotpValid) {
        throw new AuthenticationError('Invalid TOTP 2FA verification code');
      }
    }

    // Clear failed attempts & update last login
    await prisma.adminUser.update({
      where: { id: admin.id },
      data: {
        failedAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    // Generate session token (crypto random 32 bytes)
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const ttlHours = config.ADMIN_SESSION_TTL_HOURS || 8;
    const expiresAt = new Date(Date.now() + ttlHours * 3600 * 1000);

    let ipHash: string | undefined;
    let userAgentHash: string | undefined;
    if (params.req) {
      const ip = (params.req.headers['x-forwarded-for'] as string) || params.req.socket.remoteAddress || 'unknown';
      ipHash = crypto.createHash('sha256').update(ip).digest('hex');
      const ua = params.req.headers['user-agent'] || 'unknown';
      userAgentHash = crypto.createHash('sha256').update(ua).digest('hex');
    }

    await prisma.adminSession.create({
      data: {
        adminId: admin.id,
        sessionTokenHash: tokenHash,
        ipHash,
        userAgentHash,
        expiresAt,
      },
    });

    await adminAuditService.log({
      adminId: admin.id,
      action: 'admin_login_success',
      targetType: 'admin_session',
      details: { role: admin.role.name },
      req: params.req,
    });

    return {
      token: rawToken,
      admin: {
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: admin.role.name,
        permissions: admin.role.permissions.map((p: { permissionCode: string }) => p.permissionCode),
      },
    };
  }

  async validateSession(rawToken: string): Promise<AdminSessionData | null> {
    if (!rawToken) return null;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const session = await prisma.adminSession.findFirst({
      where: {
        sessionTokenHash: tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        admin: {
          include: {
            role: {
              include: {
                permissions: true,
              },
            },
          },
        },
      },
    });

    if (!session || !session.admin || !session.admin.isActive) {
      return null;
    }

    return {
      id: session.admin.id,
      email: session.admin.email,
      fullName: session.admin.fullName,
      role: session.admin.role.name,
      permissions: session.admin.role.permissions.map((p: { permissionCode: string }) => p.permissionCode),
    };
  }

  async logout(rawToken: string, adminId?: string, req?: Request): Promise<void> {
    if (!rawToken) return;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await prisma.adminSession.updateMany({
      where: { sessionTokenHash: tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    if (adminId) {
      await adminAuditService.log({
        adminId,
        action: 'admin_logout',
        targetType: 'admin_session',
        req,
      });
    }
  }
}

export const adminAuthService = new AdminAuthService();
