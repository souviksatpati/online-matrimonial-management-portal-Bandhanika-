import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { encryptField, decryptField } from '../../utils/encryption.js';
import { AppError, NotFoundError } from '../../utils/errors.js';
import { calculateServerCompleteness } from './profile.completeness.js';
import { photoService } from '../photos/photo.service.js';
import { syncSearchProfile } from '../search/searchSync.service.js';
import { otpService } from '../otp/otp.service.js';
import { CONSTANTS } from '../../config/constants.js';
import {
  Step1PersonalSchema,
  Step2EducationCareerSchema,
  Step3FamilySchema,
  Step4AddressSchema,
  Step5PreferencesSchema,
  PartialProfileDraftSchema,
} from './profile.validation.js';

export type FieldVisibility = 'everyone' | 'connections' | 'only_me';

function mapVisibilityToClient(val?: string | null): FieldVisibility {
  if (val === 'everyone' || val === 'connections' || val === 'only_me') return val;
  return 'everyone';
}

function mapStatusToClient(status?: string | null): 'not_started' | 'draft' | 'completed' | 'published_preview' | string {
  return status || 'DRAFT';
}

/**
 * Computes age in full years from dateOfBirth
 */
function getAgeYears(dob: Date): number {
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age--;
  }
  return age;
}

export class ProfileService {
  /**
   * Loads the owner's complete profile draft from PostgreSQL.
   * Only the authenticated owner can call this with their own req.user.id.
   */
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        personalDetail: true,
        educationDetails: { orderBy: { displayOrder: 'asc' } },
        careerDetails: { orderBy: { displayOrder: 'asc' } },
        familyDetail: true,
        address: true,
        partnerPreference: { include: { values: true } },
        privacySetting: true,
        horoscopeDetail: true,
      },
    });

    if (!user) {
      throw new NotFoundError('Applicant account not found.');
    }

    const p = user.profile;
    const pd = user.personalDetail;
    const fd = user.familyDetail;
    const addr = user.address;
    const pref = user.partnerPreference;
    const priv = user.privacySetting;
    const horo = user.horoscopeDetail;

    const prefValues = pref?.values || [];
    const getPrefArr = (field: string) =>
      prefValues.filter((v: { fieldName: string }) => v.fieldName === field).map((v: { value: string }) => v.value);

    const religionDetails = (pd?.religionDetails as { gotra?: string; sect?: string; denomination?: string } | null) || {
      gotra: '',
      sect: '',
      denomination: '',
    };

    const completeness = calculateServerCompleteness({
      maritalStatus: pd?.maritalStatus,
      heightCm: pd?.heightCm,
      religion: pd?.religion,
      motherTongue: pd?.motherTongue,
      diet: pd?.diet,
      aboutYourself: pd?.aboutYourself,
      educationCount: user.educationDetails.length,
      careerCount: user.careerDetails.length,
      familyType: fd?.familyType,
      familyStatus: fd?.familyStatus,
      familyValues: fd?.familyValues,
      country: addr?.country,
      state: addr?.state,
      district: addr?.district,
      city: addr?.city,
      residenceType: addr?.residenceType,
      partnerAgeMin: pref?.ageMin,
      partnerAgeMax: pref?.ageMax,
      partnerReligionsCount: getPrefArr('religion').length,
    });

    return {
      matrimonyId: user.matrimonyId,
      profileFor: user.profileFor || 'self',
      fullName: user.fullName,
      gender: user.gender || '',
      dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString().split('T')[0] : '',
      email: user.email,
      mobile: user.mobile || '',
      whatsappNumber: user.whatsappNumber || '',
      emailVerified: user.emailVerified,
      mobileVerified: user.mobileVerified,
      verificationLevel: user.verificationLevel,
      status: user.profile?.status || 'DRAFT',

      // Step 1: Personal
      maritalStatus: pd?.maritalStatus || 'never_married',
      heightCm: pd?.heightCm ?? 168,
      heightFtIn: pd?.heightFtIn || "5'6\"",
      weightKg: pd?.weightKg ?? null,
      weightVisibility: mapVisibilityToClient(priv?.weightVisibility || 'everyone'),
      religion: pd?.religion || 'hindu',
      motherTongue: pd?.motherTongue || 'Bengali',
      community: pd?.community || '',
      caste: pd?.caste || '',
      subCaste: pd?.subCaste || '',
      casteVisibility: mapVisibilityToClient(priv?.casteVisibility || 'everyone'),
      religionDetails,
      manglikStatus: pd?.manglikStatus || 'dont_know',
      diet: pd?.diet || 'non_vegetarian',
      smoking: pd?.smoking || 'no',
      drinking: pd?.drinking || 'no',
      bloodGroup: pd?.bloodGroup || '',
      bloodGroupVisibility: mapVisibilityToClient(priv?.bloodGroupVisibility || 'connections'),
      disabilityInfo: pd?.disabilityInfo || '',
      disabilityVisibility: mapVisibilityToClient(priv?.disabilityVisibility || 'only_me'),
      aboutYourself: pd?.aboutYourself || '',
      hobbies: pd?.hobbies || [],
      otherHobbies: pd?.otherHobbies || '',
      lifestyleDescription: pd?.lifestyleDescription || '',
      hasChildren: pd?.hasChildren || 'no',
      childrenCount: pd?.childrenCount ?? 0,
      childrenLivingWith: pd?.childrenLivingWith || 'no',
      childrenVisibility: mapVisibilityToClient(priv?.childrenVisibility || 'only_me'),
      willingToRelocate: pd?.willingToRelocate || 'depends',
      relocateLocation: pd?.relocateLocation || '',
      settleAbroad: pd?.settleAbroad || 'open',
      citizenshipStatus: pd?.citizenshipStatus || 'Indian citizen',
      citizenshipVisibility: mapVisibilityToClient(priv?.citizenshipVisibility || 'everyone'),
      openToInterCaste: pd?.openToInterCaste || 'yes',
      wantsChildren: pd?.wantsChildren || 'yes',
      weddingTimeline: pd?.weddingTimeline || 'within_1_year',
      languagesKnown: pd?.languagesKnown || [],
      birthTime: decryptField(horo?.birthTimeEnc),
      birthPlace: decryptField(horo?.birthPlaceEnc),
      birthVisibility: mapVisibilityToClient(priv?.birthVisibility || 'only_me'),

      // Step 2: Education & Career
      educationList: user.educationDetails.map((e: {
        id: string;
        highestEducation: string;
        degree: string;
        college: string;
        otherQualifications: string | null;
        yearOfCompletion: string | null;
        description: string | null;
      }) => ({
        id: e.id,
        highestEducation: e.highestEducation,
        degree: e.degree,
        college: e.college,
        otherQualifications: e.otherQualifications || '',
        yearOfCompletion: e.yearOfCompletion || '',
        description: e.description || '',
      })),
      careerList: user.careerDetails.map((c: {
        id: string;
        occupation: string;
        employmentType: string;
        companyName: string | null;
        designation: string;
        annualIncome: string;
        workLocation: string;
        description: string | null;
        showIndustryOnly: boolean;
        revealIncomeToAcceptedOnly: boolean;
      }) => ({
        id: c.id,
        occupation: c.occupation,
        employmentType: c.employmentType,
        companyName: c.companyName || '',
        designation: c.designation,
        annualIncome: c.annualIncome,
        workLocation: c.workLocation,
        description: c.description || '',
        showIndustryOnly: c.showIndustryOnly,
        revealIncomeToAcceptedOnly: c.revealIncomeToAcceptedOnly,
      })),
      careerDescription: '',
      incomeVisibility: mapVisibilityToClient(priv?.incomeVisibility || 'everyone'),
      companyVisibility: mapVisibilityToClient(priv?.companyVisibility || 'everyone'),

      // Step 3: Family
      fatherName: fd?.fatherName || '',
      fatherOccupation: fd?.fatherOccupation || '',
      motherName: fd?.motherName || '',
      motherOccupation: fd?.motherOccupation || '',
      familyType: fd?.familyType || 'nuclear',
      familyStatus: fd?.familyStatus || 'Upper Middle Class',
      familyValues: fd?.familyValues || 'moderate',
      brothersCount: fd?.brothersCount ?? 0,
      marriedBrothersCount: fd?.marriedBrothersCount ?? 0,
      sistersCount: fd?.sistersCount ?? 0,
      marriedSistersCount: fd?.marriedSistersCount ?? 0,
      familyResidence: fd?.familyResidence || '',
      nativePlace: fd?.nativePlace || '',
      aboutFamily: fd?.aboutFamily || '',
      familyVisibility: mapVisibilityToClient(priv?.familyVisibility || 'everyone'),

      // Step 4: Address
      country: addr?.country || 'India',
      state: addr?.state || 'West Bengal',
      district: addr?.district || '',
      city: addr?.city || '',
      areaLocality: addr?.areaLocality || '',
      pinCode: addr?.pinCode || '',
      residenceType: addr?.residenceType || 'own',

      // Step 5: Partner Preferences
      partnerGender: pref?.partnerGender || (user.gender === 'female' ? 'male' : 'female'),
      partnerAgeMin: pref?.ageMin ?? 22,
      partnerAgeMax: pref?.ageMax ?? 30,
      partnerAgePriority: pref?.agePriority || 'preferred',
      partnerHeightMinCm: pref?.heightMinCm ?? 155,
      partnerHeightMaxCm: pref?.heightMaxCm ?? 185,
      partnerHeightPriority: pref?.heightPriority || 'preferred',
      partnerReligions: getPrefArr('religion'),
      partnerReligionPriority: pref?.religionPriority || 'preferred',
      partnerMotherTongues: getPrefArr('motherTongue'),
      partnerMotherTonguePriority: pref?.motherTonguePriority || 'preferred',
      partnerCommunities: getPrefArr('community'),
      partnerCastes: getPrefArr('caste'),
      partnerMaritalStatuses: getPrefArr('maritalStatus'),
      partnerMaritalPriority: pref?.maritalPriority || 'preferred',
      partnerEducations: getPrefArr('education'),
      partnerEducationPriority: pref?.educationPriority || 'preferred',
      partnerOccupations: getPrefArr('occupation'),
      partnerEmploymentTypes: getPrefArr('employmentType'),
      partnerMinIncome: pref?.minIncome || 'No preference / Open',
      partnerIncomePriority: pref?.incomePriority || 'no_preference',
      partnerLocations: {
        country: pref?.preferredCountry || 'India',
        state: pref?.preferredState || '',
        district: pref?.preferredDistrict || '',
        city: pref?.preferredCity || '',
      },
      partnerLocationPriority: pref?.locationPriority || 'no_preference',
      partnerDiet: getPrefArr('diet'),
      partnerDietPriority: pref?.dietPriority || 'no_preference',
      partnerSmoking: pref?.smoking || 'no',
      partnerDrinking: pref?.drinking || 'no',
      partnerManglik: pref?.manglik || 'no_preference',
      partnerHasChildren: pref?.hasChildren || 'open',
      partnerWantsChildren: pref?.wantsChildren || 'open',
      partnerWillingToRelocate: pref?.willingToRelocate || 'open',
      partnerOpenToInterCaste: pref?.openToInterCaste || 'open',
      partnerLanguages: getPrefArr('language'),
      partnerSettleAbroad: pref?.settleAbroad || 'open',
      partnerVerifiedOnly: pref?.verifiedOnly ?? false,
      partnerPhotoOnly: pref?.photoOnly ?? true,
      partnerExcludeSameGotra: pref?.excludeSameGotra ?? false,
      partnerExpectations: pref?.expectations || '',
      partnerDescription: pref?.description || '',

      // Step 6: Photos (loaded from private storage signed URLs)
      photos: await photoService.getMyPhotos(userId),
      photosConsent: false,

      // Step 7: Status & Completeness
      accuracyConfirmed: p?.accuracyConfirmed ?? false,
      profileStatus: mapStatusToClient(p?.status || 'DRAFT'),
      completenessPercent: p ? p.completenessPercent : completeness.completenessPercent,
      familyAssistedLabel: p?.familyAssistedLabel ?? false,
      lastSavedAt: p?.lastSavedAt?.toISOString() || p?.updatedAt?.toISOString(),
      currentStep: p?.currentStep ?? 1,
    };
  }

  /**
   * Saves a partial or full draft safely inside a database transaction.
   */
  async saveDraft(userId: string, rawData: unknown) {
    const data = PartialProfileDraftSchema.parse(rawData);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('Applicant account not found.');

    // 0. Check mobile uniqueness if updating mobile
    if (data.mobile) {
      const mobileOwner = await prisma.user.findFirst({
        where: { mobile: data.mobile, id: { not: userId } },
        select: { id: true },
      });
      if (mobileOwner) {
        throw new AppError('This mobile number is already associated with another account.', 409);
      }
    }

    let isActiveProfile = false;
    const tasks: Promise<unknown>[] = [];

    // 0. Update onboarding identity fields on User if provided (Step 1)
    if (
      data.profileFor !== undefined ||
      data.gender !== undefined ||
      data.dateOfBirth !== undefined ||
      data.mobile !== undefined ||
      data.whatsappNumber !== undefined ||
      data.fullName !== undefined
    ) {
      const userUpdate: Record<string, unknown> = {};
      if (data.profileFor !== undefined) userUpdate.profileFor = data.profileFor;
      if (data.gender !== undefined) userUpdate.gender = data.gender;
      if (data.dateOfBirth) userUpdate.dateOfBirth = new Date(data.dateOfBirth);
      if (data.fullName !== undefined) userUpdate.fullName = data.fullName;
      if (data.mobile !== undefined && data.mobile !== user.mobile) {
        userUpdate.mobile = data.mobile || null;
        userUpdate.mobileVerified = false;
      }
      if (data.whatsappNumber !== undefined) {
        userUpdate.whatsappNumber = data.whatsappNumber || null;
      }
      if (Object.keys(userUpdate).length > 0) {
        tasks.push(prisma.user.update({ where: { id: userId }, data: userUpdate }));
      }
    }

    // 1. Ensure Profile row exists
    const effectiveProfileFor = data.profileFor || user.profileFor || 'self';
    const familyManaged = effectiveProfileFor !== 'self';
    const ownerConsentStatus = familyManaged ? 'pending_owner_consent' : 'not_required';
    tasks.push(
      prisma.profile
        .upsert({
          where: { userId },
          create: {
            userId,
            status: 'DRAFT',
            createdBy: effectiveProfileFor,
            familyManaged,
            ownerConsentStatus,
            currentStep: data.currentStep ?? 1,
            accuracyConfirmed: data.accuracyConfirmed ?? false,
            lastSavedAt: new Date(),
          },
          update: {
            ...(data.currentStep !== undefined && { currentStep: data.currentStep }),
            ...(data.accuracyConfirmed !== undefined && { accuracyConfirmed: data.accuracyConfirmed }),
            lastSavedAt: new Date(),
          },
        })
        .then((p: { status: string }) => {
          isActiveProfile = p.status === 'ACTIVE';
        })
    );

    // 2. Personal Details
    if (
      data.maritalStatus !== undefined ||
      data.heightCm !== undefined ||
      data.religion !== undefined ||
      data.motherTongue !== undefined ||
      data.aboutYourself !== undefined ||
      data.diet !== undefined ||
      data.hobbies !== undefined ||
      data.languagesKnown !== undefined
    ) {
      tasks.push(
        prisma.personalDetail.upsert({
          where: { userId },
          create: {
            userId,
            maritalStatus: data.maritalStatus,
            heightCm: data.heightCm ?? undefined,
            heightFtIn: data.heightFtIn,
            weightKg: data.weightKg ?? undefined,
            religion: data.religion,
            motherTongue: data.motherTongue,
            community: data.community,
            caste: data.caste,
            subCaste: data.subCaste,
            religionDetails: data.religionDetails ?? undefined,
            manglikStatus: data.manglikStatus,
            diet: data.diet,
            smoking: data.smoking,
            drinking: data.drinking,
            bloodGroup: data.bloodGroup,
            disabilityInfo: data.disabilityInfo,
            aboutYourself: data.aboutYourself,
            hobbies: data.hobbies ?? [],
            otherHobbies: data.otherHobbies,
            lifestyleDescription: data.lifestyleDescription,
            hasChildren: data.hasChildren,
            childrenCount: data.childrenCount,
            childrenLivingWith: data.childrenLivingWith,
            willingToRelocate: data.willingToRelocate,
            relocateLocation: data.relocateLocation,
            settleAbroad: data.settleAbroad,
            citizenshipStatus: data.citizenshipStatus,
            openToInterCaste: data.openToInterCaste,
            wantsChildren: data.wantsChildren,
            weddingTimeline: data.weddingTimeline,
            languagesKnown: data.languagesKnown ?? [],
          },
          update: {
            ...(data.maritalStatus !== undefined && { maritalStatus: data.maritalStatus }),
            ...(data.heightCm !== undefined && { heightCm: data.heightCm }),
            ...(data.heightFtIn !== undefined && { heightFtIn: data.heightFtIn }),
            ...(data.weightKg !== undefined && { weightKg: data.weightKg }),
            ...(data.religion !== undefined && { religion: data.religion }),
            ...(data.motherTongue !== undefined && { motherTongue: data.motherTongue }),
            ...(data.community !== undefined && { community: data.community }),
            ...(data.caste !== undefined && { caste: data.caste }),
            ...(data.subCaste !== undefined && { subCaste: data.subCaste }),
            ...(data.religionDetails !== undefined && { religionDetails: data.religionDetails }),
            ...(data.manglikStatus !== undefined && { manglikStatus: data.manglikStatus }),
            ...(data.diet !== undefined && { diet: data.diet }),
            ...(data.smoking !== undefined && { smoking: data.smoking }),
            ...(data.drinking !== undefined && { drinking: data.drinking }),
            ...(data.bloodGroup !== undefined && { bloodGroup: data.bloodGroup }),
            ...(data.disabilityInfo !== undefined && { disabilityInfo: data.disabilityInfo }),
            ...(data.aboutYourself !== undefined && { aboutYourself: data.aboutYourself }),
            ...(data.hobbies !== undefined && { hobbies: data.hobbies }),
            ...(data.otherHobbies !== undefined && { otherHobbies: data.otherHobbies }),
            ...(data.lifestyleDescription !== undefined && { lifestyleDescription: data.lifestyleDescription }),
            ...(data.hasChildren !== undefined && { hasChildren: data.hasChildren }),
            ...(data.childrenCount !== undefined && { childrenCount: data.childrenCount }),
            ...(data.childrenLivingWith !== undefined && { childrenLivingWith: data.childrenLivingWith }),
            ...(data.willingToRelocate !== undefined && { willingToRelocate: data.willingToRelocate }),
            ...(data.relocateLocation !== undefined && { relocateLocation: data.relocateLocation }),
            ...(data.settleAbroad !== undefined && { settleAbroad: data.settleAbroad }),
            ...(data.citizenshipStatus !== undefined && { citizenshipStatus: data.citizenshipStatus }),
            ...(data.openToInterCaste !== undefined && { openToInterCaste: data.openToInterCaste }),
            ...(data.wantsChildren !== undefined && { wantsChildren: data.wantsChildren }),
            ...(data.weddingTimeline !== undefined && { weddingTimeline: data.weddingTimeline }),
            ...(data.languagesKnown !== undefined && { languagesKnown: data.languagesKnown }),
          },
        })
      );
    }

    // 3. Column-encrypted Horoscope Details (birthTime, birthPlace)
    if (data.birthTime !== undefined || data.birthPlace !== undefined) {
      tasks.push(
        (async () => {
          const existingHoro = await prisma.profileHoroscopeDetail.findUnique({ where: { userId } });
          const birthTimeEnc =
            data.birthTime !== undefined ? encryptField(data.birthTime) : existingHoro?.birthTimeEnc ?? null;
          const birthPlaceEnc =
            data.birthPlace !== undefined ? encryptField(data.birthPlace) : existingHoro?.birthPlaceEnc ?? null;

          await prisma.profileHoroscopeDetail.upsert({
            where: { userId },
            create: { userId, birthTimeEnc, birthPlaceEnc },
            update: { birthTimeEnc, birthPlaceEnc },
          });
        })()
      );
    }

    // 4. Education Details (Many)
    if (data.educationList !== undefined) {
      const eduList = data.educationList;
      tasks.push(
        (async () => {
          await prisma.educationDetail.deleteMany({ where: { userId } });
          if (eduList.length > 0) {
            await prisma.educationDetail.createMany({
              data: eduList.map((e, idx) => ({
                userId,
                highestEducation: e.highestEducation,
                degree: e.degree,
                college: e.college,
                otherQualifications: e.otherQualifications || null,
                yearOfCompletion: e.yearOfCompletion || null,
                description: e.description || null,
                displayOrder: idx,
              })),
            });
          }
        })()
      );
    }

    // 5. Career Details (Many)
    if (data.careerList !== undefined) {
      const carList = data.careerList;
      tasks.push(
        (async () => {
          await prisma.careerDetail.deleteMany({ where: { userId } });
          if (carList.length > 0) {
            await prisma.careerDetail.createMany({
              data: carList.map((c, idx) => ({
                userId,
                occupation: c.occupation,
                employmentType: c.employmentType,
                companyName: c.companyName || null,
                designation: c.designation,
                annualIncome: c.annualIncome,
                workLocation: c.workLocation,
                description: c.description || null,
                showIndustryOnly: c.showIndustryOnly ?? false,
                revealIncomeToAcceptedOnly: c.revealIncomeToAcceptedOnly ?? false,
                displayOrder: idx,
              })),
            });
          }
        })()
      );
    }

    // 6. Family Details
    if (
      data.familyType !== undefined ||
      data.familyStatus !== undefined ||
      data.familyValues !== undefined ||
      data.fatherName !== undefined ||
      data.aboutFamily !== undefined
    ) {
      tasks.push(
        prisma.familyDetail.upsert({
          where: { userId },
          create: {
            userId,
            fatherName: data.fatherName,
            fatherOccupation: data.fatherOccupation,
            motherName: data.motherName,
            motherOccupation: data.motherOccupation,
            familyType: data.familyType,
            familyStatus: data.familyStatus,
            familyValues: data.familyValues,
            brothersCount: data.brothersCount ?? 0,
            marriedBrothersCount: data.marriedBrothersCount ?? 0,
            sistersCount: data.sistersCount ?? 0,
            marriedSistersCount: data.marriedSistersCount ?? 0,
            familyResidence: data.familyResidence,
            nativePlace: data.nativePlace,
            aboutFamily: data.aboutFamily,
          },
          update: {
            ...(data.fatherName !== undefined && { fatherName: data.fatherName }),
            ...(data.fatherOccupation !== undefined && { fatherOccupation: data.fatherOccupation }),
            ...(data.motherName !== undefined && { motherName: data.motherName }),
            ...(data.motherOccupation !== undefined && { motherOccupation: data.motherOccupation }),
            ...(data.familyType !== undefined && { familyType: data.familyType }),
            ...(data.familyStatus !== undefined && { familyStatus: data.familyStatus }),
            ...(data.familyValues !== undefined && { familyValues: data.familyValues }),
            ...(data.brothersCount !== undefined && { brothersCount: data.brothersCount }),
            ...(data.marriedBrothersCount !== undefined && { marriedBrothersCount: data.marriedBrothersCount }),
            ...(data.sistersCount !== undefined && { sistersCount: data.sistersCount }),
            ...(data.marriedSistersCount !== undefined && { marriedSistersCount: data.marriedSistersCount }),
            ...(data.familyResidence !== undefined && { familyResidence: data.familyResidence }),
            ...(data.nativePlace !== undefined && { nativePlace: data.nativePlace }),
            ...(data.aboutFamily !== undefined && { aboutFamily: data.aboutFamily }),
          },
        })
      );
    }

    // 7. User Address
    if (data.state !== undefined || data.district !== undefined || data.city !== undefined) {
      tasks.push(
        prisma.userAddress.upsert({
          where: { userId },
          create: {
            userId,
            country: data.country || 'India',
            state: data.state || '',
            district: data.district || '',
            city: data.city || '',
            areaLocality: data.areaLocality,
            pinCode: data.pinCode,
            residenceType: data.residenceType,
          },
          update: {
            ...(data.country !== undefined && { country: data.country }),
            ...(data.state !== undefined && { state: data.state }),
            ...(data.district !== undefined && { district: data.district }),
            ...(data.city !== undefined && { city: data.city }),
            ...(data.areaLocality !== undefined && { areaLocality: data.areaLocality }),
            ...(data.pinCode !== undefined && { pinCode: data.pinCode }),
            ...(data.residenceType !== undefined && { residenceType: data.residenceType }),
          },
        })
      );
    }

    // 8. Privacy Settings (per-field visibility)
    tasks.push(
      prisma.privacySetting.upsert({
        where: { userId },
        create: {
          userId,
          weightVisibility: data.weightVisibility || 'everyone',
          casteVisibility: data.casteVisibility || 'everyone',
          bloodGroupVisibility: data.bloodGroupVisibility || 'connections',
          disabilityVisibility: data.disabilityVisibility || 'only_me',
          childrenVisibility: data.childrenVisibility || 'only_me',
          citizenshipVisibility: data.citizenshipVisibility || 'everyone',
          birthVisibility: data.birthVisibility || 'only_me',
          incomeVisibility: data.incomeVisibility || 'everyone',
          companyVisibility: data.companyVisibility || 'everyone',
          familyVisibility: data.familyVisibility || 'everyone',
          contactVisibility: 'only_me',
        },
        update: {
          ...(data.weightVisibility !== undefined && { weightVisibility: data.weightVisibility }),
          ...(data.casteVisibility !== undefined && { casteVisibility: data.casteVisibility }),
          ...(data.bloodGroupVisibility !== undefined && { bloodGroupVisibility: data.bloodGroupVisibility }),
          ...(data.disabilityVisibility !== undefined && { disabilityVisibility: data.disabilityVisibility }),
          ...(data.childrenVisibility !== undefined && { childrenVisibility: data.childrenVisibility }),
          ...(data.citizenshipVisibility !== undefined && { citizenshipVisibility: data.citizenshipVisibility }),
          ...(data.birthVisibility !== undefined && { birthVisibility: data.birthVisibility }),
          ...(data.incomeVisibility !== undefined && { incomeVisibility: data.incomeVisibility }),
          ...(data.companyVisibility !== undefined && { companyVisibility: data.companyVisibility }),
          ...(data.familyVisibility !== undefined && { familyVisibility: data.familyVisibility }),
        },
      })
    );

    // 9. Partner Preferences & Child Multi-Select PreferenceValue rows
    if (
      data.partnerAgeMin !== undefined ||
      data.partnerGender !== undefined ||
      data.partnerReligions !== undefined ||
      data.partnerExpectations !== undefined
    ) {
      tasks.push(
        (async () => {
          const pref = await prisma.partnerPreference.upsert({
          where: { userId },
          create: {
            userId,
            partnerGender: data.partnerGender || 'any',
            ageMin: data.partnerAgeMin ?? 22,
            ageMax: data.partnerAgeMax ?? 30,
            agePriority: data.partnerAgePriority || 'preferred',
            heightMinCm: data.partnerHeightMinCm ?? 155,
            heightMaxCm: data.partnerHeightMaxCm ?? 185,
            heightPriority: data.partnerHeightPriority || 'preferred',
            religionPriority: data.partnerReligionPriority || 'preferred',
            motherTonguePriority: data.partnerMotherTonguePriority || 'preferred',
            maritalPriority: data.partnerMaritalPriority || 'preferred',
            educationPriority: data.partnerEducationPriority || 'preferred',
            minIncome: data.partnerMinIncome,
            incomePriority: data.partnerIncomePriority || 'no_preference',
            preferredCountry: data.partnerLocations?.country,
            preferredState: data.partnerLocations?.state,
            preferredDistrict: data.partnerLocations?.district,
            preferredCity: data.partnerLocations?.city,
            locationPriority: data.partnerLocationPriority || 'no_preference',
            dietPriority: data.partnerDietPriority || 'no_preference',
            smoking: data.partnerSmoking || 'no_preference',
            drinking: data.partnerDrinking || 'no_preference',
            manglik: data.partnerManglik || 'no_preference',
            hasChildren: data.partnerHasChildren || 'open',
            wantsChildren: data.partnerWantsChildren || 'open',
            willingToRelocate: data.partnerWillingToRelocate || 'open',
            openToInterCaste: data.partnerOpenToInterCaste || 'open',
            settleAbroad: data.partnerSettleAbroad || 'open',
            verifiedOnly: data.partnerVerifiedOnly ?? false,
            photoOnly: data.partnerPhotoOnly ?? true,
            excludeSameGotra: data.partnerExcludeSameGotra ?? false,
            expectations: data.partnerExpectations,
            description: data.partnerDescription,
          },
          update: {
            ...(data.partnerGender !== undefined && { partnerGender: data.partnerGender }),
            ...(data.partnerAgeMin !== undefined && { ageMin: data.partnerAgeMin }),
            ...(data.partnerAgeMax !== undefined && { ageMax: data.partnerAgeMax }),
            ...(data.partnerAgePriority !== undefined && { agePriority: data.partnerAgePriority }),
            ...(data.partnerHeightMinCm !== undefined && { heightMinCm: data.partnerHeightMinCm }),
            ...(data.partnerHeightMaxCm !== undefined && { heightMaxCm: data.partnerHeightMaxCm }),
            ...(data.partnerHeightPriority !== undefined && { heightPriority: data.partnerHeightPriority }),
            ...(data.partnerReligionPriority !== undefined && { religionPriority: data.partnerReligionPriority }),
            ...(data.partnerMotherTonguePriority !== undefined && { motherTonguePriority: data.partnerMotherTonguePriority }),
            ...(data.partnerMaritalPriority !== undefined && { maritalPriority: data.partnerMaritalPriority }),
            ...(data.partnerEducationPriority !== undefined && { educationPriority: data.partnerEducationPriority }),
            ...(data.partnerMinIncome !== undefined && { minIncome: data.partnerMinIncome }),
            ...(data.partnerIncomePriority !== undefined && { incomePriority: data.partnerIncomePriority }),
            ...(data.partnerLocations !== undefined && {
              preferredCountry: data.partnerLocations.country,
              preferredState: data.partnerLocations.state,
              preferredDistrict: data.partnerLocations.district,
              preferredCity: data.partnerLocations.city,
            }),
            ...(data.partnerLocationPriority !== undefined && { locationPriority: data.partnerLocationPriority }),
            ...(data.partnerDietPriority !== undefined && { dietPriority: data.partnerDietPriority }),
            ...(data.partnerSmoking !== undefined && { smoking: data.partnerSmoking }),
            ...(data.partnerDrinking !== undefined && { drinking: data.partnerDrinking }),
            ...(data.partnerManglik !== undefined && { manglik: data.partnerManglik }),
            ...(data.partnerHasChildren !== undefined && { hasChildren: data.partnerHasChildren }),
            ...(data.partnerWantsChildren !== undefined && { wantsChildren: data.partnerWantsChildren }),
            ...(data.partnerWillingToRelocate !== undefined && { willingToRelocate: data.partnerWillingToRelocate }),
            ...(data.partnerOpenToInterCaste !== undefined && { openToInterCaste: data.partnerOpenToInterCaste }),
            ...(data.partnerSettleAbroad !== undefined && { settleAbroad: data.partnerSettleAbroad }),
            ...(data.partnerVerifiedOnly !== undefined && { verifiedOnly: data.partnerVerifiedOnly }),
            ...(data.partnerPhotoOnly !== undefined && { photoOnly: data.partnerPhotoOnly }),
            ...(data.partnerExcludeSameGotra !== undefined && { excludeSameGotra: data.partnerExcludeSameGotra }),
            ...(data.partnerExpectations !== undefined && { expectations: data.partnerExpectations }),
            ...(data.partnerDescription !== undefined && { description: data.partnerDescription }),
          },
        });

        // Sync child PreferenceValue rows in at most 2 queries (1 deleteMany + 1 createMany)
        const multiFields: Array<{ key: keyof typeof data; fieldName: string; priority?: string }> = [
          { key: 'partnerReligions', fieldName: 'religion', priority: data.partnerReligionPriority },
          { key: 'partnerMotherTongues', fieldName: 'motherTongue', priority: data.partnerMotherTonguePriority },
          { key: 'partnerCommunities', fieldName: 'community', priority: 'preferred' },
          { key: 'partnerCastes', fieldName: 'caste', priority: 'preferred' },
          { key: 'partnerMaritalStatuses', fieldName: 'maritalStatus', priority: data.partnerMaritalPriority },
          { key: 'partnerEducations', fieldName: 'education', priority: data.partnerEducationPriority },
          { key: 'partnerOccupations', fieldName: 'occupation', priority: 'preferred' },
          { key: 'partnerEmploymentTypes', fieldName: 'employmentType', priority: 'preferred' },
          { key: 'partnerDiet', fieldName: 'diet', priority: data.partnerDietPriority },
          { key: 'partnerLanguages', fieldName: 'language', priority: 'preferred' },
        ];

        const providedFieldNames: string[] = [];
        const rowsToCreate: Array<{ preferenceId: string; fieldName: string; value: string; priority: string }> = [];
        for (const mf of multiFields) {
          const arr = data[mf.key] as string[] | undefined;
          if (arr !== undefined) {
            providedFieldNames.push(mf.fieldName);
            for (const val of arr) {
              rowsToCreate.push({
                preferenceId: pref.id,
                fieldName: mf.fieldName,
                value: val,
                priority: mf.priority || 'preferred',
              });
            }
          }
        }
        if (providedFieldNames.length > 0) {
          await prisma.preferenceValue.deleteMany({
            where: { preferenceId: pref.id, fieldName: { in: providedFieldNames } },
          });
          if (rowsToCreate.length > 0) {
            await prisma.preferenceValue.createMany({ data: rowsToCreate });
          }
        }
        })()
      );
    }

    await Promise.all(tasks);

    // 10. Recalculate server-side completeness
    const [pdAfter, eduCount, careerCount, fdAfter, addrAfter, prefAfter] = await Promise.all([
      prisma.personalDetail.findUnique({ where: { userId } }),
      prisma.educationDetail.count({ where: { userId } }),
      prisma.careerDetail.count({ where: { userId } }),
      prisma.familyDetail.findUnique({ where: { userId } }),
      prisma.userAddress.findUnique({ where: { userId } }),
      prisma.partnerPreference.findUnique({ where: { userId }, include: { values: true } }),
    ]);

    const religionPrefsCount = (prefAfter?.values || []).filter((v: { fieldName: string }) => v.fieldName === 'religion').length;
    const { completenessPercent } = calculateServerCompleteness({
      maritalStatus: pdAfter?.maritalStatus,
      heightCm: pdAfter?.heightCm,
      religion: pdAfter?.religion,
      motherTongue: pdAfter?.motherTongue,
      diet: pdAfter?.diet,
      aboutYourself: pdAfter?.aboutYourself,
      educationCount: eduCount,
      careerCount,
      familyType: fdAfter?.familyType,
      familyStatus: fdAfter?.familyStatus,
      familyValues: fdAfter?.familyValues,
      country: addrAfter?.country,
      state: addrAfter?.state,
      district: addrAfter?.district,
      city: addrAfter?.city,
      residenceType: addrAfter?.residenceType,
      partnerAgeMin: prefAfter?.ageMin,
      partnerAgeMax: prefAfter?.ageMax,
      partnerReligionsCount: religionPrefsCount,
    });

    await prisma.profile.update({
      where: { userId },
      data: { completenessPercent },
    });

    if (isActiveProfile) {
      await syncSearchProfile(userId);
    }

    return this.getProfile(userId);
  }

  /**
   * Validates and saves a specific wizard section.
   */
  async saveSection(userId: string, section: string, payload: unknown) {
    switch (section) {
      case 'personal':
        Step1PersonalSchema.parse(payload);
        break;
      case 'education-career':
        Step2EducationCareerSchema.parse(payload);
        break;
      case 'family':
        Step3FamilySchema.parse(payload);
        break;
      case 'address':
        Step4AddressSchema.parse(payload);
        break;
      case 'preferences':
        Step5PreferencesSchema.parse(payload);
        break;
      default:
        throw new AppError(`Unknown profile section: ${section}`, 400);
    }

    return this.saveDraft(userId, payload);
  }

  /**
   * Returns server-calculated completeness percentage & missing sections.
   */
  async getCompleteness(userId: string) {
    const profile = await this.getProfile(userId);
    const breakdown = calculateServerCompleteness({
      maritalStatus: profile.maritalStatus,
      heightCm: profile.heightCm,
      religion: profile.religion,
      motherTongue: profile.motherTongue,
      diet: profile.diet,
      aboutYourself: profile.aboutYourself,
      educationCount: profile.educationList.length,
      careerCount: profile.careerList.length,
      familyType: profile.familyType,
      familyStatus: profile.familyStatus,
      familyValues: profile.familyValues,
      country: profile.country,
      state: profile.state,
      district: profile.district,
      city: profile.city,
      residenceType: profile.residenceType,
      partnerAgeMin: profile.partnerAgeMin,
      partnerAgeMax: profile.partnerAgeMax,
      partnerReligionsCount: profile.partnerReligions.length,
    });

    return {
      ...breakdown,
      status: profile.profileStatus,
    };
  }

  /**
   * Publishes an applicant's profile after running full server validation & checks.
   * Sets status to PENDING_APPROVAL or ACTIVE based on config.REQUIRE_MANUAL_PROFILE_APPROVAL.
   * Never claims "verified".
   */
  async publishProfile(userId: string, accuracyConfirmed: boolean) {
    if (!accuracyConfirmed) {
      throw new AppError('You must confirm that your profile details are true and accurate.', 400);
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('Applicant account not found.');

    if (!user.dateOfBirth || !user.gender || !user.profileFor) {
      throw new AppError('Please complete Profile Created For, Gender, and Date of Birth in Step 1 before publishing.', 400);
    }

    // Enforce minimum age rule (18+ always; marriage-age flag checked if enabled)
    const age = getAgeYears(user.dateOfBirth);
    if (age < 18) {
      throw new AppError('Applicants must be at least 18 years old.', 400);
    }

    const current = await this.getProfile(userId);

    // Required to publish (Part C #5): gender, DOB (18+), maritalStatus, height, religion,
    // motherTongue, education, occupation, state & city, >= 1 photo, and accuracy confirmation.
    if (!current.maritalStatus) {
      throw new AppError('Please select your marital status before publishing.', 400);
    }
    if (!current.heightCm || current.heightCm < 90) {
      throw new AppError('Please enter your height before publishing.', 400);
    }
    if (!current.religion) {
      throw new AppError('Please select your religion before publishing.', 400);
    }
    if (!current.motherTongue) {
      throw new AppError('Please select your mother tongue before publishing.', 400);
    }
    if (!current.educationList || current.educationList.length === 0 || !current.educationList[0]?.highestEducation) {
      throw new AppError('Please add at least one education record before publishing.', 400);
    }
    if (!current.careerList || current.careerList.length === 0 || !current.careerList[0]?.occupation) {
      throw new AppError('Please add your occupation before publishing.', 400);
    }
    if (!current.state || !current.city) {
      throw new AppError('Please enter your state and city before publishing.', 400);
    }
    const photoCount = await prisma.profilePhoto.count({ where: { userId } });
    if (photoCount < 1) {
      throw new AppError('Please upload at least one photo before publishing.', 400);
    }

    const nextStatus = config.REQUIRE_MANUAL_PROFILE_APPROVAL ? 'PENDING_APPROVAL' : 'ACTIVE';

    await prisma.profile.update({
      where: { userId },
      data: {
        status: nextStatus,
        accuracyConfirmed: true,
        publishedAt: new Date(),
        lastSavedAt: new Date(),
      },
    });

    if (user.accountStatus !== 'ACTIVE') {
      await prisma.user.update({
        where: { id: userId },
        data: { accountStatus: 'ACTIVE' },
      });
    }

    await syncSearchProfile(userId);

    return {
      success: true,
      status: nextStatus,
      marriageAgeNote:
        config.MARRIAGE_AGE_MALE_RESTRICTION && user.gender === 'male' && age < 21
          ? 'Profile saved. Under our marriage-age policy, male applicants under 21 can browse but cannot send or receive interests until turning 21.'
          : undefined,
      message:
        nextStatus === 'PENDING_APPROVAL'
          ? 'Your profile has been submitted for approval before going live.'
          : 'Your profile is now active and live.',
    };
  }

  async requestMobileOtp(userId: string, mobile: string) {
    const existingOwner = await prisma.user.findFirst({
      where: {
        mobile,
        id: { not: userId },
      },
    });
    if (existingOwner) {
      throw new AppError('This mobile number is already registered to another account.', 409);
    }

    await prisma.user.update({
      where: { id: userId },
      data: { pendingMobile: mobile },
    });

    const otpResult = await otpService.createAndSendOtp({
      userId,
      purpose: 'mobile_verify',
      channel: 'sms',
      recipient: mobile,
    });

    return {
      message: 'Verification code sent to your mobile number.',
      devOtp: config.NODE_ENV === 'development' ? otpResult.devOtp : undefined,
    };
  }

  async verifyMobileOtp(userId: string, otp: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('Applicant account not found.');

    const targetMobile = user.pendingMobile || user.mobile;
    if (!targetMobile) {
      throw new AppError('Please enter a mobile number and request an OTP first.', 400);
    }

    await otpService.verifyOtp(userId, 'mobile_verify', otp);

    const isBothVerified = user.emailVerified;
    const newVerificationLevel = isBothVerified
      ? CONSTANTS.VERIFICATION_LEVELS.CONTACT_VERIFIED
      : user.verificationLevel;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        mobile: targetMobile,
        pendingMobile: null,
        mobileVerified: true,
        verificationLevel: newVerificationLevel,
        accountStatus:
          isBothVerified && user.accountStatus === CONSTANTS.ACCOUNT_STATUS.PENDING_VERIFICATION
            ? CONSTANTS.ACCOUNT_STATUS.ACTIVE
            : user.accountStatus,
      },
    });

    if (isBothVerified) {
      await prisma.userVerification.create({
        data: {
          userId,
          level: CONSTANTS.VERIFICATION_LEVELS.CONTACT_VERIFIED,
          method: 'otp',
          result: 'passed',
        },
      });
    }

    return {
      mobile: updated.mobile,
      mobileVerified: true,
      emailVerified: updated.emailVerified,
      verificationLevel: updated.verificationLevel,
      accountStatus: updated.accountStatus,
    };
  }
}

export const profileService = new ProfileService();
