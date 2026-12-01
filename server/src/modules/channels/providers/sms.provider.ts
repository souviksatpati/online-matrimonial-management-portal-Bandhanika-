import { logger } from '../../../utils/logger.js';
import { SmsMessage } from '../types.js';

export interface SmsProviderInterface {
  send(message: SmsMessage): Promise<{ messageId: string; status: 'delivered' | 'failed' }>;
}

export class MockSmsProvider implements SmsProviderInterface {
  public sentSmsDevQueue: Array<SmsMessage & { sentAt: Date; messageId: string }> = [];

  constructor() {
    const isProd = process.env.NODE_ENV === 'production';
    const realSmsApiKey = process.env.SMS_API_KEY;

    if (isProd && !realSmsApiKey) {
      throw new Error(
        'CRITICAL (D7): Server cannot start in production with SMS mock enabled. Configure real SMS_API_KEY.'
      );
    }
  }

  async send(message: SmsMessage): Promise<{ messageId: string; status: 'delivered' | 'failed' }> {
    const messageId = `sms-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    this.sentSmsDevQueue.push({
      ...message,
      sentAt: new Date(),
      messageId,
    });

    if (this.sentSmsDevQueue.length > 100) {
      this.sentSmsDevQueue.shift();
    }

    const maskedTo = message.to.replace(/(\+\d{2}\d{2})\d{4}(\d{4})/, '$1****$2');
    logger.debug({
      msg: '[DEV SMS SENT]',
      to: maskedTo,
      dltTemplateId: message.dltTemplateId,
      messageId,
    });

    return { messageId, status: 'delivered' };
  }
}

export const smsProvider = new MockSmsProvider();
