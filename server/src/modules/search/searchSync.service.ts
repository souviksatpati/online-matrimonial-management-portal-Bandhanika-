import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';

function computeAge(dob: Date): number {
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age--;
  }
  return age;
}

/**
 * Projects ONLY search-safe fields into `search_profiles` read model (PRD §14.6).
 * Private fields (email, mobile, street/PIN, family names, encrypted horoscope)
 * are NEVER stored in `search_profiles`.
 */
export async function syncSearchProfile(userId: string, db: typeof prisma = prisma): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      personalDetail: true,
      educationDetails: { orderBy: { displayOrder: 'asc' }, take: 1 },
      careerDetails: { orderBy: { displayOrder: 'asc' }, take: 1 },
      address: true,
      photos: {
        where: { status: { in: config.AUTO_APPROVE_PHOTOS ? ['approved', 'pending_scan'] : ['approved'] } },
        orderBy: [{ isMain: 'desc' }, { displayOrder: 'asc' }],
        take: 1,
      },
    },
  });

  if (!user || !user.profile) return;

  const pd = user.personalDetail;
  const edu = user.educationDetails[0];
  const car = user.careerDetails[0];
  const addr = user.address;
  const mainPhoto = user.photos[0];

  await db.searchProfile.upsert({
    where: { userId },
    create: {
      userId,
      matrimonyId: user.matrimonyId,
      fullName: user.fullName,
      gender: user.gender,
      age: computeAge(user.dateOfBirth),
      heightCm: pd?.heightCm ?? null,
      maritalStatus: pd?.maritalStatus ?? null,
      religion: pd?.religion ?? null,
      community: pd?.community ?? null,
      motherTongue: pd?.motherTongue ?? null,
      highestEducation: edu?.highestEducation ?? null,
      occupation: car?.occupation ?? null,
      employmentType: car?.employmentType ?? null,
      annualIncome: car?.revealIncomeToAcceptedOnly ? null : (car?.annualIncome ?? null),
      country: addr?.country ?? null,
      state: addr?.state ?? null,
      district: addr?.district ?? null,
      city: addr?.city ?? null,
      diet: pd?.diet ?? null,
      smoking: pd?.smoking ?? null,
      drinking: pd?.drinking ?? null,
      verificationLevel: user.verificationLevel,
      familyAssistedLabel: user.profile.familyAssistedLabel,
      hasApprovedPhoto: !!mainPhoto,
      mainPhotoId: mainPhoto?.id ?? null,
      status: user.profile.status,
      lastActiveAt: user.lastLoginAt || user.profile.updatedAt,
      publishedAt: user.profile.publishedAt,
    },
    update: {
      fullName: user.fullName,
      gender: user.gender,
      age: computeAge(user.dateOfBirth),
      heightCm: pd?.heightCm ?? null,
      maritalStatus: pd?.maritalStatus ?? null,
      religion: pd?.religion ?? null,
      community: pd?.community ?? null,
      motherTongue: pd?.motherTongue ?? null,
      highestEducation: edu?.highestEducation ?? null,
      occupation: car?.occupation ?? null,
      employmentType: car?.employmentType ?? null,
      annualIncome: car?.revealIncomeToAcceptedOnly ? null : (car?.annualIncome ?? null),
      country: addr?.country ?? null,
      state: addr?.state ?? null,
      district: addr?.district ?? null,
      city: addr?.city ?? null,
      diet: pd?.diet ?? null,
      smoking: pd?.smoking ?? null,
      drinking: pd?.drinking ?? null,
      verificationLevel: user.verificationLevel,
      familyAssistedLabel: user.profile.familyAssistedLabel,
      hasApprovedPhoto: !!mainPhoto,
      mainPhotoId: mainPhoto?.id ?? null,
      status: user.profile.status,
      lastActiveAt: user.lastLoginAt || user.profile.updatedAt,
      publishedAt: user.profile.publishedAt,
    },
  });
}
