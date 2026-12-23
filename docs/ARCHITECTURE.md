# EDUVO Architecture Guide

## 1. Architectural Style: Modular Monolith

EDUVO is structured as a **modular monolith** rather than disconnected microservices. One Express + TypeScript backend and one React + TypeScript frontend share clean domain contracts (`src/shared/`), while each business domain owns an isolated boundary under `src/server/modules/`.

### Planned Domain Modules (14)

1. Authentication & User Management (`auth`) — **Prepared architecturally**
2. School & Tenant Management (`schools`) — **Prepared architecturally**
3. Role & Permission Management (`rbac`) — **Prepared architecturally**
4. Student Management (Phase 3) — **Not yet implemented**
5. Teacher Management (Phase 3) — **Not yet implemented**
6. Parent & Guardian Management (Phase 3) — **Not yet implemented**
7. Class & Subject Management (Phase 3) — **Not yet implemented**
8. Examination & Result Management (Phase 4) — **Not yet implemented**
9. Report Card Generation (Phase 4) — **Not yet implemented**
10. Fee & Payment Management (Phase 5) — **Not yet implemented**
11. Subscription Management (Phase 5) — **Not yet implemented**
12. Communication & Notifications (Phase 6) — **Not yet implemented**
13. SMS Usage Tracking & Billing (Phase 6) — **Not yet implemented**
14. Certificates & Academic Awards (Phase 6) — **Not yet implemented**

Attendance tracking is explicitly **outside** the agreed initial product scope.

## 2. Database & ORM Strategy

- **Database:** MySQL (InnoDB, single central database for all schools in the initial architecture).
- **ORM:** Prisma (`@prisma/client` runtime dependency + `prisma` development dependency, pinned to matching `6.19.3` versions).
- **Schema location:** `prisma/schema.prisma` (Phase 1 central identity foundation only: `School`, `User`, `SchoolMembership`, `RoleAssignment`, using `@db.Char(36)` UUID identifiers).
- **Lazy client:** `src/server/db/prisma.ts` avoids opening a database connection during server startup. Setting `DATABASE_URL` does **not** prove MySQL is reachable.

## 3. Multi-Tenant Isolation Strategy (MySQL)

MySQL does **not** provide native Row-Level Security (RLS). Therefore, tenant isolation relies on strict defense across the application and schema layers:

1. **Tenant Column (`school_id`):** Every school-owned record carries a non-null `school_id` referencing `schools(id)`.
2. **Composite Foreign Keys (InnoDB):** Cross-table relationships within a school include `school_id` in unique/foreign-key constraints (e.g., `@@unique([schoolId, id])` on `school_memberships`) so records belonging to School A can never reference records belonging to School B.
3. **Server-Authoritative Context:** `src/server/middleware/tenantContext.ts` resolves the active `schoolId` strictly from the caller's verified active membership. If the browser sends a mismatched `x-school-id` header or `school_id`/`schoolId` query parameter, the request fails closed with HTTP `403 TENANT_MISMATCH`.
4. **Mandatory Query Scoping & Cross-Tenant Tests:** All tenant-scoped Prisma operations run through `withTenantTransaction()` in `src/server/db/prisma.ts`, explicitly passing `verifiedSchoolId` into every `where` and `data` clause, and Phase 2+ repositories will include automated cross-tenant isolation tests.

## 4. Identity & Multi-Membership RBAC

One central user identity can hold multiple active memberships:

- A user can be a `teacher` in School A and a `parent_guardian` in School B.
- A user can hold multiple approved roles within a single school (for example, `teacher` and `academic_officer`).
- `platform_super_admin` uses `scope: 'platform'` and `schoolId: null`.

Supported roles:

1. `platform_super_admin` — Platform Super Admin
2. `proprietor` — Proprietor / School Owner
3. `headteacher` — Headteacher
4. `accountant` — Accountant
5. `secretary` — Secretary
6. `academic_officer` — Academic Officer
7. `teacher` — Teacher (assigned classes/subjects, examination score entry, terminal remarks)
8. `parent_guardian` — Parent / Guardian (linked children, report cards, examination notices, announcements, fee statements)

## 5. File Storage & Audit Abstractions

- **Photo Storage (`src/server/modules/storage/index.ts`):** Provider-agnostic `PhotoStorageAdapter` (`local` | `gcs` | `s3`) with `buildTenantPhotoKey()` prefixing student and teacher photos under `schools/{schoolId}/{ownerType}s/{ownerId}.{ext}`.
- **Audit Logging (`src/server/modules/audit/index.ts`):** `AuditLogger` interface prepared for immutable MySQL event storage via Prisma in Phase 2. Phase 1 intentionally throws instead of faking persisted audit logs.

## 6. Security Baseline

- Secrets live strictly in server-side `process.env` (never prefixed with `VITE_`).
- `DATABASE_URL` (`mysql://`) and `CORS_ALLOWED_ORIGIN` are validated on the server; wildcard CORS (`*`) is rejected.
- HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Request-Id`) are enabled.
- Malformed JSON requests return HTTP `400 INVALID_JSON`.
- Unexpected errors return sanitized HTTP `500 INTERNAL_ERROR` responses without leaking stack traces or database details.
- Reserved Phase 2+ routes under `/api/v1/*` fail closed with HTTP `501 NOT_IMPLEMENTED_PHASE_1`.
- Passwords must never be stored in plain text.
