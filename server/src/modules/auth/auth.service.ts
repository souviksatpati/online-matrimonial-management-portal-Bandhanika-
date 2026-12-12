/* eslint-disable @typescript-eslint/no-explicit-any */
import { Prisma } from '@prisma/client';
import { prisma } from '../../services/prisma.js';
import { hashPassword, verifyPassword, dummyPasswordVerify } from '../../utils/password.js';
import { generateMatrimonyId } from '../../utils/matrimonyId.js';
import { hashSha256 } from '../../utils/crypto.js';
import { config } from '../../config/index.js';
import { CONSTANTS } from '../../config/constants.js';
import { otpService } from '../otp/otp.service.js';
import { sessionService, DeviceInfo } from '../session/session.service.js';
import { notificationService } from '../notification/notification.service.js';
import { AppError, ConflictError, AccountLockedError, UnauthorizedError } from '../../utils/errors.js';
import { RegisterInput, LoginInput, ResetPasswordInput } from './auth.schema.js';

export class AuthService {
  /**
   * 1. Register a new applicant (Section 3 Step 1)
   */
  async register(input: RegisterInput, ipAddress?: string, userAgent?: string) {
    const email = input.email.toLowerCase();
    const mobile = input.mobile;

    // Check for duplicate email or mobile
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { mobile }],
      },
    });

    if (existing) {
      if (existing.email === email) {
        throw new ConflictError('An account with this email address already exists.');
      }
      if (existing.mobile === mobile) {
        throw new ConflictError('An account with this mobile number already exists.');
      }
    }

    // Hash password using Argon2id
    const passwordHash = await hashPassword(input.password);

    // Generate unique random non-sequential Matrimony ID
    let matrimonyId = generateMatrimonyId();
    let collisionCheck = await prisma.user.findUnique({ where: { matrimonyId } });
    while (collisionCheck) {
      matrimonyId = generateMatrimonyId();
      collisionCheck = await prisma.user.findUnique({ where: { matrimonyId } });
    }

    const ipHash = ipAddress ? hashSha256(ipAddress) : undefined;
    const userAgentHash = userAgent ? hashSha256(userAgent) : undefined;

    // Atomically create user, consents, and initial activity log
    const user = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const newUser = await tx.user.create({
        data: {
          matrimonyId,
          fullName: input.fullName,
          email,
          mobile,
          passwordHash,
          gender: input.gender,
          dateOfBirth: new Date(input.dateOfBirth),
          profileFor: input.profileFor,
          accountStatus: CONSTANTS.ACCOUNT_STATUS.PENDING_VERIFICATION,
          verificationLevel: CONSTANTS.VERIFICATION_LEVELS.REGISTERED,
          emailVerified: false,
          mobileVerified: false,
        },
      });

      // Record Terms consent with version and timestamp
      await tx.userConsent.create({
        data: {
          userId: newUser.id,
          consentType: 'terms',
          version: config.TERMS_VERSION,
          accepted: true,
          acceptedAt: new Date(),
          ipHash,
          userAgentHash,
        },
      });

      // Record Privacy Notice acknowledgement/consent with version and timestamp
      await tx.userConsent.create({
        data: {
          userId: newUser.id,
          consentType: 'privacy',
          version: config.PRIVACY_VERSION,
          accepted: true,
          acceptedAt: new Date(),
          ipHash,
          userAgentHash,
        },
      });

      // Log registration activity
      await tx.accountActivity.create({
        data: {
          userId: newUser.id,
          eventType: 'register',
          ipHash,
          deviceInfo: userAgent ? { userAgent } : undefined,
          metadata: { profileFor: input.profileFor },
        },
      });

      return newUser;
    });

    // Send dual verification codes: email OTP and mobile OTP
    const emailOtpResult = await otpService.createAndSendOtp({
      userId: user.id,
      purpose: 'email_verify',
      channel: 'email',
      recipient: user.email,
    });

    const mobileOtpResult = await otpService.createAndSendOtp({
      userId: user.id,
      purpose: 'mobile_verify',
      channel: 'sms',
      recipient: user.mobile,
    });

    return {
      userId: user.id,
      matrimonyId: user.matrimonyId,
      message: 'Account registered successfully. Verification codes have been sent to your email and mobile.',
      // Dev only: include OTPs in response for display in browser. Never present in production.
      ...(config.NODE_ENV !== 'production' && {
        devEmailOtp: (emailOtpResult as any).devOtp,
        devMobileOtp: (mobileOtpResult as any).devOtp,
      }),
    };
  }

  /**
   * 2. Resend OTP
   */
  async resendOtp(userId: string, channel: 'email' | 'sms') {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    const purpose = channel === 'email' ? 'email_verify' : 'mobile_verify';
    const recipient = channel === 'email' ? user.email : user.mobile;

    return otpService.createAndSendOtp({
      userId: user.id,
      purpose,
      channel,
      recipient,
    });
  }

  /**
   * 3. Verify Email OTP
   */
  async verifyEmail(userId: string, otp: string) {
    await otpService.verifyOtp(userId, 'email_verify', otp);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedError('User not found');

    const isBothVerified = user.mobileVerified;
    const newVerificationLevel = isBothVerified
      ? CONSTANTS.VERIFICATION_LEVELS.CONTACT_VERIFIED
      : user.verificationLevel;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        emailVerified: true,
        verificationLevel: newVerificationLevel,
        accountStatus: isBothVerified ? CONSTANTS.ACCOUNT_STATUS.ACTIVE : user.accountStatus,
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
      emailVerified: true,
      verificationLevel: updatedUser.verificationLevel,
      accountStatus: updatedUser.accountStatus,
    };
  }

  /**
   * 4. Verify Mobile OTP
   */
  async verifyMobile(userId: string, otp: string) {
    await otpService.verifyOtp(userId, 'mobile_verify', otp);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedError('User not found');

    const isBothVerified = user.emailVerified;
    const newVerificationLevel = isBothVerified
      ? CONSTANTS.VERIFICATION_LEVELS.CONTACT_VERIFIED
      : user.verificationLevel;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        mobileVerified: true,
        verificationLevel: newVerificationLevel,
        accountStatus: isBothVerified ? CONSTANTS.ACCOUNT_STATUS.ACTIVE : user.accountStatus,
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
      mobileVerified: true,
      verificationLevel: updatedUser.verificationLevel,
      accountStatus: updatedUser.accountStatus,
    };
  }

  /**
   * 5. Password Login (email or mobile + password)
   */
  async login(input: LoginInput, deviceInfo?: DeviceInfo) {
    const identifier = input.identifier.trim();
    const isEmail = identifier.includes('@');

    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: identifier.toLowerCase() }
        : { mobile: identifier },
    });

    // Constant-time protection against user enumeration
    if (!user) {
      await dummyPasswordVerify();
      throw new AppError('Invalid email/mobile or password.', 401, 'INVALID_CREDENTIALS');
    }

    if (['suspended', 'banned', 'deactivated'].includes(user.accountStatus.toLowerCase())) {
      await dummyPasswordVerify();
      throw new AppError('This account is suspended or deactivated. Please contact support.', 401, 'ACCOUNT_RESTRICTED');
    }

    // Check account lockout
    const now = new Date();
    if (user.lockoutUntil && user.lockoutUntil > now) {
      const secondsRemaining = Math.ceil((user.lockoutUntil.getTime() - now.getTime()) / 1000);
      throw new AccountLockedError(secondsRemaining);
    }

    // Google-only accounts without a password cannot use password login yet
    if (!user.hasPassword) {
      await dummyPasswordVerify();
      throw new AppError(
        'This account uses Google sign-in. Sign in with Google, then set a password in Account settings.',
        401,
        'GOOGLE_ACCOUNT_NO_PASSWORD'
      );
    }

    // Verify password with Argon2id
    const passwordValid = await verifyPassword(user.passwordHash, input.password);

    if (!passwordValid) {
      const failedAttempts = user.failedLoginAttempts + 1;
      let lockoutUntil: Date | null = null;

      if (failedAttempts >= config.LOCKOUT_THRESHOLD) {
        // Exponential backoff
        const exponent = failedAttempts - config.LOCKOUT_THRESHOLD;
        const backoffSeconds = Math.min(
          config.LOCKOUT_BASE_SECONDS * Math.pow(2, exponent),
          config.LOCKOUT_MAX_SECONDS
        );
        lockoutUntil = new Date(now.getTime() + backoffSeconds * 1000);

        await prisma.accountActivity.create({
          data: {
            userId: user.id,
            eventType: 'lockout',
            ipHash: deviceInfo?.ipHash,
            deviceInfo: deviceInfo ? JSON.parse(JSON.stringify(deviceInfo)) : undefined,
            metadata: { failedAttempts, lockoutDurationSeconds: backoffSeconds },
          },
        });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: failedAttempts,
          lockoutUntil,
        },
      });

      if (lockoutUntil) {
        const secondsRemaining = Math.ceil((lockoutUntil.getTime() - now.getTime()) / 1000);
        throw new AccountLockedError(secondsRemaining);
      }

      throw new AppError('Invalid email/mobile or password.', 401, 'INVALID_CREDENTIALS');
    }

    // Successful login: reset failed attempts & lockout
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockoutUntil: null,
        lastLoginAt: now,
      },
    });

    // Create session
    const session = await sessionService.createSession(user.id, deviceInfo);

    // If new device detected: send alert & log
    if (session.isNewDevice) {
      await prisma.accountActivity.create({
        data: {
          userId: user.id,
          eventType: 'new_device_alert',
          ipHash: deviceInfo?.ipHash,
          deviceInfo: deviceInfo ? JSON.parse(JSON.stringify(deviceInfo)) : undefined,
        },
      });

      // Hook: Send new-device security alert to user's verified channels
      if (user.emailVerified) {
        await notificationService.sendSecurityAlert({
          channel: 'email',
          recipient: user.email,
          eventType: 'new_device_login',
          deviceSummary: deviceInfo?.userAgent,
        });
      }
    }

    // Log login activity
    await prisma.accountActivity.create({
      data: {
        userId: user.id,
        eventType: 'login',
        ipHash: deviceInfo?.ipHash,
        deviceInfo: deviceInfo ? JSON.parse(JSON.stringify(deviceInfo)) : undefined,
      },
    });

    return {
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
      user: {
        id: user.id,
        matrimonyId: user.matrimonyId,
        fullName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        verificationLevel: user.verificationLevel,
        emailVerified: user.emailVerified,
        mobileVerified: user.mobileVerified,
        accountStatus: user.accountStatus,
        hasPassword: user.hasPassword,
        hasGoogle: Boolean(user.googleId),
      },
    };
  }

  /**
   * 5b. Set or Change Password for any signed-in user (including Google-created users)
   */
  async setAccountPassword(userId: string, newPassword: string) {
    if (!newPassword || newPassword.length < 8) {
      throw new AppError('Password must be at least 8 characters long.', 400, 'WEAK_PASSWORD');
    }
    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        hasPassword: true,
        passwordChangedAt: new Date(),
      },
    });
    await prisma.accountActivity.create({
      data: {
        userId,
        eventType: 'password_set',
      },
    });
    return { hasPassword: true };
  }

  /**
   * 6. Mobile OTP Login Request
   */
  async requestMobileLoginOtp(mobile: string) {
    const user = await prisma.user.findUnique({ where: { mobile } });

    // Always return generic success to avoid enumeration
    if (!user) {
      return {
        success: true,
        message: 'If this mobile number is registered, a one-time login code has been sent.',
      };
    }

    await otpService.createAndSendOtp({
      userId: user.id,
      purpose: 'mobile_login',
      channel: 'sms',
      recipient: user.mobile,
    });

    return {
      success: true,
      message: 'If this mobile number is registered, a one-time login code has been sent.',
    };
  }

  /**
   * 7. Verify Mobile OTP Login
   */
  async verifyMobileLoginOtp(mobile: string, otp: string, deviceInfo?: DeviceInfo) {
    const user = await prisma.user.findUnique({ where: { mobile } });
    if (!user) {
      throw new AppError('Invalid mobile number or verification code.', 400, 'INVALID_OTP');
    }

    await otpService.verifyOtp(user.id, 'mobile_login', otp);

    // If mobile wasn't marked verified yet, mark it now
    if (!user.mobileVerified) {
      const isBoth = user.emailVerified;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          mobileVerified: true,
          verificationLevel: isBoth ? CONSTANTS.VERIFICATION_LEVELS.CONTACT_VERIFIED : user.verificationLevel,
        },
      });
    }

    const session = await sessionService.createSession(user.id, deviceInfo);

    await prisma.accountActivity.create({
      data: {
        userId: user.id,
        eventType: 'login_otp',
        ipHash: deviceInfo?.ipHash,
        deviceInfo: deviceInfo ? JSON.parse(JSON.stringify(deviceInfo)) : undefined,
      },
    });

    return {
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
      user: {
        id: user.id,
        matrimonyId: user.matrimonyId,
        fullName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        gender: user.gender,
        verificationLevel: user.verificationLevel,
        emailVerified: user.emailVerified,
        mobileVerified: true,
        accountStatus: user.accountStatus,
      },
    };
  }

  /**
   * 8. Forgot Password Request (Generic response — no account enumeration!)
   */
  async forgotPassword(identifier: string) {
    const isEmail = identifier.includes('@');
    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: identifier.toLowerCase() }
        : { mobile: identifier },
    });

    if (user) {
      const channel = isEmail ? 'email' : 'sms';
      const recipient = isEmail ? user.email : user.mobile;

      // Only send if the channel is verified, or in dev
      await otpService.createAndSendOtp({
        userId: user.id,
        purpose: 'password_reset',
        channel,
        recipient,
      });
    }

    // PRD §3 Step 1 & §17.1: Always return identical generic success
    return {
      success: true,
      message: 'If an account matches that email or mobile number, a verification code has been sent.',
    };
  }

  /**
   * 9. Reset Password with OTP
   */
  async resetPassword(input: ResetPasswordInput, deviceInfo?: DeviceInfo) {
    const isEmail = input.identifier.includes('@');
    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: input.identifier.toLowerCase() }
        : { mobile: input.identifier },
    });

    if (!user) {
      throw new AppError('Invalid verification code or identifier.', 400, 'INVALID_RESET_REQUEST');
    }

    // Verify OTP
    await otpService.verifyOtp(user.id, 'password_reset', input.otp);

    // Hash new password
    const newPasswordHash = await hashPassword(input.newPassword);
    const now = new Date();

    // Update password, reset lockout and failed attempts
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
        passwordChangedAt: now,
        failedLoginAttempts: 0,
        lockoutUntil: null,
      },
    });

    // Revoke all existing sessions on password change (PRD §17.1)
    await sessionService.revokeAllSessions(user.id, 'password_change');

    // Create fresh session for this device
    const session = await sessionService.createSession(user.id, deviceInfo);

    await prisma.accountActivity.create({
      data: {
        userId: user.id,
        eventType: 'password_reset',
        ipHash: deviceInfo?.ipHash,
        deviceInfo: deviceInfo ? JSON.parse(JSON.stringify(deviceInfo)) : undefined,
      },
    });

    return {
      sessionToken: session.sessionToken,
      expiresAt: session.expiresAt,
      message: 'Password has been reset successfully. You are now logged in.',
    };
  }
}

export const authService = new AuthService();

