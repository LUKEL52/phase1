/**
 * Audit logging contract for sensitive administrative, academic, and billing actions.
 * Phase 2 persists immutable audit events into MySQL via Prisma.
 */

export interface AuditEventInput {
  actorUserId: string;
  schoolId: string | null; // null for platform-level Super Admin events
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata?: Record<string, string | number | boolean | null>;
  requestId?: string;
}

export interface AuditLogger {
  record(event: AuditEventInput): Promise<void>;
}

/**
 * Safe Phase 1 no-op placeholder avoiding fake persisted logs.
 * Explicitly throws if business code tries to rely on persistent auditing before Phase 2.
 */
export const unconfiguredAuditLogger: AuditLogger = {
  async record() {
    throw new Error('Audit logging storage is not configured yet (Phase 2).');
  },
};
