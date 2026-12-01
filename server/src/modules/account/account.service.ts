import crypto from 'crypto';
import argon2 from 'argon2';
import { prisma } from '../../services/prisma.js';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../../utils/errors.js';
import { generateTotpSecret, verifyTotp } from '../../utils/totp.js';
import { channelService } from '../channels/channel.service.js';

export class AccountService {
  /**
   * Change user password with Argon2id and session revocation
   */
  async changePassword(userId: string, currentPass: string, newPass: string) {
    if (!currentPass || !newPass) {
      throw new BadRequestError('Current and new passwords are required');
    }
    if (newPass.length < 8) {
      throw new BadRequestError('New password must be at least 8 characters long');
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    const isValid = await argon2.verify(user.passwordHash, currentPass);
    if (!isValid) {
      throw new BadRequestError('Current password does not match');
    }

    const newHash = await argon2.hash(newPass);

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          passwordHash: newHash,
          passwordChangedAt: new Date(),
        },
      });

      // Revoke all existing sessions
      await tx.accountSession.updateMany({
        where: { userId, revokedAt: null },
        data: {
          revokedAt: new Date(),
          revokeReason: 'password_change',
        },
      });
    });

    // Dispatch security alert
    await channelService.dispatch({
      userId,
      eventType: 'security_alert',
      data: { message: 'Your password was changed successfully. All other active sessions have been signed out.' },
      isCriticalSecurity: true,
    });

    return { success: true, message: 'Password changed successfully. Please log in again.' };
  }

  /**
   * TOTP 2FA Setup
   */
  async setupTotp(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    const secret = generateTotpSecret();
    const otpauthUrl = `otpauth://totp/Bandhanika:${encodeURIComponent(user.email)}?secret=${secret}&issuer=Bandhanika`;

    return { secret, otpauthUrl };
  }

  /**
   * Enable TOTP 2FA after verifying code
   */
  async enableTotp(userId: string, secret: string, code: string) {
    const valid = verifyTotp(code, secret);
    if (!valid) {
      throw new BadRequestError('Invalid TOTP verification code');
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        totpSecret: secret,
        totpEnabled: true,
      },
    });

    await channelService.dispatch({
      userId,
      eventType: 'security_alert',
      data: { message: 'Two-factor authentication (TOTP) has been enabled on your account.' },
      isCriticalSecurity: true,
    });

    return { success: true, message: 'Two-factor authentication enabled successfully' };
  }

  /**
   * Disable TOTP 2FA
   */
  async disableTotp(userId: string, currentPass: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    const isValid = await argon2.verify(user.passwordHash, currentPass);
    if (!isValid) {
      throw new BadRequestError('Incorrect password');
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        totpSecret: null,
        totpEnabled: false,
      },
    });

    return { success: true, message: 'Two-factor authentication disabled' };
  }

  /**
   * Request safe account recovery with a mandatory 72-hour cooling-off period (§12.9)
   */
  async requestAccountRecovery(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    // Anti-enumeration: return success regardless
    if (!user) {
      return {
        success: true,
        message: 'If the account exists, an account recovery alert and 72-hour cooling-off notice has been sent.',
      };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const coolingOffExpiresAt = new Date(Date.now() + 72 * 3600 * 1000); // 72 hours

    const maskedMobile = user.mobile.replace(/(\+\d{2}\d{2})\d{4}(\d{4})/, '$1****$2');

    const recoveryReq = await prisma.accountRecoveryRequest.create({
      data: {
        userId: user.id,
        recoveryType: 'email_recovery',
        oldValueMasked: maskedMobile,
        newValue: user.email,
        tokenHash,
        status: 'COOLING_OFF',
        coolingOffExpiresAt,
      },
    });

    // Send notifications to both channels
    await channelService.dispatch({
      userId: user.id,
      eventType: 'account_recovery_initiated',
      data: { coolingOffUntil: coolingOffExpiresAt.toISOString() },
      isCriticalSecurity: true,
    });

    const isDevOrTest = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

    return {
      success: true,
      recoveryId: recoveryReq.id,
      coolingOffExpiresAt,
      devToken: isDevOrTest ? token : undefined,
      message: 'Account recovery initiated with a 72-hour security cooling-off period to prevent account takeovers.',
    };
  }

  /**
   * Complete account recovery after 72-hour cooling-off
   */
  async completeAccountRecovery(recoveryId: string, token: string, newPassword: string) {
    if (!recoveryId || !token || !newPassword) {
      throw new BadRequestError('Recovery ID, token, and new password are required');
    }

    const recovery = await prisma.accountRecoveryRequest.findUnique({
      where: { id: recoveryId },
    });

    if (!recovery || recovery.status !== 'COOLING_OFF') {
      throw new BadRequestError('Invalid or expired recovery request');
    }

    // Verify token
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    if (tokenHash !== recovery.tokenHash) {
      throw new UnauthorizedError('Invalid recovery token');
    }

    // Enforce 72-hour cooling off period
    if (new Date() < recovery.coolingOffExpiresAt) {
      const remainingHours = Math.ceil(
        (recovery.coolingOffExpiresAt.getTime() - Date.now()) / (3600 * 1000)
      );
      throw new BadRequestError(
        `Security cooling-off period is active. You may complete recovery in ${remainingHours} hours.`
      );
    }

    const newHash = await argon2.hash(newPassword);

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.user.update({
        where: { id: recovery.userId },
        data: {
          passwordHash: newHash,
          passwordChangedAt: new Date(),
        },
      });

      await tx.accountRecoveryRequest.update({
        where: { id: recoveryId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });

      await tx.accountSession.updateMany({
        where: { userId: recovery.userId },
        data: {
          revokedAt: new Date(),
          revokeReason: 'recovery_complete',
        },
      });
    });

    return { success: true, message: 'Account recovery complete. You may now sign in with your new password.' };
  }

  /**
   * Pause profile
   */
  async pauseProfile(userId: string) {
    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'PAUSED' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'PAUSED' },
      });
      await tx.privacySetting.updateMany({
        where: { userId },
        data: { pauseInterests: true },
      });
    });

    return { success: true, message: 'Profile paused. You will not appear in search or receive new interests.' };
  }

  /**
   * Reactivate profile
   */
  async reactivateProfile(userId: string) {
    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'ACTIVE' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'ACTIVE' },
      });
      await tx.privacySetting.updateMany({
        where: { userId },
        data: { pauseInterests: false },
      });
    });

    return { success: true, message: 'Profile reactivated successfully' };
  }

  /**
   * Deactivate account
   */
  async deactivateAccount(userId: string, reason?: string) {
    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: 'deactivated' },
      });
      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'PAUSED' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'HIDDEN' },
      });
      await tx.accountSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'deactivated' },
      });
      await tx.accountActivity.create({
        data: {
          userId,
          eventType: 'account_deactivated',
          ipAddress: 'internal',
          userAgent: reason || 'User requested deactivation',
        },
      });
    });

    return { success: true, message: 'Account deactivated. You can sign in anytime to reactivate.' };
  }

  /**
   * Request account deletion with DPDP 30-day grace period
   */
  async requestAccountDeletion(userId: string, passOrOtp: string, reason?: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    const isValid = await argon2.verify(user.passwordHash, passOrOtp);
    if (!isValid) {
      throw new BadRequestError('Incorrect password');
    }

    const gracePeriodExpiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000); // 30 days

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.dataDeletionRequest.create({
        data: {
          userId,
          status: 'PENDING',
          reason,
          gracePeriodExpiresAt,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: 'pending_deletion' },
      });

      // Hide profile immediately from all discovery
      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'DELETED' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'DELETED' },
      });

      // Terminate all sessions
      await tx.accountSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokeReason: 'pending_deletion' },
      });
    });

    return {
      success: true,
      gracePeriodExpiresAt,
      message: 'Account deletion requested. Your profile has been hidden. If you change your mind, sign in within 30 days to cancel deletion.',
    };
  }

  /**
   * Cancel pending account deletion
   */
  async cancelAccountDeletion(userId: string) {
    const deletion = await prisma.dataDeletionRequest.findFirst({
      where: { userId, status: 'PENDING' },
    });

    if (!deletion) {
      throw new BadRequestError('No pending deletion request found');
    }

    await prisma.$transaction(async (tx: typeof prisma) => {
      await tx.dataDeletionRequest.update({
        where: { id: deletion.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { accountStatus: 'active' },
      });

      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'ACTIVE' },
      });

      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'ACTIVE' },
      });
    });

    return { success: true, message: 'Account deletion cancelled. Your profile is restored to active status.' };
  }

  /**
   * "I found my match" flow (§12.11)
   */
  async markFoundMatch(
    userId: string,
    outcome: 'engaged' | 'married',
    successStoryConsent = false,
    storyText?: string
  ) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    await prisma.$transaction(async (tx: typeof prisma) => {
      // 1. Update user matched status
      await tx.user.update({
        where: { id: userId },
        data: {
          matchedAt: new Date(),
          matchedOutcome: outcome,
          successStoryConsent,
          successStoryConsentAt: successStoryConsent ? new Date() : null,
        },
      });

      // 2. Hide profile from search and discovery
      await tx.profile.updateMany({
        where: { userId },
        data: { status: 'PAUSED' },
      });
      await tx.searchProfile.updateMany({
        where: { userId },
        data: { status: 'HIDDEN' },
      });

      // 3. Neutrally close pending interest requests
      await tx.interestRequest.updateMany({
        where: {
          OR: [{ senderId: userId }, { recipientId: userId }],
          status: 'PENDING',
        },
        data: {
          status: 'WITHDRAWN',
          quietDecline: true,
        },
      });

      // 4. If success story consent was granted, record CMS draft
      if (successStoryConsent && storyText) {
        const slug = `story-${user.matrimonyId.toLowerCase()}-${Date.now()}`;
        const admin = await tx.adminUser.findFirst();
        if (admin) {
          await tx.cmsContent.create({
            data: {
              slug,
              contentType: 'success_story',
              title: `Match Story: ${user.fullName}`,
              body: storyText,
              metadata: {
                userId,
                outcome,
                consentConfirmed: true,
                consentedAt: new Date().toISOString(),
              },
              isPublished: false, // Requires admin review per D11
              authorAdminId: admin.id,
            },
          });
        }
      }
    });

    return {
      success: true,
      message: `Congratulations on finding your match! Your profile is now hidden, and pending requests were closed.`,
    };
  }

  /**
   * Export all personal data for DPDP Act compliance (Section 18)
   */
  async exportPersonalData(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        personalDetail: true,
        educationDetails: true,
        careerDetails: true,
        familyDetail: true,
        address: true,
        partnerPreference: {
          include: { values: true },
        },
        photos: {
          select: {
            id: true,
            isMain: true,
            visibility: true,
            status: true,
            createdAt: true,
          },
        },
        privacySetting: true,
        notificationPref: true,
        consents: true,
        activities: {
          take: 50,
          orderBy: { createdAt: 'desc' },
        },
        verifications: true,
      },
    });

    if (!user) throw new NotFoundError('User not found');

    // Strip sensitive internal hash credentials
    const safeUser = { ...user };
    delete (safeUser as { passwordHash?: string }).passwordHash;
    delete (safeUser as { totpSecret?: string | null }).totpSecret;

    return {
      exportedAt: new Date().toISOString(),
      disclaimer: 'This data archive contains your personal data processed by Bandhanika under the Digital Personal Data Protection Act, 2023.',
      userData: safeUser,
    };
  }

  /**
   * Withdraw specific legal consent
   */
  async withdrawConsent(userId: string, consentType: string) {
    const existing = await prisma.userConsent.findFirst({
      where: { userId, consentType, isRevoked: false },
    });

    if (!existing) {
      throw new NotFoundError('Consent record not found or already withdrawn');
    }

    const updated = await prisma.userConsent.update({
      where: { id: existing.id },
      data: {
        isRevoked: true,
        revokedAt: new Date(),
      },
    });

    return { success: true, message: `Consent for ${consentType} has been withdrawn`, data: updated };
  }
}

export const accountService = new AccountService();
