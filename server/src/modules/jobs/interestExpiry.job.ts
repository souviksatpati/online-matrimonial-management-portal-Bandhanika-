import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { logger } from '../../utils/logger.js';
import { inAppNotificationService } from '../notifications/inAppNotification.service.js';

/**
 * Background Job: Interest Expiry & Reminders (PRD §8.6, Step 5)
 * - Expires PENDING requests past `expiresAt` (30 days default) and sets 90-day cooldown
 * - Sends day-7 reminder to recipient
 * - Sends 3-days-before-expiry reminder to recipient
 */
export async function runInterestExpiryJob(now = new Date()): Promise<{
  expiredCount: number;
  day7Reminders: number;
  threeDayReminders: number;
}> {
  const cooldownUntil = new Date(
    now.getTime() + config.INTEREST_DECLINE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000
  );

  // 1. Expire overdue PENDING requests
  const expired = await prisma.interestRequest.updateMany({
    where: {
      status: 'PENDING',
      expiresAt: { lte: now },
    },
    data: {
      status: 'EXPIRED',
      respondedAt: now,
      cooldownUntil,
    },
  });

  // 2. Day-7 reminder (pending >= 7 days old, not yet reminded)
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const day7List = await prisma.interestRequest.findMany({
    where: {
      status: 'PENDING',
      day7ReminderSent: false,
      createdAt: { lte: sevenDaysAgo },
      expiresAt: { gt: now },
    },
    take: 100,
  });

  for (const item of day7List) {
    await inAppNotificationService.notify(
      item.recipientId,
      'interest_expiring',
      'Pending Interest Reminder',
      'You have a pending interest request waiting for your response.',
      '/interests'
    );
    await prisma.interestRequest.update({
      where: { id: item.id },
      data: { day7ReminderSent: true },
    });
  }

  // 3. 3-days-before-expiry reminder
  const threeDaysAhead = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const threeDayList = await prisma.interestRequest.findMany({
    where: {
      status: 'PENDING',
      expiryReminderSent: false,
      expiresAt: { gt: now, lte: threeDaysAhead },
    },
    take: 100,
  });

  for (const item of threeDayList) {
    await inAppNotificationService.notify(
      item.recipientId,
      'interest_expiring',
      'Interest Expiring Soon',
      'A pending interest request will expire within 3 days.',
      '/interests'
    );
    await prisma.interestRequest.update({
      where: { id: item.id },
      data: { expiryReminderSent: true },
    });
  }

  return {
    expiredCount: expired.count,
    day7Reminders: day7List.length,
    threeDayReminders: threeDayList.length,
  };
}

let timer: ReturnType<typeof setInterval> | null = null;

export function startInterestExpiryScheduler() {
  if (config.NODE_ENV === 'test' || timer) return;
  timer = setInterval(() => {
    runInterestExpiryJob().catch((err) => {
      logger.warn({ msg: 'Interest expiry job error', error: err?.message });
    });
  }, 15 * 60 * 1000);
  timer.unref();
}
