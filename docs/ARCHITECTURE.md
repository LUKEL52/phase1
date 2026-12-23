# EDUVO Architecture Guide

## 1. Architectural Style: Modular Monolith

EDUVO is structured as a **modular monolith** rather than disconnected microservices. One Express + TypeScript backend and one React + TypeScript frontend share clean domain contracts (`src/shared/`), while each business domain owns an isolated boundary under `src/server/modules/`.

### Domain Modules (14)

1. Authentication & User Management (`auth`) — **Implemented (Phase 2)**
2. School & Tenant Management (`schools`) — **Implemented (Phase 2)**
3. Role & Permission Management (`rbac`) — **Implemented (Phase 2)**
4. Student Management (`people`) — **Implemented (Phase 3)**
5. Teacher Management (`people`) — **Implemented (Phase 3)**
6. Parent & Guardian Management (`people`) — **Implemented (Phase 3)**
7. Class & Subject Management (`academics`) — **Implemented (Phase 3)**
8. Examination & Result Management (`exams`) — **Implemented (Phase 4)**
9. Report Card Generation (`exams`) — **Implemented (Phase 4)**
10. Fee & Payment Management (`finance`) — **Implemented (Phase 5)**
11. Subscription Management (`subscriptions`) — **Implemented (Phase 5)**
12. Communication & Notifications (`communications`) — **Implemented (Phase 6)**
13. SMS Usage Tracking & Billing (`sms`) — **Implemented (Phase 6)**
14. Certificates & Academic Awards (`certificates`) — **Implemented (Phase 6)**

## 2. Database & ORM Strategy

- **Database:** MySQL (InnoDB, single central database for all schools).
- **ORM:** Prisma (`@prisma/client` runtime dependency + `prisma` development dependency, pinned to `6.19.3`).
- **Schema location:** `prisma/schema.prisma` (30 models across Phases 2–6 using `@db.Char(36)` UUID identifiers and composite tenant-scoped InnoDB foreign keys).
- **Lazy client:** `src/server/db/prisma.ts` avoids opening a database connection during server startup. Without `DATABASE_URL`, database-backed routes return `503 DATABASE_NOT_CONFIGURED`.

## 3. Authentication & Session Design (Phase 2)

- **Password hashing:** `scrypt` with random salt and constant-time comparison (`crypto.timingSafeEqual`).
- **Sessions:** Opaque random tokens generated per sign-in. Only the SHA-256 hash is persisted in the MySQL `sessions` table with expiry and revocation tracking.
- **Browser token handling:** The React frontend holds the Bearer token strictly in memory (`AuthContext`) and never writes credentials or tokens to `localStorage` or `sessionStorage`.
- **First-run setup:** One-time `POST /api/v1/auth/bootstrap-admin` creates the initial `platform_super_admin` and locks permanently (`409 BOOTSTRAP_LOCKED`).

## 4. Multi-Tenant Isolation Strategy (MySQL)

MySQL does **not** provide native Row-Level Security (RLS). Tenant isolation relies on strict enforcement across schema, middleware, and repositories:

1. **Tenant Column (`school_id`):** Every school-owned record carries a non-null `school_id` referencing `schools(id)`.
2. **Unique Platform/School Membership Constraint:** `SchoolMembership.tenantKey` stores `'__PLATFORM__'` for platform scope and `schoolId` for school scope so `@@unique([userId, tenantKey, scope])` prevents duplicates in MySQL InnoDB even when `school_id IS NULL`.
3. **Composite Foreign Keys (InnoDB):** Every cross-table relationship within a school references `(school_id, ref_id)` backed by `@@unique([schoolId, id])` on the parent table, preventing accidental cross-tenant links at the database level.
4. **Server-Authoritative Context:** `src/server/middleware/tenantContext.ts` resolves the active `schoolId` strictly from the authenticated user's verified active membership and rejects mismatched `x-school-id` headers or `school_id`/`schoolId` query params with `403 TENANT_MISMATCH`.
5. **Mandatory Query Scoping & Cross-Tenant Tests:** Tenant-scoped Prisma operations execute inside `withTenantTransaction()`, verified by automated cross-tenant tests in `tests/phase2.test.ts`, `tests/phases3to5.test.ts`, and `tests/phase6.test.ts`.
6. **Parent Ward & Audience Isolation:** Guardian self-service endpoints (`/parents/my-children`, `/fees/my-invoices`, `/report-cards/student/:studentId/term/:termId`, `/certificates/my-certificates`) verify an active link in `student_guardian_links` within the same school. Parents receive only `published` examination scores, `issued` certificates, and published `all`/`parents`/ward-class notices. Teachers receive only published `all`/`teachers` notices.

## 5. Multi-Membership RBAC

One central user identity can hold multiple active memberships (for example, `teacher` in School A and `parent_guardian` in School B) and switch between them via `POST /api/v1/auth/switch-membership`.

Granular permission keys and the 8-role matrix live in `src/shared/permissions.ts` and are enforced on every protected route via `requirePermission(...)`.

## 6. Security Baseline & External Adapters

- Secrets live strictly in server-side `process.env` (never prefixed with `VITE_`).
- `DATABASE_URL` (`mysql://`) and `CORS_ALLOWED_ORIGIN` are validated on the server; wildcard CORS (`*`) is rejected.
- HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Request-Id`) are enabled.
- Malformed JSON requests return `400 INVALID_JSON`; unexpected errors return sanitized `500 INTERNAL_ERROR` payloads without stack traces or database details.
- **SMS gateway adapter:** Reads `SMS_PROVIDER`, `SMS_API_KEY`, and `SMS_SENDER_ID` strictly on the server (never exposed in API responses). When unset, SMS dispatch atomically deducts wallet credits and honestly logs `queued_no_gateway` (`providerName: "unconfigured"`) rather than claiming live delivery.
- **No unimplemented placeholder routes remain:** All 14 domain modules are implemented and enforce authentication and RBAC.
