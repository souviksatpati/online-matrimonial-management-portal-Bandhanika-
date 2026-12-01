import { doubleCsrf } from 'csrf-csrf';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config/index.js';
import { CONSTANTS } from '../config/constants.js';

const {
  generateToken,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: () => config.CSRF_SECRET,
  cookieName: CONSTANTS.CSRF_COOKIE_NAME,
  cookieOptions: {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: config.NODE_ENV === 'production',
  },
  size: 64,
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  getTokenFromRequest: (req) => {
    return req.headers[CONSTANTS.CSRF_HEADER_NAME] as string;
  },
});

export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  // Allow skipping in testing if explicitly flagged
  if (config.NODE_ENV === 'test' && req.headers['x-skip-csrf-for-test'] === 'true') {
    return next();
  }
  // Exempt external payment webhooks (secured via provider cryptographic HMAC signature)
  if (req.path === '/api/payments/webhook' || req.originalUrl === '/api/payments/webhook') {
    return next();
  }
  return doubleCsrfProtection(req, res, next);
};

export const generateCsrfToken = (req: Request, res: Response) => {
  return generateToken(req, res);
};

