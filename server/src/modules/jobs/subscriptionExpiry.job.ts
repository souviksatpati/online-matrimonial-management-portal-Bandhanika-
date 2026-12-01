import { prisma } from '../../services/prisma.js';
import { logger } from '../../utils/logger.js';
import { channelService } from '../channels/channel.service.js';

/**
 * Subscription Expiry Background Job (§13, §27)
 * Checks expired paid subscriptions, marks them EXPIRED, and resets entitlements to FREE plan
 */
export async function runSubscriptionExpiryJob(now = new Date()): Promise<{ expiredCount: number }> {
  const expiredSubscriptions = await prisma.subscription.findMany({
    where: {
      status: 'ACTIVE',
      expiresAt: { lte: now },
    },
    include: { plan: true },
    take: 50,
  });

  if (expiredSubscriptions.length === 0) {
    return { expiredCount: 0 };
  }

  const freePlan = await prisma.membershipPlan.findUnique({
    where: { code: 'FREE' },
  });

  let expiredCount = 0;

  for (const sub of expiredSubscriptions) {
    try {
      await prisma.$transaction(async (tx: typeof prisma) => {
        // 1. Mark subscription EXPIRED
        await tx.subscription.update({
          where: { id: sub.id },
          data: { status: 'EXPIRED' },
        });

        // 2. Reset entitlements back to FREE limits
        if (freePlan) {
          await tx.entitlement.upsert({
            where: { userId: sub.userId },
            create: {
              userId: sub.userId,
              planCode: 'FREE',
              dailyInterestLimit: freePlan.dailyInterestLimit,
              pendingInterestLimit: freePlan.pendingInterestLimit,
              dailyProfileViewLimit: freePlan.dailyProfileViewLimit,
              advancedFilters: false,
              featuredPlacement: false,
              prioritySupport: false,
            },
            update: {
              planCode: 'FREE',
              dailyInterestLimit: freePlan.dailyInterestLimit,
              pendingInterestLimit: freePlan.pendingInterestLimit,
              dailyProfileViewLimit: freePlan.dailyProfileViewLimit,
              advancedFilters: false,
              featuredPlacement: false,
              prioritySupport: false,
            },
          });
        }
      });

      expiredCount++;
      logger.info({ msg: 'Subscription expired and entitlements reset', userId: sub.userId, planCode: sub.planCode });

      // 3. Notify user
      channelService
        .dispatch({
          userId: sub.userId,
          eventType: 'security_alert',
          data: {
            title: 'Your Membership Plan Has Expired',
            message: `Your ${sub.plan.name} subscription expired on ${now.toLocaleDateString('en-IN')}. Your account has transitioned to the Free plan. Renew anytime at /plans.`,
          },
        })
        .catch(() => {});
    } catch (err) {
      logger.error({ msg: 'Failed to expire subscription during job', subscriptionId: sub.id, error: err });
    }
  }

  return { expiredCount };
}

let expiryInterval: NodeJS.Timeout | null = null;

export function startSubscriptionExpiryScheduler(intervalMs = 3600 * 1000): void {
  if (process.env.NODE_ENV === 'test') return;
  if (expiryInterval) return;

  expiryInterval = setInterval(() => {
    runSubscriptionExpiryJob().catch((err) => {
      logger.error({ msg: 'Error running subscription expiry job', error: err });
    });
  }, intervalMs);
}
