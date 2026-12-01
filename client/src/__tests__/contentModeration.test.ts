import { describe, it, expect } from 'vitest';
import { validateContent } from '../features/profile/contentModeration.js';

describe('Client-Side Content Moderation Rules', () => {
  it('should accept clean matrimonial bio and description text', () => {
    const clean = 'Warm, respectful individual who loves classical music, weekend travels, and spending quality time with family.';
    const result = validateContent(clean);
    expect(result.isValid).toBe(true);
    expect(result.issues.length).toBe(0);
  });

  it('should block 10-digit Indian phone numbers', () => {
    const textWithPhone = 'You can reach me directly on 9876543210 for quick response.';
    const result = validateContent(textWithPhone);
    expect(result.isValid).toBe(false);
    expect(result.issues.some((i) => i.toLowerCase().includes('phone number'))).toBe(true);
  });

  it('should block email addresses in public fields', () => {
    const textWithEmail = 'Drop me an email at applicant_test@example.com anytime.';
    const result = validateContent(textWithEmail);
    expect(result.isValid).toBe(false);
    expect(result.issues.some((i) => i.toLowerCase().includes('email'))).toBe(true);
  });

  it('should block external links and websites', () => {
    const textWithUrl = 'Check my portfolio at https://myweddingprofile.com or www.linkedin.com';
    const result = validateContent(textWithUrl);
    expect(result.isValid).toBe(false);
    expect(result.issues.some((i) => i.toLowerCase().includes('link'))).toBe(true);
  });

  it('should block social handles and UPI IDs', () => {
    const textWithSocial = 'Connect with me on insta: @priya_music or send to test@okaxis';
    const result = validateContent(textWithSocial);
    expect(result.isValid).toBe(false);
    expect(result.issues.length).toBeGreaterThanOrEqual(2);
  });

  it('should block dowry or financial demand language', () => {
    const textWithDowry = 'Looking for suitable family with dahej expectation of car and flat.';
    const result = validateContent(textWithDowry);
    expect(result.isValid).toBe(false);
    expect(result.issues.some((i) => i.toLowerCase().includes('dowry'))).toBe(true);
  });
});
