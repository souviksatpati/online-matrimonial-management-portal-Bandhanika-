import { logger } from '../../../utils/logger.js';
import { WhatsAppMessage } from '../types.js';

export interface WhatsAppProviderInterface {
  sendTemplate(message: WhatsAppMessage): Promise<{ messageId: string; status: 'delivered' | 'failed' }>;
}

export class WhatsAppStubProvider implements WhatsAppProviderInterface {
  public sentWhatsAppDevQueue: Array<WhatsAppMessage & { sentAt: Date; messageId: string }> = [];

  async sendTemplate(message: WhatsAppMessage): Promise<{ messageId: string; status: 'delivered' | 'failed' }> {
    const messageId = `wa-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    this.sentWhatsAppDevQueue.push({
      ...message,
      sentAt: new Date(),
      messageId,
    });

    if (this.sentWhatsAppDevQueue.length > 100) {
      this.sentWhatsAppDevQueue.shift();
    }

    const maskedTo = message.to.replace(/(\+\d{2}\d{2})\d{4}(\d{4})/, '$1****$2');
    logger.debug({
      msg: '[DEV WHATSAPP SENT]',
      to: maskedTo,
      templateName: message.templateName,
      messageId,
    });

    return { messageId, status: 'delivered' };
  }
}

export const whatsappProvider = new WhatsAppStubProvider();
