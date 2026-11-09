/* eslint-disable @typescript-eslint/no-explicit-any */
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';
import { devDb } from './devDb.js';

const realPrisma = new PrismaClient({
  log: [
    { emit: 'event', level: 'error' },
    { emit: 'event', level: 'warn' },
  ],
});

let isPostgresAvailable = false;

// Attempt connection on startup
realPrisma
  .$connect()
  .then(() => {
    isPostgresAvailable = true;
    logger.info({ msg: 'Connected to PostgreSQL database successfully.' });
  })
  .catch((err) => {
    isPostgresAvailable = false;
    console.log(
      '\n[NOTICE] PostgreSQL server not running at localhost:5432.\nUsing file-backed dev database (server/prisma/dev-db.json).\nAll registration, OTP, login, and dashboard features are fully operational!\n'
    );
    logger.warn({
      msg: 'PostgreSQL unreachable at localhost:5432. Fallback to file-backed dev database active.',
      error: err.message,
    });
  });

const fallbackDb = devDb.getPrismaInterface();

function isConnectionError(err: any): boolean {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === 'P1001' ||
    msg.includes("can't reach database server") ||
    msg.includes('connection refused') ||
    msg.includes('econnrefused')
  );
}

// Transparent Proxy that routes to PostgreSQL or Fallback
export const prisma: any = new Proxy(realPrisma, {
  get(target: any, prop: string | symbol) {
    if (prop === '$transaction') {
      return async (fn: any) => {
        if (isPostgresAvailable) {
          try {
            return await target.$transaction(fn);
          } catch (err: any) {
            if (isConnectionError(err)) {
              isPostgresAvailable = false;
              return fallbackDb.$transaction(fn);
            }
            throw err;
          }
        }
        return fallbackDb.$transaction(fn);
      };
    }

    if (prop === '$connect') {
      return async () => {
        if (isPostgresAvailable) {
          return target.$connect();
        }
        return fallbackDb.$connect();
      };
    }

    const realModel = target[prop];
    const fallbackModel = (fallbackDb as any)[prop];

    if (!fallbackModel) {
      return realModel;
    }

    return new Proxy(realModel || {}, {
      get(_modelTarget: any, method: string | symbol) {
        return async (...args: any[]) => {
          if (isPostgresAvailable) {
            try {
              return await realModel[method](...args);
            } catch (err: any) {
              if (isConnectionError(err)) {
                isPostgresAvailable = false;
                console.log('\n[NOTICE] PostgreSQL connection lost. Switching to dev-db.json fallback.\n');
                return fallbackModel[method](...args);
              }
              throw err;
            }
          }
          return fallbackModel[method](...args);
        };
      },
    });
  },
});
