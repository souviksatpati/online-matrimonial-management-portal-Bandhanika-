/* eslint-disable @typescript-eslint/no-explicit-any */
import { PrismaClient } from '@prisma/client';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

let connected = false;

export const prisma: any = new PrismaClient({
  log: [{ emit: 'event', level: 'error' }],
});

export function isDatabaseConnected(): boolean {
  return connected;
}

/**
 * Verifies that DATABASE_URL is present and PostgreSQL responds.
 * Refuses to start (in non-test environments) with a plain-English error if unreachable.
 */
export async function ensureDatabaseReady(): Promise<void> {
  if (!config.DATABASE_URL || !config.DATABASE_URL.trim()) {
    const msg =
      'DATABASE_URL is missing. Set DATABASE_URL in server/.env (or your hosting dashboard) to a valid PostgreSQL connection string.';
    logger.fatal({ msg });
    throw new Error(msg);
  }

  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    connected = true;
    logger.info({ msg: 'Connected to PostgreSQL. Using real database.' });
  } catch (err: any) {
    connected = false;
    const msg =
      'Cannot connect to PostgreSQL using DATABASE_URL. Check that PostgreSQL is running and DATABASE_URL is correct.';
    logger.fatal({ msg, error: err?.message });
    throw new Error(msg);
  }
}

export async function pingDatabase(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    connected = true;
    return true;
  } catch {
    connected = false;
    return false;
  }
}
