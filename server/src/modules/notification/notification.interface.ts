export interface SendOtpParams {
  channel: 'email' | 'sms';
  recipient: string; // email address or E.164 phone number
  otp: string;       // In dev provider only printed to console; never logged to persistent log
  purpose: string;
}

export interface SendSecurityAlertParams {
  channel: 'email' | 'sms';
  recipient: string;
  eventType: string;
  deviceSummary?: string;
  ipAddress?: string;
}

export interface INotificationProvider {
  readonly name: string;
  sendOtp(params: SendOtpParams): Promise<{ success: boolean; messageId?: string }>;
  sendSecurityAlert(params: SendSecurityAlertParams): Promise<{ success: boolean }>;
}

