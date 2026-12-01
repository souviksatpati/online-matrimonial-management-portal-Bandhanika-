import crypto from 'crypto';
import { prisma } from '../../services/prisma.js';
import { logger } from '../../utils/logger.js';
import { NotFoundError } from '../../utils/errors.js';
import { NotificationPayload, ChannelSendResult, NotificationChannel } from './types.js';
import { renderTemplates } from './templates/index.js';
import { emailProvider } from './providers/email.provider.js';
import { smsProvider } from './providers/sms.provider.js';
import { whatsappProvider } from './providers/whatsapp.provider.js';

export class ChannelService {
  /**
   * Helper to mask email and mobile for DPDP and security logging (no raw PII logged)
   */
  private maskRecipient(value?: string): string {
    if (!value) return 'unknown';
    if (value.includes('@')) {
      const [local, domain] = value.split('@');
      if (!local || !domain) return '***@***';
      const visible = local.slice(0, 2);
      return `${visible}***@${domain}`;
    }
    // Mobile number
    return value.replace(/(\+\d{2}\d{2})\d{4}(\d{4})/, '$1****$2');
  }

  /**
   * Evaluates if current time is within user's configured quiet hours
   */
  private isWithinQuietHours(startStr?: string | null, endStr?: string | null): boolean {
    if (!startStr || !endStr) return false;
    try {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      const [startH, startM] = startStr.split(':').map((v) => parseInt(v, 10));
      const [endH, endM] = endStr.split(':').map((v) => parseInt(v, 10));

      if (isNaN(startH!) || isNaN(startM!) || isNaN(endH!) || isNaN(endM!)) return false;

      const startMinutes = startH! * 60 + startM!;
      const endMinutes = endH! * 60 + endM!;

      if (startMinutes <= endMinutes) {
        return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
      } else {
        // Overnight window (e.g. 22:00 to 07:00)
        return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
      }
    } catch {
      return false;
    }
  }

  /**
   * Dispatches a notification across configured channels with quiet-hours and cap enforcement
   */
  async dispatch(payload: NotificationPayload): Promise<ChannelSendResult[]> {
    const results: ChannelSendResult[] = [];

    // 1. Fetch recipient and preferences
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { notificationPref: true },
    });

    if (!user) {
      logger.warn({ msg: 'Cannot dispatch notification: user not found', userId: payload.userId });
      return results;
    }

    let pref = user.notificationPref;
    if (!pref) {
      const unsubToken = crypto.randomBytes(24).toString('hex');
      pref = await prisma.notificationPreference.create({
        data: {
          userId: user.id,
          unsubscribeToken: unsubToken,
        },
      });
    }

    const email = payload.recipientEmail || user.email;
    const mobile = payload.recipientMobile || user.mobile;

    // 2. Event-level opt-in check
    let eventAllowed = true;
    switch (payload.eventType) {
      case 'interest_received':
        eventAllowed = pref.interestReceived;
        break;
      case 'interest_accepted':
        eventAllowed = pref.interestAccepted;
        break;
      case 'interest_declined':
        eventAllowed = pref.interestDeclined;
        break;
      case 'interest_expiring':
        eventAllowed = pref.interestExpiring;
        break;
      case 'connection_ended':
        eventAllowed = pref.connectionEnded;
        break;
      case 'contact_share_request':
        eventAllowed = pref.contactShareRequest;
        break;
      case 'new_recommendation':
        eventAllowed = pref.newRecommendation;
        break;
      case 'message_received':
        eventAllowed = pref.messageReceived;
        break;
      case 'security_alert':
      case 'account_recovery_initiated':
        eventAllowed = pref.securityAlerts;
        break;
      default:
        eventAllowed = true;
    }

    if (!eventAllowed && !payload.isCriticalSecurity) {
      return results;
    }

    // 3. Render templates
    const portalUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const unsubUrl = pref.unsubscribeToken
      ? `${portalUrl}/settings/notifications?unsub=${pref.unsubscribeToken}`
      : undefined;

    const templates = renderTemplates(payload.eventType, payload.data, unsubUrl);

    // 4. Quiet hours check (non-security only)
    const inQuietHours =
      pref.quietHoursEnabled &&
      !payload.isCriticalSecurity &&
      this.isWithinQuietHours(pref.quietHoursStart, pref.quietHoursEnd);

    // 5. Channels to process
    const activeChannels: NotificationChannel[] = [];
    if (pref.emailEnabled && email) activeChannels.push('email');
    if (pref.smsEnabled && mobile) activeChannels.push('sms');
    if (pref.whatsappEnabled && mobile) activeChannels.push('whatsapp');

    // 6. Send per channel
    for (const channel of activeChannels) {
      const recipientMasked = channel === 'email' ? this.maskRecipient(email) : this.maskRecipient(mobile);

      // Handle Quiet Hours
      if (inQuietHours && (channel === 'sms' || channel === 'whatsapp')) {
        await prisma.notificationDeliveryLog.create({
          data: {
            userId: user.id,
            channel,
            eventType: payload.eventType,
            recipientMasked,
            status: 'suppressed_quiet_hours',
            failureReason: 'Suppressed by user-configured quiet hours',
          },
        });
        results.push({ channel, status: 'suppressed_quiet_hours' });
        continue;
      }

      // Handle Daily Frequency Cap for SMS/WhatsApp (e.g., max 10/day for non-security)
      if (!payload.isCriticalSecurity && (channel === 'sms' || channel === 'whatsapp')) {
        const oneDayAgo = new Date(Date.now() - 24 * 3600 * 1000);
        const count = await prisma.notificationDeliveryLog.count({
          where: {
            userId: user.id,
            channel,
            sentAt: { gte: oneDayAgo },
            status: 'delivered',
          },
        });

        if (count >= 10) {
          await prisma.notificationDeliveryLog.create({
            data: {
              userId: user.id,
              channel,
              eventType: payload.eventType,
              recipientMasked,
              status: 'suppressed_frequency_cap',
              failureReason: 'Daily channel frequency cap reached (10/day)',
            },
          });
          results.push({ channel, status: 'suppressed_frequency_cap' });
          continue;
        }
      }

      // Execute send
      try {
        if (channel === 'email') {
          await emailProvider.send({
            to: email,
            subject: templates.email.subject,
            text: templates.email.text,
            html: templates.email.html,
          });
        } else if (channel === 'sms') {
          await smsProvider.send({
            to: mobile,
            text: templates.sms.text,
            dltTemplateId: templates.sms.dltTemplateId,
          });
        } else if (channel === 'whatsapp') {
          await whatsappProvider.sendTemplate({
            to: mobile,
            templateName: templates.whatsapp.templateName,
            parameters: templates.whatsapp.parameters,
          });
        }

        await prisma.notificationDeliveryLog.create({
          data: {
            userId: user.id,
            channel,
            eventType: payload.eventType,
            recipientMasked,
            status: 'delivered',
          },
        });

        results.push({ channel, status: 'delivered' });
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Send failed';
        await prisma.notificationDeliveryLog.create({
          data: {
            userId: user.id,
            channel,
            eventType: payload.eventType,
            recipientMasked,
            status: 'failed',
            failureReason: errorMsg.slice(0, 250),
          },
        });
        results.push({ channel, status: 'failed', failureReason: errorMsg });
      }
    }

    return results;
  }

  /**
   * Get user notification preferences
   */
  async getPreferences(userId: string) {
    let pref = await prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!pref) {
      const unsubToken = crypto.randomBytes(24).toString('hex');
      pref = await prisma.notificationPreference.create({
        data: {
          userId,
          unsubscribeToken: unsubToken,
        },
      });
    }

    return pref;
  }

  /**
   * Update user notification preferences
   */
  async updatePreferences(userId: string, data: Record<string, unknown>) {
    await this.getPreferences(userId); // Ensure exists

    const updated = await prisma.notificationPreference.update({
      where: { userId },
      data: {
        ...(typeof data.interestReceived === 'boolean' && { interestReceived: data.interestReceived }),
        ...(typeof data.interestAccepted === 'boolean' && { interestAccepted: data.interestAccepted }),
        ...(typeof data.interestDeclined === 'boolean' && { interestDeclined: data.interestDeclined }),
        ...(typeof data.interestExpiring === 'boolean' && { interestExpiring: data.interestExpiring }),
        ...(typeof data.connectionEnded === 'boolean' && { connectionEnded: data.connectionEnded }),
        ...(typeof data.contactShareRequest === 'boolean' && { contactShareRequest: data.contactShareRequest }),
        ...(typeof data.emailEnabled === 'boolean' && { emailEnabled: data.emailEnabled }),
        ...(typeof data.smsEnabled === 'boolean' && { smsEnabled: data.smsEnabled }),
        ...(typeof data.whatsappEnabled === 'boolean' && { whatsappEnabled: data.whatsappEnabled }),
        ...(typeof data.newRecommendation === 'boolean' && { newRecommendation: data.newRecommendation }),
        ...(typeof data.messageReceived === 'boolean' && { messageReceived: data.messageReceived }),
        ...(typeof data.securityAlerts === 'boolean' && { securityAlerts: data.securityAlerts }),
        ...(typeof data.quietHoursEnabled === 'boolean' && { quietHoursEnabled: data.quietHoursEnabled }),
        ...(typeof data.quietHoursStart === 'string' && { quietHoursStart: data.quietHoursStart }),
        ...(typeof data.quietHoursEnd === 'string' && { quietHoursEnd: data.quietHoursEnd }),
        ...(typeof data.digestFrequency === 'string' && { digestFrequency: data.digestFrequency }),
        ...(typeof data.marketingConsent === 'boolean' && { marketingConsent: data.marketingConsent }),
      },
    });

    return updated;
  }

  /**
   * One-click unsubscribe via token
   */
  async unsubscribeByToken(token: string) {
    if (!token) throw new NotFoundError('Invalid unsubscribe token');

    const pref = await prisma.notificationPreference.findUnique({
      where: { unsubscribeToken: token },
    });

    if (!pref) throw new NotFoundError('Invalid or expired unsubscribe link');

    const updated = await prisma.notificationPreference.update({
      where: { id: pref.id },
      data: {
        emailEnabled: false,
        marketingConsent: false,
        newRecommendation: false,
      },
    });

    return {
      success: true,
      message: 'You have been unsubscribed from promotional and recommendation emails.',
      preferences: updated,
    };
  }

  /**
   * Get delivery logs for an applicant
   */
  async getDeliveryLogs(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      prisma.notificationDeliveryLog.findMany({
        where: { userId },
        orderBy: { sentAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.notificationDeliveryLog.count({
        where: { userId },
      }),
    ]);

    return { logs, total, page, limit };
  }
}

export const channelService = new ChannelService();
