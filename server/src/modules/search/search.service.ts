import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { AppError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { getExcludedUserIds } from './visibilityHelper.js';
import { signPhotoUrl } from '../photos/signedUrl.js';

const MAX_SEARCH_DEPTH = 200;

export const SearchQuerySchema = z.object({
  gender: z.string().optional(),
  ageMin: z.coerce.number().int().min(18).max(80).optional(),
  ageMax: z.coerce.number().int().min(18).max(80).optional(),
  heightMinCm: z.coerce.number().int().min(90).max(250).optional(),
  heightMaxCm: z.coerce.number().int().min(90).max(250).optional(),
  maritalStatus: z.string().optional(),
  religion: z.string().optional(),
  community: z.string().optional(),
  motherTongue: z.string().optional(),
  education: z.string().optional(),
  occupation: z.string().optional(),
  incomeRange: z.string().optional(),
  country: z.string().optional(),
  state: z.string().optional(),
  district: z.string().optional(),
  city: z.string().optional(),
  diet: z.string().optional(),
  verifiedOnly: z.preprocess((v) => v === 'true' || v === true, z.boolean().optional()),
  withPhoto: z.preprocess((v) => v === 'true' || v === true, z.boolean().optional()),
  recentlyActiveDays: z.coerce.number().int().min(1).max(90).optional(),
  newlyJoinedDays: z.coerce.number().int().min(1).max(90).optional(),
  sort: z.enum(['recently_joined', 'recently_active', 'relevance']).default('recently_joined'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(12),
});

export const SaveSearchSchema = z.object({
  name: z.string().trim().min(1, 'Search name is required').max(100),
  filters: z.record(z.unknown()),
});

export interface SearchCardDto {
  userId: string;
  matrimonyId: string;
  fullName: string;
  gender: string;
  age: number;
  heightCm: number | null;
  maritalStatus: string | null;
  religion: string | null;
  community: string | null;
  motherTongue: string | null;
  highestEducation: string | null;
  occupation: string | null;
  city: string | null;
  state: string | null;
  diet: string | null;
  aboutExcerpt: string | null;
  verificationLevel: number;
  verificationLabel: string;
  familyAssistedLabel: boolean;
  hasApprovedPhoto: boolean;
  mainPhotoUrl: string | null;
  mainPhotoBlurUrl: string | null;
  isDemo: boolean;
  isConnected: boolean;
}

export function formatDisplayName(
  fullName: string,
  nameDisplay?: string | null,
  isConnected = false
): string {
  const trimmed = (fullName || '').trim();
  if (!trimmed) return 'Member';
  if (isConnected || nameDisplay === 'full_name') return trimmed;

  const parts = trimmed.split(/\s+/);
  if (nameDisplay === 'initials_only') {
    return parts.map((p) => `${p[0]?.toUpperCase() || ''}.`).join(' ');
  }
  // Default: first name + last initial (e.g. "Aarav S.")
  if (parts.length === 1) return parts[0]!;
  const lastInitial = parts[parts.length - 1]![0]?.toUpperCase();
  return lastInitial ? `${parts[0]} ${lastInitial}.` : parts[0]!;
}

export function getVerificationBadgeLabel(level: number): string {
  if (level >= 4) return 'Work email verified';
  if (level === 3) return 'ID verified';
  if (level === 2) return 'Photo verified';
  if (level === 1) return 'Email verified';
  return 'Registered';
}

export function toSearchCard(
  row: {
    userId: string;
    matrimonyId: string;
    fullName: string;
    gender: string;
    age: number;
    heightCm: number | null;
    maritalStatus: string | null;
    religion: string | null;
    community?: string | null;
    motherTongue: string | null;
    highestEducation: string | null;
    occupation: string | null;
    city: string | null;
    state: string | null;
    diet: string | null;
    verificationLevel: number;
    familyAssistedLabel: boolean;
    hasApprovedPhoto: boolean;
    mainPhotoId: string | null;
  },
  viewerId: string,
  extra?: {
    aboutExcerpt?: string | null;
    mainPhotoBlurUrl?: string | null;
    isDemo?: boolean;
    isConnected?: boolean;
    nameDisplay?: string | null;
  }
): SearchCardDto {
  const isConnected = extra?.isConnected ?? false;
  return {
    userId: row.userId,
    matrimonyId: row.matrimonyId,
    fullName: formatDisplayName(row.fullName, extra?.nameDisplay, isConnected),
    gender: row.gender,
    age: row.age,
    heightCm: row.heightCm,
    maritalStatus: row.maritalStatus,
    religion: row.religion,
    community: row.community ?? null,
    motherTongue: row.motherTongue,
    highestEducation: row.highestEducation,
    occupation: row.occupation,
    city: row.city,
    state: row.state,
    diet: row.diet,
    aboutExcerpt: extra?.aboutExcerpt ?? null,
    verificationLevel: row.verificationLevel,
    verificationLabel: getVerificationBadgeLabel(row.verificationLevel),
    familyAssistedLabel: row.familyAssistedLabel,
    hasApprovedPhoto: row.hasApprovedPhoto,
    mainPhotoUrl: row.mainPhotoId ? signPhotoUrl(row.mainPhotoId, viewerId, 'card') : null,
    mainPhotoBlurUrl: extra?.mainPhotoBlurUrl ?? null,
    isDemo: extra?.isDemo ?? false,
    isConnected,
  };
}

export async function enrichSearchCards(
  rows: Array<Parameters<typeof toSearchCard>[0]>,
  viewerId: string
): Promise<SearchCardDto[]> {
  if (rows.length === 0) return [];
  const userIds = rows.map((r) => r.userId);
  const photoIds = rows.map((r) => r.mainPhotoId).filter((id): id is string => Boolean(id));

  const [users, photos, connections] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        isDemo: true,
        privacySetting: { select: { nameDisplay: true } },
        personalDetail: { select: { aboutYourself: true, community: true } },
      },
    }),
    photoIds.length > 0
      ? prisma.profilePhoto.findMany({
          where: { id: { in: photoIds } },
          select: { id: true, blurDataUrl: true },
        })
      : Promise.resolve([]),
    prisma.connection.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          { userA: viewerId, userB: { in: userIds } },
          { userB: viewerId, userA: { in: userIds } },
        ],
      },
      select: { userA: true, userB: true },
    }),
  ]);

  const userMap = new Map<string, (typeof users)[number]>(users.map((u: (typeof users)[number]) => [u.id, u]));
  const photoMap = new Map<string, string | null>(
    photos.map((p: { id: string; blurDataUrl: string | null }) => [p.id, p.blurDataUrl])
  );
  const connectedSet = new Set<string>(
    connections.map((c: { userA: string; userB: string }) =>
      c.userA === viewerId ? c.userB : c.userA
    )
  );

  return rows.map((row) => {
    const u = userMap.get(row.userId);
    const rawAbout = u?.personalDetail?.aboutYourself?.trim() || '';
    const aboutExcerpt = rawAbout ? (rawAbout.length > 140 ? `${rawAbout.slice(0, 137)}...` : rawAbout) : null;
    return toSearchCard(
      { ...row, community: row.community ?? u?.personalDetail?.community ?? null },
      viewerId,
      {
        aboutExcerpt,
        mainPhotoBlurUrl: row.mainPhotoId ? (photoMap.get(row.mainPhotoId) ?? null) : null,
        isDemo: u?.isDemo ?? false,
        isConnected: connectedSet.has(row.userId),
        nameDisplay: u?.privacySetting?.nameDisplay ?? 'first_initial',
      }
    );
  });
}

export class SearchService {
  async searchProfiles(viewerId: string, rawQuery: unknown) {
    const q = SearchQuerySchema.parse(rawQuery);

    const offset = (q.page - 1) * q.limit;
    if (offset >= MAX_SEARCH_DEPTH) {
      throw new AppError(
        `Maximum search depth of ${MAX_SEARCH_DEPTH} results reached. Please refine your filters.`,
        400
      );
    }

    const [excludedIds, viewerPref, viewerUser] = await Promise.all([
      getExcludedUserIds(viewerId),
      prisma.partnerPreference.findUnique({
        where: { userId: viewerId },
        select: { partnerGender: true },
      }),
      prisma.user.findUnique({
        where: { id: viewerId },
        select: { gender: true },
      }),
    ]);

    const oppositeGender =
      viewerUser?.gender === 'male'
        ? 'female'
        : viewerUser?.gender === 'female'
          ? 'male'
          : undefined;

    const effectiveGender =
      q.gender === 'all'
        ? undefined
        : q.gender && q.gender !== 'any'
          ? q.gender
          : viewerPref?.partnerGender && viewerPref.partnerGender !== 'any'
            ? viewerPref.partnerGender
            : oppositeGender;

    const where: Record<string, unknown> = {
      status: 'ACTIVE',
      userId: { notIn: Array.from(excludedIds) },
    };

    if (effectiveGender) where.gender = effectiveGender;
    if (q.ageMin !== undefined || q.ageMax !== undefined) {
      where.age = {
        ...(q.ageMin !== undefined && { gte: q.ageMin }),
        ...(q.ageMax !== undefined && { lte: q.ageMax }),
      };
    }
    if (q.heightMinCm !== undefined || q.heightMaxCm !== undefined) {
      where.heightCm = {
        ...(q.heightMinCm !== undefined && { gte: q.heightMinCm }),
        ...(q.heightMaxCm !== undefined && { lte: q.heightMaxCm }),
      };
    }
    if (q.maritalStatus) where.maritalStatus = q.maritalStatus;
    if (q.religion) where.religion = q.religion;
    if (q.community) where.community = { contains: q.community, mode: 'insensitive' };
    if (q.motherTongue) where.motherTongue = q.motherTongue;
    if (q.education) where.highestEducation = { contains: q.education, mode: 'insensitive' };
    if (q.occupation) where.occupation = { contains: q.occupation, mode: 'insensitive' };
    if (q.incomeRange) where.annualIncome = q.incomeRange;
    if (q.country) where.country = q.country;
    if (q.state) where.state = q.state;
    if (q.district) where.district = q.district;
    if (q.city) where.city = { contains: q.city, mode: 'insensitive' };
    if (q.diet) where.diet = q.diet;
    if (q.verifiedOnly) where.verificationLevel = { gte: 2 };
    if (q.withPhoto) where.hasApprovedPhoto = true;

    if (q.recentlyActiveDays) {
      where.lastActiveAt = {
        gte: new Date(Date.now() - q.recentlyActiveDays * 24 * 60 * 60 * 1000),
      };
    }
    if (q.newlyJoinedDays) {
      where.publishedAt = {
        gte: new Date(Date.now() - q.newlyJoinedDays * 24 * 60 * 60 * 1000),
      };
    }

    const orderBy =
      q.sort === 'recently_active'
        ? { lastActiveAt: 'desc' as const }
        : { publishedAt: 'desc' as const };

    const [rows, total] = await Promise.all([
      prisma.searchProfile.findMany({
        where,
        orderBy,
        skip: offset,
        take: q.limit,
      }),
      prisma.searchProfile.count({ where }),
    ]);

    return {
      items: await enrichSearchCards(rows, viewerId),
      total: Math.min(total, MAX_SEARCH_DEPTH),
      page: q.page,
      limit: q.limit,
    };
  }

  async lookupByMatrimonyId(viewerId: string, matrimonyId: string) {
    const excludedIds = await getExcludedUserIds(viewerId);
    const row = await prisma.searchProfile.findUnique({
      where: { matrimonyId: matrimonyId.trim().toUpperCase() },
    });

    if (!row || row.status !== 'ACTIVE' || excludedIds.has(row.userId)) {
      throw new NotFoundError('Profile not found or not available.');
    }

    const [enriched] = await enrichSearchCards([row], viewerId);
    return enriched!;
  }

  /**
   * Returns a single applicant's profile strictly enforcing owner visibility rules,
   * block rules, and hidden-from rules. NEVER returns email, mobile, full address,
   * PIN code, or horoscope data. Also records a profile view.
   */
  async getPublicProfile(viewerId: string, matrimonyId: string) {
    const excludedIds = await getExcludedUserIds(viewerId);

    const target = await prisma.user.findUnique({
      where: { matrimonyId: matrimonyId.trim().toUpperCase() },
      include: {
        profile: true,
        personalDetail: true,
        educationDetails: { orderBy: { displayOrder: 'asc' } },
        careerDetails: { orderBy: { displayOrder: 'asc' } },
        familyDetail: true,
        address: true,
        privacySetting: true,
        partnerPreference: { include: { values: true } },
        photos: {
          where: { status: 'approved', visibility: { in: ['everyone', 'connections'] } },
          orderBy: [{ isMain: 'desc' }, { displayOrder: 'asc' }],
        },
      },
    });

    if (!target || !target.profile || target.profile.status !== 'ACTIVE') {
      throw new NotFoundError('Profile not found or not active.');
    }

    if (target.id !== viewerId && excludedIds.has(target.id)) {
      throw new ForbiddenError('This profile is not accessible.');
    }

    // Record view if viewing someone else (deduped within 1 hour)
    if (target.id !== viewerId) {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recentView = await prisma.profileView.findFirst({
        where: {
          profileId: target.id,
          viewerId,
          viewedAt: { gte: oneHourAgo },
        },
      });
      if (!recentView) {
        await prisma.profileView.create({
          data: { profileId: target.id, viewerId },
        });
      }
    }

    const priv = target.privacySetting;
    const pd = target.personalDetail;
    const fd = target.familyDetail;
    const addr = target.address;
    const isEveryone = (v?: string | null) => !v || v === 'everyone';

    const age = (() => {
      const now = new Date();
      let a = now.getUTCFullYear() - target.dateOfBirth.getUTCFullYear();
      const m = now.getUTCMonth() - target.dateOfBirth.getUTCMonth();
      if (m < 0 || (m === 0 && now.getUTCDate() < target.dateOfBirth.getUTCDate())) a--;
      return a;
    })();

    const [uA, uB] = viewerId < target.id ? [viewerId, target.id] : [target.id, viewerId];
    const [shortlisted, activeConn, viewerRow] = await Promise.all([
      prisma.shortlistedProfile.findUnique({
        where: { userId_shortlistedUserId: { userId: viewerId, shortlistedUserId: target.id } },
      }),
      prisma.connection.findFirst({
        where: { userA: uA, userB: uB, status: 'ACTIVE' },
        select: { id: true },
      }),
      prisma.user.findUnique({
        where: { id: viewerId },
        include: { personalDetail: true, address: true },
      }),
    ]);

    const isConnected = Boolean(activeConn) || target.id === viewerId;
    const isVisible = (v?: string | null) => !v || v === 'everyone' || (isConnected && v === 'connections');
    void isVisible;

    // Compute "you match x of y" against target's partner preferences
    const tp = target.partnerPreference;
    let youMatchCount = 0;
    let totalCriteriaCount = 0;
    if (tp && viewerRow) {
      if (tp.ageMin !== null && tp.ageMax !== null && viewerRow.dateOfBirth) {
        totalCriteriaCount++;
        const vAge = (() => {
          const now = new Date();
          let a = now.getUTCFullYear() - viewerRow.dateOfBirth!.getUTCFullYear();
          const m = now.getUTCMonth() - viewerRow.dateOfBirth!.getUTCMonth();
          if (m < 0 || (m === 0 && now.getUTCDate() < viewerRow.dateOfBirth!.getUTCDate())) a--;
          return a;
        })();
        if (vAge >= tp.ageMin && vAge <= tp.ageMax) youMatchCount++;
      }
      if (tp.heightMinCm !== null && tp.heightMaxCm !== null && viewerRow.personalDetail?.heightCm) {
        totalCriteriaCount++;
        if (viewerRow.personalDetail.heightCm >= tp.heightMinCm && viewerRow.personalDetail.heightCm <= tp.heightMaxCm) {
          youMatchCount++;
        }
      }
      const prefReligions = (tp.values || []).filter((v: { fieldName: string }) => v.fieldName === 'religion').map((v: { value: string }) => v.value.toLowerCase());
      if (prefReligions.length > 0 && viewerRow.personalDetail?.religion) {
        totalCriteriaCount++;
        if (prefReligions.includes(viewerRow.personalDetail.religion.toLowerCase())) youMatchCount++;
      }
      const prefTongues = (tp.values || []).filter((v: { fieldName: string }) => v.fieldName === 'mother_tongue').map((v: { value: string }) => v.value.toLowerCase());
      if (prefTongues.length > 0 && viewerRow.personalDetail?.motherTongue) {
        totalCriteriaCount++;
        if (prefTongues.includes(viewerRow.personalDetail.motherTongue.toLowerCase())) youMatchCount++;
      }
      const prefMarital = (tp.values || []).filter((v: { fieldName: string }) => v.fieldName === 'marital_status').map((v: { value: string }) => v.value.toLowerCase());
      if (prefMarital.length > 0 && viewerRow.personalDetail?.maritalStatus) {
        totalCriteriaCount++;
        if (prefMarital.includes(viewerRow.personalDetail.maritalStatus.toLowerCase())) youMatchCount++;
      }
    }

    const visiblePhotos = target.photos.filter(
      (p: { visibility: string }) => p.visibility === 'everyone' || (isConnected && p.visibility === 'connections')
    );

    return {
      userId: target.id,
      matrimonyId: target.matrimonyId,
      fullName: formatDisplayName(target.fullName, priv?.nameDisplay, isConnected),
      isDemo: target.isDemo,
      isConnected,
      gender: target.gender,
      age,
      verificationLevel: target.verificationLevel,
      verificationLabel: getVerificationBadgeLabel(target.verificationLevel),
      familyAssisted: target.profile.familyAssistedLabel,
      isShortlisted: !!shortlisted,
      lastUpdatedAt: target.profile.updatedAt.toISOString(),
      partnerPreferenceSummary: tp
        ? {
            ageMin: tp.ageMin,
            ageMax: tp.ageMax,
            heightMinCm: tp.heightMinCm,
            heightMaxCm: tp.heightMaxCm,
            expectations: tp.partnerExpectations,
            youMatchCount,
            totalCriteriaCount,
          }
        : null,

      // Personal (respecting per-field visibility)
      maritalStatus: pd?.maritalStatus ?? null,
      heightCm: pd?.heightCm ?? null,
      weightKg: isEveryone(priv?.weightVisibility) ? (pd?.weightKg ?? null) : null,
      religion: pd?.religion ?? null,
      motherTongue: pd?.motherTongue ?? null,
      community: pd?.community ?? null,
      caste: isEveryone(priv?.casteVisibility) ? (pd?.caste ?? null) : null,
      subCaste: isEveryone(priv?.casteVisibility) ? (pd?.subCaste ?? null) : null,
      manglikStatus: pd?.manglikStatus ?? null,
      diet: pd?.diet ?? null,
      smoking: pd?.smoking ?? null,
      drinking: pd?.drinking ?? null,
      bloodGroup: isEveryone(priv?.bloodGroupVisibility) ? (pd?.bloodGroup ?? null) : null,
      disabilityInfo: isEveryone(priv?.disabilityVisibility) ? (pd?.disabilityInfo ?? null) : null,
      aboutYourself: pd?.aboutYourself ?? null,
      hobbies: pd?.hobbies ?? [],
      languagesKnown: pd?.languagesKnown ?? [],
      citizenshipStatus: isEveryone(priv?.citizenshipVisibility) ? (pd?.citizenshipStatus ?? null) : null,
      willingToRelocate: pd?.willingToRelocate ?? null,
      weddingTimeline: pd?.weddingTimeline ?? null,

      // Education & Career (respecting company & income privacy toggles)
      educationList: target.educationDetails.map((e: {
        id: string;
        highestEducation: string;
        degree: string;
        college: string;
        yearOfCompletion: string | null;
      }) => ({
        id: e.id,
        highestEducation: e.highestEducation,
        degree: e.degree,
        college: e.college,
        yearOfCompletion: e.yearOfCompletion,
      })),
      careerList: target.careerDetails.map((c: {
        id: string;
        occupation: string;
        employmentType: string;
        companyName: string | null;
        designation: string;
        annualIncome: string;
        workLocation: string;
        showIndustryOnly: boolean;
        revealIncomeToAcceptedOnly: boolean;
      }) => ({
        id: c.id,
        occupation: c.occupation,
        employmentType: c.employmentType,
        companyName:
          c.showIndustryOnly || !isEveryone(priv?.companyVisibility) ? null : c.companyName,
        designation: c.designation,
        annualIncome:
          c.revealIncomeToAcceptedOnly || !isEveryone(priv?.incomeVisibility)
            ? null
            : c.annualIncome,
        workLocation: c.workLocation,
      })),

      // Family (respecting familyVisibility; never exposes contact numbers)
      family: isEveryone(priv?.familyVisibility) && fd
        ? {
            familyType: fd.familyType,
            familyStatus: fd.familyStatus,
            familyValues: fd.familyValues,
            fatherOccupation: fd.fatherOccupation,
            motherOccupation: fd.motherOccupation,
            brothersCount: fd.brothersCount,
            marriedBrothersCount: fd.marriedBrothersCount,
            sistersCount: fd.sistersCount,
            marriedSistersCount: fd.marriedSistersCount,
            nativePlace: fd.nativePlace,
            aboutFamily: fd.aboutFamily,
          }
        : null,

      // Broad location only (NEVER pinCode or areaLocality)
      location: addr
        ? {
            country: addr.country,
            state: addr.state,
            district: addr.district,
            city: addr.city,
          }
        : null,

      // Approved public (or connection-visible) photos only (signed for viewer)
      photos: visiblePhotos.map((p: { id: string; isMain: boolean; isBlurred: boolean; blurDataUrl?: string | null }) => ({
        id: p.id,
        url: signPhotoUrl(p.id, viewerId, 'large'),
        cardUrl: signPhotoUrl(p.id, viewerId, 'card'),
        thumbnailUrl: signPhotoUrl(p.id, viewerId, 'thumb'),
        blurDataUrl: p.blurDataUrl ?? null,
        isMain: p.isMain,
        isBlurred: p.isBlurred,
      })),
    };
  }

  // ─── Saved Searches ──────────────────────────────────────────────────────────

  async saveSearch(userId: string, body: unknown) {
    const parsed = SaveSearchSchema.parse(body);
    return prisma.savedSearch.create({
      data: {
        userId,
        name: parsed.name,
        filters: parsed.filters,
      },
    });
  }

  async getSavedSearches(userId: string) {
    return prisma.savedSearch.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteSavedSearch(userId: string, id: string) {
    const existing = await prisma.savedSearch.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      throw new ForbiddenError('Saved search not found.');
    }
    await prisma.savedSearch.delete({ where: { id } });
    return { deleted: true };
  }
}

export const searchService = new SearchService();
