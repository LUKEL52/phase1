# Database Setup & Migration Guide (MySQL + Prisma)

## Strategy

- **Database:** MySQL (InnoDB, recommended MySQL 8.0+)
- **ORM:** Prisma (`@prisma/client` and `prisma`, both pinned to `6.19.3`)
- **Schema:** `prisma/schema.prisma`
- **Connection Variable:** `DATABASE_URL` (server-side only, never committed)

Having `DATABASE_URL` present in `.env` marks configuration as present (`databaseConfigured: true`), **not** connected (`databaseConnectionStatus: "not_checked"`). Live connectivity is verified only when running Prisma migrations or queries against a running MySQL server.

---

## Initial Phase 1 Schema (`prisma/schema.prisma`)

Phase 1 defines only the central multi-tenant identity foundation:

1. `schools` (`School`) — Central tenant identity (`id` `CHAR(36)`, `code`, `name`, `region`, `status`, timestamps).
2. `users` (`User`) — Central user identity (`id` `CHAR(36)`, `email`, `full_name`, `password_hash`, `is_platform_active`, timestamps). Passwords must never be stored in plain text.
3. `school_memberships` (`SchoolMembership`) — Connects `users` and `schools` (`school_id` nullable only for `PLATFORM` scope), with `@@unique([schoolId, id])` to support composite tenant-scoped foreign keys in InnoDB.
4. `role_assignments` (`RoleAssignment`) — Assigns one or more `RoleKey` values to a membership.

### Important MySQL Multi-Tenancy Notes for Phase 2

1. **No native Row-Level Security (RLS):** Unlike PostgreSQL, MySQL does not provide built-in RLS policies. Multi-tenant isolation MUST be enforced by:
   - Always resolving `schoolId` from verified active membership on the server (`resolveTenantContext`).
   - Passing `verifiedSchoolId` explicitly inside every `where` / `data` clause in `withTenantTransaction()`.
   - Enforcing InnoDB composite foreign keys `(school_id, ref_id)` on all child school-owned tables.
   - Writing automated cross-tenant isolation tests (School A must never read or mutate School B data).
2. **NULL uniqueness on `school_memberships`:** MySQL treats `NULL` as distinct in standard `UNIQUE` indexes. For `PLATFORM` memberships (`school_id IS NULL`), enforce single-row uniqueness inside Phase 2 transactional service logic (or add a stored generated column `school_key` coalescing `NULL` to a sentinel value in a SQL migration).

---

## Local Setup on Windows 11 (MySQL + Prisma)

1. Confirm MySQL is installed and running as a Windows service (check Services or run `mysql --version`).
2. Create an empty database named `eduvo_dev` with UTF-8 (`utf8mb4`) using **MySQL Workbench** or the `mysql` CLI:
   ```sql
   CREATE DATABASE eduvo_dev
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```
3. Copy `.env.example` to `.env` in PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Edit `.env` and set `DATABASE_URL` with your **own local** MySQL user, password, host, port, and database name:
   ```env
   DATABASE_URL=mysql://YOUR_LOCAL_USER:YOUR_LOCAL_PASSWORD@localhost:3306/eduvo_dev
   ```
   Never commit `.env` to GitHub. (If your password contains special URL characters such as `@`, `#`, `/`, or `:`, URL-encode them.)
5. Validate the Prisma schema and generate the client:
   ```powershell
   npm run prisma:validate
   npm run prisma:generate
   ```
6. Create and apply the initial migration (when ready for Phase 2 database creation):
   ```powershell
   npm run prisma:migrate:dev -- --name init_identity_foundation
   ```
7. Inspect your local tables visually:
   ```powershell
   npm run prisma:studio
   ```
8. In staging/production, apply committed migrations with:
   ```powershell
   npm run prisma:migrate:deploy
   ```
