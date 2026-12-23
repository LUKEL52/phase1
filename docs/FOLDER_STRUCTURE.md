# Folder Structure Guide

```text
/
├── docs/                          # Architecture, database, folder structure, and Phase 1 status docs
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SETUP.md
│   ├── FOLDER_STRUCTURE.md
│   └── PHASE_1_CHECKLIST.md
├── prisma/
│   └── schema.prisma              # Initial MySQL Prisma schema (identity foundation only)
├── public/
│   └── favicon.svg                # EDUVO vector browser tab icon
├── src/
│   ├── config/
│   │   └── appConfig.ts           # Frontend-safe app metadata, Ghana regions, and portal lookups
│   ├── shared/                    # Shared between React client and Express server (no secrets)
│   │   ├── types.ts               # Core domain contracts & identity/membership types
│   │   ├── constants.ts           # 4 portals, 14 planned modules, 8 roles, Phase 1 checklist
│   │   └── validation.ts          # Runtime input validation helpers
│   ├── components/
│   │   ├── layout/
│   │   │   └── PortalShell.tsx    # Responsive sidebar + mobile drawer + breadcrumb top bar
│   │   └── ui/                    # Reusable design system components
│   │       ├── Button.tsx
│   │       ├── Card.tsx
│   │       ├── DataTable.tsx
│   │       ├── EduvoLogo.tsx
│   │       ├── FormControls.tsx
│   │       ├── Modal.tsx
│   │       ├── PageHeader.tsx
│   │       ├── StateView.tsx
│   │       ├── Tabs.tsx
│   │       └── index.ts
│   ├── portals/                   # Separate layout shells for the four portals + entry selector
│   │   ├── PortalSelector.tsx
│   │   ├── SuperAdminPortal.tsx
│   │   ├── SchoolAdminPortal.tsx
│   │   ├── TeacherPortal.tsx
│   │   └── ParentPortal.tsx
│   ├── services/
│   │   └── apiClient.ts           # Typed REST API client with safe error handling
│   ├── server/                    # Backend-only Node.js/Express code (never imported by React)
│   │   ├── config/
│   │   │   └── env.ts             # Server-side environment loader & DATABASE_URL/CORS validator
│   │   ├── db/
│   │   │   └── prisma.ts          # Lazy PrismaClient singleton & MySQL tenant transaction helper
│   │   ├── middleware/
│   │   │   ├── errorHandler.ts    # Safe HTTP error responses (400 JSON, no stack/DB leakage)
│   │   │   ├── requireAuth.ts     # Fail-closed auth & RBAC middleware contracts
│   │   │   ├── securityHeaders.ts # HTTP security headers & strict CORS allowlist
│   │   │   └── tenantContext.ts   # Server-authoritative school_id guard (header & query checks)
│   │   ├── modules/               # Modular monolith boundaries
│   │   │   ├── audit/index.ts
│   │   │   ├── auth/index.ts
│   │   │   ├── rbac/index.ts
│   │   │   ├── schools/index.ts
│   │   │   ├── storage/index.ts
│   │   │   └── domainModules.ts
│   │   ├── routes/
│   │   │   ├── architectureRoutes.ts
│   │   │   ├── healthRoutes.ts
│   │   │   └── placeholderRoutes.ts
│   │   └── app.ts                 # Testable Express app factory
│   ├── App.tsx                    # Hash-based client portal router
│   ├── index.css                  # Tailwind CSS v4 tokens and typography setup
│   └── main.tsx                   # React entry point
├── tests/
│   ├── api.test.ts                # HTTP contract tests for REST endpoints & error handling
│   └── validation.test.ts         # Tests for validation, tenant isolation, RBAC, scope, and env rules
├── server.ts                      # Express server entry point (dev via tsx, prod via dist-server/server.js)
├── .env.example                   # Safe environment variable template using DATABASE_URL
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Guidelines for Adding Future Modules (Phase 2+)

1. Create `src/server/modules/<moduleName>/` with separate `routes.ts`, `service.ts`, and `repository.ts` files.
2. Replace the matching reserved path in `src/server/routes/placeholderRoutes.ts` by mounting the real router inside `src/server/app.ts` behind `requireAuth`, `requireRoles(...)`, and `resolveTenantContext` (for school-owned resources).
3. Use `withTenantTransaction(req.tenantContext.schoolId, ...)` for school-scoped Prisma queries.
4. Keep frontend views focused on presentation and call backend endpoints through `src/services/apiClient.ts`.
