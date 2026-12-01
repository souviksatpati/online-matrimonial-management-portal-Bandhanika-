import nodemailer, { Transporter } from 'nodemailer';
import { logger } from '../../../utils/logger.js';
import { EmailMessage } from '../types.js';

export interface EmailProviderInterface {
  send(message: EmailMessage): Promise<{ messageId: string; accepted: boolean }>;
}

export class NodemailerEmailProvider implements EmailProviderInterface {
  private transporter: Transporter;
  private isDevelopmentMock: boolean;
  public sentEmailsDevQueue: Array<EmailMessage & { sentAt: Date; messageId: string }> = [];

  constructor() {
    const isProd = process.env.NODE_ENV === 'production';
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (smtpHost && smtpUser && smtpPass) {
      this.isDevelopmentMock = false;
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      logger.info('NodemailerEmailProvider initialized with real SMTP host');
    } else {
      if (isProd) {
        throw new Error(
          'CRITICAL (D7): Server cannot start in production with email mock enabled. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS.'
        );
      }
      this.isDevelopmentMock = true;
      // In development without SMTP credentials, use jsonTransport/stream transport
      this.transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
      logger.info('NodemailerEmailProvider initialized in development mode (local mailbox queue)');
    }
  }

  async send(message: EmailMessage): Promise<{ messageId: string; accepted: boolean }> {
    const fromAddress = process.env.EMAIL_FROM || 'Bandhanika <noreply@bandhanika.com>';

    const info = await this.transporter.sendMail({
      from: fromAddress,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });

    const messageId = info.messageId || `dev-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    if (this.isDevelopmentMock) {
      this.sentEmailsDevQueue.push({
        ...message,
        sentAt: new Date(),
        messageId,
      });
      // Cap dev queue in memory
      if (this.sentEmailsDevQueue.length > 100) {
        this.sentEmailsDevQueue.shift();
      }
      logger.debug({
        msg: '[DEV EMAIL SENT]',
        to: message.to.replace(/(?<=.{2}).(?=[^@]*?@)/g, '*'), // Masked
        subject: message.subject,
        messageId,
      });
    }

    return { messageId, accepted: true };
  }
}

export const emailProvider = new NodemailerEmailProvider();
