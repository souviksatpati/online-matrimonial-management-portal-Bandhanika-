import { Request } from 'express';
import { prisma } from '../../services/prisma.js';
import { adminAuditService } from './admin.audit.service.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';

export class AdminReportsService {
  async getReports(params: {
    page?: number;
    limit?: number;
    status?: string;
    category?: string;
  }) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (params.status) {
      where.status = params.status;
    }
    if (params.category) {
      where.reason = params.category;
    }

    const [total, reports] = await Promise.all([
      prisma.report.count({ where }),
      prisma.report.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          reporter: {
            select: { id: true, matrimonyId: true, fullName: true },
          },
          reportedUser: {
            select: { id: true, matrimonyId: true, fullName: true, accountStatus: true },
          },
          evidenceMessages: {
            select: { id: true, messageId: true, messageBody: true, createdAt: true },
          },
          statusHistory: {
            orderBy: { createdAt: 'desc' },
            take: 3,
          },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), reports };
  }

  async getReportById(reportId: string) {
    const report = await prisma.report.findUnique({
      where: { id: reportId },
      include: {
        reporter: {
          select: { id: true, matrimonyId: true, fullName: true, email: true },
        },
        reportedUser: {
          select: { id: true, matrimonyId: true, fullName: true, email: true, accountStatus: true },
        },
        evidenceMessages: true,
        statusHistory: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!report) {
      throw new NotFoundError('Report not found');
    }

    return report;
  }

  /**
   * Action a Report (§10.3)
   * Honest statuses visible to reporter: RECEIVED, UNDER_REVIEW, ACTION_TAKEN, CLOSED, DISMISSED.
   * Admin notes are kept internal and never exposed to the reporter.
   */
  async updateReportStatus(params: {
    reportId: string;
    adminId: string;
    newStatus: string;
    adminNotes?: string;
    actionTaken?: string;
    req?: Request;
  }) {
    const validStatuses = ['RECEIVED', 'UNDER_REVIEW', 'ACTION_TAKEN', 'CLOSED', 'DISMISSED'];
    if (!validStatuses.includes(params.newStatus)) {
      throw new BadRequestError(`Invalid report status. Must be one of: ${validStatuses.join(', ')}`);
    }

    const existing = await prisma.report.findUnique({ where: { id: params.reportId } });
    if (!existing) throw new NotFoundError('Report not found');

    const updated = await prisma.$transaction(async (tx: typeof prisma) => {
      const rep = await tx.report.update({
        where: { id: params.reportId },
        data: {
          status: params.newStatus,
          adminNotes: params.adminNotes,
          resolvedAt: ['ACTION_TAKEN', 'CLOSED', 'DISMISSED'].includes(params.newStatus)
            ? new Date()
            : null,
        },
      });

      await tx.reportStatusHistory.create({
        data: {
          reportId: params.reportId,
          fromStatus: existing.status,
          toStatus: params.newStatus,
          actorId: params.adminId,
          note: params.adminNotes,
        },
      });

      return rep;
    });

    await adminAuditService.log({
      adminId: params.adminId,
      action: 'report_status_update',
      targetType: 'report',
      targetId: params.reportId,
      details: { fromStatus: existing.status, toStatus: params.newStatus, actionTaken: params.actionTaken },
      reason: params.adminNotes,
      req: params.req,
    });

    return updated;
  }

  /**
   * Automated Enforcement Thresholds Evaluator (§10.4)
   * Can be triggered as a scheduled background job or on-demand.
   */
  async evaluateThresholds(): Promise<{
    profilesAutoHidden: number;
    threatsExpedited: number;
    blocksThrottled: number;
  }> {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    let profilesAutoHidden = 0;
    let threatsExpedited = 0;
    let blocksThrottled = 0;

    try {
      // 1. 3+ independent reports of fake or impersonation within 7 days -> Hide profile
      const fakeReports = await prisma.report.groupBy({
        by: ['reportedUserId'],
        where: {
          createdAt: { gte: sevenDaysAgo },
          reason: { in: ['fake_profile', 'impersonation'] },
        },
        _count: { id: true },
        having: {
          id: { _count: { gte: 3 } },
        },
      });

      for (const item of fakeReports) {
        const userId = item.reportedUserId;
        const profile = await prisma.profile.findUnique({ where: { userId } });
        if (profile && profile.status === 'ACTIVE') {
          await prisma.$transaction(async (tx: typeof prisma) => {
            await tx.profile.update({
              where: { userId },
              data: { status: 'PAUSED' },
            });
            await tx.searchProfile.updateMany({
              where: { userId },
              data: { status: 'PAUSED' },
            });
            await tx.moderationFlag.create({
              data: {
                userId,
                flagType: 'threshold_fake_reports',
                severity: 'high',
                status: 'PENDING',
                notes: 'Profile auto-hidden: 3+ fake/impersonation reports within 7 days (§10.4)',
              },
            });
          });
          profilesAutoHidden++;
        }
      }

      // 2. Threat language in report -> Expedited queue
      const threatKeywords = ['kill', 'threat', 'extort', 'harm', 'acid', 'suicide', 'minor', 'underage'];
      const recentReports = await prisma.report.findMany({
        where: {
          createdAt: { gte: sevenDaysAgo },
          status: 'RECEIVED',
        },
      });

      for (const rep of recentReports) {
        const text = `${rep.reason} ${rep.description || ''}`.toLowerCase();
        const hasThreat = threatKeywords.some((w) => text.includes(w));
        if (hasThreat) {
          await prisma.report.update({
            where: { id: rep.id },
            data: { status: 'UNDER_REVIEW', adminNotes: 'EXPEDITED: Severe threat pattern detected (§10.4)' },
          });
          threatsExpedited++;
        }
      }

      // 3. 5+ blocks from distinct users within 7 days -> Flag for throttling
      const recentBlocks = await prisma.blockedUser.groupBy({
        by: ['blockedId'],
        where: {
          createdAt: { gte: sevenDaysAgo },
        },
        _count: { id: true },
        having: {
          id: { _count: { gte: 5 } },
        },
      });

      for (const item of recentBlocks) {
        const userId = item.blockedId;
        const existingFlag = await prisma.moderationFlag.findFirst({
          where: { userId, flagType: 'abnormal_blocks', status: 'PENDING' },
        });
        if (!existingFlag) {
          await prisma.moderationFlag.create({
            data: {
              userId,
              flagType: 'abnormal_blocks',
              severity: 'medium',
              status: 'PENDING',
              notes: 'Flagged for throttling: 5+ distinct user blocks within 7 days (§10.4)',
            },
          });
          blocksThrottled++;
        }
      }
    } catch (err) {
      logger.error({ err }, 'Error running evaluateThresholds job');
    }

    return { profilesAutoHidden, threatsExpedited, blocksThrottled };
  }
}

export const adminReportsService = new AdminReportsService();
