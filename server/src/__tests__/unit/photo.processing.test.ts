import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { processUploadedImage } from '../../modules/photos/imageProcessor.js';
import { signPhotoUrl, verifyPhotoSignature, getNextHourExpiry } from '../../modules/photos/signedUrl.js';
import { LocalPrivateStorage } from '../../modules/photos/localPrivateStorage.js';

describe('Photo Processing, Hourly Signed URLs & Storage (Part D)', () => {
  it('resizes generated PNG into 3 WebP sizes (large<=1280, card<=480, thumb<=160) and blurDataUrl', async () => {
    const rawPng = await sharp({
      create: {
        width: 1500,
        height: 1500,
        channels: 3,
        background: { r: 190, g: 30, b: 60 },
      },
    })
      .png()
      .toBuffer();

    const processed = await processUploadedImage(rawPng);

    const largeMeta = await sharp(processed.mainBuffer).metadata();
    const cardMeta = await sharp(processed.cardBuffer).metadata();
    const thumbMeta = await sharp(processed.thumbnailBuffer).metadata();

    expect(largeMeta.format).toBe('webp');
    expect(largeMeta.width).toBeLessThanOrEqual(1280);
    expect(cardMeta.format).toBe('webp');
    expect(cardMeta.width).toBeLessThanOrEqual(480);
    expect(thumbMeta.format).toBe('webp');
    expect(thumbMeta.width).toBeLessThanOrEqual(160);
    expect(processed.blurDataUrl.startsWith('data:image/webp;base64,')).toBe(true);
  });

  it('produces identical signed URLs within the same hour and verifies them', () => {
    const url1 = signPhotoUrl('photo-123', 'viewer-456', 'card');
    const url2 = signPhotoUrl('photo-123', 'viewer-456', 'card');
    expect(url1).toBe(url2);

    const parsed = new URL(`http://localhost${url1}`);
    const exp = parsed.searchParams.get('exp') || '';
    const thumb = parsed.searchParams.get('thumb') || '0';
    const size = parsed.searchParams.get('size') || 'card';
    const sig = parsed.searchParams.get('sig') || '';

    expect(Number(exp)).toBe(getNextHourExpiry());
    expect(verifyPhotoSignature('photo-123', 'viewer-456', exp, thumb, sig, size)).toBe(true);
    // Unauthorised viewer cannot reuse another viewer's signature
    expect(verifyPhotoSignature('photo-123', 'other-viewer', exp, thumb, sig, size)).toBe(false);
  });

  it('stores and deletes files cleanly in LocalPrivateStorage', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bandhanika-photo-test-'));
    try {
      const storage = new LocalPrivateStorage(tmpDir);
      const payload = Buffer.from('webp-bytes');
      await storage.putObject('u1/test_large.webp', payload, 'image/webp');
      const readBack = await storage.getObject('u1/test_large.webp');
      expect(readBack.equals(payload)).toBe(true);

      await storage.deleteObject('u1/test_large.webp');
      await expect(storage.getObject('u1/test_large.webp')).rejects.toThrow();
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
