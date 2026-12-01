import { prisma } from '../../services/prisma.js';
import { logger } from '../../utils/logger.js';

/**
 * Account Deletion Purge Job (§12.5, §18)
 * Permanently purges user data for deletion requests whose 30-day grace period has passed.
 */
export async function runAccountPurgeJob(): Promise<{ purgedCount: number }> {
  const now = new Date();

  const dueDeletions = await prisma.dataDeletionRequest.findMany({
    where: {
      status: 'PENDING',
      gracePeriodExpiresAt: { lte: now },
    },
    take: 50,
  });

  let purgedCount = 0;

  for (const req of dueDeletions) {
    try {
      await prisma.$transaction(async (tx: typeof prisma) => {
        // Cascade delete will clean up related profile, photos, details, requests, sessions
        await tx.user.delete({
          where: { id: req.userId },
        });
      });

      purgedCount++;
      logger.info({ msg: 'Account purged following deletion grace period', userId: req.userId });
    } catch (err) {
      logger.error({ msg: 'Failed to purge account during job', userId: req.userId, error: err });
    }
  }

  return { purgedCount };
}

let purgeInterval: NodeJS.Timeout | null = null;

export function startAccountPurgeScheduler(intervalMs = 3600 * 1000): void {
  if (process.env.NODE_ENV === 'test') return;
  if (purgeInterval) return;

  purgeInterval = setInterval(() => {
    runAccountPurgeJob().catch((err) => {
      logger.error({ msg: 'Error running account purge job', error: err });
    });
  }, intervalMs);
}
