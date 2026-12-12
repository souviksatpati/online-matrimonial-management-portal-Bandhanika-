export interface User {
  id: string;
  matrimonyId: string;
  fullName: string;
  email: string;
  mobile: string;
  gender: string;
  dateOfBirth?: string;
  profileFor?: string;
  verificationLevel: number;
  emailVerified: boolean;
  mobileVerified: boolean;
  accountStatus: string;
  hasPassword?: boolean;
  hasGoogle?: boolean;
}

export interface SessionInfo {
  id: string;
  deviceInfo?: {
    userAgent?: string;
    browser?: string;
    platform?: string;
  };
  createdAt: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }> | Record<string, unknown>;
  };
}

