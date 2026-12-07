import crypto from 'crypto';
import { config } from '../../config/index.js';

export type PhotoSizeVariant = 'thumb' | 'card' | 'large';

export function getHourlyRoundedExpiry(nowMs = Date.now()): number {
  const nowSec = Math.floor(nowMs / 1000);
  // Round up to the next hour boundary so URLs remain identical within the hour for browser caching
  return Math.ceil((nowSec + 1) / 3600) * 3600;
}

export function signPhotoUrl(
  photoId: string,
  viewerId: string,
  sizeOrThumb: boolean | PhotoSizeVariant = false,
  ttlSeconds?: number
): string {
  const size: PhotoSizeVariant =
    typeof sizeOrThumb === 'string' ? sizeOrThumb : sizeOrThumb ? 'thumb' : 'large';
  const exp =
    ttlSeconds !== undefined
      ? Math.floor(Date.now() / 1000) + ttlSeconds
      : getHourlyRoundedExpiry();
  const thumbFlag = size === 'thumb' ? '1' : size === 'card' ? 'card' : '0';
  const payload = `${photoId}:${viewerId}:${exp}:${thumbFlag}`;
  const sig = crypto.createHmac('sha256', config.PHOTO_SIGNING_SECRET).update(payload).digest('hex');
  return `/api/photos/view/${photoId}?exp=${exp}&thumb=${thumbFlag}&sig=${sig}`;
}

export function verifyPhotoSignature(
  photoId: string,
  viewerId: string,
  expStr: string,
  thumbStr: string,
  sig: string
): boolean {
  const exp = parseInt(expStr, 10);
  if (Number.isNaN(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const thumbFlag = thumbStr === '1' ? '1' : thumbStr === 'card' ? 'card' : '0';
  const payload = `${photoId}:${viewerId}:${exp}:${thumbFlag}`;
  const expectedSig = crypto.createHmac('sha256', config.PHOTO_SIGNING_SECRET).update(payload).digest('hex');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
