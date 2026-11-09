import crypto from 'crypto';

/**
 * Hash a string (e.g. session token, IP address) using SHA-256.
 * Never stores raw IPs or raw session tokens in the database.
 */
export function hashSha256(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Generate a cryptographically secure random hex token
 */
export function generateSecureToken(bytes: number = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Generate a cryptographically secure random 6-digit numeric OTP string
 */
export function generateOtp(length: number = 6): string {
  const digits = '0123456789';
  const randomBytes = crypto.randomBytes(length);
  let otp = '';
  for (let i = 0; i < length; i++) {
    const byte = randomBytes[i] ?? 0;
    otp += digits[byte % digits.length];
  }
  return otp;
}

/**
 * Mask an email address for logging or display (e.g., "j***e@domain.com")
 */
export function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!localPart || !domain) return '***';
  if (localPart.length <= 2) {
    return `${localPart[0]}***@${domain}`;
  }
  return `${localPart[0]}***${localPart[localPart.length - 1]}@${domain}`;
}

/**
 * Mask a mobile number for logging or display (e.g., "+91******7890")
 */
export function maskMobile(mobile: string): string {
  if (mobile.length <= 4) return '****';
  const last4 = mobile.slice(-4);
  const prefix = mobile.startsWith('+') ? mobile.slice(0, 3) : '';
  return `${prefix}******${last4}`;
}

