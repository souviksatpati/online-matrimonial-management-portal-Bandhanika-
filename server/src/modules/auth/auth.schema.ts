import { z } from 'zod';
import { CONSTANTS } from '../../config/constants.js';

// Helper to check 18+ years of age
const isAtLeast18YearsOld = (dobString: string): boolean => {
  const dob = new Date(dobString);
  if (isNaN(dob.getTime())) return false;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= CONSTANTS.MIN_REGISTRATION_AGE;
};

// Password complexity regex: 8+ chars, 1 upper, 1 lower, 1 digit, 1 special
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/;

// E.164 phone regex (e.g. +919876543210 or 10-digit Indian mobile prefixed with +91)
const mobileRegex = /^\+?[1-9]\d{7,14}$/;

export const RegisterSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please enter a valid email address')
      .max(254),
    mobile: z
      .string()
      .trim()
      .regex(mobileRegex, 'Please enter a valid mobile number with country code (e.g. +919876543210)'),
    password: z
      .string()
      .regex(
        passwordRegex,
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
      ),
    confirmPassword: z.string(),
    gender: z.enum(['male', 'female', 'other'], {
      errorMap: () => ({ message: 'Please select a valid gender option' }),
    }),
    dateOfBirth: z
      .string()
      .refine(
        (val) => isAtLeast18YearsOld(val),
        'You must be at least 18 years of age to register on this platform'
      ),
    profileFor: z.enum(CONSTANTS.PROFILE_FOR_VALUES, {
      errorMap: () => ({ message: 'Please select who this profile is for' }),
    }),
    termsAccepted: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms of Service to continue' }),
    }),
    privacyAccepted: z.literal(true, {
      errorMap: () => ({ message: 'You must acknowledge the Privacy Policy to continue' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const LoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Email or mobile number is required'),
  password: z.string().min(1, 'Password is required'),
});

export const MobileLoginRequestSchema = z.object({
  mobile: z
    .string()
    .trim()
    .regex(mobileRegex, 'Please enter a valid mobile number with country code'),
});

export const MobileLoginVerifySchema = z.object({
  mobile: z
    .string()
    .trim()
    .regex(mobileRegex, 'Please enter a valid mobile number'),
  otp: z.string().trim().length(6, 'Verification code must be 6 digits'),
});

export const VerifyEmailSchema = z.object({
  otp: z.string().trim().length(6, 'Verification code must be 6 digits'),
});

export const VerifyMobileSchema = z.object({
  otp: z.string().trim().length(6, 'Verification code must be 6 digits'),
});

export const ResendOtpSchema = z.object({
  channel: z.enum(['email', 'sms']),
});

export const ForgotPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Please enter your registered email or mobile number'),
});

export const ResetPasswordSchema = z.object({
  identifier: z.string().trim().min(1, 'Identifier is required'),
  otp: z.string().trim().length(6, 'Verification code must be 6 digits'),
  newPassword: z
    .string()
    .regex(
      passwordRegex,
      'New password must be at least 8 characters and include uppercase, lowercase, number, and special character'
    ),
  confirmNewPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: 'Passwords do not match',
  path: ['confirmNewPassword'],
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type MobileLoginRequestInput = z.infer<typeof MobileLoginRequestSchema>;
export type MobileLoginVerifyInput = z.infer<typeof MobileLoginVerifySchema>;
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;

export const GoogleCompleteSignupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters'),
  mobile: z
    .string()
    .trim()
    .regex(mobileRegex, 'Please enter a valid mobile number with country code (e.g. +919876543210)'),
  gender: z.enum(['male', 'female', 'other'], {
    errorMap: () => ({ message: 'Please select a valid gender option' }),
  }),
  dateOfBirth: z
    .string()
    .refine(
      (val) => isAtLeast18YearsOld(val),
      'You must be at least 18 years of age to register on this platform'
    ),
  profileFor: z.enum(CONSTANTS.PROFILE_FOR_VALUES, {
    errorMap: () => ({ message: 'Please select who this profile is for' }),
  }),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms of Service and confirm 18+ eligibility' }),
  }),
  privacyAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must acknowledge the Privacy Notice' }),
  }),
});

export type GoogleCompleteSignupInput = z.infer<typeof GoogleCompleteSignupSchema>;

