import { config } from '../../config/index.js';

export type PhotoScanStatus = 'pending_scan' | 'approved' | 'rejected' | 'quarantined';

export interface ScanResult {
  status: PhotoScanStatus;
  note: string;
}

export interface PhotoScannerInterface {
  scan(buffer: Buffer): Promise<ScanResult>;
}

/**
 * Development Stub: Never claims scanning happened when no real scanner is configured.
 * Routes all new uploads to "pending_scan" (pending manual review for Step 7 admin queue).
 */
export class ManualReviewScannerStub implements PhotoScannerInterface {
  async scan(_buffer: Buffer): Promise<ScanResult> {
    return {
      status: 'pending_scan',
      note: 'Pending manual review (no automated scanner configured)',
    };
  }
}

export const photoScanner: PhotoScannerInterface =
  config.PHOTO_SCANNER_PROVIDER === 'external'
    ? new ManualReviewScannerStub() // Replace with external moderation adapter when keys are added
    : new ManualReviewScannerStub();
