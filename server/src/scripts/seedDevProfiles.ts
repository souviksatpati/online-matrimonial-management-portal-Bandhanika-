/**
 * DEVELOPMENT-ONLY SEED SCRIPT (PRD §1.3, D8, Step 4)
 * Creates 60 clearly marked FAKE profiles with generated WebP photos for testing.
 * STRICTLY REFUSES TO RUN IN PRODUCTION.
 */
import '../config/index.js';
import crypto from 'crypto';
import sharp from 'sharp';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../utils/password.js';
import { storageService } from '../modules/photos/localPrivateStorage.js';
import { syncSearchProfile } from '../modules/search/searchSync.service.js';
import { DEFAULT_MATCH_WEIGHTS } from '../modules/matches/matching.service.js';

const prisma = new PrismaClient();

if (process.env.NODE_ENV === 'production') {
  console.error('CRITICAL: Dev seed script REFUSED to run in production!');
  process.exit(1);
}

const FIRST_NAMES_F = ['Ananya', 'Riya', 'Sohini', 'Debolina', 'Madhurima', 'Priya', 'Ishita', 'Tanushree', 'Nandini', 'Shreya', 'Aditi', 'Pooja', 'Swati', 'Kavya', 'Meera'];
const FIRST_NAMES_M = ['Arjun', 'Subham', 'Rohan', 'Anirban', 'Sourav', 'Aarav', 'Vikram', 'Siddharth', 'Kunal', 'Pratik', 'Abhishek', 'Aditya', 'Nikhil', 'Rahul', 'Dev'];
const LAST_NAMES = ['Chatterjee', 'Banerjee', 'Mukherjee', 'Sen', 'Das', 'Bose', 'Ghosh', 'Roy', 'Sharma', 'Verma', 'Patel', 'Nair', 'Iyer', 'Gupta', 'Kulkarni'];
const CITIES = [
  { state: 'West Bengal', district: 'Kolkata', city: 'Salt Lake' },
  { state: 'West Bengal', district: 'Kolkata', city: 'New Town' },
  { state: 'West Bengal', district: 'Howrah', city: 'Howrah Central' },
  { state: 'West Bengal', district: 'North 24 Parganas', city: 'Barasat' },
  { state: 'West Bengal', district: 'Hooghly', city: 'Serampore' },
  { state: 'Maharashtra', district: 'Mumbai', city: 'Andheri' },
  { state: 'Maharashtra', district: 'Pune', city: 'Kothrud' },
  { state: 'Karnataka', district: 'Bengaluru Urban', city: 'Indiranagar' },
  { state: 'Delhi', district: 'New Delhi', city: 'South Delhi' },
  { state: 'Telangana', district: 'Hyderabad', city: 'Gachibowli' },
];
const RELIGIONS = ['hindu', 'hindu', 'hindu', 'muslim', 'christian', 'jain', 'sikh', 'buddhist'];
const TONGUES = ['Bengali', 'Bengali', 'Hindi', 'English', 'Marathi', 'Tamil', 'Telugu', 'Gujarati'];
const EDUCATIONS = ['Bachelors / Graduate', 'Masters / Post Graduate', 'Doctorate / Ph.D.'];
const OCCUPATIONS = [
  'Software / Information Technology',
  'Healthcare / Medical',
  'Finance / Banking / Accounting',
  'Education / Teaching / Research',
  'Government / Civil Services',
  'Business / Entrepreneurship',
];
const INCOMES = ['₹5 - 10 Lakhs', '₹10 - 15 Lakhs', '₹15 - 25 Lakhs', '₹25 - 50 Lakhs'];
const DIETS = ['vegetarian', 'non_vegetarian', 'eggetarian'];
const MARITAL = ['never_married', 'never_married', 'never_married', 'divorced'];

async function generateFakeAvatar(index: number, gender: string): Promise<{ main: Buffer; thumb: Buffer }> {
  const hueR = gender === 'female' ? 180 + (index % 50) : 60 + (index % 80);
  const hueG = 60 + ((index * 17) % 100);
  const hueB = 90 + ((index * 23) % 100);

  const main = await sharp({
    create: {
      width: 450,
      height: 450,
      channels: 3,
      background: { r: hueR, g: hueG, b: hueB },
    },
  })
    .webp({ quality: 82 })
    .toBuffer();

  const thumb = await sharp(main).resize(240, 240).webp({ quality: 75 }).toBuffer();
  return { main, thumb };
}

async function main() {
  await prisma.$connect();
  console.log('Seeding 60 development-only FAKE profiles...');

  // Ensure default matching weights exist in system_settings
  await prisma.systemSetting.upsert({
    where: { key: 'matching_weights' },
    create: { key: 'matching_weights', value: DEFAULT_MATCH_WEIGHTS as unknown as object },
    update: {},
  });

  const passwordHash = await hashPassword('DevSeed@2026');

  for (let i = 1; i <= 60; i++) {
    const gender = i % 2 === 0 ? 'female' : 'male';
    const first =
      gender === 'female'
        ? FIRST_NAMES_F[i % FIRST_NAMES_F.length]!
        : FIRST_NAMES_M[i % FIRST_NAMES_M.length]!;
    const last = LAST_NAMES[(i * 3) % LAST_NAMES.length]!;
    const fullName = `${first} ${last}`;
    const email = `dev.seed.${i}@example.invalid`;
    const mobile = `+9190000${String(10000 + i)}`;
    const matrimonyId = `MTRSEED${String(i).padStart(3, '0')}`;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) continue;

    const age = 22 + (i % 14); // 22 to 35
    const birthYear = new Date().getUTCFullYear() - age;
    const dob = new Date(Date.UTC(birthYear, i % 12, 1 + (i % 25)));
    const loc = CITIES[i % CITIES.length]!;
    const religion = RELIGIONS[i % RELIGIONS.length]!;
    const motherTongue = TONGUES[i % TONGUES.length]!;
    const education = EDUCATIONS[i % EDUCATIONS.length]!;
    const occupation = OCCUPATIONS[i % OCCUPATIONS.length]!;
    const income = INCOMES[i % INCOMES.length]!;
    const diet = DIETS[i % DIETS.length]!;
    const maritalStatus = MARITAL[i % MARITAL.length]!;
    const heightCm = gender === 'female' ? 154 + (i % 16) : 168 + (i % 18);
    const verificationLevel = i % 3 === 0 ? 2 : i % 2 === 0 ? 1 : 0;

    const user = await prisma.user.create({
      data: {
        matrimonyId,
        fullName,
        email,
        mobile,
        passwordHash,
        gender,
        dateOfBirth: dob,
        profileFor: 'self',
        accountStatus: 'active',
        verificationLevel,
        emailVerified: verificationLevel >= 1,
        mobileVerified: verificationLevel >= 1,
        lastLoginAt: new Date(Date.now() - (i % 20) * 24 * 60 * 60 * 1000),
      },
    });

    await prisma.profile.create({
      data: {
        userId: user.id,
        status: 'ACTIVE',
        completenessPercent: 100,
        createdBy: 'self',
        familyManaged: false,
        ownerConsentStatus: 'not_required',
        accuracyConfirmed: true,
        currentStep: 7,
        publishedAt: new Date(Date.now() - (i % 30) * 24 * 60 * 60 * 1000),
        lastSavedAt: new Date(),
      },
    });

    await prisma.personalDetail.create({
      data: {
        userId: user.id,
        maritalStatus,
        heightCm,
        religion,
        motherTongue,
        manglikStatus: 'dont_know',
        diet,
        smoking: 'no',
        drinking: 'no',
        aboutYourself: `[Dev Seed] ${fullName} is a ${occupation} professional based in ${loc.city}, ${loc.state}. Values kindness, mutual respect, and family harmony.`,
        hobbies: ['Reading', 'Music', 'Travel'],
        languagesKnown: [motherTongue, 'English'],
      },
    });

    await prisma.educationDetail.create({
      data: {
        userId: user.id,
        highestEducation: education,
        degree: education.includes('Masters') ? 'M.Tech / MBA' : 'B.Tech / B.Sc',
        college: 'University of Calcutta',
      },
    });

    await prisma.careerDetail.create({
      data: {
        userId: user.id,
        occupation,
        employmentType: 'private',
        companyName: 'Sample Tech India',
        designation: 'Senior Specialist',
        annualIncome: income,
        workLocation: loc.city,
      },
    });

    await prisma.familyDetail.create({
      data: {
        userId: user.id,
        familyType: i % 2 === 0 ? 'nuclear' : 'joint',
        familyStatus: 'Middle Class',
        familyValues: 'moderate',
        fatherOccupation: 'Retired Officer',
        motherOccupation: 'Homemaker',
        nativePlace: loc.city,
      },
    });

    await prisma.userAddress.create({
      data: {
        userId: user.id,
        country: 'India',
        state: loc.state,
        district: loc.district,
        city: loc.city,
        residenceType: 'own',
      },
    });

    await prisma.privacySetting.create({
      data: { userId: user.id, profileViewVisibility: true },
    });

    const pref = await prisma.partnerPreference.create({
      data: {
        userId: user.id,
        partnerGender: gender === 'female' ? 'male' : 'female',
        ageMin: Math.max(18, age - 4),
        ageMax: Math.min(60, age + 5),
        heightMinCm: 150,
        heightMaxCm: 195,
        verifiedOnly: false,
        photoOnly: false,
      },
    });

    await prisma.preferenceValue.createMany({
      data: [
        { preferenceId: pref.id, fieldName: 'religion', value: religion, priority: 'preferred' },
        { preferenceId: pref.id, fieldName: 'maritalStatus', value: maritalStatus, priority: 'preferred' },
      ],
    });

    // Generate & store approved fake photo for 80% of seed profiles
    if (i % 5 !== 0) {
      const { main, thumb } = await generateFakeAvatar(i, gender);
      const fileId = crypto.randomUUID();
      const storageKey = `${user.id}/${fileId}.webp`;
      const thumbnailKey = `${user.id}/${fileId}_thumb.webp`;
      await storageService.putObject(storageKey, main, 'image/webp');
      await storageService.putObject(thumbnailKey, thumb, 'image/webp');

      await prisma.profilePhoto.create({
        data: {
          userId: user.id,
          storageKey,
          thumbnailKey,
          mimeType: 'image/webp',
          width: 450,
          height: 450,
          fileSizeBytes: main.length,
          isMain: true,
          displayOrder: 0,
          visibility: 'everyone',
          isBlurred: false,
          status: 'approved',
          scanNote: 'Development seed generated avatar',
          rightsConfirmed: true,
        },
      });
    }

    await syncSearchProfile(user.id, prisma);
  }

  console.log('Done! Seeded up to 60 development-only fake profiles.');
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
