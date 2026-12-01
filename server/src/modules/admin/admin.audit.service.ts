import crypto from 'crypto';
import { Request } from 'express';
import { prisma } from '../../services/prisma.js';
import { logger } from '../../utils/logger.js';

export interface LogActionParams {
  adminId: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
  reason?: string;
  req?: Request;
}

export class AdminAuditService {
  /**
   * Append-only logging of every admin action (§10.3, D3)
   */
  async log(params: LogActionParams): Promise<void> {
    try {
      let ipHash: string | undefined;
      if (params.req) {
        const ip = (params.req.headers['x-forwarded-for'] as string) || params.req.socket.remoteAddress || 'unknown';
        ipHash = crypto.createHash('sha256').update(ip).digest('hex');
      }

      await prisma.adminAuditLog.create({
        data: {
          adminId: params.adminId,
          action: params.action,
          targetType: params.targetType,
          targetId: params.targetId,
          details: params.details || {},
          reason: params.reason,
          ipHash,
        },
      });
    } catch (err) {
      logger.error({ err, action: params.action }, 'Failed to record admin audit log');
      // Do not throw to avoid crashing the business flow, but audit failure is logged to server logs
    }
  }

  async getLogs(params: {
    page?: number;
    limit?: number;
    adminId?: string;
    action?: string;
    targetType?: string;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (params.adminId) where.adminId = params.adminId;
    if (params.action) where.action = { contains: params.action, mode: 'insensitive' };
    if (params.targetType) where.targetType = params.targetType;

    const [total, logs] = await Promise.all([
      prisma.adminAuditLog.count({ where }),
      prisma.adminAuditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          admin: {
            select: {
              id: true,
              email: true,
              fullName: true,
              role: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      logs,
    };
  }
}

export const adminAuditService = new AdminAuditService();
