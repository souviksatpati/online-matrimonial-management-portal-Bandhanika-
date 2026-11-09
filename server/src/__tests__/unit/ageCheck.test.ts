import { describe, it, expect } from 'vitest';
import { RegisterSchema } from '../../modules/auth/auth.schema.js';

describe('18+ Registration Age Validation', () => {
  const getBaseValidPayload = () => ({
    fullName: 'Jane Doe',
    email: 'jane.doe@example.com',
    mobile: '+919876543210',
    password: 'SecurePassword@123',
    confirmPassword: 'SecurePassword@123',
    gender: 'female' as const,
    profileFor: 'self' as const,
    termsAccepted: true as const,
    privacyAccepted: true as const,
  });

  it('should accept applicants who are 18 or older', () => {
    const adultDate = new Date();
    adultDate.setFullYear(adultDate.getFullYear() - 22);

    const payload = {
      ...getBaseValidPayload(),
      dateOfBirth: adultDate.toISOString().split('T')[0]!,
    };

    const parsed = RegisterSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });

  it('should reject applicants who are under 18 years old', () => {
    const minorDate = new Date();
    minorDate.setFullYear(minorDate.getFullYear() - 17);

    const payload = {
      ...getBaseValidPayload(),
      dateOfBirth: minorDate.toISOString().split('T')[0]!,
    };

    const parsed = RegisterSchema.safeParse(payload);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.errors[0]?.message).toContain('at least 18 years of age');
    }
  });
});

