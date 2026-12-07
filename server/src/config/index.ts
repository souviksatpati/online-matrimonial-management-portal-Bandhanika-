import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load .env from workspace root if present, or fallback to current dir
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const ConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(5000),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // Session & Security
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
  SESSION_EXPIRY_DAYS: z.coerce.number().default(30),
  CSRF_SECRET: z.string().min(32, 'CSRF_SECRET must be at least 32 characters'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:5173,http://localhost:3000'),

  // Password Hashing (Argon2id)
  ARGON2_MEMORY_COST: z.coerce.number().default(65536),
  ARGON2_TIME_COST: z.coerce.number().default(3),
  ARGON2_PARALLELISM: z.coerce.number().default(4),

  // OTP Configuration
  OTP_EXPIRY_MINUTES: z.coerce.number().default(10),
  OTP_MAX_ATTEMPTS: z.coerce.number().default(5),
  OTP_MAX_RESENDS: z.coerce.number().default(3),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().default(60),
  PASSWORD_RESET_OTP_EXPIRY_MINUTES: z.coerce.number().default(15),

  // Account Lockout
  LOCKOUT_THRESHOLD: z.coerce.number().default(5),
  LOCKOUT_BASE_SECONDS: z.coerce.number().default(300),
  LOCKOUT_MAX_SECONDS: z.coerce.number().default(86400),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_REGISTER_MAX: z.coerce.number().default(5),
  RATE_LIMIT_LOGIN_MAX: z.coerce.number().default(10),
  RATE_LIMIT_OTP_MAX: z.coerce.number().default(10),

  // Consent & Terms Versioning
  TERMS_VERSION: z.string().default('1.0'),
  PRIVACY_VERSION: z.string().default('1.0'),

  // Notification Provider
  NOTIFICATION_PROVIDER: z.enum(['console', 'mock', 'sms_dummy', 'email_dummy', 'smtp']).default('console'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default('no-reply@bandhanika.com'),

  // Legal Flags & Profile Settings
  MARRIAGE_AGE_MALE_RESTRICTION: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(false)
  ),
  REQUIRE_MANUAL_PROFILE_APPROVAL: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(false)
  ),
  FIELD_ENCRYPTION_KEY: z
    .string()
    .min(32, 'FIELD_ENCRYPTION_KEY must be at least 32 characters')
    .default('dev_only_field_encryption_key_32_chars_min!'),

  // Photo Storage & Security (Step 3)
  STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
  ALLOW_LOCAL_STORAGE_IN_PROD: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(false)
  ),
  LOCAL_PRIVATE_UPLOAD_DIR: z.string().default('private-uploads'),
  S3_BUCKET: z.string().optional().default(''),
  S3_REGION: z.string().optional().default('ap-south-1'),
  S3_ENDPOINT: z.string().optional().default(''),
  S3_ACCESS_KEY_ID: z.string().optional().default(''),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(''),
  S3_FORCE_PATH_STYLE: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(true)
  ),
  PHOTO_SIGNING_SECRET: z
    .string()
    .min(32, 'PHOTO_SIGNING_SECRET must be at least 32 characters')
    .default('dev_only_photo_signing_secret_32_chars_min!'),
  PHOTO_URL_TTL_SECONDS: z.coerce.number().default(300),
  PHOTO_SCANNER_PROVIDER: z.enum(['manual_stub', 'basic', 'external']).default('manual_stub'),
  AUTO_APPROVE_PHOTOS: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(true)
  ),

  // Verification & Delegate Policies (Step 8, D12)
  VERIFICATION_PROVIDER: z.enum(['manual_review', 'licensed_vendor']).default('manual_review'),
  VERIFICATION_REVERIFY_MONTHS: z.coerce.number().int().min(1).default(24),
  VERIFICATION_SELFIE_RETENTION_HOURS: z.coerce.number().int().min(0).default(24),
  VERIFICATION_RETENTION_CHECK_INTERVAL_MINUTES: z.coerce.number().int().min(1).default(60),
  VERIFICATION_SELFIE_MAX_BYTES: z.coerce.number().int().min(1024).default(5 * 1024 * 1024),
  VERIFICATION_SELFIE_LINK_TTL_SECONDS: z.coerce.number().int().min(30).default(300),
  VERIFICATION_LINK_SIGNING_SECRET: z
    .string()
    .min(32)
    .default('dev_only_verification_link_secret_32_chars!'),
  DELEGATE_INVITATION_EXPIRY_DAYS: z.coerce.number().int().min(1).default(7),

  // Interests & Entitlements Defaults (D12 — Configurable, Step 5)
  INTEREST_EXPIRY_DAYS: z.coerce.number().default(30),
  INTEREST_DECLINE_COOLDOWN_DAYS: z.coerce.number().default(90),
  INTEREST_WITHDRAW_COOLDOWN_DAYS: z.coerce.number().default(7),
  FREE_DAILY_INTEREST_UNVERIFIED: z.coerce.number().default(5),
  FREE_DAILY_INTEREST_VERIFIED: z.coerce.number().default(20),
  FREE_MAX_PENDING_INTERESTS: z.coerce.number().default(100),
  DAILY_INBOUND_INTEREST_CAP: z.coerce.number().default(30),

  // Admin & Trust & Safety (D2, D3, §10.3 to §10.5, Step 7)
  ADMIN_SESSION_TTL_HOURS: z.coerce.number().default(8),
  ADMIN_TOTP_ENFORCED: z.coerce.boolean().default(false),
  ADMIN_COOKIE_NAME: z.string().default('bandhanika_admin_session'),
  GRIEVANCE_OFFICER_NAME: z.string().default('Souvik Banerjee'),
  GRIEVANCE_OFFICER_EMAIL: z.string().default('grievance@bandhanika.com'),
  GRIEVANCE_OFFICER_PHONE: z.string().default('+91 33 1234 5678'),

  // Google OAuth 2.0 & Demo Login
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_REDIRECT_URI: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z.string().default('http://localhost:5173/api/auth/google/callback'),
  CLIENT_APP_URL: z.string().default('http://localhost:5173'),
  ENABLE_DEV_LOGIN: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(false)
  ),
  DEMO_LOGIN_ENABLED: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(false)
  ),
  DEMO_SHARED_PASSWORD: z.string().optional().default(''),
  DEMO_ADMIN_PASSWORD: z.string().optional().default(''),
  SHOW_DEMO_PROFILES_TO_REAL_USERS: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(false)
  ),
  ADMIN_ALLOWED_EMAILS: z.string().optional().default(''),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

let parsedConfig: AppConfig;

try {
  parsedConfig = ConfigSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    const errorMessages = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('\n');
    console.error('CRITICAL: Environment variable validation failed:\n', errorMessages);
    // In test environment, fallback with safe defaults if some env vars are missing
    if (process.env.NODE_ENV === 'test') {
      parsedConfig = ConfigSchema.parse({
        NODE_ENV: 'test',
        DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/matrimonial_portal_test',
        SESSION_SECRET: 'test_session_secret_32_characters_minimum_length_required_here!',
        CSRF_SECRET: 'test_csrf_secret_32_characters_minimum_length_required_here!!',
        ...process.env,
      });
    } else {
      process.exit(1);
    }
  } else {
    throw error;
  }
}

export const config = parsedConfig;

// Production safety guard: refuse local photo storage unless explicitly allowed (Step 3)
if (
  config.NODE_ENV === 'production' &&
  config.STORAGE_PROVIDER === 'local' &&
  !config.ALLOW_LOCAL_STORAGE_IN_PROD
) {
  console.error(
    'CRITICAL: Local photo storage is refused in production. Configure S3 storage or set ALLOW_LOCAL_STORAGE_IN_PROD=true.'
  );
  process.exit(1);
}

if (
  config.NODE_ENV === 'production' &&
  config.STORAGE_PROVIDER === 's3' &&
  (!config.S3_BUCKET || !config.S3_ACCESS_KEY_ID || !config.S3_SECRET_ACCESS_KEY)
) {
  console.error(
    'CRITICAL: STORAGE_PROVIDER=s3 requires S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY.'
  );
  process.exit(1);
}

if (
  config.NODE_ENV === 'production' &&
  config.VERIFICATION_LINK_SIGNING_SECRET.startsWith('dev_only_')
) {
  console.error('CRITICAL: Configure VERIFICATION_LINK_SIGNING_SECRET from an environment secret before production startup.');
  process.exit(1);
}

if (config.NODE_ENV === 'production' && config.VERIFICATION_PROVIDER === 'licensed_vendor') {
  console.error('CRITICAL: The licensed verification provider adapter is not implemented; production startup is refused.');
  process.exit(1);
}

if (config.NODE_ENV === 'production') {
  if (
    config.SESSION_SECRET.startsWith('dev_') ||
    config.CSRF_SECRET.startsWith('dev_') ||
    config.FIELD_ENCRYPTION_KEY.startsWith('dev_only_') ||
    config.PHOTO_SIGNING_SECRET.startsWith('dev_only_')
  ) {
    console.error('CRITICAL: Default/dev secrets are forbidden in production. Configure strong secrets in .env.');
    process.exit(1);
  }

  if (['console', 'mock', 'sms_dummy', 'email_dummy'].includes(config.NOTIFICATION_PROVIDER)) {
    console.error(`CRITICAL: Mock NOTIFICATION_PROVIDER (${config.NOTIFICATION_PROVIDER}) is forbidden in production.`);
    process.exit(1);
  }

  if (config.PHOTO_SCANNER_PROVIDER === 'manual_stub') {
    console.error('CRITICAL: PHOTO_SCANNER_PROVIDER=manual_stub is a development stub and cannot run in production.');
    process.exit(1);
  }

  if (config.ENABLE_DEV_LOGIN) {
    console.error('CRITICAL: ENABLE_DEV_LOGIN=true is strictly forbidden in production.');
    process.exit(1);
  }
}
