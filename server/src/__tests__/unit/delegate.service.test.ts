import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock, getProfileMock, saveDraftMock, otpMock } = vi.hoisted(() => ({
  prismaMock: {
    user: { findUnique: vi.fn(), findFirst: vi.fn() },
    profileDelegate: { findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    delegateConsentEvent: { create: vi.fn() },
    userConsent: { create: vi.fn() },
    $transaction: vi.fn(),
  },
  getProfileMock: vi.fn(),
  saveDraftMock: vi.fn(),
  otpMock: { createAndSendOtp: vi.fn(), verifyOtp: vi.fn() },
}));

vi.mock('../../services/prisma.js', () => ({ prisma: prismaMock }));
vi.mock('../../modules/profile/profile.service.js', () => ({
  profileService: { getProfile: getProfileMock, saveDraft: saveDraftMock },
}));
vi.mock('../../modules/otp/otp.service.js', () => ({ otpService: otpMock }));
vi.mock('../../modules/interests/interest.service.js', () => ({ interestService: {} }));
vi.mock('../../modules/search/searchSync.service.js', () => ({ syncSearchProfile: vi.fn() }));

import { DelegateService } from '../../modules/delegates/delegate.service.js';

describe('DelegateService profile access', () => {
  const service = new DelegateService();

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(async (operation: (tx: typeof prismaMock) => unknown) =>
      operation(prismaMock)
    );
  });

  it('creates a pending invitation and sends consent OTP to the verified owner', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'owner-1',
      mobile: '+919876543210',
      mobileVerified: true,
    });
    prismaMock.user.findFirst.mockResolvedValue({ id: 'delegate-1', fullName: 'Family Member' });
    prismaMock.profileDelegate.findUnique.mockResolvedValue(null);
    prismaMock.profileDelegate.create.mockResolvedValue({
      id: 'grant-1',
      relationship: 'sibling',
      scopes: ['view_only'],
      status: 'PENDING_OWNER_CONSENT',
      expiresAt: new Date(Date.now() + 60_000),
    });
    otpMock.createAndSendOtp.mockResolvedValue({ success: true });

    const result = await service.invite('owner-1', {
      email: 'family@example.com',
      relationship: 'sibling',
      scopes: ['view_only'],
    });

    expect(result.status).toBe('PENDING_OWNER_CONSENT');
    expect(result.otpSent).toBe(true);
    expect(otpMock.createAndSendOtp).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'owner-1', recipient: '+919876543210' })
    );
    expect(prismaMock.profileDelegate.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ownerUserId: 'owner-1',
          delegateUserId: 'delegate-1',
          status: 'PENDING_OWNER_CONSENT',
        }),
      })
    );
  });

  it('activates a delegate only after owner OTP consent and records versioned consent', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'owner-1',
      mobile: '+919876543210',
      mobileVerified: true,
    });
    prismaMock.profileDelegate.findFirst.mockResolvedValue({
      id: 'grant-1',
      scopes: ['view_only', 'edit_profile'],
    });
    otpMock.verifyOtp.mockResolvedValue(undefined);
    prismaMock.profileDelegate.update.mockResolvedValue({
      id: 'grant-1',
      status: 'ACTIVE',
      consentedAt: new Date(),
    });

    const result = await service.consent('owner-1', 'grant-1', { otp: '123456' });

    expect(result.status).toBe('ACTIVE');
    expect(otpMock.verifyOtp).toHaveBeenCalledWith('owner-1', 'delegate_consent', '123456');
    expect(prismaMock.userConsent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'owner-1', consentType: 'delegate:grant-1', accepted: true }),
      })
    );
    expect(prismaMock.delegateConsentEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ eventType: 'OWNER_CONSENT_GIVEN', delegateId: 'grant-1' }),
      })
    );
  });

  it('does not expose a profile to a delegate with interest-response scope only', async () => {
    prismaMock.profileDelegate.findFirst.mockResolvedValue({
      id: 'grant-1',
      relationship: 'sibling',
      scopes: ['respond_to_interests'],
    });

    await expect(service.getActingProfile('delegate-1', 'owner-1')).rejects.toThrow(
      'permission to view this profile'
    );
    expect(getProfileMock).not.toHaveBeenCalled();
  });

  it('blocks profile access immediately when there is no active, unexpired grant', async () => {
    prismaMock.profileDelegate.findFirst.mockResolvedValue(null);

    await expect(service.getActingProfile('delegate-1', 'owner-1')).rejects.toThrow(
      'revoked or has expired'
    );
    expect(getProfileMock).not.toHaveBeenCalled();
  });

  it('does not allow a view-only delegate to edit profile data', async () => {
    prismaMock.profileDelegate.findFirst.mockResolvedValue({
      id: 'grant-1',
      relationship: 'parent',
      scopes: ['view_only'],
    });

    await expect(
      service.editActingProfile('delegate-1', 'owner-1', { aboutYourself: 'Updated bio.' })
    ).rejects.toThrow('permission');
    expect(saveDraftMock).not.toHaveBeenCalled();
  });

  it('revokes an active grant transactionally', async () => {
    prismaMock.profileDelegate.findFirst.mockResolvedValue({
      id: 'grant-1',
      scopes: ['view_only'],
    });
    prismaMock.profileDelegate.update.mockResolvedValue({ id: 'grant-1', status: 'REVOKED' });

    const result = await service.revoke('owner-1', 'grant-1');

    expect(result.status).toBe('REVOKED');
    expect(prismaMock.profileDelegate.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'grant-1' },
        data: expect.objectContaining({ status: 'REVOKED', revokedAt: expect.any(Date) }),
      })
    );
    expect(prismaMock.delegateConsentEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ eventType: 'REVOKED' }) })
    );
  });

  it('allows profile reads when the owner granted view-only scope', async () => {
    prismaMock.profileDelegate.findFirst.mockResolvedValue({
      id: 'grant-1',
      relationship: 'parent',
      scopes: ['view_only'],
    });
    getProfileMock.mockResolvedValue({
      fullName: 'Candidate',
      matrimonyId: 'BND123',
      profileStatus: 'DRAFT',
      completenessPercent: 40,
      aboutYourself: '',
      maritalStatus: 'never_married',
      heightCm: 168,
      religion: 'hindu',
      motherTongue: 'Bengali',
      city: 'Kolkata',
      state: 'West Bengal',
    });

    const profile = await service.getActingProfile('delegate-1', 'owner-1');

    expect(profile.scopes).toEqual(['view_only']);
    expect(profile.fullName).toBe('Candidate');
    expect(getProfileMock).toHaveBeenCalledWith('owner-1');
  });
});
