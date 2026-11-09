import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

declare global {
  // eslint-disable-next-line no-var
  var __prismaClient: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  global.__prismaClient ||
  new PrismaClient({
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

if (process.env.NODE_ENV !== 'production') {
  global.__prismaClient = prisma;
}

// Log errors and slow queries safely without leaking PII or params
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(prisma as any).$on?.('error', (e: { message: string }) => {
  logger.error({ msg: 'Database error occurred', error: e.message });
});
