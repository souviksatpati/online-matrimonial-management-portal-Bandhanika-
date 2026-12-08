import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from '@prisma/client';

if (process.env.NODE_ENV === 'production') {
  console.error('REFUSED: db:check-profile is a development-only command.');
  process.exit(1);
}

const emailArg = process.argv[2]?.trim().toLowerCase();
if (!emailArg) {
  console.error('Usage: npm run db:check-profile -- <email>');
  process.exit(1);
}

const prisma = new PrismaClient();

async function main() {
  await prisma.$connect();
  const user = await prisma.user.findUnique({ where: { email: emailArg } });

  if (!user) {
    console.log(`No user found with email: ${emailArg}`);
    return;
  }

  const [
    profile,
    personalDetail,
    educationCount,
    careerCount,
    familyDetail,
    address,
    partnerPreference,
    privacySetting,
    photoCount,
    searchProfile,
  ] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.personalDetail.findUnique({ where: { userId: user.id } }),
    prisma.educationDetail.count({ where: { userId: user.id } }),
    prisma.careerDetail.count({ where: { userId: user.id } }),
    prisma.familyDetail.findUnique({ where: { userId: user.id } }),
    prisma.userAddress.findUnique({ where: { userId: user.id } }),
    prisma.partnerPreference.findUnique({ where: { userId: user.id } }),
    prisma.privacySetting.findUnique({ where: { userId: user.id } }),
    prisma.profilePhoto.count({ where: { userId: user.id } }),
    prisma.searchProfile.findUnique({ where: { userId: user.id } }),
  ]);

  console.log(`\nProfile Database Check for ${user.email} (${user.matrimonyId}):`);
  console.table([
    { table: 'users', exists: true, details: `status=${user.accountStatus}, gender=${user.gender ?? 'unset'}` },
    { table: 'profiles', exists: Boolean(profile), details: profile ? `status=${profile.status}, completeness=${profile.completenessPercent}%` : 'missing' },
    { table: 'personal_details', exists: Boolean(personalDetail), details: personalDetail ? `religion=${personalDetail.religion ?? 'unset'}` : 'missing' },
    { table: 'education_details', exists: educationCount > 0, details: `${educationCount} row(s)` },
    { table: 'career_details', exists: careerCount > 0, details: `${careerCount} row(s)` },
    { table: 'family_details', exists: Boolean(familyDetail), details: familyDetail ? `type=${familyDetail.familyType ?? 'unset'}` : 'missing' },
    { table: 'user_addresses', exists: Boolean(address), details: address ? `${address.city ?? ''}, ${address.state ?? ''}` : 'missing' },
    { table: 'partner_preferences', exists: Boolean(partnerPreference), details: partnerPreference ? `age=${partnerPreference.ageMin ?? '?'}-${partnerPreference.ageMax ?? '?'}` : 'missing' },
    { table: 'privacy_settings', exists: Boolean(privacySetting), details: privacySetting ? `visibility=${privacySetting.profileVisibility}` : 'missing' },
    { table: 'profile_photos', exists: photoCount > 0, details: `${photoCount} photo(s)` },
    { table: 'search_profiles', exists: Boolean(searchProfile), details: searchProfile ? `status=${searchProfile.status}` : 'missing' },
  ]);
}

main()
  .catch((err) => {
    console.error('db:check-profile failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
