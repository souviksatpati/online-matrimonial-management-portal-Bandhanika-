import { describe, it, expect } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
  dummyPasswordVerify,
} from '../../utils/password.js';

describe('Password Utilities (Argon2id)', () => {
  it('should hash a password and verify it correctly', async () => {
    const plain = 'SecurePass@2026';
    const hash = await hashPassword(plain);

    expect(hash).toBeDefined();
    expect(hash).toContain('$argon2id$');
    expect(hash).not.toEqual(plain);

    const isValid = await verifyPassword(hash, plain);
    expect(isValid).toBe(true);

    const isInvalid = await verifyPassword(hash, 'WrongPassword@123');
    expect(isInvalid).toBe(false);
  });

  it('should validate password strength according to security policy', () => {
    // Too short
    expect(validatePasswordStrength('Short1!').valid).toBe(false);

    // No uppercase
    expect(validatePasswordStrength('lowercase1!@#').valid).toBe(false);

    // No lowercase
    expect(validatePasswordStrength('UPPERCASE1!@#').valid).toBe(false);

    // No digits
    expect(validatePasswordStrength('NoDigitsHere!@#').valid).toBe(false);

    // No special characters
    expect(validatePasswordStrength('NoSpecialChars123').valid).toBe(false);

    // Valid strong password
    expect(validatePasswordStrength('ValidP@ssword123').valid).toBe(true);
  });

  it('should perform dummy password verification for timing resistance', async () => {
    const result = await dummyPasswordVerify();
    expect(result).toBe(false);
  });
});

