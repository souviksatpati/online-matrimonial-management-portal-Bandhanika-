import crypto from 'crypto';
import { config } from '../../config/index.js';

export type PhotoSize = 'thumb' | 'card' | 'large';

export interface SignedPhotoParams {
  photoId: string;
  viewerId: string;
  exp: number;
  size: PhotoSize;
}

/**
 * Rounds expiry up to the next hour boundary so the same signed URL repeats
 * within the hour and browsers can cache private images cleanly.
 */
export function getNextHourExpiry(nowMs = Date.now()): number {
  const hourSeconds = 3600;
  const nowSec = Math.floor(nowMs / 1000);
  return Math.ceil((nowSec + 1) / hourSeconds) * hourSeconds;
}

export function signPhotoUrl(
  photoId: string,
  viewerId: string,
  thumbOrSize: boolean | PhotoSize = false,
  ttlSeconds?: number
): string {
  const size: PhotoSize =
    typeof thumbOrSize === 'string' ? thumbOrSize : thumbOrSize ? 'thumb' : 'large';
  const exp =
    ttlSeconds !== undefined
      ? Math.floor(Date.now() / 1000) + ttlSeconds
      : getNextHourExpiry();

  const thumbFlag = size === 'thumb' ? '1' : '0';
  const payload = `${photoId}:${viewerId}:${exp}:${size}`;
  const sig = crypto.createHmac('sha256', config.PHOTO_SIGNING_SECRET).update(payload).digest('hex');
  return `/api/photos/view/${photoId}?exp=${exp}&size=${size}&thumb=${thumbFlag}&sig=${sig}`;
}

export function verifyPhotoSignature(
  photoId: string,
  viewerId: string,
  expStr: string,
  thumbStr: string,
  sig: string,
  sizeStr?: string
): boolean {
  const exp = parseInt(expStr, 10);
  if (Number.isNaN(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const size: PhotoSize =
    sizeStr === 'thumb' || sizeStr === 'card' || sizeStr === 'large'
      ? sizeStr
      : thumbStr === '1'
        ? 'thumb'
        : 'large';

  const payload = `${photoId}:${viewerId}:${exp}:${size}`;
  const expectedSig = crypto.createHmac('sha256', config.PHOTO_SIGNING_SECRET).update(payload).digest('hex');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
    return true;
  }

  // Backward compatibility for legacy thumb=1|0 signatures
  const legacyPayload = `${photoId}:${viewerId}:${exp}:${thumbStr === '1' ? '1' : '0'}`;
  const legacySig = crypto.createHmac('sha256', config.PHOTO_SIGNING_SECRET).update(legacyPayload).digest('hex');
  const legacyBuf = Buffer.from(legacySig, 'utf8');
  if (sigBuf.length === legacyBuf.length && crypto.timingSafeEqual(sigBuf, legacyBuf)) {
    return true;
  }

  return false;
}
