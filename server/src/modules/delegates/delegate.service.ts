import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../services/prisma.js';
import { config } from '../../config/index.js';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { otpService } from '../otp/otp.service.js';
import { profileService } from '../profile/profile.service.js';
import { interestService } from '../interests/interest.service.js';
import { syncSearchProfile } from '../search/searchSync.service.js';
import { PartialProfileDraftSchema } from '../profile/profile.validation.js';

export const DELEGATE_SCOPES = ['view_only', 'edit_profile', 'respond_to_interests'] as const;
export type DelegateScope = (typeof DELEGATE_SCOPES)[number];

const InviteSchema = z.object({
  email: z.string().trim().email().optional(),
  mobile: z.string().trim().regex(/^\+?[1-9]\d{7,14}$/).optional(),
  relationship: z.string().trim().min(2).max(40),
  scopes: z.array(z.enum(DELEGATE_SCOPES)).min(1).max(3),
}).refine((value) => value.email || value.mobile, {
  message: 'Enter the delegate account email or mobile number.',
}).refine((value) => Boolean(value.email) !== Boolean(value.mobile), {
  message: 'Enter either the delegate account email or mobile number, not both.',
});

const ScopesSchema = z.object({
  scopes: z.array(z.enum(DELEGATE_SCOPES)).min(1).max(3),
});

const ConsentSchema = z.object({ otp: z.string().regex(/^\d{6}$/) });
const ProfileConsentSchema = z.object({ otp: z.string().regex(/^\d{6}$/) });
const LabelSchema = z.object({ enabled: z.boolean() });
const RespondSchema = z.object({ decision: z.enum(['accept', 'decline']) });
const ProfileEditSchema = PartialProfileDraftSchema.innerType().pick({
  aboutYourself: true,
  maritalStatus: true,
  heightCm: true,
  religion: true,
  motherTongue: true,
  city: true,
  state: true,
}).refine((value) => Object.keys(value).length > 0, 'Provide at least one profile field to update.');

function readScopes(value: Prisma.JsonValue): DelegateScope[] {
  if (!Array.isArray(value)) return [];
  return value.filter((scope): scope is DelegateScope =>
    typeof scope === 'string' && (DELEGATE_SCOPES as readonly string[]).includes(scope)
  );
}

function writeEvent(
  tx: Prisma.TransactionClient,
  values: {
    ownerUserId: string;
    delegateId?: string;
    actorUserId: string;
    eventType: string;
    scopes?: DelegateScope[];
  }
) {
  return tx.delegateConsentEvent.create({
    data: {
      ownerUserId: values.ownerUserId,
      delegateId: values.delegateId,
      actorUserId: values.actorUserId,
      eventType: values.eventType,
      scopes: values.scopes as Prisma.InputJsonValue | undefined,
    },
  });
}

export class DelegateService {
  private async requireVerifiedOwner(ownerUserId: string) {
    const owner = await prisma.user.findUnique({
      where: { id: ownerUserId },
      select: { id: true, mobile: true, mobileVerified: true },
    });
    if (!owner) throw new NotFoundError('Applicant account not found.');
    if (!owner.mobileVerified) {
      throw new ForbiddenError('Verify your mobile number before managing family access.');
    }
    return owner;
  }

  async invite(ownerUserId: string, rawBody: unknown) {
    const input = InviteSchema.parse(rawBody);
    const owner = await this.requireVerifiedOwner(ownerUserId);
    const delegateUser = await prisma.user.findFirst({
      where: {
        OR: [
          ...(input.email ? [{ email: input.email.toLowerCase() }] : []),
          ...(input.mobile ? [{ mobile: input.mobile }] : []),
        ],
      },
      select: { id: true, fullName: true },
    });
    if (!delegateUser) {
      throw new AppError('The family member must have a verified Bandhanika account before you can invite them.', 404);
    }
    if (delegateUser.id === ownerUserId) {
      throw new AppError('You cannot invite your own account as a family delegate.', 400);
    }
    const existing = await prisma.profileDelegate.findUnique({
      where: { ownerUserId_delegateUserId: { ownerUserId, delegateUserId: delegateUser.id } },
      select: { id: true, status: true },
    });
    if (existing?.status === 'ACTIVE' || existing?.status === 'PENDING_OWNER_CONSENT') {
      throw new ConflictError('This family member already has an active or pending invitation.');
    }

    const expiresAt = new Date(
      Date.now() + config.DELEGATE_INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
    );
    const grant = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = existing
        ? await tx.profileDelegate.update({
            where: { id: existing.id },
            data: {
              relationship: input.relationship,
              scopes: input.scopes as Prisma.InputJsonValue,
              status: 'PENDING_OWNER_CONSENT',
              expiresAt,
              consentedAt: null,
              revokedAt: null,
            },
          })
        : await tx.profileDelegate.create({
            data: {
              ownerUserId,
              delegateUserId: delegateUser.id,
              relationship: input.relationship,
              scopes: input.scopes as Prisma.InputJsonValue,
              status: 'PENDING_OWNER_CONSENT',
              expiresAt,
            },
          });
      await writeEvent(tx, {
        ownerUserId,
        delegateId: created.id,
        actorUserId: ownerUserId,
        eventType: 'INVITED',
        scopes: input.scopes,
      });
      return created;
    });
    const otp = await otpService.createAndSendOtp({
      userId: ownerUserId,
      purpose: 'delegate_consent',
      channel: 'sms',
      recipient: owner.mobile,
    });
    return {
      id: grant.id,
      relationship: grant.relationship,
      scopes: readScopes(grant.scopes),
      status: grant.status,
      expiresAt: grant.expiresAt,
      invitedAccountName: delegateUser.fullName,
      otpSent: otp.success,
      ...(config.NODE_ENV === 'development' && otp.devOtp ? { devOtp: otp.devOtp } : {}),
    };
  }

  async resendConsentCode(ownerUserId: string, delegateId: string) {
    const owner = await this.requireVerifiedOwner(ownerUserId);
    const grant = await prisma.profileDelegate.findFirst({
      where: { id: delegateId, ownerUserId, status: 'PENDING_OWNER_CONSENT', expiresAt: { gt: new Date() } },
      select: { id: true },
    });
    if (!grant) throw new NotFoundError('Pending family invitation not found.');
    const otp = await otpService.createAndSendOtp({
      userId: ownerUserId,
      purpose: 'delegate_consent',
      channel: 'sms',
      recipient: owner.mobile,
    });
    return {
      otpSent: otp.success,
      ...(config.NODE_ENV === 'development' && otp.devOtp ? { devOtp: otp.devOtp } : {}),
    };
  }

  async consent(ownerUserId: string, delegateId: string, rawBody: unknown) {
    const { otp } = ConsentSchema.parse(rawBody);
    await this.requireVerifiedOwner(ownerUserId);
    const grant = await prisma.profileDelegate.findFirst({
      where: { id: delegateId, ownerUserId, status: 'PENDING_OWNER_CONSENT', expiresAt: { gt: new Date() } },
      select: { id: true, scopes: true },
    });
    if (!grant) throw new NotFoundError('Pending family invitation not found.');
    await otpService.verifyOtp(ownerUserId, 'delegate_consent', otp);
    const scopes = readScopes(grant.scopes);
    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const active = await tx.profileDelegate.update({
        where: { id: grant.id },
        data: { status: 'ACTIVE', consentedAt: new Date() },
      });
      await tx.userConsent.create({
        data: {
          userId: ownerUserId,
          consentType: `delegate:${delegateId}`,
          version: config.PRIVACY_VERSION,
          accepted: true,
          acceptedAt: new Date(),
        },
      });
      await writeEvent(tx, {
        ownerUserId,
        delegateId: grant.id,
        actorUserId: ownerUserId,
        eventType: 'OWNER_CONSENT_GIVEN',
        scopes,
      });
      return active;
    });
    return { id: updated.id, status: updated.status, consentedAt: updated.consentedAt };
  }

  async list(ownerUserId: string) {
    const rows = await prisma.profileDelegate.findMany({
      where: { ownerUserId },
      include: { delegate: { select: { id: true, fullName: true, email: true, mobile: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row: {
      id: string;
      relationship: string;
      scopes: Prisma.JsonValue;
      status: string;
      expiresAt: Date;
      consentedAt: Date | null;
      revokedAt: Date | null;
      delegate: { id: string; fullName: string; email: string; mobile: string };
    }) => ({
      id: row.id,
      delegateUserId: row.delegate.id,
      delegateName: row.delegate.fullName,
      delegateEmail: row.delegate.email,
      delegateMobile: row.delegate.mobile,
      relationship: row.relationship,
      scopes: readScopes(row.scopes),
      status: row.status,
      expiresAt: row.expiresAt,
      consentedAt: row.consentedAt,
      revokedAt: row.revokedAt,
    }));
  }

  async getOwnerSettings(ownerUserId: string) {
    const profile = await prisma.profile.findUnique({
      where: { userId: ownerUserId },
      select: { familyAssistedLabel: true, ownerConsentStatus: true },
    });
    return {
      familyAssistedLabel: profile?.familyAssistedLabel ?? false,
      ownerConsentStatus: profile?.ownerConsentStatus ?? 'not_required',
    };
  }

  async updateScopes(ownerUserId: string, delegateId: string, rawBody: unknown) {
    const { scopes } = ScopesSchema.parse(rawBody);
    const existing = await prisma.profileDelegate.findFirst({
      where: { id: delegateId, ownerUserId, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError('Active family delegate not found.');
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.profileDelegate.update({
        where: { id: existing.id },
        data: { scopes: scopes as Prisma.InputJsonValue },
      });
      await writeEvent(tx, {
        ownerUserId,
        delegateId,
        actorUserId: ownerUserId,
        eventType: 'SCOPES_UPDATED',
        scopes,
      });
      return { id: updated.id, scopes: readScopes(updated.scopes) };
    });
  }

  async revoke(ownerUserId: string, delegateId: string) {
    const existing = await prisma.profileDelegate.findFirst({
      where: {
        id: delegateId,
        ownerUserId,
        status: { in: ['ACTIVE', 'PENDING_OWNER_CONSENT'] },
      },
      select: { id: true, scopes: true },
    });
    if (!existing) throw new NotFoundError('Family delegate not found.');
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.profileDelegate.update({
        where: { id: delegateId },
        data: { status: 'REVOKED', revokedAt: new Date() },
      });
      await writeEvent(tx, {
        ownerUserId,
        delegateId,
        actorUserId: ownerUserId,
        eventType: 'REVOKED',
        scopes: readScopes(existing.scopes),
      });
    });
    return { id: delegateId, status: 'REVOKED' as const };
  }

  async getActingGrants(delegateUserId: string) {
    const grants = await prisma.profileDelegate.findMany({
      where: { delegateUserId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
      select: {
        id: true,
        ownerUserId: true,
        relationship: true,
        scopes: true,
        owner: { select: { fullName: true, matrimonyId: true } },
      },
      orderBy: { consentedAt: 'desc' },
    });
    return grants.map((grant: {
      id: string;
      ownerUserId: string;
      relationship: string;
      scopes: Prisma.JsonValue;
      owner: { fullName: string; matrimonyId: string };
    }) => ({
      id: grant.id,
      ownerUserId: grant.ownerUserId,
      ownerName: grant.owner.fullName,
      matrimonyId: grant.owner.matrimonyId,
      relationship: grant.relationship,
      scopes: readScopes(grant.scopes),
    }));
  }

  private async requireGrant(delegateUserId: string, ownerUserId: string, scope?: DelegateScope) {
    const grant = await prisma.profileDelegate.findFirst({
      where: {
        delegateUserId,
        ownerUserId,
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
      },
      select: { id: true, relationship: true, scopes: true },
    });
    if (!grant) throw new ForbiddenError('This family access has been revoked or has expired.');
    const scopes = readScopes(grant.scopes);
    if (scope && !scopes.includes(scope)) {
      throw new ForbiddenError('The owner has not granted this family access permission.');
    }
    if (!scope && scopes.length === 0) {
      throw new ForbiddenError('The owner has not granted family access.');
    }
    return { ...grant, scopes };
  }

  async getActingProfile(delegateUserId: string, ownerUserId: string) {
    const grant = await this.requireGrant(delegateUserId, ownerUserId);
    if (!grant.scopes.includes('view_only') && !grant.scopes.includes('edit_profile')) {
      throw new ForbiddenError('The owner has not granted permission to view this profile.');
    }
    const profile = await profileService.getProfile(ownerUserId);
    return {
      ownerUserId,
      fullName: profile.fullName,
      matrimonyId: profile.matrimonyId,
      profileStatus: profile.profileStatus,
      completenessPercent: profile.completenessPercent,
      aboutYourself: profile.aboutYourself,
      maritalStatus: profile.maritalStatus,
      heightCm: profile.heightCm,
      religion: profile.religion,
      motherTongue: profile.motherTongue,
      city: profile.city,
      state: profile.state,
      scopes: grant.scopes,
      relationship: grant.relationship,
    };
  }

  async editActingProfile(delegateUserId: string, ownerUserId: string, rawBody: unknown) {
    await this.requireGrant(delegateUserId, ownerUserId, 'edit_profile');
    const input = ProfileEditSchema.parse(rawBody);
    const saved = await profileService.saveDraft(ownerUserId, input);
    return { success: true, data: saved };
  }

  async getActingInterests(delegateUserId: string, ownerUserId: string) {
    await this.requireGrant(delegateUserId, ownerUserId, 'respond_to_interests');
    const requests = await prisma.interestRequest.findMany({
      where: { recipientId: ownerUserId, status: 'PENDING' },
      select: {
        id: true,
        note: true,
        createdAt: true,
        sender: { select: { matrimonyId: true, fullName: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    return requests;
  }

  async respondToInterest(
    delegateUserId: string,
    ownerUserId: string,
    interestId: string,
    rawBody: unknown
  ) {
    const { decision } = RespondSchema.parse(rawBody);
    const grant = await this.requireGrant(delegateUserId, ownerUserId, 'respond_to_interests');
    const actorLabel = `Responded by family delegate (${grant.relationship})`;
    if (decision === 'accept') {
      return interestService.acceptInterest(ownerUserId, interestId, {
        actorUserId: delegateUserId,
        actorLabel,
      });
    }
    return interestService.declineInterest(
      ownerUserId,
      interestId,
      {},
      { actorUserId: delegateUserId, actorLabel }
    );
  }

  async setFamilyAssistedLabel(ownerUserId: string, rawBody: unknown) {
    const { enabled } = LabelSchema.parse(rawBody);
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      await tx.profile.upsert({
        where: { userId: ownerUserId },
        create: { userId: ownerUserId, familyAssistedLabel: enabled },
        update: { familyAssistedLabel: enabled },
      });
      await writeEvent(tx, {
        ownerUserId,
        actorUserId: ownerUserId,
        eventType: enabled ? 'FAMILY_LABEL_ENABLED' : 'FAMILY_LABEL_DISABLED',
      });
    });
    await syncSearchProfile(ownerUserId);
    return { enabled };
  }

  async startProfileConsent(ownerUserId: string) {
    const owner = await this.requireVerifiedOwner(ownerUserId);
    const profile = await prisma.profile.findUnique({
      where: { userId: ownerUserId },
      select: { ownerConsentStatus: true },
    });
    if (!profile || profile.ownerConsentStatus !== 'pending_owner_consent') {
      throw new AppError('This profile does not need owner consent.', 400);
    }
    const otp = await otpService.createAndSendOtp({
      userId: ownerUserId,
      purpose: 'profile_owner_consent',
      channel: 'sms',
      recipient: owner.mobile,
    });
    return {
      otpSent: otp.success,
      ...(config.NODE_ENV === 'development' && otp.devOtp ? { devOtp: otp.devOtp } : {}),
    };
  }

  async confirmProfileConsent(ownerUserId: string, rawBody: unknown) {
    const { otp } = ProfileConsentSchema.parse(rawBody);
    await this.requireVerifiedOwner(ownerUserId);
    await otpService.verifyOtp(ownerUserId, 'profile_owner_consent', otp);
    const profile = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.profile.update({
        where: { userId: ownerUserId },
        data: { ownerConsentStatus: 'consented' },
        select: { ownerConsentStatus: true },
      });
      await tx.userConsent.create({
        data: {
          userId: ownerUserId,
          consentType: 'family_profile_owner',
          version: config.PRIVACY_VERSION,
          accepted: true,
          acceptedAt: new Date(),
        },
      });
      await writeEvent(tx, {
        ownerUserId,
        actorUserId: ownerUserId,
        eventType: 'PROFILE_OWNER_CONSENT_GIVEN',
      });
      return updated;
    });
    return { ownerConsentStatus: profile.ownerConsentStatus };
  }
}

export const delegateService = new DelegateService();
