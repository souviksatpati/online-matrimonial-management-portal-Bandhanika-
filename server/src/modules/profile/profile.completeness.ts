/**
 * Server-Side Profile Completeness Calculator (PRD §4.3)
 * Does NOT penalize applicants for omitting optional sensitive fields
 * (such as caste, sub-caste, blood group, disability, or horoscope).
 */

export interface CompletenessInput {
  maritalStatus?: string | null;
  heightCm?: number | null;
  religion?: string | null;
  motherTongue?: string | null;
  diet?: string | null;
  aboutYourself?: string | null;
  educationCount: number;
  careerCount: number;
  familyType?: string | null;
  familyStatus?: string | null;
  familyValues?: string | null;
  country?: string | null;
  state?: string | null;
  district?: string | null;
  city?: string | null;
  residenceType?: string | null;
  partnerAgeMin?: number | null;
  partnerAgeMax?: number | null;
  partnerReligionsCount: number;
}

export interface CompletenessBreakdown {
  completenessPercent: number;
  missingSections: string[];
}

export function calculateServerCompleteness(input: CompletenessInput): CompletenessBreakdown {
  let score = 0;
  const missingSections: string[] = [];

  // Step 1: Personal (30%)
  let personalScore = 0;
  if (input.maritalStatus) personalScore += 5;
  if (input.heightCm && input.heightCm > 0) personalScore += 5;
  if (input.religion) personalScore += 5;
  if (input.motherTongue) personalScore += 5;
  if (input.diet) personalScore += 5;
  if (input.aboutYourself && input.aboutYourself.trim().length >= 20) personalScore += 5;
  score += personalScore;
  if (personalScore < 30) missingSections.push('Personal Information');

  // Step 2: Education & Career (25%)
  let eduCareerScore = 0;
  if (input.educationCount > 0) eduCareerScore += 12;
  if (input.careerCount > 0) eduCareerScore += 13;
  score += eduCareerScore;
  if (eduCareerScore < 25) missingSections.push('Education & Career');

  // Step 3: Family (15%)
  let familyScore = 0;
  if (input.familyType) familyScore += 5;
  if (input.familyStatus) familyScore += 5;
  if (input.familyValues) familyScore += 5;
  score += familyScore;
  if (familyScore < 15) missingSections.push('Family Information');

  // Step 4: Address & Location (15%)
  let addressScore = 0;
  if (input.country && input.state) addressScore += 5;
  if (input.district && input.city) addressScore += 5;
  if (input.residenceType) addressScore += 5;
  score += addressScore;
  if (addressScore < 15) missingSections.push('Address & Location');

  // Step 5: Partner Preferences (15%)
  let prefScore = 0;
  if (input.partnerAgeMin && input.partnerAgeMax) prefScore += 10;
  if (input.partnerReligionsCount > 0) prefScore += 5;
  score += prefScore;
  if (prefScore < 15) missingSections.push('Partner Preferences');

  return {
    completenessPercent: Math.min(score, 100),
    missingSections,
  };
}
