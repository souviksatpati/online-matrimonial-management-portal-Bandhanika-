import { describe, it, expect } from 'vitest';
import {
  Step1PersonalSchema,
  Step2EducationCareerSchema,
  Step3FamilySchema,
  Step4AddressSchema,
  Step5PreferencesSchema,
  Step7ReviewSchema,
} from '../features/profile/schemas.js';

describe('Profile Zod Schemas & Validation Rules', () => {
  describe('Step 1: Personal Information Validation', () => {
    it('should validate complete personal info', () => {
      const validPersonal = {
        maritalStatus: 'never_married',
        heightCm: 172,
        weightKg: 68,
        religion: 'hindu',
        motherTongue: 'Bengali',
        manglikStatus: 'no',
        diet: 'vegetarian',
        smoking: 'no',
        drinking: 'no',
        aboutYourself: 'I am a grounded software engineer looking for a kind partner.',
        hobbies: ['Reading & Literature', 'Cooking & Baking'],
        willingToRelocate: 'yes',
        settleAbroad: 'open',
        citizenshipStatus: 'Indian citizen',
        openToInterCaste: 'yes',
        wantsChildren: 'yes',
        weddingTimeline: 'within_1_year',
        languagesKnown: ['Bengali', 'English', 'Hindi'],
      };

      const result = Step1PersonalSchema.safeParse(validPersonal);
      expect(result.success).toBe(true);
    });

    it('should enforce conditional children rule when divorced, widowed, or separated', () => {
      const divorcedWithoutChildrenInfo = {
        maritalStatus: 'divorced',
        heightCm: 170,
        religion: 'hindu',
        motherTongue: 'Bengali',
        manglikStatus: 'no',
        diet: 'non_vegetarian',
        smoking: 'no',
        drinking: 'no',
        aboutYourself: 'Looking for a fresh beginning with mutual respect.',
        hobbies: [],
        willingToRelocate: 'yes',
        settleAbroad: 'open',
        citizenshipStatus: 'Indian citizen',
        openToInterCaste: 'yes',
        wantsChildren: 'open',
        weddingTimeline: 'flexible',
        languagesKnown: ['English'],
        // hasChildren omitted!
      };

      const result = Step1PersonalSchema.safeParse(divorcedWithoutChildrenInfo);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('hasChildren'))).toBe(true);
      }
    });

    it('should pass divorced status when children details are provided', () => {
      const divorcedWithChildren = {
        maritalStatus: 'divorced',
        hasChildren: 'yes_living_together',
        childrenCount: 1,
        heightCm: 170,
        religion: 'hindu',
        motherTongue: 'Bengali',
        manglikStatus: 'no',
        diet: 'non_vegetarian',
        smoking: 'no',
        drinking: 'no',
        aboutYourself: 'Single parent looking for an understanding partner.',
        hobbies: [],
        willingToRelocate: 'yes',
        settleAbroad: 'open',
        citizenshipStatus: 'Indian citizen',
        openToInterCaste: 'yes',
        wantsChildren: 'open',
        weddingTimeline: 'flexible',
        languagesKnown: ['English'],
      };

      const result = Step1PersonalSchema.safeParse(divorcedWithChildren);
      expect(result.success).toBe(true);
    });

    it('should reject text containing personal contact numbers or dowry demands in bio', () => {
      const invalidBio = {
        maritalStatus: 'never_married',
        heightCm: 175,
        religion: 'hindu',
        motherTongue: 'Bengali',
        manglikStatus: 'no',
        diet: 'vegetarian',
        smoking: 'no',
        drinking: 'no',
        aboutYourself: 'Call me at 9876543210 for details or discuss dahej expectation.',
        hobbies: [],
        willingToRelocate: 'yes',
        settleAbroad: 'open',
        citizenshipStatus: 'Indian citizen',
        openToInterCaste: 'yes',
        wantsChildren: 'yes',
        weddingTimeline: 'within_1_year',
        languagesKnown: [],
      };

      const result = Step1PersonalSchema.safeParse(invalidBio);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('aboutYourself'))).toBe(true);
      }
    });
  });

  describe('Step 2: Education & Career Validation', () => {
    it('should require at least one education record and career record', () => {
      const invalidEduCareer = {
        educationList: [],
        careerList: [],
      };
      expect(Step2EducationCareerSchema.safeParse(invalidEduCareer).success).toBe(false);

      const validEduCareer = {
        educationList: [
          {
            id: 'edu_1',
            highestEducation: 'Bachelors',
            degree: 'B.Tech',
            college: 'MAKAUT',
          },
        ],
        careerList: [
          {
            id: 'car_1',
            occupation: 'Software Engineer',
            employmentType: 'private',
            designation: 'Lead Engineer',
            annualIncome: '₹15 - 25 Lakhs',
            workLocation: 'Kolkata',
            showIndustryOnly: false,
            revealIncomeToAcceptedOnly: false,
          },
        ],
      };
      expect(Step2EducationCareerSchema.safeParse(validEduCareer).success).toBe(true);
    });
  });

  describe('Step 4: Address & Location Validation', () => {
    it('should validate required address fields', () => {
      const validAddress = {
        country: 'India',
        state: 'West Bengal',
        district: 'Kolkata',
        city: 'Salt Lake',
        residenceType: 'own',
      };
      expect(Step4AddressSchema.safeParse(validAddress).success).toBe(true);

      const invalidAddress = {
        country: 'India',
        // missing state, district, city
      };
      expect(Step4AddressSchema.safeParse(invalidAddress).success).toBe(false);
    });
  });

  describe('Step 3: Family Information Validation', () => {
    it('should enforce that married brothers do not exceed total brothers', () => {
      const invalidSiblings = {
        familyType: 'nuclear',
        familyStatus: 'Middle Class',
        familyValues: 'moderate',
        brothersCount: 1,
        marriedBrothersCount: 2, // invalid: 2 > 1
        sistersCount: 1,
        marriedSistersCount: 1,
      };

      const result = Step3FamilySchema.safeParse(invalidSiblings);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('marriedBrothersCount'))).toBe(true);
      }
    });

    it('should pass when married brothers <= total brothers', () => {
      const validSiblings = {
        familyType: 'nuclear',
        familyStatus: 'Middle Class',
        familyValues: 'moderate',
        brothersCount: 2,
        marriedBrothersCount: 1,
        sistersCount: 2,
        marriedSistersCount: 2,
      };

      const result = Step3FamilySchema.safeParse(validSiblings);
      expect(result.success).toBe(true);
    });
  });

  describe('Step 5: Partner Preferences Validation', () => {
    it('should reject partner age range when max < min', () => {
      const invalidAgeRange = {
        partnerGender: 'female',
        partnerAgeMin: 28,
        partnerAgeMax: 24, // invalid: 24 < 28
        partnerHeightMinCm: 155,
        partnerHeightMaxCm: 175,
        partnerReligions: ['hindu'],
        partnerMotherTongues: ['Bengali'],
        partnerMaritalStatuses: ['never_married'],
        partnerEducations: [],
        partnerOccupations: [],
        partnerEmploymentTypes: [],
        partnerMinIncome: 'No preference / Open',
        partnerDiet: [],
        partnerSmoking: 'no',
        partnerDrinking: 'no',
        partnerManglik: 'no_preference',
        partnerHasChildren: 'no',
        partnerWantsChildren: 'yes',
        partnerWillingToRelocate: 'yes',
        partnerOpenToInterCaste: 'yes',
        partnerLanguages: [],
        partnerSettleAbroad: 'open',
        partnerVerifiedOnly: false,
        partnerPhotoOnly: true,
        partnerExcludeSameGotra: false,
      };

      const result = Step5PreferencesSchema.safeParse(invalidAgeRange);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('partnerAgeMax'))).toBe(true);
      }
    });
  });

  describe('Step 7: Review Declaration Validation', () => {
    it('should require applicant declaration confirmation', () => {
      expect(Step7ReviewSchema.safeParse({ accuracyConfirmed: false }).success).toBe(false);
      expect(Step7ReviewSchema.safeParse({ accuracyConfirmed: true }).success).toBe(true);
    });
  });
});
