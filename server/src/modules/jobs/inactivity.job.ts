import { prisma } from '../../services/prisma.js';
import { logger } from '../../utils/logger.js';
import { channelService } from '../channels/channel.service.js';

/**
 * Inactivity Policy Job (§12.10)
 * Automatically hides profiles that have been inactive for over 180 days.
 */
export async function runInactivityJob(inactivityDays = 180): Promise<{ hiddenCount: number }> {
  const cutoffDate = new Date(Date.now() - inactivityDays * 24 * 3600 * 1000);

  const inactiveUsers = await prisma.user.findMany({
    where: {
      accountStatus: 'active',
      inactivityHiddenAt: null,
      OR: [
        { lastActiveAt: { lte: cutoffDate } },
        { lastActiveAt: null, createdAt: { lte: cutoffDate } },
      ],
    },
    take: 50,
  });

  let hiddenCount = 0;

  for (const user of inactiveUsers) {
    try {
      await prisma.$transaction(async (tx: typeof prisma) => {
        await tx.user.update({
          where: { id: user.id },
          data: { inactivityHiddenAt: new Date() },
        });

        await tx.searchProfile.updateMany({
          where: { userId: user.id },
          data: { status: 'HIDDEN' },
        });
      });

      // Dispatch notice
      await channelService.dispatch({
        userId: user.id,
        eventType: 'security_alert',
        data: {
          message:
            'Your matrimonial profile has been automatically hidden due to 180 days of inactivity. Simply sign in to restore your profile visibility.',
        },
      });

      hiddenCount++;
      logger.info({ msg: 'Profile automatically hidden due to inactivity', userId: user.id });
    } catch (err) {
      logger.error({ msg: 'Failed to apply inactivity policy to user', userId: user.id, error: err });
    }
  }

  return { hiddenCount };
}

let inactivityInterval: NodeJS.Timeout | null = null;

export function startInactivityScheduler(intervalMs = 24 * 3600 * 1000): void {
  if (process.env.NODE_ENV === 'test') return;
  if (inactivityInterval) return;

  inactivityInterval = setInterval(() => {
    runInactivityJob().catch((err) => {
      logger.error({ msg: 'Error running inactivity job', error: err });
    });
  }, intervalMs);
}
