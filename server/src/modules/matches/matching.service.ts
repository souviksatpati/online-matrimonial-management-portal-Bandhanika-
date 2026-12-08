import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { getExcludedUserIds } from '../search/visibilityHelper.js';
import { toSearchCard, enrichSearchCards, SearchCardDto } from '../search/search.service.js';

export interface MatchingWeights {
  age: number;
  location: number;
  education: number;
  maritalStatus: number;
  religionCommunity: number;
  lifestyle: number;
  height: number;
  other: number;
}

export const DEFAULT_MATCH_WEIGHTS: MatchingWeights = {
  age: 20,
  location: 15,
  education: 15,
  maritalStatus: 15,
  religionCommunity: 10,
  lifestyle: 10,
  height: 5,
  other: 10,
};

export interface CandidateProfile {
  userId: string;
  gender: string;
  age: number;
  heightCm: number | null;
  maritalStatus: string | null;
  religion: string | null;
  motherTongue: string | null;
  highestEducation: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  diet: string | null;
  smoking: string | null;
  drinking: string | null;
  verificationLevel: number;
  hasApprovedPhoto: boolean;
}

export interface PreferenceSpec {
  partnerGender: string;
  ageMin: number;
  ageMax: number;
  agePriority: string;
  heightMinCm: number;
  heightMaxCm: number;
  heightPriority: string;
  religionPriority: string;
  maritalPriority: string;
  educationPriority: string;
  locationPriority: string;
  dietPriority: string;
  preferredState?: string | null;
  preferredCity?: string | null;
  smoking: string;
  drinking: string;
  verifiedOnly: boolean;
  photoOnly: boolean;
  values: Array<{ fieldName: string; value: string; priority: string }>;
}

/**
 * Pure directional preference scoring & must-have check (D10, PRD §6.2 & §6.4).
 */
export function evaluateDirectionalMatch(
  pref: PreferenceSpec | null,
  target: CandidateProfile,
  weights: MatchingWeights
): { passesMustHaves: boolean; score: number; matchedCriteria: string[] } {
  if (!pref) {
    return { passesMustHaves: true, score: 65, matchedCriteria: ['Open preferences'] };
  }

  // Gender filter
  if (pref.partnerGender && pref.partnerGender !== 'any' && target.gender !== pref.partnerGender) {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }

  if (pref.verifiedOnly && target.verificationLevel < 2) {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }

  if (pref.photoOnly && !target.hasApprovedPhoto) {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }

  const getValues = (field: string) =>
    pref.values.filter((v) => v.fieldName === field).map((v) => v.value.toLowerCase());

  let earned = 0;
  let totalWeight = 0;
  const matchedCriteria: string[] = [];

  // 1. Age
  totalWeight += weights.age;
  const ageOk = target.age >= pref.ageMin && target.age <= pref.ageMax;
  if (!ageOk && pref.agePriority === 'must_have') {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }
  if (ageOk) {
    earned += weights.age;
    matchedCriteria.push('Age range');
  }

  // 2. Height
  totalWeight += weights.height;
  const heightOk =
    target.heightCm !== null &&
    target.heightCm >= pref.heightMinCm &&
    target.heightCm <= pref.heightMaxCm;
  if (!heightOk && pref.heightPriority === 'must_have') {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }
  if (heightOk) {
    earned += weights.height;
    matchedCriteria.push('Height');
  }

  // 3. Location
  totalWeight += weights.location;
  const locOk =
    (!pref.preferredState || target.state?.toLowerCase() === pref.preferredState.toLowerCase()) &&
    (!pref.preferredCity || target.city?.toLowerCase() === pref.preferredCity.toLowerCase());
  if (!locOk && pref.locationPriority === 'must_have') {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }
  if (locOk && (pref.preferredState || pref.preferredCity)) {
    earned += weights.location;
    matchedCriteria.push('Location');
  } else if (!pref.preferredState && !pref.preferredCity) {
    earned += Math.round(weights.location * 0.7);
  }

  // 4. Education
  totalWeight += weights.education;
  const eduPrefs = getValues('education');
  const eduOk =
    eduPrefs.length === 0 ||
    (!!target.highestEducation && eduPrefs.includes(target.highestEducation.toLowerCase()));
  if (!eduOk && pref.educationPriority === 'must_have') {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }
  if (eduOk && eduPrefs.length > 0) {
    earned += weights.education;
    matchedCriteria.push('Education');
  } else if (eduPrefs.length === 0) {
    earned += Math.round(weights.education * 0.7);
  }

  // 5. Marital status
  totalWeight += weights.maritalStatus;
  const marPrefs = getValues('maritalStatus');
  const marOk =
    marPrefs.length === 0 ||
    (!!target.maritalStatus && marPrefs.includes(target.maritalStatus.toLowerCase()));
  if (!marOk && pref.maritalPriority === 'must_have') {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }
  if (marOk && marPrefs.length > 0) {
    earned += weights.maritalStatus;
    matchedCriteria.push('Marital status');
  } else if (marPrefs.length === 0) {
    earned += Math.round(weights.maritalStatus * 0.7);
  }

  // 6. Religion / Community
  totalWeight += weights.religionCommunity;
  const relPrefs = getValues('religion');
  const relOk =
    relPrefs.length === 0 ||
    (!!target.religion && relPrefs.includes(target.religion.toLowerCase()));
  if (!relOk && pref.religionPriority === 'must_have') {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }
  if (relOk && relPrefs.length > 0) {
    earned += weights.religionCommunity;
    matchedCriteria.push('Religion / Community');
  } else if (relPrefs.length === 0) {
    earned += Math.round(weights.religionCommunity * 0.7);
  }

  // 7. Lifestyle (diet / smoking / drinking)
  totalWeight += weights.lifestyle;
  const dietPrefs = getValues('diet');
  const dietOk =
    dietPrefs.length === 0 || (!!target.diet && dietPrefs.includes(target.diet.toLowerCase()));
  if (!dietOk && pref.dietPriority === 'must_have') {
    return { passesMustHaves: false, score: 0, matchedCriteria: [] };
  }
  const habitOk =
    (pref.smoking === 'no_preference' || !target.smoking || target.smoking === pref.smoking) &&
    (pref.drinking === 'no_preference' || !target.drinking || target.drinking === pref.drinking);
  if (dietOk && habitOk) {
    earned += weights.lifestyle;
    matchedCriteria.push('Lifestyle & diet');
  } else if (dietOk || habitOk) {
    earned += Math.round(weights.lifestyle * 0.5);
  }

  // 8. Other (mother tongue / verification bonus)
  totalWeight += weights.other;
  const tonguePrefs = getValues('motherTongue');
  const tongueOk =
    tonguePrefs.length === 0 ||
    (!!target.motherTongue && tonguePrefs.includes(target.motherTongue.toLowerCase()));
  if (tongueOk) {
    earned += weights.other;
    if (tonguePrefs.length > 0) matchedCriteria.push('Mother tongue');
  }

  const score = totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : 70;
  return { passesMustHaves: true, score, matchedCriteria };
}

/**
 * Two-way reciprocal matching (PRD §6.4, D10):
 * Recommends B to A ONLY if A passes B's must-have criteria as well.
 * Never reveals B's preferences or why B might have filtered A out.
 */
export function evaluateReciprocalMatch(
  prefA: PreferenceSpec | null,
  profileA: CandidateProfile,
  prefB: PreferenceSpec | null,
  profileB: CandidateProfile,
  weights: MatchingWeights,
  mutualThreshold = 60
): {
  eligible: boolean;
  score: number;
  isMutual: boolean;
  matchedCriteria: string[];
} {
  const ab = evaluateDirectionalMatch(prefA, profileB, weights);
  if (!ab.passesMustHaves) {
    return { eligible: false, score: 0, isMutual: false, matchedCriteria: [] };
  }

  const ba = evaluateDirectionalMatch(prefB, profileA, weights);
  if (!ba.passesMustHaves) {
    // Do NOT expose B's preferences; simply exclude from recommendations
    return { eligible: false, score: 0, isMutual: false, matchedCriteria: [] };
  }

  const reciprocalScore = Math.min(ab.score, ba.score);
  return {
    eligible: true,
    score: reciprocalScore,
    isMutual: reciprocalScore >= mutualThreshold,
    matchedCriteria: ab.matchedCriteria,
  };
}

export const NotInterestedSchema = z.object({
  targetUserId: z.string().min(1),
  reason: z.enum(['age', 'location', 'education', 'lifestyle', 'family', 'other']).optional(),
});

export interface MatchResultDto {
  profile: SearchCardDto;
  matchScore: number;
  isMutual: boolean;
  matchedCriteria: string[];
  disclaimer: string;
}

export class MatchingService {
  async getWeights(): Promise<MatchingWeights> {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'matching_weights' },
    });
    if (setting && setting.value && typeof setting.value === 'object') {
      return { ...DEFAULT_MATCH_WEIGHTS, ...(setting.value as Partial<MatchingWeights>) };
    }
    return DEFAULT_MATCH_WEIGHTS;
  }

  async getRecommendedMatches(viewerId: string, mutualOnly = false): Promise<MatchResultDto[]> {
    const weights = await this.getWeights();
    const excludedIds = await getExcludedUserIds(viewerId);

    // Also exclude profiles user marked "Not interested"
    const feedback = await prisma.matchFeedback.findMany({
      where: { userId: viewerId },
      select: { targetUserId: true },
    });
    for (const f of feedback) excludedIds.add(f.targetUserId);

    const viewerRow = await prisma.searchProfile.findUnique({ where: { userId: viewerId } });
    const viewerPref = await prisma.partnerPreference.findUnique({
      where: { userId: viewerId },
      include: { values: true },
    });

    const viewerCandidate: CandidateProfile = viewerRow || {
      userId: viewerId,
      gender: 'male',
      age: 26,
      heightCm: 170,
      maritalStatus: 'never_married',
      religion: null,
      motherTongue: null,
      highestEducation: null,
      country: 'India',
      state: null,
      city: null,
      diet: null,
      smoking: 'no',
      drinking: 'no',
      verificationLevel: 1,
      hasApprovedPhoto: false,
    };

    const candidates = await prisma.searchProfile.findMany({
      where: {
        status: 'ACTIVE',
        userId: { notIn: Array.from(excludedIds) },
      },
      take: 150,
      orderBy: { lastActiveAt: 'desc' },
    });

    const targetIds = candidates.map((c: { userId: string }) => c.userId);
    const targetPrefs = await prisma.partnerPreference.findMany({
      where: { userId: { in: targetIds } },
      include: { values: true },
    });
    const prefByUser = new Map<string, PreferenceSpec>();
    for (const p of targetPrefs) prefByUser.set(p.userId, p as PreferenceSpec);

    const results: MatchResultDto[] = [];
    for (const cand of candidates) {
      const targetPref = prefByUser.get(cand.userId) || null;
      const evalRes = evaluateReciprocalMatch(
        viewerPref as PreferenceSpec | null,
        viewerCandidate,
        targetPref,
        cand as CandidateProfile,
        weights
      );

      if (!evalRes.eligible) continue;
      if (mutualOnly && !evalRes.isMutual) continue;

      results.push({
        profile: toSearchCard(cand, viewerId),
        matchScore: evalRes.score,
        isMutual: evalRes.isMutual,
        matchedCriteria: evalRes.matchedCriteria,
        disclaimer: 'Preference similarity score only — not a guarantee of compatibility.',
      });
    }

    results.sort((a, b) => b.matchScore - a.matchScore);
    const enriched = await enrichSearchCards(
      results.map((r) => ({
        userId: r.profile.userId,
        matrimonyId: r.profile.matrimonyId,
        fullName: r.profile.fullName,
        gender: r.profile.gender,
        age: r.profile.age,
        heightCm: r.profile.heightCm,
        maritalStatus: r.profile.maritalStatus,
        religion: r.profile.religion,
        community: r.profile.community,
        motherTongue: r.profile.motherTongue,
        highestEducation: r.profile.highestEducation,
        occupation: r.profile.occupation,
        city: r.profile.city,
        state: r.profile.state,
        diet: r.profile.diet,
        verificationLevel: r.profile.verificationLevel,
        familyAssistedLabel: r.profile.familyAssistedLabel,
        hasApprovedPhoto: r.profile.hasApprovedPhoto,
        mainPhotoId: null,
      })),
      viewerId
    );
    const enrichedMap = new Map(enriched.map((c) => [c.userId, c]));
    return results.map((r) => {
      const e = enrichedMap.get(r.profile.userId);
      return e
        ? {
            ...r,
            profile: {
              ...e,
              mainPhotoUrl: r.profile.mainPhotoUrl,
            },
          }
        : r;
    });
  }

  /**
   * Daily Recommendations Job / Endpoint (10 to 20 per day, cached per batchDate).
   */
  async getDailyRecommendations(viewerId: string): Promise<MatchResultDto[]> {
    const today = new Date().toISOString().slice(0, 10);
    const existing = await prisma.dailyRecommendation.findMany({
      where: { userId: viewerId, batchDate: today },
      orderBy: { matchScore: 'desc' },
    });

    if (existing.length > 0) {
      const targetIds = existing.map((e: { targetUserId: string }) => e.targetUserId);
      const profiles = await prisma.searchProfile.findMany({
        where: { userId: { in: targetIds }, status: 'ACTIVE' },
      });
      const profileMap = new Map(profiles.map((p: { userId: string }) => [p.userId, p]));

      return existing
        .map((rec: { targetUserId: string; matchScore: number; isMutual: boolean; reasons: string[] }) => {
          const prof = profileMap.get(rec.targetUserId);
          if (!prof) return null;
          return {
            profile: toSearchCard(prof as Parameters<typeof toSearchCard>[0], viewerId),
            matchScore: rec.matchScore,
            isMutual: rec.isMutual,
            matchedCriteria: rec.reasons,
            disclaimer: 'Preference similarity score only — not a guarantee of compatibility.',
          };
        })
        .filter((x: MatchResultDto | null): x is MatchResultDto => x !== null);
    }

    const recommended = (await this.getRecommendedMatches(viewerId, false)).slice(0, 15);
    if (recommended.length > 0) {
      await prisma.dailyRecommendation.createMany({
        data: recommended.map((r) => ({
          userId: viewerId,
          targetUserId: r.profile.userId,
          matchScore: r.matchScore,
          isMutual: r.isMutual,
          reasons: r.matchedCriteria,
          batchDate: today,
        })),
        skipDuplicates: true,
      });
    }
    return recommended;
  }

  async getDiscoveryList(viewerId: string, listType: 'latest' | 'recently_joined' | 'verified' | 'recently_active') {
    const excludedIds = await getExcludedUserIds(viewerId);
    const where: Record<string, unknown> = {
      status: 'ACTIVE',
      userId: { notIn: Array.from(excludedIds) },
    };

    if (listType === 'verified') {
      where.verificationLevel = { gte: 2 };
    }

    const orderBy =
      listType === 'recently_active'
        ? { lastActiveAt: 'desc' as const }
        : { publishedAt: 'desc' as const };

    const rows = await prisma.searchProfile.findMany({
      where,
      orderBy,
      take: 20,
    });

    return enrichSearchCards(rows, viewerId);
  }

  async recordNotInterested(viewerId: string, body: unknown) {
    const parsed = NotInterestedSchema.parse(body);
    await prisma.matchFeedback.upsert({
      where: { userId_targetUserId: { userId: viewerId, targetUserId: parsed.targetUserId } },
      create: { userId: viewerId, targetUserId: parsed.targetUserId, reason: parsed.reason || 'other' },
      update: { reason: parsed.reason || 'other' },
    });
    return { saved: true };
  }
}

export const matchingService = new MatchingService();
