import { prisma } from '../../services/prisma.js';
import { generateOtp } from '../../utils/crypto.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { config } from '../../config/index.js';
import { notificationService } from '../notification/notification.service.js';
import { AppError } from '../../utils/errors.js';

export interface GenerateOtpParams {
  userId: string;
  purpose:
    | 'email_verify'
    | 'mobile_verify'
    | 'password_reset'
    | 'mobile_login'
    | 'delegate_consent'
    | 'profile_owner_consent'
    | 'mobile_change';
  channel: 'email' | 'sms';
  recipient: string;
}

export interface OtpSendResult {
  success: boolean;
  nextResendInSeconds: number;
  devOtp?: string;
}

export class OtpService {
  /**
   * Generate, hash and dispatch a new OTP.
   * Invalidates any active OTP for the same (userId, purpose).
   */
  async createAndSendOtp(params: GenerateOtpParams): Promise<OtpSendResult> {
    const { userId, purpose, channel, recipient } = params;

    // 1. Check existing active OTP for cooldown and max resend enforcement
    const existingOtp = await prisma.otpVerification.findFirst({
      where: {
        userId,
        purpose,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingOtp) {
      const now = new Date();
      // Check cooldown
      if (existingOtp.nextResendAt && existingOtp.nextResendAt > now) {
        const secondsRemaining = Math.ceil((existingOtp.nextResendAt.getTime() - now.getTime()) / 1000);
        throw new AppError(
          `Please wait ${secondsRemaining} seconds before requesting another code.`,
          429,
          'OTP_COOLDOWN_ACTIVE',
          { retryAfterSeconds: secondsRemaining }
        );
      }

      // Check max resends
      if (existingOtp.resendCount >= config.OTP_MAX_RESENDS) {
        throw new AppError(
          'Maximum resend limit reached for this session. Please try again later.',
          429,
          'OTP_MAX_RESENDS_EXCEEDED'
        );
      }
    }

    // 2. Generate 6-digit OTP and hash it with Argon2id
    const plainOtp = generateOtp(6);
    const otpHash = await hashPassword(plainOtp);

    const now = new Date();
    const expiresAt = new Date(
      now.getTime() +
        (purpose === 'password_reset'
          ? config.PASSWORD_RESET_OTP_EXPIRY_MINUTES
          : config.OTP_EXPIRY_MINUTES) *
          60 *
          1000
    );
    const nextResendAt = new Date(now.getTime() + config.OTP_RESEND_COOLDOWN_SECONDS * 1000);
    const resendCount = existingOtp ? existingOtp.resendCount + 1 : 0;

    // Invalidate previous OTPs for this purpose
    await prisma.otpVerification.updateMany({
      where: {
        userId,
        purpose,
        usedAt: null,
      },
      data: {
        usedAt: now, // mark as invalidated
      },
    });

    // 3. Store hashed OTP record in DB
    await prisma.otpVerification.create({
      data: {
        userId,
        purpose,
        channel,
        otpHash,
        attemptCount: 0,
        maxAttempts: config.OTP_MAX_ATTEMPTS,
        resendCount,
        nextResendAt,
        expiresAt,
      },
    });

    // 4. Dispatch via provider (never logs the OTP value in structured logs)
    await notificationService.sendOtp({
      channel,
      recipient,
      otp: plainOtp,
      purpose,
    });

    return {
      success: true,
      nextResendInSeconds: config.OTP_RESEND_COOLDOWN_SECONDS,
      // In development only: return the plain OTP so the UI can display it.
      // This field is NEVER present in production.
      ...(config.NODE_ENV === 'development' && { devOtp: plainOtp }),
    };
  }

  /**
   * Verify an OTP provided by the user.
   */
  async verifyOtp(
    userId: string,
    purpose:
      | 'email_verify'
      | 'mobile_verify'
      | 'password_reset'
      | 'mobile_login'
      | 'delegate_consent'
      | 'profile_owner_consent'
      | 'mobile_change',
    plainOtp: string
  ): Promise<boolean> {
    const otpRecord = await prisma.otpVerification.findFirst({
      where: {
        userId,
        purpose,
        usedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      throw new AppError('No verification code found. Please request a new one.', 400, 'OTP_NOT_FOUND');
    }

    // Check expiry
    const now = new Date();
    if (otpRecord.expiresAt < now) {
      throw new AppError('Verification code has expired. Please request a new one.', 400, 'OTP_EXPIRED');
    }

    // Check max attempts
    if (otpRecord.attemptCount >= otpRecord.maxAttempts) {
      throw new AppError(
        'Too many incorrect attempts. This code is now invalidated. Please request a new one.',
        429,
        'OTP_ATTEMPTS_EXCEEDED'
      );
    }

    // Increment attempt count
    await prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { attemptCount: { increment: 1 } },
    });

    // Verify Argon2id hash
    const isValid = await verifyPassword(otpRecord.otpHash, plainOtp);

    if (!isValid) {
      const remainingAttempts = Math.max(0, otpRecord.maxAttempts - (otpRecord.attemptCount + 1));
      throw new AppError(
        `Incorrect verification code. ${remainingAttempts} attempt(s) remaining.`,
        400,
        'OTP_INVALID',
        { remainingAttempts }
      );
    }

    // Mark as used
    await prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { usedAt: new Date() },
    });

    return true;
  }
}

export const otpService = new OtpService();

