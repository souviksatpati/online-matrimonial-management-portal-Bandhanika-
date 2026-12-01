import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';
import { Request, Response } from 'express';

// Standard rate limit response
const createRateLimitHandler = (message: string) => {
  return (_req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message,
      },
    });
  };
};

/**
 * Registration endpoint rate limiter
 * Default: 5 attempts per 15 minutes per IP
 */
export const registerRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_REGISTER_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => config.NODE_ENV === 'test' && req.headers['x-test-rate-limit'] !== 'true',
  handler: createRateLimitHandler(
    'Too many registration attempts. Please try again later.'
  ),
});

/**
 * Login endpoint rate limiter
 * Default: 10 attempts per 15 minutes per IP
 */
export const loginRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_LOGIN_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => config.NODE_ENV === 'test' && req.headers['x-test-rate-limit'] !== 'true',
  handler: createRateLimitHandler(
    'Too many login attempts. Please try again after 15 minutes.'
  ),
});

/**
 * OTP request and verify rate limiter
 * Default: 10 requests per 15 minutes
 */
export const otpRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_OTP_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => config.NODE_ENV === 'test' && req.headers['x-test-rate-limit'] !== 'true',
  handler: createRateLimitHandler(
    'Too many verification requests. Please try again later.'
  ),
});

/**
 * Password reset request rate limiter
 */
export const passwordResetRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => config.NODE_ENV === 'test' && req.headers['x-test-rate-limit'] !== 'true',
  handler: createRateLimitHandler(
    'Too many password reset requests. Please try again later.'
  ),
});

/**
 * General API rate limiter (defense-in-depth against DoS and scraping)
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => config.NODE_ENV === 'test' && req.headers['x-test-rate-limit'] !== 'true',
  handler: createRateLimitHandler(
    'Too many requests. Please slow down and try again shortly.'
  ),
});
