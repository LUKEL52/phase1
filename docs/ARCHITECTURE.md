# EDUVO Architecture Guide

## 1. Architectural Style: Modular Monolith

EDUVO is structured as a **modular monolith** rather than disconnected microservices. One Express + TypeScript backend and one React + TypeScript frontend share clean domain contracts (`src/shared/`), while each business domain owns an isolated boundary under `src/server/modules/`.

### Planned Domain Modules (14)

1. Authentication & User Management (`auth`)
2. School & Tenant Management (`schools`)
3. Role & Permission Management (`rbac`)
4. Student Management (Phase 3)
5. Teacher Management (Phase 3)
6. Parent & Guardian Management (Phase 3)
7. Class & Subject Management (Phase 3)
8. Examination & Result Management (Phase 4)
9. Report Card Generation (Phase 4)
10. Fee & Payment Management (Phase 5)
11. Subscription Management (Phase 5)
12. Communication & Notifications (Phase 6)
13. SMS Usage Tracking & Billing (Phase 6)
14. Certificates & Academic Awards (Phase 6)

## 2. Multi-Tenant Isolation Strategy

All schools share **one central PostgreSQL database**, with defense-in-depth enforced at every layer:

1. **Tenant Column (`school_id`):** Every school-owned record carries a non-null `school_id` referencing the central school identity table.
2. **Composite Foreign Keys:** Cross-table relationships within a school include `school_id` in unique/foreign key constraints (e.g. `(school_id, student_id)`) so a record in School A can never reference a record in School B.
3. **Server-Authoritative Context:** `src/server/middleware/tenantContext.ts` resolves the active `schoolId` strictly from the caller's verified active membership. If a client sends a mismatched `x-school-id` header, the request fails closed with HTTP `403 TENANT_MISMATCH`.
4. **PostgreSQL Row-Level Security (RLS):** In Phase 2, every tenant-scoped database transaction will set `SELECT set_config('app.current_school_id', $1, true);` so PostgreSQL policies isolate reads and writes even if application code forgets a `WHERE` clause.

## 3. Identity & Multi-Membership RBAC

One central user account can hold multiple active memberships:

- A user can be a `teacher` in School A and a `parent_guardian` in School B.
- A user can hold multiple approved roles within a single school (e.g., `teacher` and `academic_officer`).
- `platform_super_admin` uses `scope: 'platform'` and `schoolId: null`.

Supported roles prepared in Phase 1:

1. `platform_super_admin` — Platform Super Admin
2. `proprietor` — Proprietor / School Owner
3. `headteacher` — Headteacher
4. `accountant` — Accountant
5. `secretary` — Secretary
6. `academic_officer` — Academic Officer
7. `teacher` — Teacher
8. `parent_guardian` — Parent / Guardian

## 4. File Storage & Audit Abstractions

- **Photo Storage (`src/server/modules/storage/index.ts`):** Defines a provider-agnostic `PhotoStorageAdapter` (`local` | `gcs` | `s3`) and `buildTenantPhotoKey()` which prefixes every student and teacher photo under `schools/{schoolId}/{ownerType}s/{ownerId}.{ext}`.
- **Audit Logging (`src/server/modules/audit/index.ts`):** Defines the `AuditLogger` contract for recording privileged actions in PostgreSQL starting in Phase 2. Phase 1 intentionally fails loudly if called before persistence is configured rather than faking logs.

## 5. Security Baseline

- All secrets live in server-side `process.env` only (never prefixed with `VITE_`).
- HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Request-Id`) are enabled; wildcard CORS is never applied to authenticated endpoints.
- Centralized error handler (`errorHandler.ts`) strips stack traces and internal DB errors before responding to clients.
- `requireAuth`, `requireRoles`, and `resolveTenantContext` fail closed.
- Passwords must never be stored in plain text.
