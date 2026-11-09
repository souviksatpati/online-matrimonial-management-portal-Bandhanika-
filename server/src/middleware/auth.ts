import { Request, Response, NextFunction } from 'express';
import { User, AccountSession } from '@prisma/client';
import { sessionService } from '../modules/session/session.service.js';
import { CONSTANTS } from '../config/constants.js';
import { UnauthorizedError } from '../utils/errors.js';

// Extend Express Request interface to include user & session
/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      user?: User;
      session?: AccountSession;
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

/**
 * Extracts session token from cookie or Authorization header
 */
function extractToken(req: Request): string | null {
  if (req.cookies && req.cookies[CONSTANTS.SESSION_COOKIE_NAME]) {
    return req.cookies[CONSTANTS.SESSION_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  return null;
}

/**
 * Middleware: Requires an active, authenticated session
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new UnauthorizedError('Authentication session not found. Please log in.');
    }

    const sessionData = await sessionService.validateSession(token);
    if (!sessionData) {
      throw new UnauthorizedError('Session has expired or been revoked. Please log in again.');
    }

    // Check account status
    if (sessionData.user.accountStatus === CONSTANTS.ACCOUNT_STATUS.SUSPENDED) {
      throw new UnauthorizedError('This account is suspended. Please contact support.');
    }
    if (sessionData.user.accountStatus === CONSTANTS.ACCOUNT_STATUS.BANNED) {
      throw new UnauthorizedError('This account has been banned.');
    }

    req.user = sessionData.user;
    req.session = sessionData.session;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware: Optional authentication (attaches user if present)
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (token) {
      const sessionData = await sessionService.validateSession(token);
      if (sessionData) {
        req.user = sessionData.user;
        req.session = sessionData.session;
      }
    }
  } catch {
    // Ignore in optional auth
  }
  next();
}
