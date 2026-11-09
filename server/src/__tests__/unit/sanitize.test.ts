import { describe, it, expect } from 'vitest';
import { sanitizeLogData } from '../../utils/sanitize.js';

describe('Log Sanitizer', () => {
  it('should redact sensitive keys such as password, OTP, tokens, aadhaar', () => {
    const rawData = {
      username: 'applicant1',
      password: 'SuperSecretPassword!1',
      confirmPassword: 'SuperSecretPassword!1',
      otp: '123456',
      token: 'session_token_12345',
      sessionTokenHash: 'hash_9999',
      aadhaar: '1234-5678-9012',
      nested: {
        currentPassword: 'old_password_1',
        safeField: 'visible_info',
        otp_hash: 'argon_hash_xyz',
      },
    };

    const sanitized = sanitizeLogData(rawData) as Record<string, any>;

    expect(sanitized.username).toBe('applicant1');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.confirmPassword).toBe('[REDACTED]');
    expect(sanitized.otp).toBe('[REDACTED]');
    expect(sanitized.token).toBe('[REDACTED]');
    expect(sanitized.sessionTokenHash).toBe('[REDACTED]');
    expect(sanitized.aadhaar).toBe('[REDACTED]');
    expect(sanitized.nested.currentPassword).toBe('[REDACTED]');
    expect(sanitized.nested.safeField).toBe('visible_info');
    expect(sanitized.nested.otp_hash).toBe('[REDACTED]');
  });
});

