/**
 * Shared domain types for EDUVO (Phase 1 Foundation).
 * These contracts are shared between the React frontend and Express backend
 * without importing any server-only dependencies or secrets.
 */

export type PortalId = 'super-admin' | 'school-admin' | 'teacher' | 'parent';

export type RoleKey =
  | 'platform_super_admin'
  | 'proprietor'
  | 'headteacher'
  | 'accountant'
  | 'secretary'
  | 'academic_officer'
  | 'teacher'
  | 'parent_guardian';

export type MembershipScope = 'platform' | 'school';

export type ModuleStatus = 'foundation_ready' | 'planned';

export interface PortalDefinition {
  id: PortalId;
  name: string;
  shortName: string;
  audience: string;
  description: string;
  routeHash: string;
  defaultRoleKeys: RoleKey[];
}

export interface DomainModuleSpec {
  id: string;
  order: number;
  name: string;
  category: 'Core Platform' | 'People' | 'Academics' | 'Finance & Billing' | 'Communications';
  description: string;
  tenantScoped: boolean;
  primaryPortals: PortalId[];
  targetPhase: string;
  status: ModuleStatus;
}

export interface RoleDefinition {
  key: RoleKey;
  label: string;
  scope: MembershipScope;
  primaryPortal: PortalId;
  description: string;
  multiMembershipAllowed: boolean;
}

/**
 * Multi-tenant identity model contracts prepared for Phase 2 database integration.
 * A single UserIdentity can hold multiple SchoolMemberships across schools or roles.
 */
export interface SchoolIdentityRef {
  id: string;
  code: string;
  name: string;
  region: string;
  status: 'pending_activation' | 'active' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface UserIdentityRef {
  id: string;
  email: string;
  fullName: string;
  isPlatformActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SchoolMembershipRef {
  id: string;
  userId: string;
  schoolId: string | null; // null only when scope === 'platform'
  scope: MembershipScope;
  roleKeys: RoleKey[];
  status: 'invited' | 'active' | 'revoked';
  createdAt: string;
  updatedAt: string;
}

export interface Phase1ChecklistItem {
  id: string;
  title: string;
  area: string;
  state: 'completed' | 'pending_database_approval';
  notes: string;
}

export interface HealthCheckResponse {
  status: 'ok';
  service: string;
  environment: string;
  phase: 'Phase 1 — Foundation';
  database: 'mysql';
  orm: 'prisma';
  databaseConfigured: boolean;
  databaseConnectionStatus: 'unconfigured' | 'not_checked';
  authConfigured: boolean;
  storageProvider: string;
  timestamp: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    requestId?: string;
  };
}
