import { prisma } from '../../services/prisma.js';

export class AdminDashboardService {
  async getMetrics() {
    const [
      totalUsers,
      activeUsers,
      pendingProfiles,
      approvedProfiles,
      rejectedProfiles,
      totalInterests,
      activeConnections,
      totalConversations,
      pendingReports,
      openTickets,
      pendingPhotos,
      verifiedLevel2Plus,
      activeSubscriptions,
      revenueAgg,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { accountStatus: { in: ['ACTIVE', 'active'] } } }),
      prisma.profile.count({
        where: { status: { in: ['PENDING_APPROVAL', 'PENDING_VERIFICATION'] } },
      }),
      prisma.profile.count({ where: { status: 'ACTIVE' } }),
      prisma.profile.count({ where: { status: 'REJECTED' } }),
      prisma.interestRequest.count(),
      prisma.connection.count({ where: { status: 'ACTIVE' } }),
      prisma.conversation.count(),
      prisma.report.count({
        where: { status: { in: ['RECEIVED', 'UNDER_REVIEW'] } },
      }),
      prisma.supportRequest.count({
        where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
      }),
      prisma.profilePhoto.count({
        where: { status: 'pending_scan' },
      }),
      prisma.user.count({
        where: { verificationLevel: { gte: 2 } },
      }),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.paymentTransaction.aggregate({
        where: { status: 'SUCCESS' },
        _sum: { amountInr: true },
      }),
    ]);

    const totalRevenue = revenueAgg._sum.amountInr ?? 0;

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        verified: verifiedLevel2Plus,
      },
      profiles: {
        pendingApproval: pendingProfiles,
        active: approvedProfiles,
        rejected: rejectedProfiles,
        pendingPhotos,
      },
      interactions: {
        interests: totalInterests,
        connections: activeConnections,
        conversations: totalConversations,
      },
      trustAndSafety: {
        pendingReports,
        openTickets,
      },
      billing: {
        activeSubscriptions,
        revenueInr: totalRevenue,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

export const adminDashboardService = new AdminDashboardService();
