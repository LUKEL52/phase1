# Database Setup & Migration Guide (PostgreSQL)

## Current Phase 1 Status

Database provisioning is intentionally **paused awaiting approval**:

- No database credentials, real student/staff data, or fake persisted records are committed.
- No ORM or PostgreSQL driver packages (`pg`, `drizzle-orm`, `prisma`) have been installed yet because Cloud SQL provisioning in AI Studio requires your confirmation first.

### Important Note on AI Studio Cloud SQL vs. Local VS Code

- **Inside Google AI Studio:** Managed PostgreSQL is provisioned via Cloud SQL, which integrates with **Drizzle ORM** for managed schema updates.
- **In Local VS Code / GitHub:** If you develop locally against your own PostgreSQL server and prefer **Prisma**, follow the local Prisma instructions below after cloning the repo.

---

## Initial Concept Model (Phase 2)

Do not build the entire 14-module schema before Phase 1 approval. Phase 2 introduces only the central identity foundation:

1. `schools` — Central tenant identity (`id`, `code`, `name`, `region`, `status`, `created_at`, `updated_at`).
2. `users` — Central user identity (`id`, `email`, `full_name`, `password_hash` or federated UID, `is_platform_active`, `created_at`, `updated_at`). Never store plain-text passwords.
3. `school_memberships` — Links a `user_id` to a `school_id` (nullable only for platform scope), `scope`, `status`, timestamps.
4. `role_assignments` — Assigns one or more `role_key` entries to each `membership_id`.
5. `audit_logs` — Immutable event history for administrative, security, and tenant lifecycle actions.

Every future school-owned table will include `school_id`, composite foreign keys `(school_id, ref_id)`, indexes leading with `school_id`, and PostgreSQL Row-Level Security policies using `current_setting('app.current_school_id', true)`.

---

## Option A: Local PostgreSQL Setup (VS Code)

1. Install PostgreSQL 15+ locally (or run via Docker):
   ```bash
   docker run --name eduvo-pg \
     -e POSTGRES_USER=eduvo_app \
     -e POSTGRES_PASSWORD=change_me_locally \
     -e POSTGRES_DB=eduvo_dev \
     -p 5432:5432 -d postgres:16
   ```
2. Update `.env` (never commit `.env`):
   ```env
   SQL_HOST=localhost
   SQL_PORT=5432
   SQL_USER=eduvo_app
   SQL_PASSWORD=change_me_locally
   SQL_DB_NAME=eduvo_dev
   ```
3. Verify connectivity:
   ```bash
   psql -h localhost -p 5432 -U eduvo_app -d eduvo_dev -c "SELECT version();"
   ```

## Option B: Prisma Initialization & Migrations (Local VS Code Workflow)

When you are ready to run Prisma locally in Phase 2:

```bash
npm install @prisma/client
npm install -D prisma
npx prisma init --datasource-provider postgresql
```

Then configure `DATABASE_URL` in your local `.env` (kept out of Git), define the initial 4–5 identity models in `prisma/schema.prisma`, and run migrations:

```bash
# Create and apply a development migration
npx prisma migrate dev --name init_identity_foundation

# Inspect tables safely
npx prisma studio

# Apply migrations in CI / production
npx prisma migrate deploy
```

## Option C: Cloud SQL (PostgreSQL) in AI Studio

Once you approve the **Enable Cloud SQL** prompt in AI Studio:

1. Cloud SQL for PostgreSQL is provisioned automatically for this app.
2. Runtime connection variables (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`) are injected securely into the environment.
3. Schema updates and verification run directly through the managed Drizzle schema workflow in Phase 2.
