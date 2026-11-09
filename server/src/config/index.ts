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
  NOTIFICATION_PROVIDER: z.enum(['console', 'mock', 'sms_dummy', 'email_dummy']).default('console'),

  // Legal Flags
  MARRIAGE_AGE_MALE_RESTRICTION: z.preprocess(
    (val) => val === 'true' || val === true,
    z.boolean().default(false)
  ),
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
