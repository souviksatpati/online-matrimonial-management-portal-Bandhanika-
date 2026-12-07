import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { processUploadedImage } from '../../modules/photos/imageProcessor.js';
import { signPhotoUrl, verifyPhotoSignature, getHourlyRoundedExpiry } from '../../modules/photos/signedUrl.js';

describe('Photo Processing & Hourly Signed URLs (Part D)', () => {
  it('generates 3 WebP sizes (large <=1280, card <=480, thumb <=160) + 20px blurDataUrl and strips EXIF', async () => {
    const raw = await sharp({
      create: {
        width: 1600,
        height: 1600,
        channels: 3,
        background: { r: 200, g: 30, b: 61 },
      },
    })
      .jpeg()
      .toBuffer();

    const processed = await processUploadedImage(raw);
    const largeMeta = await sharp(processed.mainBuffer).metadata();
    const cardMeta = await sharp(processed.cardBuffer).metadata();
    const thumbMeta = await sharp(processed.thumbnailBuffer).metadata();

    expect(largeMeta.format).toBe('webp');
    expect(largeMeta.width).toBe(1280);
    expect(largeMeta.exif).toBeUndefined();

    expect(cardMeta.format).toBe('webp');
    expect(cardMeta.width).toBe(480);

    expect(thumbMeta.format).toBe('webp');
    expect(thumbMeta.width).toBe(160);

    expect(processed.blurDataUrl.startsWith('data:image/webp;base64,')).toBe(true);
  });

  it('produces identical signed URLs within the same hour and verifies signatures', () => {
    const exp1 = getHourlyRoundedExpiry(new Date('2026-12-07T10:05:00Z').getTime());
    const exp2 = getHourlyRoundedExpiry(new Date('2026-12-07T10:55:00Z').getTime());
    expect(exp1).toBe(exp2);

    const urlCard = signPhotoUrl('photo-123', 'viewer-456', 'card');
    expect(urlCard).toContain('thumb=card');
    const parsed = new URL(`http://localhost${urlCard}`);
    expect(
      verifyPhotoSignature(
        'photo-123',
        'viewer-456',
        parsed.searchParams.get('exp') || '',
        parsed.searchParams.get('thumb') || '',
        parsed.searchParams.get('sig') || ''
      )
    ).toBe(true);
    expect(
      verifyPhotoSignature(
        'photo-123',
        'other-viewer',
        parsed.searchParams.get('exp') || '',
        parsed.searchParams.get('thumb') || '',
        parsed.searchParams.get('sig') || ''
      )
    ).toBe(false);
  });
});
