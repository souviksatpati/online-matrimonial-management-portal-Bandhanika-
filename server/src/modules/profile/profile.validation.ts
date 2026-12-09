import { z } from 'zod';
import { validateContent } from './contentModeration.js';

export const FieldVisibilityEnum = z.enum(['everyone', 'connections', 'only_me']);
export const PreferencePriorityEnum = z.enum(['must_have', 'preferred', 'no_preference']);

const moderatedText = (maxChars: number, label: string) =>
  z
    .string()
    .max(maxChars, `${label} must be under ${maxChars} characters`)
    .superRefine((val, ctx) => {
      if (!val) return;
      const result = validateContent(val);
      if (!result.isValid) {
        result.issues.forEach((issue) => {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: issue,
          });
        });
      }
    });

export const Step1PersonalSchema = z
  .object({
    maritalStatus: z.string().min(1, 'Marital status is required'),
    heightCm: z
      .number({ invalid_type_error: 'Please enter a valid height' })
      .min(90, 'Height must be at least 90 cm')
      .max(250, 'Height must be under 250 cm'),
    heightFtIn: z.string().optional(),
    weightKg: z.number().min(30).max(250).nullable().optional(),
    weightVisibility: FieldVisibilityEnum.default('everyone'),
    religion: z.string().min(1, 'Religion is required'),
    motherTongue: z.string().min(1, 'Mother tongue is required'),
    community: z.string().max(80).optional().default(''),
    caste: z.string().max(80).optional().default(''),
    subCaste: z.string().max(80).optional().default(''),
    casteVisibility: FieldVisibilityEnum.default('everyone'),
    religionDetails: z
      .object({
        gotra: z.string().max(80).optional().default(''),
        sect: z.string().max(80).optional().default(''),
        denomination: z.string().max(80).optional().default(''),
      })
      .optional(),
    manglikStatus: z.string().min(1, 'Manglik status is required'),
    diet: z.string().min(1, 'Diet preference is required'),
    smoking: z.string().min(1, 'Smoking habits required'),
    drinking: z.string().min(1, 'Drinking habits required'),
    bloodGroup: z.string().max(10).optional().default(''),
    bloodGroupVisibility: FieldVisibilityEnum.default('connections'),
    disabilityInfo: moderatedText(250, 'Disability info').optional().default(''),
    disabilityVisibility: FieldVisibilityEnum.default('only_me'),
    aboutYourself: moderatedText(500, 'About yourself'),
    hobbies: z.array(z.string().max(60)).max(20).default([]),
    otherHobbies: moderatedText(250, 'Other hobbies').optional().default(''),
    lifestyleDescription: moderatedText(500, 'Lifestyle description').optional().default(''),
    hasChildren: z.string().optional().default('no'),
    childrenCount: z.number().min(0).max(20).optional().default(0),
    childrenLivingWith: z.string().max(40).optional().default('no'),
    childrenVisibility: FieldVisibilityEnum.default('only_me'),
    willingToRelocate: z.string().default('depends'),
    relocateLocation: z.string().max(120).optional().default(''),
    settleAbroad: z.string().default('open'),
    citizenshipStatus: z.string().max(60).default('Indian citizen'),
    citizenshipVisibility: FieldVisibilityEnum.default('everyone'),
    openToInterCaste: z.string().default('open'),
    wantsChildren: z.string().default('open'),
    weddingTimeline: z.string().default('flexible'),
    languagesKnown: z.array(z.string().max(50)).max(20).default([]),
    birthTime: z.string().max(40).optional().default(''),
    birthPlace: z.string().max(120).optional().default(''),
    birthVisibility: FieldVisibilityEnum.default('only_me'),
  })
  .superRefine((data, ctx) => {
    const requiresChildren = ['divorced', 'widowed', 'separated'].includes(data.maritalStatus);
    if (requiresChildren && (!data.hasChildren || data.hasChildren === '')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please specify whether you have children for divorced, widowed, or separated marital status',
        path: ['hasChildren'],
      });
    }
  });

export const EducationItemSchema = z.object({
  id: z.string().optional(),
  highestEducation: z.string().min(1, 'Education level is required').max(100),
  degree: z.string().min(1, 'Degree or field of study is required').max(120),
  college: z.string().min(1, 'College or university name is required').max(160),
  yearOfCompletion: z.string().max(10).optional().default(''),
  otherQualifications: moderatedText(200, 'Other qualifications').optional().default(''),
  description: moderatedText(300, 'Education notes').optional().default(''),
});

export const CareerItemSchema = z.object({
  id: z.string().optional(),
  occupation: z.string().min(1, 'Occupation sector is required').max(120),
  employmentType: z.string().min(1, 'Employment type is required').max(40),
  companyName: z.string().max(160).optional().default(''),
  designation: z.string().min(1, 'Job designation is required').max(120),
  annualIncome: z.string().min(1, 'Annual income range is required').max(60),
  workLocation: z.string().min(1, 'Work city or location is required').max(120),
  showIndustryOnly: z.boolean().default(false),
  revealIncomeToAcceptedOnly: z.boolean().default(false),
  description: moderatedText(300, 'Career notes').optional().default(''),
});

export const Step2EducationCareerSchema = z.object({
  educationList: z.array(EducationItemSchema).min(1, 'Please add at least one education record').max(10),
  careerList: z.array(CareerItemSchema).min(1, 'Please add at least one career entry').max(10),
  careerDescription: moderatedText(500, 'Career description').optional().default(''),
  incomeVisibility: FieldVisibilityEnum.default('everyone'),
  companyVisibility: FieldVisibilityEnum.default('everyone'),
});

export const Step3FamilySchema = z
  .object({
    fatherName: moderatedText(120, 'Father name').optional().default(''),
    fatherOccupation: moderatedText(120, 'Father occupation').optional().default(''),
    motherName: moderatedText(120, 'Mother name').optional().default(''),
    motherOccupation: moderatedText(120, 'Mother occupation').optional().default(''),
    familyType: z.string().min(1, 'Family type is required'),
    familyStatus: z.string().min(1, 'Family status is required'),
    familyValues: z.string().min(1, 'Family values required'),
    brothersCount: z.number().int().min(0, 'Cannot be negative').max(20).default(0),
    marriedBrothersCount: z.number().int().min(0, 'Cannot be negative').max(20).default(0),
    sistersCount: z.number().int().min(0, 'Cannot be negative').max(20).default(0),
    marriedSistersCount: z.number().int().min(0, 'Cannot be negative').max(20).default(0),
    familyResidence: moderatedText(120, 'Family residence').optional().default(''),
    nativePlace: moderatedText(120, 'Native place').optional().default(''),
    aboutFamily: moderatedText(500, 'About family').optional().default(''),
    familyVisibility: FieldVisibilityEnum.default('everyone'),
  })
  .superRefine((data, ctx) => {
    if (data.marriedBrothersCount > data.brothersCount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Married brothers cannot exceed total brothers',
        path: ['marriedBrothersCount'],
      });
    }
    if (data.marriedSistersCount > data.sistersCount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Married sisters cannot exceed total sisters',
        path: ['marriedSistersCount'],
      });
    }
  });

export const Step4AddressSchema = z.object({
  country: z.string().min(1, 'Country is required').max(80),
  state: z.string().min(1, 'State is required').max(80),
  district: z.string().min(1, 'District is required').max(80),
  city: z.string().min(1, 'City or town is required').max(80),
  areaLocality: moderatedText(120, 'Area / Locality').optional().default(''),
  pinCode: z
    .string()
    .max(12)
    .regex(/^(\d{6})?$/, 'PIN code must be 6 digits')
    .optional()
    .default(''),
  residenceType: z.string().min(1, 'Residence type is required').max(40),
});

export const Step5PreferencesSchema = z
  .object({
    partnerGender: z.string().default('any'),
    partnerAgeMin: z.number().int().min(18, 'Minimum partner age must be at least 18').max(80),
    partnerAgeMax: z.number().int().min(18).max(80, 'Maximum age must be 80 or lower'),
    partnerAgePriority: PreferencePriorityEnum.default('preferred'),
    partnerHeightMinCm: z.number().int().min(90).max(250),
    partnerHeightMaxCm: z.number().int().min(90).max(250),
    partnerHeightPriority: PreferencePriorityEnum.default('preferred'),
    partnerReligions: z.array(z.string().max(60)).default([]),
    partnerReligionPriority: PreferencePriorityEnum.default('preferred'),
    partnerMotherTongues: z.array(z.string().max(60)).default([]),
    partnerMotherTonguePriority: PreferencePriorityEnum.default('preferred'),
    partnerCommunities: z.array(z.string().max(80)).optional().default([]),
    partnerCastes: z.array(z.string().max(80)).optional().default([]),
    partnerMaritalStatuses: z.array(z.string().max(40)).default([]),
    partnerMaritalPriority: PreferencePriorityEnum.default('preferred'),
    partnerEducations: z.array(z.string().max(100)).default([]),
    partnerEducationPriority: PreferencePriorityEnum.default('preferred'),
    partnerOccupations: z.array(z.string().max(100)).default([]),
    partnerEmploymentTypes: z.array(z.string().max(60)).default([]),
    partnerMinIncome: z.string().max(60).default('No preference / Open'),
    partnerIncomePriority: PreferencePriorityEnum.default('no_preference'),
    partnerLocations: z
      .object({
        country: z.string().max(80).optional().default(''),
        state: z.string().max(80).optional().default(''),
        district: z.string().max(80).optional().default(''),
        city: z.string().max(80).optional().default(''),
      })
      .optional()
      .default({}),
    partnerLocationPriority: PreferencePriorityEnum.default('no_preference'),
    partnerDiet: z.array(z.string().max(40)).default([]),
    partnerDietPriority: PreferencePriorityEnum.default('no_preference'),
    partnerSmoking: z.string().default('no_preference'),
    partnerDrinking: z.string().default('no_preference'),
    partnerManglik: z.string().default('no_preference'),
    partnerHasChildren: z.string().default('open'),
    partnerWantsChildren: z.string().default('open'),
    partnerWillingToRelocate: z.string().default('open'),
    partnerOpenToInterCaste: z.string().default('open'),
    partnerLanguages: z.array(z.string().max(50)).default([]),
    partnerSettleAbroad: z.string().default('open'),
    partnerVerifiedOnly: z.boolean().default(false),
    partnerPhotoOnly: z.boolean().default(false),
    partnerExcludeSameGotra: z.boolean().default(false),
    partnerExpectations: moderatedText(500, 'Partner expectations').optional().default(''),
    partnerDescription: moderatedText(500, 'Desired partner description').optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.partnerAgeMax < data.partnerAgeMin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Maximum partner age must be greater than or equal to minimum age',
        path: ['partnerAgeMax'],
      });
    }
    if (data.partnerHeightMaxCm < data.partnerHeightMinCm) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Maximum partner height must be greater than or equal to minimum height',
        path: ['partnerHeightMaxCm'],
      });
    }
  });

export const PublishProfileSchema = z.object({
  accuracyConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'You must confirm that the details provided are true and accurate' }),
  }),
});

/**
 * Partial draft schema for autosave (runs content moderation on any provided free-text fields
 * and structural/range checks when fields are supplied).
 */
export const PartialProfileDraftSchema = z
  .object({
    maritalStatus: z.string().max(30).optional(),
    heightCm: z.number().min(90).max(250).nullable().optional(),
    heightFtIn: z.string().max(16).optional(),
    weightKg: z.number().min(30).max(250).nullable().optional(),
    weightVisibility: FieldVisibilityEnum.optional(),
    religion: z.string().max(50).optional(),
    motherTongue: z.string().max(50).optional(),
    community: z.string().max(80).optional(),
    caste: z.string().max(80).optional(),
    subCaste: z.string().max(80).optional(),
    casteVisibility: FieldVisibilityEnum.optional(),
    religionDetails: z
      .object({
        gotra: z.string().max(80).optional(),
        sect: z.string().max(80).optional(),
        denomination: z.string().max(80).optional(),
      })
      .optional(),
    manglikStatus: z.string().max(30).optional(),
    diet: z.string().max(40).optional(),
    smoking: z.string().max(30).optional(),
    drinking: z.string().max(30).optional(),
    bloodGroup: z.string().max(10).optional(),
    bloodGroupVisibility: FieldVisibilityEnum.optional(),
    disabilityInfo: moderatedText(250, 'Disability info').optional(),
    disabilityVisibility: FieldVisibilityEnum.optional(),
    aboutYourself: moderatedText(500, 'About yourself').optional(),
    hobbies: z.array(z.string().max(60)).optional(),
    otherHobbies: moderatedText(250, 'Other hobbies').optional(),
    lifestyleDescription: moderatedText(500, 'Lifestyle description').optional(),
    hasChildren: z.string().max(20).optional(),
    childrenCount: z.number().min(0).max(20).optional(),
    childrenLivingWith: z.string().max(40).optional(),
    childrenVisibility: FieldVisibilityEnum.optional(),
    willingToRelocate: z.string().max(20).optional(),
    relocateLocation: z.string().max(120).optional(),
    settleAbroad: z.string().max(20).optional(),
    citizenshipStatus: z.string().max(60).optional(),
    citizenshipVisibility: FieldVisibilityEnum.optional(),
    openToInterCaste: z.string().max(30).optional(),
    wantsChildren: z.string().max(30).optional(),
    weddingTimeline: z.string().max(40).optional(),
    languagesKnown: z.array(z.string().max(50)).optional(),
    birthTime: z.string().max(40).optional(),
    birthPlace: z.string().max(120).optional(),
    birthVisibility: FieldVisibilityEnum.optional(),

    educationList: z.array(EducationItemSchema).max(10).optional(),
    careerList: z.array(CareerItemSchema).max(10).optional(),
    careerDescription: moderatedText(500, 'Career description').optional(),
    incomeVisibility: FieldVisibilityEnum.optional(),
    companyVisibility: FieldVisibilityEnum.optional(),

    fatherName: moderatedText(120, 'Father name').optional(),
    fatherOccupation: moderatedText(120, 'Father occupation').optional(),
    motherName: moderatedText(120, 'Mother name').optional(),
    motherOccupation: moderatedText(120, 'Mother occupation').optional(),
    familyType: z.string().max(40).optional(),
    familyStatus: z.string().max(60).optional(),
    familyValues: z.string().max(40).optional(),
    brothersCount: z.number().int().min(0).max(20).optional(),
    marriedBrothersCount: z.number().int().min(0).max(20).optional(),
    sistersCount: z.number().int().min(0).max(20).optional(),
    marriedSistersCount: z.number().int().min(0).max(20).optional(),
    familyResidence: moderatedText(120, 'Family residence').optional(),
    nativePlace: moderatedText(120, 'Native place').optional(),
    aboutFamily: moderatedText(500, 'About family').optional(),
    familyVisibility: FieldVisibilityEnum.optional(),

    country: z.string().max(80).optional(),
    state: z.string().max(80).optional(),
    district: z.string().max(80).optional(),
    city: z.string().max(80).optional(),
    areaLocality: moderatedText(120, 'Area / Locality').optional(),
    pinCode: z.string().max(12).optional(),
    residenceType: z.string().max(40).optional(),

    partnerGender: z.string().max(20).optional(),
    partnerAgeMin: z.number().int().min(18).max(80).optional(),
    partnerAgeMax: z.number().int().min(18).max(80).optional(),
    partnerAgePriority: PreferencePriorityEnum.optional(),
    partnerHeightMinCm: z.number().int().min(90).max(250).optional(),
    partnerHeightMaxCm: z.number().int().min(90).max(250).optional(),
    partnerHeightPriority: PreferencePriorityEnum.optional(),
    partnerReligions: z.array(z.string().max(60)).optional(),
    partnerReligionPriority: PreferencePriorityEnum.optional(),
    partnerMotherTongues: z.array(z.string().max(60)).optional(),
    partnerMotherTonguePriority: PreferencePriorityEnum.optional(),
    partnerCommunities: z.array(z.string().max(80)).optional(),
    partnerCastes: z.array(z.string().max(80)).optional(),
    partnerMaritalStatuses: z.array(z.string().max(40)).optional(),
    partnerMaritalPriority: PreferencePriorityEnum.optional(),
    partnerEducations: z.array(z.string().max(100)).optional(),
    partnerEducationPriority: PreferencePriorityEnum.optional(),
    partnerOccupations: z.array(z.string().max(100)).optional(),
    partnerEmploymentTypes: z.array(z.string().max(60)).optional(),
    partnerMinIncome: z.string().max(60).optional(),
    partnerIncomePriority: PreferencePriorityEnum.optional(),
    partnerLocations: z
      .object({
        country: z.string().max(80).optional(),
        state: z.string().max(80).optional(),
        district: z.string().max(80).optional(),
        city: z.string().max(80).optional(),
      })
      .optional(),
    partnerLocationPriority: PreferencePriorityEnum.optional(),
    partnerDiet: z.array(z.string().max(40)).optional(),
    partnerDietPriority: PreferencePriorityEnum.optional(),
    partnerSmoking: z.string().max(20).optional(),
    partnerDrinking: z.string().max(20).optional(),
    partnerManglik: z.string().max(20).optional(),
    partnerHasChildren: z.string().max(20).optional(),
    partnerWantsChildren: z.string().max(20).optional(),
    partnerWillingToRelocate: z.string().max(20).optional(),
    partnerOpenToInterCaste: z.string().max(20).optional(),
    partnerLanguages: z.array(z.string().max(50)).optional(),
    partnerSettleAbroad: z.string().max(20).optional(),
    partnerVerifiedOnly: z.boolean().optional(),
    partnerPhotoOnly: z.boolean().optional(),
    partnerExcludeSameGotra: z.boolean().optional(),
    partnerExpectations: moderatedText(500, 'Partner expectations').optional(),
    partnerDescription: moderatedText(500, 'Desired partner description').optional(),

    accuracyConfirmed: z.boolean().optional(),
    currentStep: z.number().int().min(1).max(7).optional(),
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100).optional(),
    mobile: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || /^\+\d{1,4}\d{6,14}$/.test(val),
        'Please enter a valid mobile number with country code (e.g. +919876543210)'
      ),
    whatsappNumber: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || /^\+\d{1,4}\d{6,14}$/.test(val),
        'Please enter a valid WhatsApp number with country code (e.g. +919876543210)'
      ),
    profileFor: z.enum(['self', 'parent', 'guardian', 'sibling', 'relative', 'other']).optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    dateOfBirth: z
      .string()
      .optional()
      .refine((val) => {
        if (!val) return true;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
        const dob = new Date(`${val}T00:00:00Z`);
        if (isNaN(dob.getTime())) return false;
        const today = new Date();
        if (dob > today) return false;
        let age = today.getUTCFullYear() - dob.getUTCFullYear();
        const m = today.getUTCMonth() - dob.getUTCMonth();
        if (m < 0 || (m === 0 && today.getUTCDate() < dob.getUTCDate())) age--;
        return age >= 18 && age <= 80;
      }, 'Please enter a valid date of birth (4-digit year, age 18 to 80)'),
  })
  .superRefine((data, ctx) => {
    if (
      data.brothersCount !== undefined &&
      data.marriedBrothersCount !== undefined &&
      data.marriedBrothersCount > data.brothersCount
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Married brothers cannot exceed total brothers',
        path: ['marriedBrothersCount'],
      });
    }
    if (
      data.sistersCount !== undefined &&
      data.marriedSistersCount !== undefined &&
      data.marriedSistersCount > data.sistersCount
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Married sisters cannot exceed total sisters',
        path: ['marriedSistersCount'],
      });
    }
    if (
      data.partnerAgeMin !== undefined &&
      data.partnerAgeMax !== undefined &&
      data.partnerAgeMax < data.partnerAgeMin
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Maximum partner age must be greater than or equal to minimum age',
        path: ['partnerAgeMax'],
      });
    }
    if (
      data.partnerHeightMinCm !== undefined &&
      data.partnerHeightMaxCm !== undefined &&
      data.partnerHeightMaxCm < data.partnerHeightMinCm
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Maximum partner height must be greater than or equal to minimum height',
        path: ['partnerHeightMaxCm'],
      });
    }
  });

export const MobileOtpRequestSchema = z.object({
  mobile: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{7,14}$/, 'Please enter a valid mobile number with country code (e.g. +919876543210)'),
});

export const MobileOtpVerifySchema = z.object({
  otp: z.string().trim().length(6, 'Verification code must be 6 digits'),
});
