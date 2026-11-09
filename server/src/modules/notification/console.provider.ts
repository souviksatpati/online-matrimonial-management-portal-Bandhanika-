import { INotificationProvider, SendOtpParams, SendSecurityAlertParams } from './notification.interface.js';
import { maskEmail, maskMobile } from '../../utils/crypto.js';
import { logger } from '../../utils/logger.js';

export class ConsoleNotificationProvider implements INotificationProvider {
  readonly name = 'console';

  async sendOtp(params: SendOtpParams): Promise<{ success: boolean; messageId: string }> {
    const maskedRecipient =
      params.channel === 'email' ? maskEmail(params.recipient) : maskMobile(params.recipient);

    // In development only, we output to stdout for manual testing.
    // In production, structured logger only logs the event without OTP value.
    if (process.env.NODE_ENV !== 'production') {
      console.log(
        `\n[DEV NOTIFICATION - ${params.channel.toUpperCase()}] To: ${params.recipient} | Purpose: ${params.purpose} | CODE: ${params.otp}\n`
      );
    }

    // Structured logger adheres to the strict security rule: NEVER LOG OTPs
    logger.info({
      msg: 'OTP notification dispatched',
      channel: params.channel,
      recipient: maskedRecipient,
      purpose: params.purpose,
    });

    return {
      success: true,
      messageId: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
  }

  async sendSecurityAlert(params: SendSecurityAlertParams): Promise<{ success: boolean }> {
    const maskedRecipient =
      params.channel === 'email' ? maskEmail(params.recipient) : maskMobile(params.recipient);

    if (process.env.NODE_ENV !== 'production') {
      console.log(
        `\n[SECURITY ALERT - ${params.channel.toUpperCase()}] To: ${params.recipient} | Event: ${params.eventType} | Device: ${params.deviceSummary ?? 'Unknown'}\n`
      );
    }

    logger.info({
      msg: 'Security alert dispatched',
      channel: params.channel,
      recipient: maskedRecipient,
      eventType: params.eventType,
    });

    return { success: true };
  }
}

