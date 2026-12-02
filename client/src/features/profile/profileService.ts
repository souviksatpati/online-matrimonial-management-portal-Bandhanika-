import { ProfileDraft, ProfilePhoto } from './types.js';
import { api } from '../../services/api.js';

export interface ProfileServiceInterface {
  getProfile(userId: string): Promise<ProfileDraft | null>;
  saveDraft(userId: string, data: Partial<ProfileDraft>): Promise<ProfileDraft>;
  publish(userId: string): Promise<{ success: boolean; status: string; message: string }>;
  uploadPhoto(userId: string, photo: ProfilePhoto): Promise<ProfilePhoto>;
  uploadPhotoFile?(
    userId: string,
    file: File | Blob,
    options: { rightsConfirmed: boolean; visibility: 'everyone' | 'connections' | 'private'; isBlurred: boolean },
    onProgress?: (pct: number) => void
  ): Promise<ProfilePhoto>;
  updatePhoto?(
    userId: string,
    photoId: string,
    partial: { visibility?: 'everyone' | 'connections' | 'private'; isBlurred?: boolean; isMain?: boolean }
  ): Promise<ProfilePhoto>;
  reorderPhotos?(userId: string, photoIds: string[]): Promise<ProfilePhoto[]>;
  deletePhoto(userId: string, photoId: string): Promise<void>;
  clearDraft(userId: string): Promise<void>;
}

/**
 * ─── Default Blank Profile Draft ──────────────────────────────────────────
 */
export const createDefaultDraft = (_userId: string, userDefaults?: Partial<ProfileDraft>): ProfileDraft => ({
  matrimonyId: userDefaults?.matrimonyId || 'MTRHDEV001',
  profileFor: userDefaults?.profileFor || 'self',
  fullName: userDefaults?.fullName || '',
  gender: userDefaults?.gender || 'male',
  dateOfBirth: userDefaults?.dateOfBirth || '',
  email: userDefaults?.email || '',
  mobile: userDefaults?.mobile || '',

  // Step 1: Personal
  maritalStatus: 'never_married',
  heightCm: 168,
  heightFtIn: "5'6\"",
  weightKg: null,
  weightVisibility: 'everyone',
  religion: 'hindu',
  motherTongue: 'Bengali',
  community: '',
  caste: '',
  subCaste: '',
  casteVisibility: 'everyone',
  religionDetails: {
    gotra: '',
    sect: '',
    denomination: '',
  },
  manglikStatus: 'dont_know',
  diet: 'non_vegetarian',
  smoking: 'no',
  drinking: 'no',
  bloodGroup: 'B+',
  bloodGroupVisibility: 'connections',
  disabilityInfo: '',
  disabilityVisibility: 'only_me',
  aboutYourself: '',
  hobbies: [],
  otherHobbies: '',
  lifestyleDescription: '',

  hasChildren: 'no',
  childrenCount: 0,
  childrenLivingWith: 'no',
  childrenVisibility: 'only_me',

  willingToRelocate: 'depends',
  relocateLocation: '',
  settleAbroad: 'open',
  citizenshipStatus: 'Indian citizen',
  citizenshipVisibility: 'everyone',
  openToInterCaste: 'yes',
  wantsChildren: 'yes',
  weddingTimeline: 'within_1_year',
  languagesKnown: ['Bengali', 'English', 'Hindi'],
  birthTime: '',
  birthPlace: '',
  birthVisibility: 'only_me',

  // Step 2: Education & Career
  educationList: [
    {
      id: 'edu_1',
      highestEducation: 'Bachelors / Graduate',
      degree: 'B.Tech / B.E.',
      college: 'MAKAUT',
      yearOfCompletion: '2023',
      otherQualifications: '',
      description: '',
    },
  ],
  careerList: [
    {
      id: 'car_1',
      occupation: 'Software / Information Technology',
      employmentType: 'private',
      companyName: 'Technology Solutions Pvt Ltd',
      designation: 'Software Engineer',
      annualIncome: '₹10 - 15 Lakhs',
      workLocation: 'Kolkata',
      showIndustryOnly: false,
      revealIncomeToAcceptedOnly: false,
      description: '',
    },
  ],
  careerDescription: '',
  incomeVisibility: 'everyone',
  companyVisibility: 'everyone',

  // Step 3: Family
  fatherName: '',
  fatherOccupation: 'Retired Government Officer',
  motherName: '',
  motherOccupation: 'Homemaker',
  familyType: 'nuclear',
  familyStatus: 'Upper Middle Class',
  familyValues: 'moderate',
  brothersCount: 0,
  marriedBrothersCount: 0,
  sistersCount: 0,
  marriedSistersCount: 0,
  familyResidence: 'Kolkata',
  nativePlace: 'Midnapore',
  aboutFamily: '',
  familyVisibility: 'everyone',

  // Step 4: Address
  country: 'India',
  state: 'West Bengal',
  district: 'Kolkata',
  city: 'Salt Lake',
  areaLocality: 'Sector V',
  pinCode: '700091',
  residenceType: 'own',

  // Step 5: Preferences
  partnerGender: userDefaults?.gender === 'female' ? 'male' : 'female',
  partnerAgeMin: 22,
  partnerAgeMax: 30,
  partnerAgePriority: 'preferred',
  partnerHeightMinCm: 155,
  partnerHeightMaxCm: 185,
  partnerHeightPriority: 'preferred',
  partnerReligions: ['hindu'],
  partnerReligionPriority: 'preferred',
  partnerMotherTongues: ['Bengali', 'Hindi'],
  partnerMotherTonguePriority: 'preferred',
  partnerCommunities: [],
  partnerCastes: [],
  partnerMaritalStatuses: ['never_married'],
  partnerMaritalPriority: 'preferred',
  partnerEducations: ['Bachelors / Graduate', 'Masters / Post Graduate'],
  partnerEducationPriority: 'preferred',
  partnerOccupations: [],
  partnerEmploymentTypes: ['private', 'government', 'business'],
  partnerMinIncome: '₹5 Lakhs & above',
  partnerIncomePriority: 'no_preference',
  partnerLocations: {
    country: 'India',
    state: 'West Bengal',
    city: 'Kolkata',
  },
  partnerLocationPriority: 'no_preference',
  partnerDiet: ['vegetarian', 'non_vegetarian', 'eggetarian'],
  partnerDietPriority: 'no_preference',
  partnerSmoking: 'no',
  partnerDrinking: 'no',
  partnerManglik: 'no_preference',
  partnerHasChildren: 'no',
  partnerWantsChildren: 'yes',
  partnerWillingToRelocate: 'yes',
  partnerOpenToInterCaste: 'yes',
  partnerLanguages: ['Bengali', 'English'],
  partnerSettleAbroad: 'open',
  partnerVerifiedOnly: false,
  partnerPhotoOnly: true,
  partnerExcludeSameGotra: false,
  partnerExpectations: '',
  partnerDescription: '',

  // Step 6: Photos
  photos: [],
  photosConsent: false,

  // Step 7: Review & Status
  accuracyConfirmed: false,
  profileStatus: 'not_started',
  completenessPercent: 0,
  currentStep: 1,
});

/**
 * Calculate Profile Completeness Percentage (0 - 100%)
 */
export function calculateCompleteness(draft: ProfileDraft): number {
  let score = 0;
  const totalWeights = 100;

  // Step 1: Personal (30%)
  if (draft.maritalStatus) score += 5;
  if (draft.heightCm && draft.heightCm > 0) score += 5;
  if (draft.religion) score += 5;
  if (draft.motherTongue) score += 5;
  if (draft.diet) score += 5;
  if (draft.aboutYourself && draft.aboutYourself.trim().length >= 20) score += 5;

  // Step 2: Education & Career (20%)
  if (draft.educationList && draft.educationList.length > 0 && draft.educationList[0].degree) score += 10;
  if (draft.careerList && draft.careerList.length > 0 && draft.careerList[0].occupation) score += 10;

  // Step 3: Family (15%)
  if (draft.familyType) score += 5;
  if (draft.familyStatus) score += 5;
  if (draft.familyValues) score += 5;

  // Step 4: Address (15%)
  if (draft.country && draft.state) score += 5;
  if (draft.district && draft.city) score += 5;
  if (draft.residenceType) score += 5;

  // Step 5: Partner Preferences (10%)
  if (draft.partnerAgeMin && draft.partnerAgeMax) score += 5;
  if (draft.partnerReligions && draft.partnerReligions.length > 0) score += 5;

  // Step 6: Photos (10%)
  if (draft.photos && draft.photos.length > 0) score += 10;

  return Math.min(score, totalWeights);
}

/**
 * ─── MockProfileService (Development Only) ────────────────────────────────
 * Stores profile draft in localStorage under a key containing userId.
 * In-memory fallback if localStorage is unavailable.
 * Cleared on user sign out.
 */
export class MockProfileService implements ProfileServiceInterface {
  private getStorageKey(userId: string): string {
    return `bandhanika_profile_draft_${userId}`;
  }

  async getProfile(userId: string): Promise<ProfileDraft | null> {
    try {
      const raw = localStorage.getItem(this.getStorageKey(userId));
      if (!raw) return null;
      return JSON.parse(raw) as ProfileDraft;
    } catch {
      return null;
    }
  }

  async saveDraft(userId: string, data: Partial<ProfileDraft>): Promise<ProfileDraft> {
    const existing = (await this.getProfile(userId)) || createDefaultDraft(userId, data);
    const updated: ProfileDraft = {
      ...existing,
      ...data,
      lastSavedAt: new Date().toISOString(),
    };
    updated.completenessPercent = calculateCompleteness(updated);
    if (updated.profileStatus === 'not_started' && updated.completenessPercent > 0) {
      updated.profileStatus = 'draft';
    }

    try {
      localStorage.setItem(this.getStorageKey(userId), JSON.stringify(updated));
    } catch {
      // Storage full or unavailable
    }
    return updated;
  }

  async publish(userId: string): Promise<{ success: boolean; status: string; message: string }> {
    const profile = await this.saveDraft(userId, {
      profileStatus: 'published_preview',
      accuracyConfirmed: true,
    });
    return {
      success: true,
      status: profile.profileStatus,
      message: 'Profile published in preview mode. Ready for database sync.',
    };
  }

  async uploadPhoto(userId: string, photo: ProfilePhoto): Promise<ProfilePhoto> {
    const profile = (await this.getProfile(userId)) || createDefaultDraft(userId);
    const photos = [...profile.photos, photo];
    if (photos.length === 1) {
      photos[0].isMain = true;
    }
    await this.saveDraft(userId, { photos });
    return photo;
  }

  async deletePhoto(userId: string, photoId: string): Promise<void> {
    const profile = await this.getProfile(userId);
    if (!profile) return;
    const photos = profile.photos.filter((p) => p.id !== photoId);
    if (photos.length > 0 && !photos.some((p) => p.isMain)) {
      photos[0].isMain = true;
    }
    await this.saveDraft(userId, { photos });
  }

  async clearDraft(userId: string): Promise<void> {
    try {
      localStorage.removeItem(this.getStorageKey(userId));
    } catch {
      // Ignore
    }
  }
}

/**
 * ─── HttpProfileService (Connected to Step 2 PostgreSQL API) ──────────────
 */
export class HttpProfileService implements ProfileServiceInterface {
  private previewFallback = new MockProfileService();

  async getProfile(userId: string): Promise<ProfileDraft | null> {
    if (userId === 'usr_preview_applicant') {
      return this.previewFallback.getProfile(userId);
    }
    const res = await api.get('/profile');
    return res.data?.data ?? null;
  }

  async saveDraft(userId: string, data: Partial<ProfileDraft>): Promise<ProfileDraft> {
    if (userId === 'usr_preview_applicant') {
      return this.previewFallback.saveDraft(userId, data);
    }
    // Exclude read-only/system fields and photo blobs (handled by /api/photos)
    const {
      matrimonyId: _m,
      fullName: _fn,
      email: _e,
      mobile: _mob,
      photos: _ph,
      photosConsent: _pc,
      profileStatus: _ps,
      completenessPercent: _cp,
      lastSavedAt: _ls,
      ...rest
    } = data;

    const payload: Record<string, unknown> = { ...rest };
    if (!payload.profileFor) delete payload.profileFor;
    if (!payload.gender) delete payload.gender;
    if (!payload.dateOfBirth) delete payload.dateOfBirth;

    const res = await api.put('/profile/draft', payload);
    return res.data.data as ProfileDraft;
  }

  async publish(userId: string): Promise<{ success: boolean; status: string; message: string }> {
    if (userId === 'usr_preview_applicant') {
      return this.previewFallback.publish(userId);
    }
    const res = await api.post('/profile/publish', { accuracyConfirmed: true });
    return res.data.data as { success: boolean; status: string; message: string };
  }

  async uploadPhoto(userId: string, photo: ProfilePhoto): Promise<ProfilePhoto> {
    return this.previewFallback.uploadPhoto(userId, photo);
  }

  async uploadPhotoFile(
    userId: string,
    file: File | Blob,
    options: { rightsConfirmed: boolean; visibility: 'everyone' | 'connections' | 'private'; isBlurred: boolean },
    onProgress?: (pct: number) => void
  ): Promise<ProfilePhoto> {
    if (userId === 'usr_preview_applicant') {
      const dataUrl = URL.createObjectURL(file);
      return this.previewFallback.uploadPhoto(userId, {
        id: `photo_${Date.now()}`,
        dataUrl,
        isMain: false,
        visibility: options.visibility,
        isBlurred: options.isBlurred,
        fileSizeBytes: file.size,
        uploadedAt: new Date().toISOString(),
      });
    }

    const formData = new FormData();
    formData.append('photo', file, file instanceof File ? file.name : 'photo.webp');
    formData.append('rightsConfirmed', String(options.rightsConfirmed));
    formData.append('visibility', options.visibility);
    formData.append('isBlurred', String(options.isBlurred));

    const res = await api.post('/photos', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
    return res.data.data as ProfilePhoto;
  }

  async updatePhoto(
    userId: string,
    photoId: string,
    partial: { visibility?: 'everyone' | 'connections' | 'private'; isBlurred?: boolean; isMain?: boolean }
  ): Promise<ProfilePhoto> {
    if (userId === 'usr_preview_applicant') {
      const profile = await this.previewFallback.getProfile(userId);
      const found = profile?.photos.find((p) => p.id === photoId);
      return { ...(found as ProfilePhoto), ...partial };
    }
    const res = await api.patch(`/photos/${photoId}`, partial);
    return res.data.data as ProfilePhoto;
  }

  async reorderPhotos(userId: string, photoIds: string[]): Promise<ProfilePhoto[]> {
    if (userId === 'usr_preview_applicant') {
      const profile = await this.previewFallback.getProfile(userId);
      return profile?.photos || [];
    }
    const res = await api.put('/photos/reorder', { photoIds });
    return res.data.data as ProfilePhoto[];
  }

  async deletePhoto(userId: string, photoId: string): Promise<void> {
    if (userId === 'usr_preview_applicant') {
      return this.previewFallback.deletePhoto(userId, photoId);
    }
    await api.delete(`/photos/${photoId}`);
  }

  async clearDraft(userId: string): Promise<void> {
    await this.previewFallback.clearDraft(userId);
  }
}

/**
 * ─── Service Singleton (One-line switch between Mock and Real API) ────────
 */
export const profileService: ProfileServiceInterface = new HttpProfileService();
