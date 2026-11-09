import argon2 from 'argon2';
import { config } from '../config/index.js';

/**
 * Hash a plain password using Argon2id
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: config.ARGON2_MEMORY_COST,
    timeCost: config.ARGON2_TIME_COST,
    parallelism: config.ARGON2_PARALLELISM,
  });
}

/**
 * Verify a plain password against an Argon2id hash
 */
export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

// Pre-computed dummy hash to prevent timing attacks when an email/mobile is not found
const DUMMY_HASH = '$argon2id$v=19$m=65536,t=3,p=4$dHVtbXlzYWx0MTIzNDU2Nw$4qQW+X6/9N1NfV4QZl6L4l9qJz5H1mP+T9yU0X1Z2A8';

/**
 * Perform a dummy Argon2 verification to keep response times uniform
 * and prevent user enumeration timing attacks
 */
export async function dummyPasswordVerify(): Promise<boolean> {
  try {
    await argon2.verify(DUMMY_HASH, 'dummy_wrong_password_attempt');
  } catch {
    // Ignore error
  }
  return false;
}

/**
 * Password strength policy validator:
 * Minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, 1 digit, and 1 special symbol.
 */
export function validatePasswordStrength(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must include at least one uppercase letter.' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must include at least one lowercase letter.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must include at least one numeric digit.' };
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return { valid: false, message: 'Password must include at least one special character.' };
  }
  return { valid: true };
}

