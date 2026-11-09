import crypto from 'crypto';

/**
 * Generates a random, non-sequential Matrimony ID.
 * Format: 3-character prefix + 7 random uppercase alphanumeric characters (excluding confusing chars like 0/O, 1/I)
 * Example: MTR8K3P9X2 (10 chars total, max 12 chars per DB field)
 */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function generateMatrimonyId(prefix: string = 'MTR'): string {
  const length = 7;
  const bytes = crypto.randomBytes(length);
  let result = prefix;

  for (let i = 0; i < length; i++) {
    const byte = bytes[i] ?? 0;
    result += ALPHABET[byte % ALPHABET.length];
  }

  return result;
}

/**
 * Validates a Matrimony ID format
 */
export function isValidMatrimonyId(id: string): boolean {
  return /^[A-Z]{3}[2-9A-HJ-NP-Z]{7}$/.test(id);
}

