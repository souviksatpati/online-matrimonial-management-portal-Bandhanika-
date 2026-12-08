import sharp from 'sharp';
import { AppError } from '../../utils/errors.js';

export interface ProcessedImage {
  mainBuffer: Buffer;
  cardBuffer: Buffer;
  thumbnailBuffer: Buffer;
  blurDataUrl: string;
  width: number;
  height: number;
  phash: string;
}

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp']);
const MIN_DIMENSION = 400;
const MAX_DIMENSION = 8000;
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validates image bytes with sharp (not file extension), strips EXIF/GPS,
 * re-encodes to WebP + thumbnail, and computes a 64-bit dHash perceptual hash.
 */
export async function processUploadedImage(
  rawBuffer: Buffer,
  maxBytes = MAX_BYTES
): Promise<ProcessedImage> {
  if (!rawBuffer || rawBuffer.length === 0) {
    throw new AppError('Uploaded file is empty.', 400);
  }
  if (rawBuffer.length > maxBytes) {
    throw new AppError(`Image file size must be ${Math.floor(maxBytes / (1024 * 1024))} MB or less.`, 400);
  }

  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(rawBuffer).metadata();
  } catch {
    throw new AppError('Invalid image file. Only genuine JPEG, PNG, or WebP images are accepted.', 400);
  }

  if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
    throw new AppError('Unsupported image format. Please upload JPEG, PNG, or WebP only.', 400);
  }

  const width = metadata.width || 0;
  const height = metadata.height || 0;

  if (width < MIN_DIMENSION || height < MIN_DIMENSION) {
    throw new AppError(`Photo must be at least ${MIN_DIMENSION}x${MIN_DIMENSION} pixels.`, 400);
  }
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    throw new AppError(`Photo dimensions exceed maximum ${MAX_DIMENSION}x${MAX_DIMENSION} pixels.`, 400);
  }

  // Reject extreme ID-card / banner aspect ratios where detectable
  const aspect = width / height;
  if (aspect > 2.6 || aspect < 0.35) {
    throw new AppError(
      'Image aspect ratio looks like a banner or ID card. Please upload a standard portrait or square photo.',
      400
    );
  }

  // Strip EXIF/GPS by rotating per orientation without calling .withMetadata()
  // Large (~1280px WebP)
  const mainBuffer = await sharp(rawBuffer)
    .rotate()
    .resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();

  const mainMeta = await sharp(mainBuffer).metadata();

  // Card (~480px WebP)
  const cardBuffer = await sharp(mainBuffer)
    .resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  // Thumbnail (~160px WebP)
  const thumbnailBuffer = await sharp(mainBuffer)
    .resize({ width: 160, height: 160, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 76 })
    .toBuffer();

  // Tiny blur placeholder (~20px WebP stored in DB)
  const blurBuffer = await sharp(mainBuffer)
    .resize({ width: 20, height: 20, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 50 })
    .toBuffer();
  const blurDataUrl = `data:image/webp;base64,${blurBuffer.toString('base64')}`;

  // Compute 64-bit difference hash (dHash) using 9x8 grayscale grid
  const { data: grayPixels } = await sharp(mainBuffer)
    .grayscale()
    .resize(9, 8, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bits = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const left = grayPixels[row * 9 + col] ?? 0;
      const right = grayPixels[row * 9 + col + 1] ?? 0;
      bits += left > right ? '1' : '0';
    }
  }

  // Convert 64 binary bits to 16-char hex string
  let phash = '';
  for (let i = 0; i < 64; i += 4) {
    phash += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }

  return {
    mainBuffer,
    cardBuffer,
    thumbnailBuffer,
    blurDataUrl,
    width: mainMeta.width || width,
    height: mainMeta.height || height,
    phash,
  };
}

/**
 * Computes Hamming distance between two 16-char hex perceptual hashes.
 */
export function hammingDistance(hexA: string, hexB: string): number {
  if (hexA.length !== hexB.length) return 64;
  let dist = 0;
  for (let i = 0; i < hexA.length; i++) {
    const xor = parseInt(hexA[i] || '0', 16) ^ parseInt(hexB[i] || '0', 16);
    dist += xor.toString(2).split('1').length - 1;
  }
  return dist;
}

/**
 * Applies server-side Gaussian blur for blur-until-connected photos.
 */
export async function blurImageBuffer(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer).blur(24).webp({ quality: 75 }).toBuffer();
}
