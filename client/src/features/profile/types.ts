export type FieldVisibility = 'everyone' | 'connections' | 'only_me';
export type PreferencePriority = 'must_have' | 'preferred' | 'no_preference';

export interface EducationRecord {
  id: string;
  highestEducation: string;
  degree: string;
  college: string;
  otherQualifications?: string;
  yearOfCompletion?: string;
  description?: string;
}

export interface CareerRecord {
  id: string;
  occupation: string;
  employmentType: string;
  companyName: string;
  designation: string;
  annualIncome: string;
  workLocation: string;
  description?: string;
  showIndustryOnly: boolean;
  revealIncomeToAcceptedOnly: boolean;
}

export interface ProfilePhoto {
  id: string;
  dataUrl: string;
  url?: string;
  thumbnailUrl?: string;
  isMain: boolean;
  visibility: 'everyone' | 'connections' | 'private';
  isBlurred: boolean;
  status?: string;
  scanNote?: string | null;
  duplicateFlagged?: boolean;
  caption?: string;
  fileSizeBytes: number;
  uploadedAt: string;
}

export interface ProfileDraft {
  // Read-only registration facts (locked)
  matrimonyId: string;
  profileFor: string;
  fullName: string;
  gender: string;
  dateOfBirth: string;
  email: string;
  mobile: string;
  whatsappNumber?: string;

  // Step 1: Personal Information
  maritalStatus: string;
  heightCm: number | null;
  heightFtIn?: string;
  weightKg?: number | null;
  weightVisibility: FieldVisibility;
  religion: string;
  motherTongue: string;
  community?: string;
  caste?: string;
  subCaste?: string;
  casteVisibility: FieldVisibility;
  religionDetails?: {
    gotra?: string;
    sect?: string;
    denomination?: string;
  };
  manglikStatus: string;
  diet: string;
  smoking: string;
  drinking: string;
  bloodGroup?: string;
  bloodGroupVisibility: FieldVisibility;
  disabilityInfo?: string;
  disabilityVisibility: FieldVisibility;
  aboutYourself: string;
  hobbies: string[];
  otherHobbies?: string;
  lifestyleDescription?: string;

  // Conditional Children fields (required if divorced / widowed / separated)
  hasChildren?: string;
  childrenCount?: number;
  childrenLivingWith?: string;
  childrenVisibility: FieldVisibility;

  // Additional personal facts
  willingToRelocate: string;
  relocateLocation?: string;
  settleAbroad: string;
  citizenshipStatus: string;
  citizenshipVisibility: FieldVisibility;
  openToInterCaste: string;
  wantsChildren: string;
  weddingTimeline: string;
  languagesKnown: string[];
  birthTime?: string;
  birthPlace?: string;
  birthVisibility: FieldVisibility;

  // Step 2: Education & Career
  educationList: EducationRecord[];
  careerList: CareerRecord[];
  careerDescription?: string;
  incomeVisibility: FieldVisibility;
  companyVisibility: FieldVisibility;

  // Step 3: Family Information
  fatherName?: string;
  fatherOccupation?: string;
  motherName?: string;
  motherOccupation?: string;
  familyType: string;
  familyStatus: string;
  familyValues: string;
  brothersCount: number;
  marriedBrothersCount: number;
  sistersCount: number;
  marriedSistersCount: number;
  familyResidence?: string;
  nativePlace?: string;
  aboutFamily?: string;
  familyVisibility: FieldVisibility;

  // Step 4: Address & Location
  country: string;
  state: string;
  district: string;
  city: string;
  areaLocality?: string;
  pinCode?: string;
  residenceType: string;

  // Step 5: Partner Preferences
  partnerGender: string;
  partnerAgeMin: number;
  partnerAgeMax: number;
  partnerAgePriority: PreferencePriority;
  partnerHeightMinCm: number;
  partnerHeightMaxCm: number;
  partnerHeightPriority: PreferencePriority;
  partnerReligions: string[];
  partnerReligionPriority: PreferencePriority;
  partnerMotherTongues: string[];
  partnerMotherTonguePriority: PreferencePriority;
  partnerCommunities?: string[];
  partnerCastes?: string[];
  partnerMaritalStatuses: string[];
  partnerMaritalPriority: PreferencePriority;
  partnerEducations: string[];
  partnerEducationPriority: PreferencePriority;
  partnerOccupations: string[];
  partnerEmploymentTypes: string[];
  partnerMinIncome: string;
  partnerIncomePriority: PreferencePriority;
  partnerLocations: {
    country?: string;
    state?: string;
    district?: string;
    city?: string;
  };
  partnerLocationPriority: PreferencePriority;
  partnerDiet: string[];
  partnerDietPriority: PreferencePriority;
  partnerSmoking: string;
  partnerDrinking: string;
  partnerManglik: string;
  partnerHasChildren: string;
  partnerWantsChildren: string;
  partnerWillingToRelocate: string;
  partnerOpenToInterCaste: string;
  partnerLanguages: string[];
  partnerSettleAbroad: string;
  partnerVerifiedOnly: boolean;
  partnerPhotoOnly: boolean;
  partnerExcludeSameGotra: boolean;
  partnerExpectations?: string;
  partnerDescription?: string;

  // Step 6: Photos
  photos: ProfilePhoto[];
  photosConsent: boolean;

  // Step 7: Review & Publish
  accuracyConfirmed: boolean;
  profileStatus:
  | 'not_started'
  | 'draft'
  | 'completed'
  | 'published_preview'
  | 'DRAFT'
  | 'PENDING_VERIFICATION'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'DELETED';
  completenessPercent: number;
  lastSavedAt?: string;
  currentStep: number;
}
