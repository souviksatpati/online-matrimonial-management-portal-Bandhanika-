export type NotificationChannel = 'email' | 'sms' | 'whatsapp';

export type NotificationEvent =
  | 'interest_received'
  | 'interest_accepted'
  | 'interest_declined'
  | 'interest_expiring'
  | 'connection_ended'
  | 'contact_share_request'
  | 'new_recommendation'
  | 'message_received'
  | 'security_alert'
  | 'verification_result'
  | 'report_status_update'
  | 'account_recovery_initiated';

export interface NotificationPayload {
  userId: string;
  eventType: NotificationEvent;
  recipientEmail?: string;
  recipientMobile?: string;
  data: Record<string, unknown>;
  isCriticalSecurity?: boolean;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SmsMessage {
  to: string;
  text: string;
  dltTemplateId?: string;
}

export interface WhatsAppMessage {
  to: string;
  templateName: string;
  parameters: string[];
}

export interface ChannelSendResult {
  channel: NotificationChannel;
  status: 'delivered' | 'failed' | 'suppressed_quiet_hours' | 'suppressed_frequency_cap' | 'unsubscribed';
  failureReason?: string;
}
