# EDUVO — Multi-Tenant School Management SaaS

EDUVO is a modular monolith, multi-tenant School Management SaaS platform designed for schools in Ghana.

This repository currently contains **Phase 1: Project Foundation only**. Live authentication, manual school onboarding, student/teacher records, examinations, report cards, fee ledgers, and SMS billing are intentionally deferred until Phase 1 is reviewed and approved.

## Portals

1. **Platform Super Admin** (`#/admin`) — Manual school onboarding, SaaS subscriptions, SMS usage billing, audit logs, architectural module registry, and reusable UI kit.
2. **School Administration** (`#/school`) — Layout shell for Proprietor, Headteacher, Accountant, Secretary, and Academic Officer.
3. **Teacher Portal** (`#/teacher`) — Layout shell for assigned classes and subjects, examination score entry, terminal report card remarks, and examination notices.
4. **Parent & Guardian Portal** (`#/parent`) — Layout shell for linked children, approved terminal report cards, examination notices, school announcements, and GHS fee statements.

Schools cannot self-register publicly. The Platform Super Admin creates and activates each school manually.

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite
- **Backend:** Node.js, Express 4, TypeScript (`tsx` in dev, `esbuild` bundle to `dist-server/server.js` in production)
- **Database:** MySQL (InnoDB)
- **ORM:** Prisma (`@prisma/client` + `prisma` CLI, pinned to `6.19.3`)
- **API Style:** REST API (`/api/*`)
- **Testing:** Node built-in test runner (`tsx --test`)
- **Version Control:** Git & GitHub (ready for VS Code on Windows 11)

## Quick Start (Windows 11 PowerShell / VS Code)

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Copy the environment template (never commit `.env`):
   ```powershell
   Copy-Item .env.example .env
   ```
3. Configure `DATABASE_URL` in `.env` with your local MySQL credentials. See [`docs/DATABASE_SETUP.md`](docs/DATABASE_SETUP.md).
4. Validate the Prisma schema and generate the client:
   ```powershell
   npm run prisma:validate
   npm run prisma:generate
   ```
5. Start the development server (Express API + Vite frontend on port 3000):
   ```powershell
   npm run dev
   ```
6. Open `http://localhost:3000`.

## Available Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts the Express + Vite TypeScript server on port 3000 |
| `npm run build` | Builds client (`dist/`) and bundles server (`dist-server/server.js`) |
| `npm run start` | Runs the compiled production server (`node dist-server/server.js`) |
| `npm run clean` | Cross-platform cleanup of `dist`, `dist-server`, and `server.js` (Windows PowerShell safe) |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run test` | Runs Phase 1 validation, tenant-isolation, scope, and REST API tests |
| `npm run prisma:validate` | Validates `prisma/schema.prisma` |
| `npm run prisma:generate` | Generates `@prisma/client` |
| `npm run prisma:migrate:dev` | Creates and applies a local MySQL migration (requires live MySQL) |
| `npm run prisma:migrate:deploy` | Applies committed migrations in staging/production |
| `npm run prisma:studio` | Opens Prisma Studio against your configured MySQL database |

## Current REST Endpoints (Phase 1)

| Method & Path | Status | Purpose |
| --- | --- | --- |
| `GET /api/health` | Implemented | Safe readiness flags (`database: "mysql"`, `orm: "prisma"`, `databaseConfigured`, `databaseConnectionStatus`, `authConfigured`) |
| `GET /api/v1/architecture/modules` | Implemented | Registry of the 14 planned architectural modules |
| `GET /api/v1/architecture/roles` | Implemented | Definitions of the 8 planned RBAC roles |
| `GET /api/v1/architecture/phase1-status` | Implemented | Phase 1 implementation checklist |
| `ALL /api/v1/auth`, `schools`, `students`, `teachers`, `parents`, `classes`, `exams`, `report-cards`, `fees`, `subscriptions`, `communications`, `sms`, `certificates` | Reserved (`501`) | Fail-closed placeholders returning `NOT_IMPLEMENTED_PHASE_1` |

## Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [Database Setup & Migration Guide (MySQL + Prisma)](docs/DATABASE_SETUP.md)
- [Folder Structure](docs/FOLDER_STRUCTURE.md)
- [Phase 1 Checklist](docs/PHASE_1_CHECKLIST.md)
