import type { RoleKey, SchoolMembershipRef } from '../../../shared/types.ts';

/**
 * Role-based access control (RBAC) architecture boundary.
 * Detailed per-module permission matrices will be finalized in Phase 2.
 */

export function hasRoleInMembership(
  membership: SchoolMembershipRef | null,
  roleKey: RoleKey,
): boolean {
  if (!membership || membership.status !== 'active') {
    return false;
  }
  return membership.roleKeys.includes(roleKey);
}

export function canAccessPortal(
  membership: SchoolMembershipRef | null,
  allowedRoles: RoleKey[],
): boolean {
  if (!membership || membership.status !== 'active') {
    return false;
  }
  return allowedRoles.some((role) => membership.roleKeys.includes(role));
}
