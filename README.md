# EDUVO — Multi-Tenant School Management SaaS (Phase 1 Foundation)

EDUVO is a modular monolith, multi-tenant School Management SaaS platform designed for schools in Ghana.

This repository currently contains **Phase 1: Project Foundation only**. Live school onboarding, authentication, student records, grading, fee ledgers, and SMS billing are intentionally deferred until Phase 1 is reviewed and PostgreSQL is provisioned.

## Portals

1. **Platform Super Admin** (`#/admin`) — Manual school onboarding, SaaS subscriptions, SMS usage billing, audit logs, architectural module registry, and reusable UI kit.
2. **School Administration** (`#/school`) — Layout shell for Proprietor, Headteacher, Accountant, Secretary, and Academic Officer.
3. **Teacher Portal** (`#/teacher`) — Layout shell for assigned classes, attendance, assessments, and notices.
4. **Parent & Guardian Portal** (`#/parent`) — Layout shell for linked children, reports, attendance summaries, and GHS fee statements.

Schools cannot self-register publicly. The Platform Super Admin creates and activates each school manually.

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite
- **Backend:** Node.js, Express, TypeScript (`tsx`)
- **Database Target:** PostgreSQL (see [`docs/DATABASE_SETUP.md`](docs/DATABASE_SETUP.md) for current provisioning status and ORM notes)
- **API Style:** REST API (`/api/*`)
- **Testing:** Node built-in test runner (`tsx --test`)
- **Version Control:** Git & GitHub (ready for VS Code)

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the environment template (do not commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. Start the full-stack development server (Express API + Vite frontend on port 3000):
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

## Available Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts the Express + Vite TypeScript server on port 3000 |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run test` | Runs Phase 1 validation, security-contract, and REST API tests |
| `npm run build` | Builds the frontend production bundle into `dist/` |
| `npm run start` | Runs the server entry point |

## Current REST Endpoints (Phase 1)

| Method & Path | Purpose |
| --- | --- |
| `GET /api/health` | Safe readiness flags (`databaseConfigured`, `authConfigured`, `storageProvider`) |
| `GET /api/v1/architecture/modules` | Registry of the 14 planned architectural modules |
| `GET /api/v1/architecture/roles` | Definitions of the 8 planned RBAC roles |
| `GET /api/v1/architecture/phase1-status` | Honest Phase 1 completion checklist |
| `ALL /api/v1/architecture/schools|students|fees` | Returns `501 NOT_IMPLEMENTED_PHASE_1` (fail-closed) |

## Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [Database Setup & Migration Guide](docs/DATABASE_SETUP.md)
- [Folder Structure](docs/FOLDER_STRUCTURE.md)
- [Phase 1 Checklist](docs/PHASE_1_CHECKLIST.md)
