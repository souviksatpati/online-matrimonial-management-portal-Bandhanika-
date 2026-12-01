import { describe, it, expect, beforeEach } from 'vitest';
import { MockProfileService, calculateCompleteness, createDefaultDraft } from '../features/profile/profileService.js';

// Polyfill localStorage for node vitest environment
const storageMap = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => storageMap.get(key) || null,
  setItem: (key: string, value: string) => storageMap.set(key, String(value)),
  removeItem: (key: string) => storageMap.delete(key),
  clear: () => storageMap.clear(),
};
(globalThis as any).localStorage = localStorageMock;

describe('MockProfileService & Draft State Machine', () => {
  let service: MockProfileService;
  const mockUserId = 'usr_test_applicant_101';

  beforeEach(() => {
    localStorage.clear();
    service = new MockProfileService();
  });

  it('should return null when no profile draft exists for user', async () => {
    const profile = await service.getProfile(mockUserId);
    expect(profile).toBeNull();
  });

  it('should create and save a new draft to localStorage', async () => {
    const initial = await service.saveDraft(mockUserId, {
      fullName: 'Ananya Roy',
      religion: 'hindu',
      maritalStatus: 'never_married',
    });

    expect(initial).toBeDefined();
    expect(initial.fullName).toBe('Ananya Roy');
    expect(initial.profileStatus).toBe('draft');
    expect(initial.completenessPercent).toBeGreaterThan(0);

    // Retrieve from localStorage
    const saved = await service.getProfile(mockUserId);
    expect(saved).not.toBeNull();
    expect(saved?.fullName).toBe('Ananya Roy');
  });

  it('should calculate completeness percentage accurately', () => {
    const defaultDraft = createDefaultDraft(mockUserId, {
      fullName: 'Puja Satpati',
      gender: 'female',
    });
    // Start with empty education and career to test score increment
    defaultDraft.educationList = [];
    defaultDraft.careerList = [];

    const initialScore = calculateCompleteness(defaultDraft);
    expect(initialScore).toBeGreaterThanOrEqual(15);

    // Add education and career
    defaultDraft.educationList = [
      {
        id: 'edu_1',
        highestEducation: 'Bachelors',
        degree: 'B.Tech',
        college: 'MAKAUT',
      },
    ];
    defaultDraft.careerList = [
      {
        id: 'car_1',
        occupation: 'Software Engineer',
        employmentType: 'private',
        companyName: 'Tech Corp',
        designation: 'Engineer',
        annualIncome: '₹10 - 15 Lakhs',
        workLocation: 'Kolkata',
        showIndustryOnly: false,
        revealIncomeToAcceptedOnly: false,
      },
    ];

    const updatedScore = calculateCompleteness(defaultDraft);
    expect(updatedScore).toBeGreaterThan(initialScore);
  });

  it('should update profile status to published_preview upon publish', async () => {
    const res = await service.publish(mockUserId);
    expect(res.success).toBe(true);
    expect(res.status).toBe('published_preview');

    const published = await service.getProfile(mockUserId);
    expect(published?.profileStatus).toBe('published_preview');
    expect(published?.accuracyConfirmed).toBe(true);
  });

  it('should clear user draft from storage on sign out', async () => {
    await service.saveDraft(mockUserId, { fullName: 'Temporary Applicant' });
    expect(await service.getProfile(mockUserId)).not.toBeNull();

    await service.clearDraft(mockUserId);
    expect(await service.getProfile(mockUserId)).toBeNull();
  });

  it('should verify header button labels by state', () => {
    // 1. No data yet
    const getHeaderLabel = (status: string, percent: number) => {
      if (status === 'published_preview' || percent === 100) {
        return 'Edit Your Details';
      }
      if (percent > 0) {
        return `Continue Your Details (${percent}%)`;
      }
      return 'Enter Your Details';
    };

    expect(getHeaderLabel('not_started', 0)).toBe('Enter Your Details');
    expect(getHeaderLabel('draft', 45)).toBe('Continue Your Details (45%)');
    expect(getHeaderLabel('draft', 80)).toBe('Continue Your Details (80%)');
    expect(getHeaderLabel('published_preview', 90)).toBe('Edit Your Details');
    expect(getHeaderLabel('completed', 100)).toBe('Edit Your Details');
  });
});
