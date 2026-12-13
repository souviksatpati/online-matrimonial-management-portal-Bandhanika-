import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export function errorHandler(
  err: Error | AppError | ZodError,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  // 1. Zod Validation Errors
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));

    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request data provided',
        details: formattedErrors,
      },
    });
  }

  // 2. CSRF Errors (from csrf-csrf: err.message === 'invalid csrf token')
  if (err.message && err.message.toLowerCase().includes('csrf')) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'CSRF_ERROR',
        message: 'Invalid or missing CSRF token',
      },
    });
  }

  // 3. Known Operational AppErrors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
  }

  // 4. Unexpected / System Errors — always log full details server-side only
  const isPrismaError =
    err.message?.includes('prisma') ||
    err.message?.includes('P1001') ||
    err.message?.includes('P1002') ||
    err.message?.includes("Can't reach database") ||
    err.message?.toLowerCase().includes('database server') ||
    err.constructor?.name?.startsWith('Prisma');

  const route = req.route?.path
    ? `${req.baseUrl}${req.route.path}`
    : req.baseUrl || 'unmatched';
  logger.error({
    msg: 'Unhandled internal server error',
    errorType: err.constructor?.name || 'Error',
    errorCode: (err as Error & { code?: string }).code,
    route,
    method: req.method,
  });

  // Never send technical details (Prisma errors, stack traces, file paths) to the client
  const url = req.originalUrl || '';
  const friendlyMessage = isPrismaError
    ? 'Our service is temporarily unavailable. Please try again in a few moments.'
    : url.includes('/auth/google')
      ? 'Google sign-in could not be completed. Please try again.'
      : url.includes('/auth')
        ? 'Sign-in could not be completed right now. Please try again.'
        : 'Could not complete your request right now. Please try again.';

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: friendlyMessage,
    },
  });
}

