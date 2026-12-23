import type { NextFunction, Request, Response } from 'express';
import type { RoleKey, SchoolMembershipRef } from '../../shared/types.ts';
import { HttpError } from './errorHandler.ts';

export interface AuthenticatedContext {
  userId: string;
  email: string;
  activeMembership: SchoolMembershipRef | null;
  memberships: SchoolMembershipRef[];
}

export interface RequestWithAuth extends Request {
  auth?: AuthenticatedContext;
  tenantContext?: {
    schoolId: string;
    membershipId: string;
    roles: RoleKey[];
  };
}

/**
 * Fail-closed authentication middleware contract.
 * In Phase 2, this verifies the session token or Firebase ID token on the server
 * and populates req.auth from the MySQL database via Prisma.
 */
export function requireAuth(req: RequestWithAuth, _res: Response, next: NextFunction) {
  if (!req.auth || !req.auth.userId) {
    next(
      new HttpError(
        401,
        'AUTHENTICATION_REQUIRED',
        'Authentication is required to access this endpoint.',
      ),
    );
    return;
  }
  next();
}

/**
 * Server-side RBAC check verifying that the authenticated user holds at least
 * one of the allowed roles in their verified active membership.
 */
export function requireRoles(allowedRoles: RoleKey[]) {
  return (req: RequestWithAuth, _res: Response, next: NextFunction) => {
    const activeRoles = req.auth?.activeMembership?.roleKeys ?? [];
    const hasRole = allowedRoles.some((role) => activeRoles.includes(role));
    if (!hasRole) {
      next(
        new HttpError(
          403,
          'FORBIDDEN_ROLE',
          'You do not have permission to perform this action.',
        ),
      );
      return;
    }
    next();
  };
}
