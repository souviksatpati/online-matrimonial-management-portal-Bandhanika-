import 'dotenv/config';
import { prisma } from '../../services/prisma.js';
import { logger } from '../../utils/logger.js';

export const DEFAULT_PLANS = [
  {
    code: 'FREE',
    name: 'Free Plan',
    description: 'Core matrimonial search and mutual-consent communication.',
    priceInr: 0,
    durationDays: 0,
    dailyInterestLimit: 10,
    pendingInterestLimit: 30,
    dailyProfileViewLimit: 20,
    advancedFilters: false,
    featuredPlacement: false,
    prioritySupport: false,
    isActive: true,
    sortOrder: 1,
  },
  {
    code: 'SILVER',
    name: 'Silver Connect',
    description: 'Higher daily interest limits and advanced lifestyle & career filters.',
    priceInr: 1499,
    durationDays: 30,
    dailyInterestLimit: 25,
    pendingInterestLimit: 75,
    dailyProfileViewLimit: 50,
    advancedFilters: true,
    featuredPlacement: false,
    prioritySupport: false,
    isActive: true,
    sortOrder: 2,
  },
  {
    code: 'GOLD',
    name: 'Gold Advantage',
    description: 'Featured profile placement in recommendations and 3x interaction capacity.',
    priceInr: 2999,
    durationDays: 90,
    dailyInterestLimit: 50,
    pendingInterestLimit: 150,
    dailyProfileViewLimit: 100,
    advancedFilters: true,
    featuredPlacement: true,
    prioritySupport: false,
    isActive: true,
    sortOrder: 3,
  },
  {
    code: 'PLATINUM',
    name: 'Platinum Premium',
    description: 'Maximum discovery reach, 6-month validity, and dedicated priority support.',
    priceInr: 4999,
    durationDays: 180,
    dailyInterestLimit: 100,
    pendingInterestLimit: 300,
    dailyProfileViewLimit: 250,
    advancedFilters: true,
    featuredPlacement: true,
    prioritySupport: true,
    isActive: true,
    sortOrder: 4,
  },
];

export async function seedMembershipPlans() {
  await prisma.$connect();
  for (const plan of DEFAULT_PLANS) {
    await prisma.membershipPlan.upsert({
      where: { code: plan.code },
      create: plan,
      update: {
        name: plan.name,
        description: plan.description,
        priceInr: plan.priceInr,
        durationDays: plan.durationDays,
        dailyInterestLimit: plan.dailyInterestLimit,
        pendingInterestLimit: plan.pendingInterestLimit,
        dailyProfileViewLimit: plan.dailyProfileViewLimit,
        advancedFilters: plan.advancedFilters,
        featuredPlacement: plan.featuredPlacement,
        prioritySupport: plan.prioritySupport,
      },
    });
  }
  logger.info({ msg: 'Default membership plans seeded successfully' });
}

if (process.argv[1]?.endsWith('seedPlans.ts') || process.argv[1]?.endsWith('seedPlans.js')) {
  seedMembershipPlans()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
