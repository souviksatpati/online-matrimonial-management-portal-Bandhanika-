import { z } from 'zod';
import { validateContent } from './contentModeration.js';

// Helper for moderated text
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

// Step 1: Personal Information Schema
export const Step1PersonalSchema = z
  .object({
    maritalStatus: z.string().min(1, 'Marital status is required'),
    heightCm: z.number({ invalid_type_error: 'Please enter a valid height' }).min(90, 'Height must be at least 90 cm').max(250, 'Height must be under 250 cm'),
    weightKg: z.number().nullable().optional(),
    religion: z.string().min(1, 'Religion is required'),
    motherTongue: z.string().min(1, 'Mother tongue is required'),
    community: z.string().optional(),
    caste: z.string().optional(),
    subCaste: z.string().optional(),
    manglikStatus: z.string().min(1, 'Manglik status is required'),
    diet: z.string().min(1, 'Diet preference is required'),
    smoking: z.string().min(1, 'Smoking habits required'),
    drinking: z.string().min(1, 'Drinking habits required'),
    bloodGroup: z.string().optional(),
    disabilityInfo: z.string().optional(),
    aboutYourself: moderatedText(500, 'About yourself'),
    hobbies: z.array(z.string()).default([]),
    otherHobbies: z.string().optional(),
    lifestyleDescription: moderatedText(500, 'Lifestyle description').optional(),
    hasChildren: z.string().optional(),
    childrenCount: z.number().optional(),
    childrenLivingWith: z.string().optional(),
    willingToRelocate: z.string().default('depends'),
    relocateLocation: z.string().optional(),
    settleAbroad: z.string().default('open'),
    citizenshipStatus: z.string().default('Indian citizen'),
    openToInterCaste: z.string().default('open'),
    wantsChildren: z.string().default('open'),
    weddingTimeline: z.string().default('flexible'),
    languagesKnown: z.array(z.string()).default([]),
    birthTime: z.string().optional(),
    birthPlace: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    // Conditional Children rule: Required only if divorced, widowed, or separated
    const requiresChildren = ['divorced', 'widowed', 'separated'].includes(data.maritalStatus);
    if (requiresChildren && (!data.hasChildren || data.hasChildren === '')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please specify whether you have children for divorced, widowed, or separated marital status',
        path: ['hasChildren'],
      });
    }
  });

// Step 2: Education and Career Schema
export const Step2EducationCareerSchema = z.object({
  educationList: z.array(
    z.object({
      id: z.string(),
      highestEducation: z.string().min(1, 'Education level is required'),
      degree: z.string().min(1, 'Degree or field of study is required'),
      college: z.string().min(1, 'College or university name is required'),
      yearOfCompletion: z.string().optional(),
      otherQualifications: z.string().optional(),
      description: moderatedText(300, 'Education notes').optional(),
    })
  ).min(1, 'Please add at least one education record'),
  careerList: z.array(
    z.object({
      id: z.string(),
      occupation: z.string().min(1, 'Occupation sector is required'),
      employmentType: z.string().min(1, 'Employment type is required'),
      companyName: z.string().optional().default(''),
      designation: z.string().min(1, 'Job designation is required'),
      annualIncome: z.string().min(1, 'Annual income range is required'),
      workLocation: z.string().min(1, 'Work city or location is required'),
      showIndustryOnly: z.boolean().default(false),
      revealIncomeToAcceptedOnly: z.boolean().default(false),
      description: moderatedText(300, 'Career notes').optional(),
    })
  ).min(1, 'Please add at least one career entry'),
  careerDescription: moderatedText(500, 'Career description').optional(),
});

// Step 3: Family Information Schema
export const Step3FamilySchema = z
  .object({
    fatherName: z.string().optional(),
    fatherOccupation: z.string().optional(),
    motherName: z.string().optional(),
    motherOccupation: z.string().optional(),
    familyType: z.string().min(1, 'Family type is required'),
    familyStatus: z.string().min(1, 'Family status is required'),
    familyValues: z.string().min(1, 'Family values required'),
    brothersCount: z.number().min(0, 'Cannot be negative').default(0),
    marriedBrothersCount: z.number().min(0, 'Cannot be negative').default(0),
    sistersCount: z.number().min(0, 'Cannot be negative').default(0),
    marriedSistersCount: z.number().min(0, 'Cannot be negative').default(0),
    familyResidence: z.string().optional(),
    nativePlace: z.string().optional(),
    aboutFamily: moderatedText(500, 'About family').optional(),
  })
  .superRefine((data, ctx) => {
    // Validate married <= total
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

// Step 4: Address and Location Schema
export const Step4AddressSchema = z.object({
  country: z.string().min(1, 'Country is required'),
  state: z.string().min(1, 'State is required'),
  district: z.string().min(1, 'District is required'),
  city: z.string().min(1, 'City or town is required'),
  areaLocality: z.string().optional(),
  pinCode: z.string().optional(),
  residenceType: z.string().min(1, 'Residence type is required'),
});

// Step 5: Partner Preferences Schema
export const Step5PreferencesSchema = z
  .object({
    partnerGender: z.string().default('any'),
    partnerAgeMin: z.number().min(18, 'Minimum partner age must be at least 18'),
    partnerAgeMax: z.number().max(80, 'Maximum age must be 80 or lower'),
    partnerHeightMinCm: z.number().min(90),
    partnerHeightMaxCm: z.number().max(250),
    partnerReligions: z.array(z.string()).default([]),
    partnerMotherTongues: z.array(z.string()).default([]),
    partnerCommunities: z.array(z.string()).optional(),
    partnerCastes: z.array(z.string()).optional(),
    partnerMaritalStatuses: z.array(z.string()).default([]),
    partnerEducations: z.array(z.string()).default([]),
    partnerOccupations: z.array(z.string()).default([]),
    partnerEmploymentTypes: z.array(z.string()).default([]),
    partnerMinIncome: z.string().default('No preference / Open'),
    partnerDiet: z.array(z.string()).default([]),
    partnerSmoking: z.string().default('no_preference'),
    partnerDrinking: z.string().default('no_preference'),
    partnerManglik: z.string().default('no_preference'),
    partnerHasChildren: z.string().default('open'),
    partnerWantsChildren: z.string().default('open'),
    partnerWillingToRelocate: z.string().default('open'),
    partnerOpenToInterCaste: z.string().default('open'),
    partnerLanguages: z.array(z.string()).default([]),
    partnerSettleAbroad: z.string().default('open'),
    partnerVerifiedOnly: z.boolean().default(false),
    partnerPhotoOnly: z.boolean().default(false),
    partnerExcludeSameGotra: z.boolean().default(false),
    partnerExpectations: moderatedText(500, 'Partner expectations').optional(),
    partnerDescription: moderatedText(500, 'Desired partner description').optional(),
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

// Step 6: Photos Schema
export const Step6PhotosSchema = z.object({
  photos: z.array(z.any()).max(6, 'You can upload up to 6 photos only'),
  photosConsent: z.boolean(),
});

// Step 7: Review and Publish Schema
export const Step7ReviewSchema = z.object({
  accuracyConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'You must confirm that the details provided are true and accurate' }),
  }),
});
