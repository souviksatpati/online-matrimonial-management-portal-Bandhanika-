import { prisma } from '../../services/prisma.js';
import { ForbiddenError } from '../../utils/errors.js';
import { EntitlementUsage } from '../payments/types.js';

export class EntitlementService {
  /**
   * Get or initialize entitlements for user based on their active subscription or FREE plan
   */
  async getEntitlements(userId: string) {
    let entitlement = await prisma.entitlement.findUnique({
      where: { userId },
    });

    if (!entitlement) {
      // Find active subscription if any
      const activeSub = await prisma.subscription.findFirst({
        where: { userId, status: 'ACTIVE' },
        include: { plan: true },
        orderBy: { startsAt: 'desc' },
      });

      if (activeSub && activeSub.plan) {
        entitlement = await prisma.entitlement.create({
          data: {
            userId,
            planCode: activeSub.plan.code,
            dailyInterestLimit: activeSub.plan.dailyInterestLimit,
            pendingInterestLimit: activeSub.plan.pendingInterestLimit,
            dailyProfileViewLimit: activeSub.plan.dailyProfileViewLimit,
            advancedFilters: activeSub.plan.advancedFilters,
            featuredPlacement: activeSub.plan.featuredPlacement,
            prioritySupport: activeSub.plan.prioritySupport,
          },
        });
      } else {
        // Find default FREE plan
        const freePlan = await prisma.membershipPlan.findUnique({
          where: { code: 'FREE' },
        });

        entitlement = await prisma.entitlement.create({
          data: {
            userId,
            planCode: 'FREE',
            dailyInterestLimit: freePlan?.dailyInterestLimit ?? 10,
            pendingInterestLimit: freePlan?.pendingInterestLimit ?? 30,
            dailyProfileViewLimit: freePlan?.dailyProfileViewLimit ?? 20,
            advancedFilters: freePlan?.advancedFilters ?? false,
            featuredPlacement: freePlan?.featuredPlacement ?? false,
            prioritySupport: freePlan?.prioritySupport ?? false,
          },
        });
      }
    }

    return entitlement;
  }

  /**
   * Check and enforce daily interest limit and pending request limit (§13, §27)
   */
  async checkInterestLimit(userId: string): Promise<{ dailyUsed: number; dailyLimit: number; pendingUsed: number; pendingLimit: number }> {
    const entitlement = await this.getEntitlements(userId);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [dailyCount, pendingCount] = await Promise.all([
      prisma.interestRequest.count({
        where: {
          senderId: userId,
          createdAt: { gte: startOfDay },
        },
      }),
      prisma.interestRequest.count({
        where: {
          senderId: userId,
          status: 'PENDING',
        },
      }),
    ]);

    if (dailyCount >= entitlement.dailyInterestLimit) {
      throw new ForbiddenError(
        `You have reached your daily limit of ${entitlement.dailyInterestLimit} interest requests on the ${entitlement.planCode} plan. Upgrade your plan for higher limits.`
      );
    }

    if (pendingCount >= entitlement.pendingInterestLimit) {
      throw new ForbiddenError(
        `You have reached your limit of ${entitlement.pendingInterestLimit} pending requests. Please wait for recipients to respond or withdraw older requests.`
      );
    }

    return {
      dailyUsed: dailyCount,
      dailyLimit: entitlement.dailyInterestLimit,
      pendingUsed: pendingCount,
      pendingLimit: entitlement.pendingInterestLimit,
    };
  }

  /**
   * Check and enforce daily profile view limits (§13)
   */
  async checkProfileViewLimit(userId: string): Promise<{ viewedToday: number; dailyLimit: number }> {
    const entitlement = await this.getEntitlements(userId);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const viewedToday = await prisma.profileView.count({
      where: {
        viewerId: userId,
        viewedAt: { gte: startOfDay },
      },
    });

    if (viewedToday >= entitlement.dailyProfileViewLimit) {
      throw new ForbiddenError(
        `You have reached your daily limit of ${entitlement.dailyProfileViewLimit} profile views on the ${entitlement.planCode} plan. Upgrade to view more profiles today.`
      );
    }

    return { viewedToday, dailyLimit: entitlement.dailyProfileViewLimit };
  }

  /**
   * Check if user is entitled to advanced discovery filters
   */
  async canUseAdvancedFilters(userId: string): Promise<boolean> {
    const entitlement = await this.getEntitlements(userId);
    return entitlement.advancedFilters;
  }

  /**
   * Check if user has featured placement in matching/recommendations
   */
  async hasFeaturedPlacement(userId: string): Promise<boolean> {
    const entitlement = await this.getEntitlements(userId);
    return entitlement.featuredPlacement;
  }

  /**
   * Check if user has priority customer support
   */
  async hasPrioritySupport(userId: string): Promise<boolean> {
    const entitlement = await this.getEntitlements(userId);
    return entitlement.prioritySupport;
  }

  /**
   * Get detailed usage meter for client dashboard (§13, §27)
   */
  async getUsageMeter(userId: string): Promise<EntitlementUsage> {
    const entitlement = await this.getEntitlements(userId);

    const activeSub = await prisma.subscription.findFirst({
      where: { userId, status: 'ACTIVE' },
      include: { plan: true },
      orderBy: { startsAt: 'desc' },
    });

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [dailyInterestsUsed, pendingInterestsUsed, dailyViewsUsed] = await Promise.all([
      prisma.interestRequest.count({
        where: {
          senderId: userId,
          createdAt: { gte: startOfDay },
        },
      }),
      prisma.interestRequest.count({
        where: {
          senderId: userId,
          status: 'PENDING',
        },
      }),
      prisma.profileView.count({
        where: {
          viewerId: userId,
          viewedAt: { gte: startOfDay },
        },
      }),
    ]);

    let daysRemaining: number | null = null;
    if (activeSub?.expiresAt) {
      const ms = activeSub.expiresAt.getTime() - Date.now();
      daysRemaining = Math.max(0, Math.ceil(ms / (24 * 3600 * 1000)));
    }

    return {
      planCode: entitlement.planCode,
      planName: activeSub?.plan?.name ?? 'Free Plan',
      subscriptionStatus: activeSub?.status ?? 'FREE',
      expiresAt: activeSub?.expiresAt ? activeSub.expiresAt.toISOString() : null,
      daysRemaining,
      dailyInterests: {
        used: dailyInterestsUsed,
        limit: entitlement.dailyInterestLimit,
        remaining: Math.max(0, entitlement.dailyInterestLimit - dailyInterestsUsed),
      },
      pendingInterests: {
        used: pendingInterestsUsed,
        limit: entitlement.pendingInterestLimit,
        remaining: Math.max(0, entitlement.pendingInterestLimit - pendingInterestsUsed),
      },
      dailyProfileViews: {
        used: dailyViewsUsed,
        limit: entitlement.dailyProfileViewLimit,
        remaining: Math.max(0, entitlement.dailyProfileViewLimit - dailyViewsUsed),
      },
      features: {
        advancedFilters: entitlement.advancedFilters,
        featuredPlacement: entitlement.featuredPlacement,
        prioritySupport: entitlement.prioritySupport,
      },
    };
  }

  /**
   * Update user entitlements upon plan upgrade or downgrade
   */
  async updateForPlan(userId: string, plan: {
    code: string;
    dailyInterestLimit: number;
    pendingInterestLimit: number;
    dailyProfileViewLimit: number;
    advancedFilters: boolean;
    featuredPlacement: boolean;
    prioritySupport: boolean;
  }) {
    return prisma.entitlement.upsert({
      where: { userId },
      create: {
        userId,
        planCode: plan.code,
        dailyInterestLimit: plan.dailyInterestLimit,
        pendingInterestLimit: plan.pendingInterestLimit,
        dailyProfileViewLimit: plan.dailyProfileViewLimit,
        advancedFilters: plan.advancedFilters,
        featuredPlacement: plan.featuredPlacement,
        prioritySupport: plan.prioritySupport,
      },
      update: {
        planCode: plan.code,
        dailyInterestLimit: plan.dailyInterestLimit,
        pendingInterestLimit: plan.pendingInterestLimit,
        dailyProfileViewLimit: plan.dailyProfileViewLimit,
        advancedFilters: plan.advancedFilters,
        featuredPlacement: plan.featuredPlacement,
        prioritySupport: plan.prioritySupport,
      },
    });
  }
}

export const entitlementService = new EntitlementService();
