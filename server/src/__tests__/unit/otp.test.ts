import { describe, it, expect } from 'vitest';
import { generateOtp, maskEmail, maskMobile } from '../../utils/crypto.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';

describe('OTP Crypto & Masking Utilities', () => {
  it('should generate 6-digit numeric OTPs', () => {
    for (let i = 0; i < 20; i++) {
      const otp = generateOtp(6);
      expect(otp).toHaveLength(6);
      expect(/^\d{6}$/.test(otp)).toBe(true);
    }
  });

  it('should hash OTP using Argon2id and verify correctly', async () => {
    const plainOtp = generateOtp(6);
    const hash = await hashPassword(plainOtp);

    expect(hash).toContain('$argon2id$');
    const isMatch = await verifyPassword(hash, plainOtp);
    expect(isMatch).toBe(true);

    const isWrong = await verifyPassword(hash, '000000');
    expect(isWrong).toBe(false);
  });

  it('should mask emails properly for privacy', () => {
    expect(maskEmail('applicant@example.com')).toBe('a***t@example.com');
    expect(maskEmail('ab@example.com')).toBe('a***@example.com');
  });

  it('should mask mobile numbers properly for privacy', () => {
    expect(maskMobile('+919876543210')).toBe('+91******3210');
    expect(maskMobile('9876543210')).toBe('******3210');
  });
});

