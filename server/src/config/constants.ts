export const CONSTANTS = {
  // Verification Tiers (PRD v1.1 §4.4)
  VERIFICATION_LEVELS: {
    REGISTERED: 0,
    CONTACT_VERIFIED: 1, // Email and Mobile OTP verified
    PHOTO_VERIFIED: 2,   // Selfie liveness check
    ID_VERIFIED: 3,      // Govt-ID check (e.g. DigiLocker)
    WORK_VERIFIED: 4,    // Work email / profession
  },

  // Account Statuses
  ACCOUNT_STATUS: {
    PENDING_VERIFICATION: 'pending_verification',
    ACTIVE: 'active',
    DEACTIVATED: 'deactivated',
    SUSPENDED: 'suspended',
    BANNED: 'banned',
  },

  // OTP Purposes
  OTP_PURPOSES: {
    EMAIL_VERIFY: 'email_verify',
    MOBILE_VERIFY: 'mobile_verify',
    PASSWORD_RESET: 'password_reset',
    MOBILE_LOGIN: 'mobile_login',
    SENSITIVE_ACTION: 'sensitive_action',
  },

  // Channels
  CHANNELS: {
    EMAIL: 'email',
    SMS: 'sms',
  },

  // Profile For (PRD §3 Step 1)
  PROFILE_FOR_VALUES: [
    'self',
    'parent',
    'guardian',
    'sibling',
    'relative',
    'other',
  ] as const,

  // Genders
  GENDERS: ['male', 'female', 'other'] as const,

  // Legal Age Requirements (PRD §2.2, §2.4)
  MIN_REGISTRATION_AGE: 18,
  MIN_MALE_MARRIAGE_AGE: 21,
  MIN_FEMALE_MARRIAGE_AGE: 18,

  // Session
  SESSION_COOKIE_NAME: 'matrimony_session',
  CSRF_COOKIE_NAME: 'matrimony_csrf',
  CSRF_HEADER_NAME: 'x-csrf-token',

  // Rate Limiting Defaults
  DEFAULT_RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000, // 15 mins
} as const;

