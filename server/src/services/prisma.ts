/* eslint-disable @typescript-eslint/no-explicit-any */
import '../config/index.js';
import { logger } from '../utils/logger.js';
import { devDb } from './devDb.js';

// ─── Dev-mode fallback database (always available) ─────────────────────────
const fallbackDb = devDb.getPrismaInterface();

// ─── We start with devDb and only switch to real Prisma after a confirmed
//     successful $connect(). This avoids the lazy-connection race condition
//     where PrismaClient connects on the first query and bypasses our flag.
// ───────────────────────────────────────────────────────────────────────────
let realPrismaInstance: any = null;

export function isDatabaseConnected(): boolean {
  return realPrismaInstance !== null;
}

export async function tryConnectRealDb() {
  try {
    // Only import PrismaClient if we actually try to connect
    const { PrismaClient } = await import('@prisma/client');
    const client = new PrismaClient({
      log: [{ emit: 'event', level: 'error' }],
    });
    await client.$connect();
    realPrismaInstance = client;
    logger.info({ msg: 'Connected to PostgreSQL. Using real database.' });
    return true;
  } catch (_err: any) {
    realPrismaInstance = null;
    if (process.env.NODE_ENV === 'production') {
      logger.fatal({ msg: 'PostgreSQL connection failed in production. Server exiting.' });
      process.exit(1);
    }
    console.log(
      '\n[NOTICE] PostgreSQL not available at localhost:5432.\n' +
      'Using temporary file-backed dev database (server/prisma/dev-db.json).\n' +
      'To connect real PostgreSQL: make sure PostgreSQL service is running on port 5432.\n' +
      'Registration, OTP, login and all auth features are currently operational in dev mode!\n'
    );
    logger.warn({ msg: 'PostgreSQL unavailable — dev-db.json fallback active', error: _err?.message });
    return false;
  }
}

// Kick off connection probe — does NOT block startup, devDb is used until it succeeds
tryConnectRealDb().catch(() => { });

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
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Database is unavailable. Dev-db fallback is disabled in production.');
  }
  const fb = (fallbackDb as any)[model];
  if (!fb || !fb[method]) throw new Error(`dev-db: ${model}.${method} not implemented`);
  return fb[method](...args);
}

async function callModel(model: string, method: string, args: any[]): Promise<any> {
  if (!realPrismaInstance) {
    return callFallback(model, method, args);
  }
  try {
    const realModel = (realPrismaInstance as any)[model];
    return await realModel[method](...args);
  } catch (err: any) {
    if (isConnectionError(err)) {
      realPrismaInstance = null;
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
  'profile',
  'personalDetail',
  'educationDetail',
  'careerDetail',
  'familyDetail',
  'userAddress',
  'partnerPreference',
  'preferenceValue',
  'privacySetting',
  'profileHoroscopeDetail',
  'referenceCategory',
  'referenceValue',
  'profilePhoto',
  'photoHash',
  'photoAccessRequest',
  'photoAccessLog',
  'searchProfile',
  'savedSearch',
  'shortlistedProfile',
  'profileView',
  'matchFeedback',
  'dailyRecommendation',
  'systemSetting',
  'blockedUser',
  'hiddenFromRule',
  'interestRequest',
  'connection',
  'connectionHistory',
  'contactShareRequest',
  'contactShareLog',
  'notification',
  'notificationPreference',
  'entitlement',
  'conversation',
  'conversationMember',
  'message',
  'messageReadReceipt',
  'report',
  'reportEvidence',
  'reportStatusHistory',
  'adminRole',
  'adminPermission',
  'adminUser',
  'adminSession',
  'adminAuditLog',
  'moderationFlag',
  'moderationAction',
  'userRiskScore',
  'supportRequest',
  'supportTicketMessage',
  'cmsContent',
  'verificationRequest',
  'profileDelegate',
  'delegateConsentEvent',
  'notificationDeliveryLog',
  'dataDeletionRequest',
  'accountRecoveryRequest',
  'membershipPlan',
  'subscription',
  'paymentTransaction',
  'paymentRefund',
  'invoice',
  'webhookEvent',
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

export const prisma: any = new Proxy(
  {
    ...modelProxies,

    $transaction: async (fn: any) => {
      if (!realPrismaInstance) {
        return fallbackDb.$transaction(fn);
      }
      try {
        return await realPrismaInstance.$transaction(fn);
      } catch (err: any) {
        if (isConnectionError(err)) {
          logger.warn('Real DB connection failed during transaction; falling back to in-memory DB.');
          realPrismaInstance = null;
          return fallbackDb.$transaction(fn);
        }
        throw err;
      }
    },

    $queryRaw: async (...args: any[]) => {
      if (!realPrismaInstance) {
        return [];
      }
      return realPrismaInstance.$queryRaw(...args);
    },

    $executeRaw: async (...args: any[]) => {
      if (!realPrismaInstance) {
        return 0;
      }
      return realPrismaInstance.$executeRaw(...args);
    },

    $connect: async () => tryConnectRealDb(),
    $disconnect: async () => {
      if (realPrismaInstance) {
        await realPrismaInstance.$disconnect();
      }
    },
  },
  {
    get(target: any, prop: string) {
      if (prop in target) {
        return target[prop];
      }
      if (typeof prop === 'string' && !prop.startsWith('$')) {
        return makeModelProxy(prop);
      }
      return undefined;
    },
  }
);
