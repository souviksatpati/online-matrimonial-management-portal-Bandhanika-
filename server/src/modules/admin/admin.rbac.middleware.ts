import { Request, Response, NextFunction } from 'express';
import { adminAuthService, AdminSessionData } from './admin.auth.service.js';
import { AuthenticationError, AuthorizationError } from '../../utils/errors.js';
import { ADMIN_ROLES, AdminRoleName } from './admin.roles.js';
import { config } from '../../config/index.js';

// Extend Express Request interface to include adminUser
/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      adminUser?: AdminSessionData;
    }
  }
}

export async function requireAdminAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const cookieName = config.ADMIN_COOKIE_NAME || 'bandhanika_admin_session';
    let token = req.cookies?.[cookieName];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.substring(7);
    }

    if (!token) {
      throw new AuthenticationError('Admin authentication required. Please sign in at /admin.');
    }

    const admin = await adminAuthService.validateSession(token);
    if (!admin) {
      throw new AuthenticationError('Admin session expired or invalid. Please sign in again.');
    }

    req.adminUser = admin;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdminRole(...allowedRoles: AdminRoleName[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      return next(new AuthenticationError('Admin authentication required'));
    }

    // super_admin always has access across roles unless specifically forbidden
    if (req.adminUser.role === ADMIN_ROLES.SUPER_ADMIN) {
      return next();
    }

    if (!allowedRoles.includes(req.adminUser.role as AdminRoleName)) {
      return next(
        new AuthorizationError(
          `Forbidden: Role '${req.adminUser.role}' is not authorized to access this resource`
        )
      );
    }

    next();
  };
}

export function requirePermission(permissionCode: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.adminUser) {
      return next(new AuthenticationError('Admin authentication required'));
    }

    if (req.adminUser.role === ADMIN_ROLES.SUPER_ADMIN) {
      return next();
    }

    if (!req.adminUser.permissions.includes(permissionCode)) {
      return next(
        new AuthorizationError(
          `Forbidden: Missing required permission '${permissionCode}'`
        )
      );
    }

    next();
  };
}

/**
 * D3 & PRD 9.5 Strict Guardrail:
 * Admins can NEVER read chat messages unless a user explicitly attached them as report evidence.
 */
export function preventChatSnooping(req: Request, _res: Response, next: NextFunction): void {
  // If request is querying chat directly or lacks an attached evidence ID, block it outright.
  const hasReportEvidenceId = Boolean(req.params.evidenceId || req.query.evidenceId || req.body?.evidenceId);
  if (!hasReportEvidenceId) {
    return next(
      new AuthorizationError(
        'Forbidden: Admin chat inspection is strictly restricted to user-submitted report evidence.'
      )
    );
  }
  next();
}

/**
 * D3 Strict Guardrail:
 * Only Profile Verification Admin can view verification documents; Super Admin is denied too.
 */
export function preventDocSnooping(req: Request, _res: Response, next: NextFunction): void {
  if (!req.adminUser) {
    return next(new AuthenticationError('Admin authentication required'));
  }

  const allowedRoles: string[] = [ADMIN_ROLES.PROFILE_VERIFICATION_ADMIN];
  if (!allowedRoles.includes(req.adminUser.role)) {
    return next(
      new AuthorizationError(
        'Forbidden: Only the Profile Verification Admin can view verification documents.'
      )
    );
  }
  next();
}
