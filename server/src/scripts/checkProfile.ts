import dotenv from 'dotenv';
dotenv.config();

import { prisma } from '../services/prisma.js';
import { config } from '../config/index.js';

async function checkProfile(emailArg?: string) {
  if (process.env.NODE_ENV === 'production' || config.NODE_ENV === 'production') {
    throw new Error('CRITICAL: db:check-profile is strictly forbidden in production.');
  }

  const email = emailArg?.trim().toLowerCase();
  if (!email) {
    console.error('Usage: npm run db:check-profile -- <email>');
    process.exit(1);
  }

  await prisma.$connect();

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      profile: true,
      personalDetail: true,
      educationDetails: true,
      careerDetails: true,
      familyDetail: true,
      address: true,
      partnerPreference: { include: { values: true } },
      privacySetting: true,
      photos: true,
      searchProfile: true,
    },
  });

  if (!user) {
    console.log(`No user found for email: ${email}`);
    return;
  }

  console.log(`\nProfile check for ${user.email} (${user.matrimonyId}, status=${user.profile?.status || 'NONE'}):`);
  console.table([
    { table: 'users', exists: true, count: 1, summary: `gender=${user.gender || '-'}, dob=${user.dateOfBirth ? user.dateOfBirth.toISOString().split('T')[0] : '-'}` },
    { table: 'profiles', exists: Boolean(user.profile), count: user.profile ? 1 : 0, summary: `status=${user.profile?.status || '-'}, completeness=${user.profile?.completenessPercent ?? 0}%` },
    { table: 'personal_details', exists: Boolean(user.personalDetail), count: user.personalDetail ? 1 : 0, summary: `religion=${user.personalDetail?.religion || '-'}` },
    { table: 'education_details', exists: user.educationDetails.length > 0, count: user.educationDetails.length, summary: user.educationDetails[0]?.highestEducation || '-' },
    { table: 'career_details', exists: user.careerDetails.length > 0, count: user.careerDetails.length, summary: user.careerDetails[0]?.occupation || '-' },
    { table: 'family_details', exists: Boolean(user.familyDetail), count: user.familyDetail ? 1 : 0, summary: user.familyDetail?.familyType || '-' },
    { table: 'addresses', exists: Boolean(user.address), count: user.address ? 1 : 0, summary: `${user.address?.city || '-'}, ${user.address?.state || '-'}` },
    { table: 'partner_preferences', exists: Boolean(user.partnerPreference), count: user.partnerPreference ? 1 : 0, summary: `values=${user.partnerPreference?.values?.length ?? 0}` },
    { table: 'privacy_settings', exists: Boolean(user.privacySetting), count: user.privacySetting ? 1 : 0, summary: user.privacySetting?.profileVisibility || '-' },
    { table: 'profile_photos', exists: user.photos.length > 0, count: user.photos.length, summary: `main=${user.photos.filter((p: { isMain: boolean }) => p.isMain).length}` },
    { table: 'search_profiles', exists: Boolean(user.searchProfile), count: user.searchProfile ? 1 : 0, summary: `status=${user.searchProfile?.status || '-'}` },
  ]);
}

checkProfile(process.argv[2])
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('db:check-profile failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
