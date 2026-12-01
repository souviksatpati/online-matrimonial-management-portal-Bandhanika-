import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../services/prisma.js';
import { AppError } from '../../utils/errors.js';

interface CounterEntry {
  count: number;
  resetAt: number;
}

const searchWindowStore = new Map<string, CounterEntry>();
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function resetAntiScrapingCounters() {
  searchWindowStore.clear();
}

/**
 * Graduated Anti-Scraping Middleware (PRD §5.6)
 * - Enforces per-account & per-IP daily limits
 * - Lower limits for unverified (level 0) or new (< 7 days) accounts
 * - Logs unusual bulk access to account_activity
 */
export function antiScrapingGuard(action: 'search' | 'profile_view' | 'lookup') {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const user = req.user;
      if (!user) return next();

      const ip = req.ip || 'unknown';
      const now = Date.now();
      const isNewAccount = now - new Date(user.createdAt).getTime() < 7 * ONE_DAY_MS;
      const isUnverified = user.verificationLevel < 1;

      const baseLimit =
        action === 'lookup'
          ? isUnverified || isNewAccount
            ? 15
            : 60
          : action === 'profile_view'
            ? isUnverified || isNewAccount
              ? 30
              : 150
            : isUnverified || isNewAccount
              ? 40
              : 200;

      // Allow test override header for automated rate-limit testing
      const testLimitHeader = req.headers['x-test-scraping-limit'];
      const effectiveLimit =
        process.env.NODE_ENV === 'test' && testLimitHeader
          ? parseInt(String(testLimitHeader), 10)
          : baseLimit;

      const key = `${action}:${user.id}:${ip}`;
      let entry = searchWindowStore.get(key);
      if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + ONE_DAY_MS };
      }
      entry.count += 1;
      searchWindowStore.set(key, entry);

      if (entry.count > effectiveLimit) {
        // Log bulk-access anomaly without PII
        await prisma.accountActivity
          .create({
            data: {
              userId: user.id,
              eventType: `bulk_${action}_limit_exceeded`,
              metadata: { action, count: entry.count, limit: effectiveLimit },
            },
          })
          .catch(() => {});

        throw new AppError(
          'Daily browsing limit reached to protect member privacy. Please try again later.',
          429,
          'RATE_LIMIT_EXCEEDED'
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
