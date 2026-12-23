import type { NextFunction, Response } from 'express';
import { isValidUuid } from '../../shared/validation.ts';
import { HttpError } from './errorHandler.ts';
import type { RequestWithAuth } from './requireAuth.ts';

/**
 * Server-authoritative tenant context resolution.
 *
 * Security rule:
 *   Never trust a school_id sent via query string, header, or request body
 *   unless it matches an ACTIVE, verified membership belonging to the caller.
 *
 * In Phase 2, PostgreSQL transactions execute:
 *   SELECT set_config('app.current_school_id', $1, true);
 * so Row-Level Security enforces tenant isolation at the database layer as well.
 */
export function resolveTenantContext(
  req: RequestWithAuth,
  _res: Response,
  next: NextFunction,
) {
  const membership = req.auth?.activeMembership;

  if (!membership || membership.status !== 'active' || membership.scope !== 'school') {
    next(
      new HttpError(
        403,
        'TENANT_MEMBERSHIP_REQUIRED',
        'An active school membership is required for this resource.',
      ),
    );
    return;
  }

  if (!membership.schoolId || !isValidUuid(membership.schoolId)) {
    next(
      new HttpError(
        403,
        'INVALID_TENANT_CONTEXT',
        'Verified tenant context is missing or invalid.',
      ),
    );
    return;
  }

  // Reject attempts by the browser to spoof a different school via header.
  const requestedSchoolHeader = req.header('x-school-id');
  if (requestedSchoolHeader && requestedSchoolHeader !== membership.schoolId) {
    next(
      new HttpError(
        403,
        'TENANT_MISMATCH',
        'Requested school context does not match your verified membership.',
      ),
    );
    return;
  }

  req.tenantContext = {
    schoolId: membership.schoolId,
    membershipId: membership.id,
    roles: membership.roleKeys,
  };

  next();
}
