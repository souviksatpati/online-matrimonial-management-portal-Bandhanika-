import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock, storageMock, syncSearchProfileMock, processUploadedImageMock } = vi.hoisted(() => ({
  prismaMock: {
    user: { findUnique: vi.fn(), update: vi.fn() },
    userVerification: { findMany: vi.fn() },
    verificationRequest: { findFirst: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(), create: vi.fn() },
    userConsent: { create: vi.fn() },
    $transaction: vi.fn(),
  },
  storageMock: { deleteObject: vi.fn(), putObject: vi.fn() },
  syncSearchProfileMock: vi.fn(),
  processUploadedImageMock: vi.fn(),
}));

vi.mock('../../services/prisma.js', () => ({ prisma: prismaMock }));
vi.mock('../../modules/photos/localPrivateStorage.js', () => ({ storageService: storageMock }));
vi.mock('../../modules/search/searchSync.service.js', () => ({ syncSearchProfile: syncSearchProfileMock }));
vi.mock('../../modules/photos/imageProcessor.js', () => ({
  processUploadedImage: processUploadedImageMock,
}));
vi.mock('../../modules/admin/admin.audit.service.js', () => ({
  adminAuditService: { log: vi.fn() },
}));

import { VerificationService } from '../../modules/verification/verification.service.js';

describe('VerificationService', () => {
  const service = new VerificationService();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requires explicit consent before accepting a selfie for verification', async () => {
    await expect(service.submitPhoto('owner-1', Buffer.from('image'), {})).rejects.toThrow();

    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(processUploadedImageMock).not.toHaveBeenCalled();
    expect(storageMock.putObject).not.toHaveBeenCalled();
  });

  it('records versioned selfie consent with the verification request', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'owner-1',
      emailVerified: true,
      mobileVerified: true,
    });
    prismaMock.verificationRequest.findFirst.mockResolvedValue(null);
    processUploadedImageMock.mockResolvedValue({ mainBuffer: Buffer.from('processed-image') });
    storageMock.putObject.mockResolvedValue(undefined);
    prismaMock.$transaction.mockImplementation(async (operation: (tx: typeof prismaMock) => unknown) =>
      operation(prismaMock)
    );
    prismaMock.verificationRequest.create.mockResolvedValue({
      id: 'request-photo',
      level: 2,
      status: 'PENDING',
      createdAt: new Date(),
    });

    await service.submitPhoto('owner-1', Buffer.from('image'), { consent: true });

    expect(prismaMock.userConsent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'owner-1', consentType: 'photo_verification', accepted: true }),
      })
    );
  });

  it('awards only the contact badge when both email and mobile are verified', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      verificationLevel: 0,
      emailVerified: true,
      mobileVerified: true,
      profile: { ownerConsentStatus: 'not_required' },
    });
    prismaMock.userVerification.findMany.mockResolvedValue([]);
    prismaMock.verificationRequest.findMany.mockResolvedValue([]);

    const result = await service.getStatus('owner-1');

    expect(result.level).toBe(1);
    expect(result.badges).toEqual(['Contact verified']);
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: 'owner-1' },
      data: { verificationLevel: 1 },
    });
  });

  it('rejects ID numbers instead of accepting them into the verification flow', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'owner-1',
      emailVerified: true,
      mobileVerified: true,
    });
    prismaMock.verificationRequest.findFirst.mockResolvedValue(null);

    await expect(service.submitId('owner-1', {
      documentType: 'aadhaar',
      consent: true,
      aadhaarNumber: 'must-not-be-persisted',
    })).rejects.toThrow();

    expect(prismaMock.userConsent.create).not.toHaveBeenCalled();
    expect(prismaMock.verificationRequest.create).not.toHaveBeenCalled();
  });

  it('stores only document type, consent, match result, and verification metadata', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'owner-1',
      emailVerified: true,
      mobileVerified: true,
    });
    prismaMock.verificationRequest.findFirst.mockResolvedValue(null);
    prismaMock.$transaction.mockImplementation(async (operation: (tx: typeof prismaMock) => unknown) =>
      operation(prismaMock)
    );
    prismaMock.verificationRequest.create.mockImplementation(async ({ data }) => ({
      id: 'request-1',
      level: 3,
      status: 'PENDING',
      documentType: data.documentType,
      createdAt: new Date(),
    }));

    const result = await service.submitId('owner-1', { documentType: 'aadhaar', consent: true });

    expect(result.documentType).toBe('aadhaar');
    expect(prismaMock.userConsent.create).toHaveBeenCalled();
    const createCall = prismaMock.verificationRequest.create.mock.calls[0][0];
    expect(createCall.data).not.toHaveProperty('aadhaarNumber');
    expect(createCall.data).not.toHaveProperty('documentNumber');
    expect(createCall.data).not.toHaveProperty('documentImage');
    expect(createCall.data).toMatchObject({ level: 3, documentType: 'aadhaar' });
  });

  it('deletes expired private selfies and clears their database storage keys', async () => {
    prismaMock.verificationRequest.findMany.mockResolvedValue([
      { id: 'request-1', storageKey: 'verification/owner-1/request-1.webp', status: 'PENDING' },
    ]);
    storageMock.deleteObject.mockResolvedValue(undefined);
    prismaMock.verificationRequest.updateMany.mockResolvedValue({ count: 1 });

    const purged = await service.purgeExpiredSelfies();

    expect(purged).toBe(1);
    expect(storageMock.deleteObject).toHaveBeenCalledWith('verification/owner-1/request-1.webp');
    expect(prismaMock.verificationRequest.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'request-1',
          storageKey: 'verification/owner-1/request-1.webp',
          status: 'PENDING',
        },
        data: expect.objectContaining({ storageKey: null, status: 'EXPIRED' }),
      })
    );
  });
});
