import crypto from 'crypto';
import { config } from '../../config/index.js';

export interface SignedPhotoParams {
  photoId: string;
  viewerId: string;
  exp: number;
  thumb: boolean;
}

export function signPhotoUrl(photoId: string, viewerId: string, thumb = false, ttlSeconds?: number): string {
  const ttl = ttlSeconds ?? config.PHOTO_URL_TTL_SECONDS;
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const payload = `${photoId}:${viewerId}:${exp}:${thumb ? '1' : '0'}`;
  const sig = crypto.createHmac('sha256', config.PHOTO_SIGNING_SECRET).update(payload).digest('hex');
  return `/api/photos/view/${photoId}?exp=${exp}&thumb=${thumb ? '1' : '0'}&sig=${sig}`;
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

  const thumbFlag = thumbStr === '1' ? '1' : '0';
  const payload = `${photoId}:${viewerId}:${exp}:${thumbFlag}`;
  const expectedSig = crypto.createHmac('sha256', config.PHOTO_SIGNING_SECRET).update(payload).digest('hex');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
