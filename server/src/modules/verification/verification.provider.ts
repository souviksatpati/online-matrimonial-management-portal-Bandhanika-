import { AppError } from '../../utils/errors.js';
import { config } from '../../config/index.js';

export interface VerificationProvider {
  submitPhoto(requestId: string): Promise<{ reference: string }>;
  submitId(requestId: string): Promise<{ reference: string }>;
}

export class ManualReviewVerificationProvider implements VerificationProvider {
  async submitPhoto(requestId: string) {
    return { reference: `manual-review:${requestId}` };
  }

  async submitId(requestId: string) {
    return { reference: `manual-review:${requestId}` };
  }
}

export class LicensedVendorVerificationProvider implements VerificationProvider {
  async submitPhoto(_requestId: string): Promise<{ reference: string }> {
    throw new AppError('The licensed photo verification adapter is not configured.', 503);
  }

  async submitId(_requestId: string): Promise<{ reference: string }> {
    throw new AppError('The licensed ID verification adapter is not configured.', 503);
  }
}

export const verificationProvider: VerificationProvider =
  config.VERIFICATION_PROVIDER === 'manual_review'
    ? new ManualReviewVerificationProvider()
    : new LicensedVendorVerificationProvider();
