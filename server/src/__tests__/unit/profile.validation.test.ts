import { describe, it, expect } from 'vitest';
import {
  Step1PersonalSchema,
  Step3FamilySchema,
  Step5PreferencesSchema,
} from '../../modules/profile/profile.validation.js';
import { validateContent } from '../../modules/profile/contentModeration.js';
import { calculateServerCompleteness } from '../../modules/profile/profile.completeness.js';
import { encryptField, decryptField } from '../../utils/encryption.js';

describe('Step 2 Profile Validation, Moderation & Encryption', () => {
  it('enforces conditional children requirement when divorced, widowed, or separated', () => {
    const base = {
      maritalStatus: 'divorced',
      heightCm: 170,
      religion: 'hindu',
      motherTongue: 'Bengali',
      manglikStatus: 'no',
      diet: 'vegetarian',
      smoking: 'no',
      drinking: 'no',
      aboutYourself: 'Software engineer living in Kolkata, looking for a compatible life partner.',
      hasChildren: '',
    };
    const res = Step1PersonalSchema.safeParse(base);
    expect(res.success).toBe(false);

    const valid = Step1PersonalSchema.safeParse({ ...base, hasChildren: 'no' });
    expect(valid.success).toBe(true);
  });

  it('rejects married siblings exceeding total siblings', () => {
    const bad = Step3FamilySchema.safeParse({
      familyType: 'nuclear',
      familyStatus: 'Middle Class',
      familyValues: 'moderate',
      brothersCount: 1,
      marriedBrothersCount: 2,
      sistersCount: 0,
      marriedSistersCount: 0,
    });
    expect(bad.success).toBe(false);
  });

  it('rejects inverted age or height ranges in partner preferences', () => {
    const badAge = Step5PreferencesSchema.safeParse({
      partnerAgeMin: 32,
      partnerAgeMax: 25,
      partnerHeightMinCm: 160,
      partnerHeightMaxCm: 180,
    });
    expect(badAge.success).toBe(false);
  });

  it('blocks phone numbers, emails, links, UPI IDs, Aadhaar, and dowry words in free text', () => {
    expect(validateContent('Call me on 9876543210').isValid).toBe(false);
    expect(validateContent('Reach me at test@example.com').isValid).toBe(false);
    expect(validateContent('Visit https://mysite.in').isValid).toBe(false);
    expect(validateContent('Pay at user@oksbi').isValid).toBe(false);
    expect(validateContent('Expecting dowry and car').isValid).toBe(false);
    expect(validateContent('Aadhaar 1234 5678 9012').isValid).toBe(false);
    expect(validateContent('Family-oriented engineer who enjoys classical music and reading.').isValid).toBe(true);
  });

  it('encrypts and decrypts horoscope birthTime and birthPlace at column level', () => {
    const cipher = encryptField('06:45 AM');
    expect(cipher).toBeTruthy();
    expect(cipher).not.toContain('06:45 AM');
    expect(decryptField(cipher)).toBe('06:45 AM');
  });

  it('calculates server completeness without penalizing optional sensitive fields', () => {
    const result = calculateServerCompleteness({
      maritalStatus: 'never_married',
      heightCm: 172,
      religion: 'hindu',
      motherTongue: 'Bengali',
      diet: 'vegetarian',
      aboutYourself: 'Looking for a thoughtful partner with shared values.',
      educationCount: 1,
      careerCount: 1,
      familyType: 'nuclear',
      familyStatus: 'Middle Class',
      familyValues: 'moderate',
      country: 'India',
      state: 'West Bengal',
      district: 'Kolkata',
      city: 'Salt Lake',
      residenceType: 'own',
      partnerAgeMin: 24,
      partnerAgeMax: 30,
      partnerReligionsCount: 1,
    });
    expect(result.completenessPercent).toBe(100);
    expect(result.missingSections).toEqual([]);
  });
});
