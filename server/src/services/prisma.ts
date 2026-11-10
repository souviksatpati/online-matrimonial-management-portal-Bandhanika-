/* eslint-disable @typescript-eslint/no-explicit-any */
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';
import { devDb } from './devDb.js';

// ─── Dev-mode fallback database (always available) ─────────────────────────
const fallbackDb = devDb.getPrismaInterface();

// ─── Probe PostgreSQL synchronously-ish with a quick TCP check ─────────────
// We start with fallback and switch to real Prisma only after a successful connect.
let useRealDb = false;

const realPrisma = new PrismaClient({
  log: [{ emit: 'event', level: 'error' }],
});

// Kick off connection probe — does NOT block startup
realPrisma
  .$connect()
  .then(() => {
    useRealDb = true;
    logger.info({ msg: 'Connected to PostgreSQL. Using real database.' });
  })
  .catch((err: any) => {
    useRealDb = false;
    console.log(
      '\n[NOTICE] PostgreSQL not available at localhost:5432.\n' +
        'Using file-backed dev database (server/prisma/dev-db.json).\n' +
        'Registration, OTP, login and all auth features are fully operational!\n'
    );
    logger.warn({
      msg: 'PostgreSQL unavailable — dev-db.json fallback active',
      error: err.message,
    });
  });

// ─── Helper to decide which db to call ─────────────────────────────────────
function isConnectionError(err: any): boolean {
  if (!err) return false;
  const msg = (err.message ?? '').toLowerCase();
  return (
    err.code === 'P1001' ||
    err.code === 'P1002' ||
    msg.includes("can't reach database server") ||
    msg.includes('connection refused') ||
    msg.includes('econnrefused') ||
    msg.includes('prismacinitializationerror')
  );
}

async function callFallback(model: string, method: string, args: any[]): Promise<any> {
  const fb = (fallbackDb as any)[model];
  if (!fb || !fb[method]) throw new Error(`dev-db: ${model}.${method} not implemented`);
  return fb[method](...args);
}

async function callModel(model: string, method: string, args: any[]): Promise<any> {
  if (!useRealDb) {
    return callFallback(model, method, args);
  }
  try {
    const realModel = (realPrisma as any)[model];
    return await realModel[method](...args);
  } catch (err: any) {
    if (isConnectionError(err)) {
      useRealDb = false;
      logger.warn({ msg: 'Lost PostgreSQL connection — switching to dev-db fallback' });
      return callFallback(model, method, args);
    }
    throw err;
  }
}

// ─── Prisma-shaped object exposed to the app ───────────────────────────────
const MODEL_NAMES = [
  'user',
  'accountSession',
  'otpVerification',
  'userConsent',
  'accountActivity',
  'userVerification',
] as const;

function makeModelProxy(model: string) {
  return new Proxy(
    {},
    {
      get(_t, method: string) {
        return (...args: any[]) => callModel(model, method, args);
      },
    }
  );
}

const modelProxies: Record<string, any> = {};
for (const name of MODEL_NAMES) {
  modelProxies[name] = makeModelProxy(name);
}

export const prisma: any = {
  ...modelProxies,

  $transaction: async (fn: any) => {
    if (!useRealDb) {
      return fallbackDb.$transaction(fn);
    }
    try {
      return await realPrisma.$transaction(fn);
    } catch (err: any) {
      if (isConnectionError(err)) {
        useRealDb = false;
        logger.warn({ msg: 'Lost PostgreSQL in transaction — switching to dev-db fallback' });
        return fallbackDb.$transaction(fn);
      }
      throw err;
    }
  },

  $connect: async () => {
    if (!useRealDb) return fallbackDb.$connect();
    return realPrisma.$connect();
  },

  $disconnect: async () => {
    if (useRealDb) return realPrisma.$disconnect();
  },
};
