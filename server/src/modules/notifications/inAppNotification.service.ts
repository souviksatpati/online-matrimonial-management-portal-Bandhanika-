import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { ForbiddenError } from '../../utils/errors.js';

export type NotificationEventType =
  | 'interest_received'
  | 'interest_accepted'
  | 'interest_declined'
  | 'interest_expiring'
  | 'connection_ended'
  | 'contact_share_request'
  | 'new_message';

const EVENT_TO_PREF: Record<NotificationEventType, keyof PrefFlags> = {
  interest_received: 'interestReceived',
  interest_accepted: 'interestAccepted',
  interest_declined: 'interestDeclined',
  interest_expiring: 'interestExpiring',
  connection_ended: 'connectionEnded',
  contact_share_request: 'contactShareRequest',
  new_message: 'messageReceived',
};

interface PrefFlags {
  interestReceived: boolean;
  interestAccepted: boolean;
  interestDeclined: boolean;
  interestExpiring: boolean;
  connectionEnded: boolean;
  contactShareRequest: boolean;
  messageReceived: boolean;
}

export const UpdateNotifPrefSchema = z.object({
  interestReceived: z.boolean().optional(),
  interestAccepted: z.boolean().optional(),
  interestDeclined: z.boolean().optional(),
  interestExpiring: z.boolean().optional(),
  connectionEnded: z.boolean().optional(),
  contactShareRequest: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  whatsappEnabled: z.boolean().optional(),
  newRecommendation: z.boolean().optional(),
  messageReceived: z.boolean().optional(),
  securityAlerts: z.boolean().optional(),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursStart: z.string().nullable().optional(),
  quietHoursEnd: z.string().nullable().optional(),
  digestFrequency: z.string().optional(),
  marketingConsent: z.boolean().optional(),
});

export class InAppNotificationService {
  /**
   * Sends an in-app notification if user has not disabled that event type.
   * Notification text must NEVER contain sensitive PII (phone, email, address).
   */
  async notify(
    userId: string,
    eventType: NotificationEventType,
    title: string,
    body: string,
    linkUrl?: string
  ) {
    const prefs = await prisma.notificationPreference.findUnique({ where: { userId } });
    const prefKey = EVENT_TO_PREF[eventType];
    if (prefs && prefs[prefKey] === false) {
      return null;
    }

    return prisma.notification.create({
      data: {
        userId,
        eventType,
        title: title.slice(0, 120),
        body: body.slice(0, 250),
        linkUrl: linkUrl || null,
      },
    });
  }

  async listNotifications(userId: string) {
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);
    return { items, unreadCount };
  }

  async markRead(userId: string, id: string) {
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      throw new ForbiddenError('Notification not found.');
    }
    return prisma.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { markedAllRead: true };
  }

  async deleteNotification(userId: string, id: string) {
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      throw new ForbiddenError('Notification not found.');
    }
    await prisma.notification.delete({ where: { id } });
    return { deleted: true };
  }

  async getPreferences(userId: string) {
    return prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  async updatePreferences(userId: string, rawBody: unknown) {
    const data = UpdateNotifPrefSchema.parse(rawBody);
    return prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }
}

export const inAppNotificationService = new InAppNotificationService();
