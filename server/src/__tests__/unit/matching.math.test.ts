import { describe, it, expect } from 'vitest';
import {
  evaluateDirectionalMatch,
  evaluateReciprocalMatch,
  DEFAULT_MATCH_WEIGHTS,
  CandidateProfile,
  PreferenceSpec,
} from '../../modules/matches/matching.service.js';

const profileA: CandidateProfile = {
  userId: 'userA',
  gender: 'male',
  age: 28,
  heightCm: 175,
  maritalStatus: 'never_married',
  religion: 'hindu',
  motherTongue: 'Bengali',
  highestEducation: 'Masters / Post Graduate',
  country: 'India',
  state: 'West Bengal',
  city: 'Salt Lake',
  diet: 'vegetarian',
  smoking: 'no',
  drinking: 'no',
  verificationLevel: 2,
  hasApprovedPhoto: true,
};

const profileB: CandidateProfile = {
  userId: 'userB',
  gender: 'female',
  age: 26,
  heightCm: 162,
  maritalStatus: 'never_married',
  religion: 'hindu',
  motherTongue: 'Bengali',
  highestEducation: 'Bachelors / Graduate',
  country: 'India',
  state: 'West Bengal',
  city: 'Salt Lake',
  diet: 'vegetarian',
  smoking: 'no',
  drinking: 'no',
  verificationLevel: 1,
  hasApprovedPhoto: true,
};

const prefA: PreferenceSpec = {
  partnerGender: 'female',
  ageMin: 23,
  ageMax: 29,
  agePriority: 'must_have',
  heightMinCm: 155,
  heightMaxCm: 175,
  heightPriority: 'preferred',
  religionPriority: 'preferred',
  maritalPriority: 'must_have',
  educationPriority: 'preferred',
  locationPriority: 'preferred',
  dietPriority: 'preferred',
  preferredState: 'West Bengal',
  preferredCity: 'Salt Lake',
  smoking: 'no',
  drinking: 'no',
  verifiedOnly: false,
  photoOnly: false,
  values: [
    { fieldName: 'religion', value: 'hindu', priority: 'preferred' },
    { fieldName: 'maritalStatus', value: 'never_married', priority: 'must_have' },
    { fieldName: 'motherTongue', value: 'Bengali', priority: 'preferred' },
    { fieldName: 'diet', value: 'vegetarian', priority: 'preferred' },
  ],
};

describe('Step 4 Matching Math & Reciprocal Rules', () => {
  it('computes weighted preference-similarity score accurately', () => {
    const res = evaluateDirectionalMatch(prefA, profileB, DEFAULT_MATCH_WEIGHTS);
    expect(res.passesMustHaves).toBe(true);
    expect(res.score).toBeGreaterThanOrEqual(80);
    expect(res.matchedCriteria).toContain('Age range');
    expect(res.matchedCriteria).toContain('Location');
  });

  it('enforces two-way reciprocal must-have filter without leaking B preferences', () => {
    const strictPrefB: PreferenceSpec = {
      ...prefA,
      partnerGender: 'male',
      ageMin: 30, // A is 28, so A fails B's must-have!
      ageMax: 35,
      agePriority: 'must_have',
    };

    const reciprocal = evaluateReciprocalMatch(prefA, profileA, strictPrefB, profileB, DEFAULT_MATCH_WEIGHTS);
    expect(reciprocal.eligible).toBe(false);
    expect(reciprocal.matchedCriteria).toEqual([]);
  });

  it('marks mutual match when both directional scores meet threshold', () => {
    const prefB: PreferenceSpec = {
      ...prefA,
      partnerGender: 'male',
      ageMin: 25,
      ageMax: 32,
    };

    const reciprocal = evaluateReciprocalMatch(prefA, profileA, prefB, profileB, DEFAULT_MATCH_WEIGHTS, 60);
    expect(reciprocal.eligible).toBe(true);
    expect(reciprocal.isMutual).toBe(true);
    expect(reciprocal.score).toBeGreaterThanOrEqual(60);
  });
});
