import dotenv from 'dotenv';
dotenv.config();

import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/index.js';
import { hashPassword } from '../utils/password.js';
import { storageService } from '../modules/photos/localPrivateStorage.js';
import { processUploadedImage } from '../modules/photos/imageProcessor.js';
import { syncSearchProfile } from '../modules/search/searchSync.service.js';

const prisma = new PrismaClient();
const storage = storageService;

interface DemoSeedPerson {
  matrimonyId: string;
  fullName: string;
  email: string;
  mobile: string;
  gender: 'male' | 'female';
  age: number;
  profileFor: string;
  verificationLevel: number;
  photoFile: string;
  heightCm: number;
  heightFtIn: string;
  maritalStatus: string;
  hasChildren: string;
  childrenCount: number;
  childrenLivingWith: string;
  religion: string;
  motherTongue: string;
  community: string;
  diet: string;
  smoking: string;
  drinking: string;
  hobbies: string[];
  aboutYourself: string;
  highestEducation: string;
  degree: string;
  college: string;
  occupation: string;
  employmentType: string;
  companyName: string;
  designation: string;
  annualIncome: string;
  city: string;
  state: string;
  fatherOccupation: string;
  motherOccupation: string;
  brothersCount: number;
  sistersCount: number;
  familyType: string;
  familyValues: string;
  partnerAgeMin: number;
  partnerAgeMax: number;
  partnerHeightMinCm: number;
  partnerHeightMaxCm: number;
  partnerReligions: string[];
  partnerMotherTongues: string[];
  partnerMaritalStatuses: string[];
  partnerCity: string;
  partnerDiet: string[];
}

const DEMO_PEOPLE: DemoSeedPerson[] = [
  // 5 Men
  {
    matrimonyId: 'BNKDEM01',
    fullName: 'Aritra Chatterjee',
    email: 'aritra.chatterjee.demo@example.com',
    mobile: '+919000000101',
    gender: 'male',
    age: 29,
    profileFor: 'self',
    verificationLevel: 2,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/men/man1.png',
    heightCm: 175,
    heightFtIn: "5'9\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'socially',
    hobbies: ['Reading & Literature', 'Photography', 'Traveling & Exploring'],
    aboutYourself: 'Software architect born in Kolkata, working in Bengaluru. Value warmth, intellectual curiosity, and quiet weekend drives.',
    highestEducation: 'Master of Technology (M.Tech)',
    degree: 'Computer Science',
    college: 'Jadavpur University',
    occupation: 'Software Architect',
    employmentType: 'Private Sector',
    companyName: 'CloudBridge Systems',
    designation: 'Lead Architect',
    annualIncome: '25-35 LPA',
    city: 'Kolkata',
    state: 'West Bengal',
    fatherOccupation: 'Retired Bank Manager',
    motherOccupation: 'School Principal',
    brothersCount: 0,
    sistersCount: 1,
    familyType: 'nuclear',
    familyValues: 'moderate',
    partnerAgeMin: 24,
    partnerAgeMax: 30,
    partnerHeightMinCm: 155,
    partnerHeightMaxCm: 172,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'Hindi', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Kolkata',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  {
    matrimonyId: 'BNKDEM02',
    fullName: 'Soumyadeep Mukherjee',
    email: 'soumyadeep.mukherjee.demo@example.com',
    mobile: '+919000000102',
    gender: 'male',
    age: 31,
    profileFor: 'self',
    verificationLevel: 2,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/men/man2.png',
    heightCm: 180,
    heightFtIn: "5'11\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'no',
    hobbies: ['Fitness & Gym', 'Music & Singing', 'Cooking & Baking'],
    aboutYourself: 'Finance manager in Salt Lake, Kolkata who enjoys Rabindra Sangeet, family Sunday adda, and classic Bengali cinema.',
    highestEducation: 'MBA',
    degree: 'Finance',
    college: 'IIM Calcutta',
    occupation: 'Finance Manager',
    employmentType: 'Private Sector',
    companyName: 'Bengal Capital Advisors',
    designation: 'Senior Manager',
    annualIncome: '20-25 LPA',
    city: 'Salt Lake',
    state: 'West Bengal',
    fatherOccupation: 'Chartered Accountant',
    motherOccupation: 'Homemaker',
    brothersCount: 1,
    sistersCount: 0,
    familyType: 'joint',
    familyValues: 'moderate',
    partnerAgeMin: 25,
    partnerAgeMax: 31,
    partnerHeightMinCm: 155,
    partnerHeightMaxCm: 175,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'Hindi', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Kolkata',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  {
    matrimonyId: 'BNKDEM03',
    fullName: 'Subhajit Banerjee',
    email: 'subhajit.banerjee.demo@example.com',
    mobile: '+919000000103',
    gender: 'male',
    age: 28,
    profileFor: 'parent',
    verificationLevel: 1,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/men/man3.png',
    heightCm: 173,
    heightFtIn: "5'8\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'no',
    hobbies: ['Yoga & Meditation', 'Reading & Literature', 'Music & Singing'],
    aboutYourself: 'Internal medicine resident in Kolkata. Calm, grounded, and looking for a thoughtful partner who values mutual respect.',
    highestEducation: 'MD / MS',
    degree: 'Internal Medicine',
    college: 'Medical College Kolkata',
    occupation: 'Doctor',
    employmentType: 'Healthcare',
    companyName: 'AMRI Hospital Kolkata',
    designation: 'Senior Resident',
    annualIncome: '15-20 LPA',
    city: 'Howrah',
    state: 'West Bengal',
    fatherOccupation: 'Professor',
    motherOccupation: 'Vocal Music Teacher',
    brothersCount: 0,
    sistersCount: 1,
    familyType: 'nuclear',
    familyValues: 'moderate',
    partnerAgeMin: 24,
    partnerAgeMax: 29,
    partnerHeightMinCm: 152,
    partnerHeightMaxCm: 168,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Howrah',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  {
    matrimonyId: 'BNKDEM04',
    fullName: 'Anirban Sen',
    email: 'anirban.sen.demo@example.com',
    mobile: '+919000000104',
    gender: 'male',
    age: 33,
    profileFor: 'self',
    verificationLevel: 2,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/men/man4.png',
    heightCm: 178,
    heightFtIn: "5'10\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'occasionally',
    hobbies: ['Gardening', 'Cooking & Baking', 'Traveling & Exploring'],
    aboutYourself: 'Structural civil engineer from Durgapur working in Kolkata. Love Durga Puja pandal hopping, Santiniketan trips, and home-cooked meals.',
    highestEducation: 'Bachelor of Engineering (B.E.)',
    degree: 'Civil Engineering',
    college: 'IIEST Shibpur',
    occupation: 'Civil Engineer',
    employmentType: 'Private Sector',
    companyName: 'Hooghly Infrastructure Ltd',
    designation: 'Principal Engineer',
    annualIncome: '20-25 LPA',
    city: 'Durgapur',
    state: 'West Bengal',
    fatherOccupation: 'Retired PSU Officer',
    motherOccupation: 'Homemaker',
    brothersCount: 1,
    sistersCount: 1,
    familyType: 'nuclear',
    familyValues: 'liberal',
    partnerAgeMin: 26,
    partnerAgeMax: 33,
    partnerHeightMinCm: 155,
    partnerHeightMaxCm: 173,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'Hindi', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Durgapur',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  {
    matrimonyId: 'BNKDEM05',
    fullName: 'Debraj Roy',
    email: 'debraj.roy.demo@example.com',
    mobile: '+919000000105',
    gender: 'male',
    age: 27,
    profileFor: 'self',
    verificationLevel: 1,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/men/man5.png',
    heightCm: 172,
    heightFtIn: "5'8\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'no',
    hobbies: ['Art & Painting', 'Photography', 'Movies & Web Series'],
    aboutYourself: 'Product designer from Siliguri working in Kolkata. Love minimalist design, Darjeeling tea, and Satyajit Ray classics.',
    highestEducation: 'Bachelor of Design (B.Des)',
    degree: 'Interaction Design',
    college: 'NID Ahmedabad',
    occupation: 'Product Designer',
    employmentType: 'Private Sector',
    companyName: 'CraftStudio Kolkata',
    designation: 'Senior Product Designer',
    annualIncome: '15-20 LPA',
    city: 'Siliguri',
    state: 'West Bengal',
    fatherOccupation: 'Tea Estate Consultant',
    motherOccupation: 'School Teacher',
    brothersCount: 0,
    sistersCount: 1,
    familyType: 'nuclear',
    familyValues: 'liberal',
    partnerAgeMin: 23,
    partnerAgeMax: 28,
    partnerHeightMinCm: 152,
    partnerHeightMaxCm: 170,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'Hindi', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Siliguri',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  // 5 Women
  {
    matrimonyId: 'BNKDEM06',
    fullName: 'Roshni Sen',
    email: 'roshni.sen.demo@example.com',
    mobile: '+919000000106',
    gender: 'female',
    age: 26,
    profileFor: 'self',
    verificationLevel: 2,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/women/woman1.png',
    heightCm: 162,
    heightFtIn: "5'4\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'socially',
    hobbies: ['Reading & Literature', 'Art & Painting', 'Traveling & Exploring'],
    aboutYourself: 'UX researcher working in Kolkata and Bengaluru. Enjoy indie bookstores, Rabindra Sangeet, and meaningful conversations.',
    highestEducation: 'Master of Design (M.Des)',
    degree: 'Human-Centered Design',
    college: 'IIT Bombay',
    occupation: 'UX Researcher',
    employmentType: 'Private Sector',
    companyName: 'Horizon Digital',
    designation: 'Lead Researcher',
    annualIncome: '15-20 LPA',
    city: 'Kolkata',
    state: 'West Bengal',
    fatherOccupation: 'Civil Servant',
    motherOccupation: 'College Lecturer',
    brothersCount: 1,
    sistersCount: 0,
    familyType: 'nuclear',
    familyValues: 'liberal',
    partnerAgeMin: 26,
    partnerAgeMax: 32,
    partnerHeightMinCm: 168,
    partnerHeightMaxCm: 185,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'Hindi', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Kolkata',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  {
    matrimonyId: 'BNKDEM07',
    fullName: 'Dr. Ananya Chatterjee',
    email: 'ananya.chatterjee.demo@example.com',
    mobile: '+919000000107',
    gender: 'female',
    age: 28,
    profileFor: 'self',
    verificationLevel: 2,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/women/woman2.png',
    heightCm: 165,
    heightFtIn: "5'5\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'no',
    hobbies: ['Yoga & Meditation', 'Gardening', 'Cooking & Baking'],
    aboutYourself: 'Pediatrician in Salt Lake, Kolkata who loves children, Rabindra Sangeet, and weekend trips to Santiniketan.',
    highestEducation: 'MD / MS',
    degree: 'Pediatrics',
    college: 'NRS Medical College, Kolkata',
    occupation: 'Pediatrician',
    employmentType: 'Healthcare',
    companyName: 'Apollo Multispecialty Kolkata',
    designation: 'Consultant Pediatrician',
    annualIncome: '15-20 LPA',
    city: 'Salt Lake',
    state: 'West Bengal',
    fatherOccupation: 'Mechanical Engineer',
    motherOccupation: 'Bank Officer',
    brothersCount: 0,
    sistersCount: 1,
    familyType: 'nuclear',
    familyValues: 'moderate',
    partnerAgeMin: 27,
    partnerAgeMax: 34,
    partnerHeightMinCm: 170,
    partnerHeightMaxCm: 188,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'Hindi', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Kolkata',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  {
    matrimonyId: 'BNKDEM08',
    fullName: 'Sohini Roy',
    email: 'sohini.roy.demo@example.com',
    mobile: '+919000000108',
    gender: 'female',
    age: 29,
    profileFor: 'self',
    verificationLevel: 1,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/women/woman3.png',
    heightCm: 160,
    heightFtIn: "5'3\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'no',
    hobbies: ['Reading & Literature', 'Music & Singing', 'Fitness & Gym'],
    aboutYourself: 'Data scientist born in Kolkata with a love for College Street bookshops, classical dance, and Darjeeling hills.',
    highestEducation: 'Master of Science (M.Sc)',
    degree: 'Data Science',
    college: 'ISI Kolkata',
    occupation: 'Data Scientist',
    employmentType: 'Private Sector',
    companyName: 'VectorAI',
    designation: 'Senior Data Scientist',
    annualIncome: '20-25 LPA',
    city: 'Kolkata',
    state: 'West Bengal',
    fatherOccupation: 'Retired Scientist',
    motherOccupation: 'Homemaker',
    brothersCount: 1,
    sistersCount: 0,
    familyType: 'nuclear',
    familyValues: 'moderate',
    partnerAgeMin: 27,
    partnerAgeMax: 34,
    partnerHeightMinCm: 168,
    partnerHeightMaxCm: 185,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Kolkata',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  {
    matrimonyId: 'BNKDEM09',
    fullName: 'Madhurima Dutta',
    email: 'madhurima.dutta.demo@example.com',
    mobile: '+919000000109',
    gender: 'female',
    age: 31,
    profileFor: 'self',
    verificationLevel: 2,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/women/woman4.png',
    heightCm: 167,
    heightFtIn: "5'6\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'occasionally',
    hobbies: ['Photography', 'Traveling & Exploring', 'Cooking & Baking'],
    aboutYourself: 'Principal architect running a heritage-inspired studio in Kolkata & Howrah. Warm, family-oriented, and values kindness above all.',
    highestEducation: 'Master of Architecture (M.Arch)',
    degree: 'Sustainable Architecture',
    college: 'Jadavpur University',
    occupation: 'Architect',
    employmentType: 'Self-Employed',
    companyName: 'Studio Kalighat',
    designation: 'Founder & Principal',
    annualIncome: '25-35 LPA',
    city: 'Howrah',
    state: 'West Bengal',
    fatherOccupation: 'Business Owner',
    motherOccupation: 'Boutique Designer',
    brothersCount: 1,
    sistersCount: 0,
    familyType: 'nuclear',
    familyValues: 'liberal',
    partnerAgeMin: 29,
    partnerAgeMax: 36,
    partnerHeightMinCm: 172,
    partnerHeightMaxCm: 190,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'Hindi', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Kolkata',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
  {
    matrimonyId: 'BNKDEM10',
    fullName: 'Debolina Ghosh',
    email: 'debolina.ghosh.demo@example.com',
    mobile: '+919000000110',
    gender: 'female',
    age: 25,
    profileFor: 'parent',
    verificationLevel: 1,
    photoFile: 'E:/matrimonial_portal/image/seed-photos/women/woman5.png',
    heightCm: 161,
    heightFtIn: "5'3\"",
    maritalStatus: 'never_married',
    hasChildren: 'no',
    childrenCount: 0,
    childrenLivingWith: 'no',
    religion: 'hindu',
    motherTongue: 'Bengali',
    community: 'Bengali',
    diet: 'non_vegetarian',
    smoking: 'no',
    drinking: 'no',
    hobbies: ['Dancing', 'Reading & Literature', 'Movies & Web Series'],
    aboutYourself: 'Chartered accountant from Durgapur working in Kolkata. Cheerful, organized, and looking for a caring partner with a good sense of humor.',
    highestEducation: 'Chartered Accountant (CA)',
    degree: 'Accounting & Finance',
    college: 'ICAI Kolkata',
    occupation: 'Chartered Accountant',
    employmentType: 'Private Sector',
    companyName: 'Deloitte India',
    designation: 'Assistant Manager',
    annualIncome: '10-15 LPA',
    city: 'Durgapur',
    state: 'West Bengal',
    fatherOccupation: 'Senior Engineer',
    motherOccupation: 'School Teacher',
    brothersCount: 0,
    sistersCount: 1,
    familyType: 'nuclear',
    familyValues: 'moderate',
    partnerAgeMin: 25,
    partnerAgeMax: 31,
    partnerHeightMinCm: 168,
    partnerHeightMaxCm: 185,
    partnerReligions: ['hindu'],
    partnerMotherTongues: ['Bengali', 'Hindi', 'English'],
    partnerMaritalStatuses: ['never_married'],
    partnerCity: 'Durgapur',
    partnerDiet: ['non_vegetarian', 'vegetarian'],
  },
];

async function createFallbackPortrait(name: string): Promise<Buffer> {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
    <rect width="600" height="600" fill="#fce7f3"/>
    <circle cx="300" cy="240" r="90" fill="#be123c" opacity="0.18"/>
    <text x="300" y="325" font-family="Arial" font-size="110" font-weight="bold" fill="#881337" text-anchor="middle">${initials}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function processAndSaveDemoPhoto(userId: string, person: DemoSeedPerson): Promise<string> {
  const existingPhotos = await prisma.profilePhoto.findMany({ where: { userId } });
  if (existingPhotos.length > 0) {
    return path.basename(person.photoFile);
  }

  let inputBuffer: Buffer;
  let usedFile = path.basename(person.photoFile);
  try {
    inputBuffer = await fs.readFile(person.photoFile);
  } catch {
    inputBuffer = await createFallbackPortrait(person.fullName);
    usedFile = 'fallback-avatar';
  }

  // Process through normal upload pipeline: validate, strip EXIF/GPS, 3 WebP sizes + blur placeholder + dHash
  const processed = await processUploadedImage(inputBuffer);

  const storageKey = `photos/${userId}/demo_main.webp`;
  const cardKey = `photos/${userId}/demo_main_card.webp`;
  const thumbnailKey = `photos/${userId}/demo_main_thumb.webp`;

  await Promise.all([
    storage.putObject(storageKey, processed.mainBuffer, 'image/webp'),
    storage.putObject(cardKey, processed.cardBuffer, 'image/webp'),
    storage.putObject(thumbnailKey, processed.thumbnailBuffer, 'image/webp'),
  ]);

  const photo = await prisma.profilePhoto.create({
    data: {
      userId,
      storageKey,
      cardKey,
      thumbnailKey,
      blurDataUrl: processed.blurDataUrl,
      mimeType: 'image/webp',
      width: processed.width,
      height: processed.height,
      fileSizeBytes: processed.mainBuffer.length,
      isMain: true,
      displayOrder: 0,
      visibility: 'everyone',
      isBlurred: false,
      status: 'approved',
      rightsConfirmed: true,
    },
  });

  await prisma.photoHash.create({
    data: {
      photoId: photo.id,
      userId,
      phash: processed.phash,
    },
  });

  return usedFile;
}

export async function seedDemoProfiles() {
  if (process.env.NODE_ENV === 'production' || config.NODE_ENV === 'production') {
    throw new Error('CRITICAL: db:seed-demo is strictly forbidden in production.');
  }

  await prisma.$connect();

  if (!config.DEMO_SHARED_PASSWORD) {
    throw new Error('DEMO_SHARED_PASSWORD must be set in .env before running db:seed-demo.');
  }

  const pwHash = await hashPassword(config.DEMO_SHARED_PASSWORD);
  const results: Array<{ name: string; age: number; city: string; job: string; photo: string }> = [];

  for (const p of DEMO_PEOPLE) {
    const dob = new Date();
    dob.setUTCFullYear(dob.getUTCFullYear() - p.age);
    dob.setUTCMonth(5);
    dob.setUTCDate(15);

    let user = await prisma.user.findUnique({ where: { email: p.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          matrimonyId: p.matrimonyId,
          fullName: p.fullName,
          email: p.email,
          mobile: p.mobile,
          passwordHash: pwHash,
          gender: p.gender,
          dateOfBirth: dob,
          profileFor: p.profileFor,
          accountStatus: 'ACTIVE',
          verificationLevel: p.verificationLevel,
          emailVerified: true,
          mobileVerified: false,
          lastActiveAt: new Date(),
        },
      });
      await prisma.$executeRaw`UPDATE users SET is_demo = true WHERE id = ${user.id}`;
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: pwHash, isDemo: true },
      });
    }

    await prisma.profile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        status: 'ACTIVE',
        createdBy: p.profileFor,
        familyManaged: p.profileFor !== 'self',
        ownerConsentStatus: p.profileFor !== 'self' ? 'verified' : 'not_required',
        accuracyConfirmed: true,
        completenessPercent: 100,
        currentStep: 7,
        publishedAt: new Date(),
        lastSavedAt: new Date(),
      },
      update: {
        status: 'ACTIVE',
        accuracyConfirmed: true,
        completenessPercent: 100,
      },
    });

    await prisma.personalDetail.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        maritalStatus: p.maritalStatus,
        heightCm: p.heightCm,
        heightFtIn: p.heightFtIn,
        religion: p.religion,
        motherTongue: p.motherTongue,
        community: p.community,
        diet: p.diet,
        smoking: p.smoking,
        drinking: p.drinking,
        aboutYourself: p.aboutYourself,
        hobbies: p.hobbies,
        hasChildren: p.hasChildren,
        childrenCount: p.childrenCount,
        childrenLivingWith: p.childrenLivingWith,
        willingToRelocate: 'yes',
      },
      update: {
        maritalStatus: p.maritalStatus,
        hasChildren: p.hasChildren,
        childrenCount: p.childrenCount,
        childrenLivingWith: p.childrenLivingWith,
      },
    });

    const eduCount = await prisma.educationDetail.count({ where: { userId: user.id } });
    if (eduCount === 0) {
      await prisma.educationDetail.create({
        data: {
          userId: user.id,
          highestEducation: p.highestEducation,
          degree: p.degree,
          college: p.college,
          yearOfCompletion: '2019',
        },
      });
    }

    const careerCount = await prisma.careerDetail.count({ where: { userId: user.id } });
    if (careerCount === 0) {
      await prisma.careerDetail.create({
        data: {
          userId: user.id,
          occupation: p.occupation,
          employmentType: p.employmentType,
          companyName: p.companyName,
          designation: p.designation,
          annualIncome: p.annualIncome,
          workLocation: p.city,
        },
      });
    }

    await prisma.familyDetail.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        fatherOccupation: p.fatherOccupation,
        motherOccupation: p.motherOccupation,
        brothersCount: p.brothersCount,
        sistersCount: p.sistersCount,
        familyType: p.familyType,
        familyValues: p.familyValues,
        familyResidence: `${p.city}, ${p.state}`,
        nativePlace: p.city,
      },
      update: {},
    });

    await prisma.userAddress.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        country: 'India',
        state: p.state,
        district: p.city,
        city: p.city,
        residenceType: 'owned',
      },
      update: {},
    });

    const pref = await prisma.partnerPreference.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        partnerGender: p.gender === 'male' ? 'female' : 'male',
        ageMin: p.partnerAgeMin,
        ageMax: p.partnerAgeMax,
        heightMinCm: p.partnerHeightMinCm,
        heightMaxCm: p.partnerHeightMaxCm,
        preferredCountry: 'India',
        preferredCity: p.partnerCity,
        smoking: 'no',
        drinking: 'no_preference',
        verifiedOnly: false,
        photoOnly: false,
      },
      update: {},
    });

    const prefValCount = await prisma.preferenceValue.count({ where: { preferenceId: pref.id } });
    if (prefValCount === 0) {
      const prefRows = [
        ...p.partnerReligions.map((value) => ({ preferenceId: pref.id, fieldName: 'religion', value })),
        ...p.partnerMotherTongues.map((value) => ({ preferenceId: pref.id, fieldName: 'mother_tongue', value })),
        ...p.partnerMaritalStatuses.map((value) => ({ preferenceId: pref.id, fieldName: 'marital_status', value })),
        ...p.partnerDiet.map((value) => ({ preferenceId: pref.id, fieldName: 'diet', value })),
      ];
      await prisma.preferenceValue.createMany({ data: prefRows });
    }

    await prisma.privacySetting.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        profileVisibility: 'everyone',
        whoCanSendInterests: 'all',
        showOnlineStatus: true,
        showLastSeen: true,
      },
      update: {},
    });

    const usedPhoto = await processAndSaveDemoPhoto(user.id, p);
    await syncSearchProfile(user.id);

    results.push({
      name: p.fullName,
      age: p.age,
      city: p.city,
      job: p.occupation,
      photo: usedPhoto,
    });
  }

  // Seed a "Blank New User" demo account for testing onboarding from scratch
  await prisma.user.upsert({
    where: { email: 'demo.new@bandhanika.example' },
    create: {
      matrimonyId: 'BNKDEM00',
      fullName: 'Blank New User',
      email: 'demo.new@bandhanika.example',
      passwordHash: pwHash,
      isDemo: true,
      accountStatus: 'ACTIVE',
      verificationLevel: 1,
      emailVerified: true,
      mobileVerified: false,
      lastActiveAt: new Date(),
    },
    update: {
      passwordHash: pwHash,
      isDemo: true,
    },
  });

  return results;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]).endsWith('seedDemoProfiles.ts');
if (isDirectRun) {
  seedDemoProfiles()
    .then(async (rows) => {
      console.log('\nSeeded 10 fictional demo profiles (is_demo = true):');
      console.table(rows);
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('db:seed-demo failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
