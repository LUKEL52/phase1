import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PortalShell, type PortalNavItem } from '../components/layout/PortalShell.tsx';
import {
  Button,
  Card,
  DataTable,
  EduvoLogo,
  EduvoMark,
  EmptyState,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
  type DataTableColumn,
} from '../components/ui/index.ts';
import { GHANA_REGIONS } from '../config/appConfig.ts';
import { apiClient } from '../services/apiClient.ts';
import type {
  DomainModuleSpec,
  HealthCheckResponse,
  Phase1ChecklistItem,
  PortalId,
  RoleDefinition,
} from '../shared/types.ts';
import { validateSchoolDraft } from '../shared/validation.ts';

const NAV_ITEMS: PortalNavItem[] = [
  { id: 'overview', label: 'Overview', section: 'Foundation' },
  { id: 'modules', label: 'Architecture Modules', section: 'Foundation' },
  { id: 'roles', label: 'Roles & Permissions', section: 'Foundation' },
  { id: 'ui-kit', label: 'UI Foundation Kit', section: 'Foundation' },
  { id: 'schools', label: 'Schools', section: 'Planned Platform Ops' },
  { id: 'subscriptions', label: 'Subscriptions & Billing', section: 'Planned Platform Ops' },
  { id: 'sms-usage', label: 'SMS Usage & Credits', section: 'Planned Platform Ops' },
  { id: 'audit-logs', label: 'Audit Logs', section: 'Planned Platform Ops' },
];

type DemoTableMode = 'populated' | 'loading' | 'empty' | 'error';

export function SuperAdminPortal({
  onSwitchPortal,
}: {
  onSwitchPortal: (target: PortalId | 'selector') => void;
}) {
  const [activeNav, setActiveNav] = useState('overview');
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [modules, setModules] = useState<DomainModuleSpec[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [checklist, setChecklist] = useState<Phase1ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [moduleFilter, setModuleFilter] = useState<'all' | 'foundation_ready' | 'planned'>('all');

  // UI Kit interactive showcase state
  const [tableMode, setTableMode] = useState<DemoTableMode>('populated');
  const [modalOpen, setModalOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftCode, setDraftCode] = useState('');
  const [draftRegion, setDraftRegion] = useState('');
  const [draftEmail, setDraftEmail] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  const loadFoundationData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, modulesRes, rolesRes, checklistRes] = await Promise.all([
        apiClient.getHealth(),
        apiClient.getModules(),
        apiClient.getRoles(),
        apiClient.getPhase1Checklist(),
      ]);
      setHealth(healthRes);
      setModules(modulesRes);
      setRoles(rolesRes);
      setChecklist(checklistRes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the backend API. Confirm the Express server is running.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFoundationData();
  }, [loadFoundationData]);

  const filteredModules = modules.filter((mod) =>
    moduleFilter === 'all' ? true : mod.status === moduleFilter,
  );

  const checklistColumns: DataTableColumn<Phase1ChecklistItem>[] = [
    {
      key: 'title',
      header: 'Foundation deliverable',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.title}</p>
          <p className="mt-0.5 text-xs text-slate-500">{row.notes}</p>
        </div>
      ),
    },
    {
      key: 'area',
      header: 'Area',
      render: (row) => <span className="text-slate-600 whitespace-nowrap">{row.area}</span>,
    },
    {
      key: 'state',
      header: 'State',
      render: (row) => (
        <span
          className={`text-xs font-medium whitespace-nowrap ${
            row.state === 'completed' ? 'text-brand-700' : 'text-amber-700'
          }`}
        >
          {row.state === 'completed' ? 'Implemented' : 'Awaiting configuration'}
        </span>
      ),
    },
  ];

  const moduleColumns: DataTableColumn<DomainModuleSpec>[] = [
    {
      key: 'order',
      header: 'No.',
      numeric: true,
      render: (row) => String(row.order).padStart(2, '0'),
    },
    {
      key: 'name',
      header: 'Module',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="mt-0.5 text-xs text-slate-500">{row.description}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <span className="text-slate-600 whitespace-nowrap">{row.category}</span>,
    },
    {
      key: 'scope',
      header: 'Isolation',
      render: (row) => (
        <span className="text-xs text-slate-600 whitespace-nowrap">
          {row.tenantScoped ? 'Tenant-scoped' : 'Platform / Global'}
        </span>
      ),
    },
    {
      key: 'phase',
      header: 'Target',
      render: (row) => (
        <span className="text-xs text-slate-600 whitespace-nowrap">
          {row.targetPhase} · {row.status === 'foundation_ready' ? 'Boundary ready' : 'Planned'}
        </span>
      ),
    },
  ];

  const roleColumns: DataTableColumn<RoleDefinition>[] = [
    {
      key: 'label',
      header: 'Role',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.label}</p>
          <p className="mt-0.5 text-xs text-slate-500">{row.description}</p>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      render: (row) => (
        <span className="text-xs text-slate-600 whitespace-nowrap capitalize">
          {row.scope}
        </span>
      ),
    },
    {
      key: 'multi',
      header: 'Multi-membership',
      render: (row) => (
        <span className="text-xs text-slate-600 whitespace-nowrap">
          {row.multiMembershipAllowed ? 'Supported' : 'Platform only'}
        </span>
      ),
    },
    {
      key: 'key',
      header: 'Identifier',
      numeric: true,
      render: (row) => row.key,
    },
  ];

  const handleValidateDraft = (event: FormEvent) => {
    event.preventDefault();
    const result = validateSchoolDraft({
      name: draftName,
      code: draftCode,
      region: draftRegion,
      contactEmail: draftEmail,
    });

    if (!result.ok) {
      setFormErrors(result.errors);
      setValidationMessage(null);
      return;
    }

    setFormErrors({});
    setValidationMessage(
      `Validation passed for "${result.value?.name}" (${result.value?.code}). School creation activates in Phase 2 after MySQL provisioning.`,
    );
  };

  const completedCount = checklist.filter((item) => item.state === 'completed').length;

  return (
    <PortalShell
      portalId="super-admin"
      portalName="Platform Super Admin"
      roleContextLabel="Platform Operator Shell"
      navItems={NAV_ITEMS}
      activeNavId={activeNav}
      onSelectNav={setActiveNav}
      onSwitchPortal={onSwitchPortal}
    >
      {activeNav === 'overview' && (
        <>
          <PageHeader
            meta="Portal 01 · Phase 1 Foundation"
            title="Platform Super Admin"
            description="Central control shell for manually onboarding schools, governing tenant access, and tracking platform operations across Ghana."
            action={
              <Button variant="secondary" size="sm" onClick={loadFoundationData}>
                Refresh API status
              </Button>
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Phase 1 progress</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {loading ? '—' : `${completedCount}/${checklist.length}`}
              </p>
              <p className="mt-1 text-xs text-slate-500">Checklist items completed</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Planned modules</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {loading ? '—' : modules.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Modular monolith boundaries</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">RBAC roles</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {loading ? '—' : roles.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Multi-membership scopes</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Database readiness</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">
                {loading
                  ? '—'
                  : health?.databaseConnectionStatus === 'not_checked'
                    ? 'Env set (unverified)'
                    : 'Awaiting DATABASE_URL'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {health ? `${health.orm.toUpperCase()} · ${health.database}` : 'Prisma · MySQL'}
              </p>
            </div>
          </div>

          <Card
            title="Phase 1 completion checklist"
            description="Loaded directly from GET /api/v1/architecture/phase1-status."
            padded={false}
          >
            <DataTable
              columns={checklistColumns}
              rows={checklist}
              rowKey={(row) => row.id}
              loading={loading}
              error={error}
              onRetry={loadFoundationData}
              caption="Phase 1 completion checklist"
            />
          </Card>
        </>
      )}

      {activeNav === 'modules' && (
        <>
          <PageHeader
            meta="Modular Monolith · Server Registry"
            title="Architecture Modules"
            description="All fourteen domain modules planned for EDUVO. Only architectural boundaries and interfaces are defined in Phase 1."
          />

          <Card
            title="Domain module registry"
            description="Each module develops independently inside src/server/modules without creating microservices."
            action={
              <Tabs
                ariaLabel="Filter architectural modules"
                activeValue={moduleFilter}
                onChange={setModuleFilter}
                items={[
                  { value: 'all', label: 'All (14)' },
                  { value: 'foundation_ready', label: 'Boundary ready' },
                  { value: 'planned', label: 'Planned' },
                ]}
              />
            }
            padded={false}
          >
            <DataTable
              columns={moduleColumns}
              rows={filteredModules}
              rowKey={(row) => row.id}
              loading={loading}
              error={error}
              onRetry={loadFoundationData}
              caption="Planned EDUVO architectural modules"
            />
          </Card>
        </>
      )}

      {activeNav === 'roles' && (
        <>
          <PageHeader
            meta="Identity & Access Architecture"
            title="Roles & Permissions"
            description="One central user identity can hold multiple active school memberships and distinct roles across portals."
          />

          <Card
            title="Role hierarchy"
            description="Detailed per-action permission matrices will be finalized during Phase 2."
            padded={false}
          >
            <DataTable
              columns={roleColumns}
              rows={roles}
              rowKey={(row) => row.key}
              loading={loading}
              error={error}
              onRetry={loadFoundationData}
              caption="EDUVO role definitions"
            />
          </Card>
        </>
      )}

      {activeNav === 'ui-kit' && (
        <>
          <PageHeader
            meta="Design System Verification"
            title="UI Foundation Kit"
            description="Inspect reusable buttons, accessible form validation, table states, and modal behavior built for all four portals."
            action={
              <Button size="sm" onClick={() => setModalOpen(true)}>
                Open modal preview
              </Button>
            }
          />

          <Card
            title="Brand identity & logo"
            description="Custom geometric EDUVO mark scaled across light, tinted, and deep emerald surfaces."
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5">
                <EduvoLogo size="lg" tone="light" />
                <p className="text-xs text-slate-500">Primary lockup · Light surface</p>
              </div>
              <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-brand-100 bg-brand-50 p-5">
                <EduvoLogo size="lg" tone="light" />
                <p className="text-xs text-brand-800">Soft canvas · Highlight surface</p>
              </div>
              <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-brand-800 bg-brand-800 p-5">
                <EduvoLogo size="lg" tone="dark" />
                <p className="text-xs text-brand-100">Inverted lockup · Dark emerald</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-6 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <EduvoMark sizePx={40} variant="solid" />
                <EduvoMark sizePx={30} variant="solid" />
                <EduvoMark sizePx={22} variant="solid" />
              </div>
              <p className="text-xs text-slate-500">
                App icon mark · 40px, 30px, and 22px · Paired with browser favicon
              </p>
            </div>
          </Card>

          <Card
            title="Buttons"
            description="Single-line controls with accessible focus rings and loading state support."
          >
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary action</Button>
              <Button variant="secondary">Secondary action</Button>
              <Button variant="ghost">Ghost action</Button>
              <Button variant="danger">Destructive action</Button>
              <Button variant="primary" loading>
                Saving
              </Button>
              <Button variant="secondary" disabled>
                Disabled
              </Button>
            </div>
          </Card>

          <Card
            title="Accessible form controls"
            description="Client-side validation preview using the shared validateSchoolDraft helper. Does not submit or store records."
          >
            <form onSubmit={handleValidateDraft} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FormField
                  id="school-name"
                  label="School name"
                  required
                  error={formErrors.name}
                  hint="Official registered name of the institution."
                >
                  <Input
                    id="school-name"
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    placeholder="e.g. Example Basic School"
                    hasError={Boolean(formErrors.name)}
                    aria-describedby={formErrors.name ? 'school-name-error' : 'school-name-hint'}
                  />
                </FormField>

                <FormField
                  id="school-code"
                  label="School code"
                  required
                  error={formErrors.code}
                  hint="3–20 uppercase letters, digits, or hyphens."
                >
                  <Input
                    id="school-code"
                    value={draftCode}
                    onChange={(event) => setDraftCode(event.target.value.toUpperCase())}
                    placeholder="e.g. EBS-ACC-01"
                    hasError={Boolean(formErrors.code)}
                    aria-describedby={formErrors.code ? 'school-code-error' : 'school-code-hint'}
                  />
                </FormField>

                <FormField
                  id="school-region"
                  label="Region"
                  required
                  error={formErrors.region}
                >
                  <Select
                    id="school-region"
                    value={draftRegion}
                    onChange={(event) => setDraftRegion(event.target.value)}
                    hasError={Boolean(formErrors.region)}
                    aria-describedby={formErrors.region ? 'school-region-error' : undefined}
                  >
                    <option value="">Select a region</option>
                    {GHANA_REGIONS.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField
                  id="contact-email"
                  label="Administrative email"
                  required
                  error={formErrors.contactEmail}
                >
                  <Input
                    id="contact-email"
                    type="email"
                    value={draftEmail}
                    onChange={(event) => setDraftEmail(event.target.value)}
                    placeholder="admin@school.example.edu.gh"
                    hasError={Boolean(formErrors.contactEmail)}
                    aria-describedby={
                      formErrors.contactEmail ? 'contact-email-error' : undefined
                    }
                  />
                </FormField>
              </div>

              <FormField
                id="onboarding-notes"
                label="Onboarding notes"
                hint="Optional notes for internal Super Admin review."
              >
                <Textarea
                  id="onboarding-notes"
                  value={draftNotes}
                  onChange={(event) => setDraftNotes(event.target.value)}
                  placeholder="Academic calendar, campus count, or onboarding schedule"
                />
              </FormField>

              {validationMessage && (
                <p
                  role="status"
                  className="rounded-md border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-800"
                >
                  {validationMessage}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setDraftName('');
                    setDraftCode('');
                    setDraftRegion('');
                    setDraftEmail('');
                    setDraftNotes('');
                    setFormErrors({});
                    setValidationMessage(null);
                  }}
                >
                  Reset form
                </Button>
                <Button type="submit">Validate draft</Button>
              </div>
            </form>
          </Card>

          <Card
            title="Table states preview"
            description="Switch states to verify loading skeletons, empty guidance, and recoverable errors."
            action={
              <Tabs
                ariaLabel="Preview table display state"
                activeValue={tableMode}
                onChange={setTableMode}
                items={[
                  { value: 'populated', label: 'Populated' },
                  { value: 'loading', label: 'Loading' },
                  { value: 'empty', label: 'Empty' },
                  { value: 'error', label: 'Error' },
                ]}
              />
            }
            padded={false}
          >
            <DataTable
              columns={roleColumns.slice(0, 3)}
              rows={tableMode === 'populated' ? roles.slice(0, 4) : []}
              rowKey={(row) => row.key}
              loading={tableMode === 'loading'}
              error={
                tableMode === 'error'
                  ? 'Simulated preview error: unable to fetch records from the API.'
                  : null
              }
              onRetry={() => setTableMode('populated')}
              emptyTitle="No matching role entries"
              emptyDescription="This empty state appears when a query returns zero rows."
              emptyAction={
                <Button variant="secondary" size="sm" onClick={() => setTableMode('populated')}>
                  Restore rows
                </Button>
              }
            />
          </Card>

          <Modal
            open={modalOpen}
            title="Reusable modal component"
            description="Supports Escape key dismissal, backdrop close, and responsive scrolling."
            onClose={() => setModalOpen(false)}
            footer={
              <>
                <Button variant="secondary" onClick={() => setModalOpen(false)}>
                  Close
                </Button>
                <Button onClick={() => setModalOpen(false)}>Confirm</Button>
              </>
            }
          >
            <p className="text-sm text-slate-600 leading-relaxed">
              This dialog shell will be reused across onboarding workflows, result approval
              confirmations, fee payment reversals, and student record updates in later phases.
            </p>
          </Modal>
        </>
      )}

      {activeNav === 'schools' && (
        <>
          <PageHeader
            meta="Planned · Phase 2"
            title="Schools"
            description="Manual onboarding and lifecycle management for tenant schools. Public school self-registration is disabled by design."
          />
          <Card padded={false}>
            <EmptyState
              title="School management activates in Phase 2"
              description="Once MySQL is connected and Phase 1 is approved, the Platform Super Admin will create school tenants, assign unique school codes, and invite initial school leadership here."
              action={
                <Button variant="secondary" size="sm" onClick={() => setActiveNav('ui-kit')}>
                  Preview onboarding form validation
                </Button>
              }
            />
          </Card>
        </>
      )}

      {activeNav === 'subscriptions' && (
        <>
          <PageHeader
            meta="Planned · Phase 5"
            title="Subscriptions & Billing"
            description="Platform SaaS plans, termly or annual billing cycles in GHS, and seat limits per school."
          />
          <Card padded={false}>
            <EmptyState
              title="Subscription billing is scheduled for Phase 5"
              description="Plan catalogs, renewal tracking, and school entitlement checks will be implemented after core academic and finance modules are approved."
            />
          </Card>
        </>
      )}

      {activeNav === 'sms-usage' && (
        <>
          <PageHeader
            meta="Planned · Phase 6"
            title="SMS Usage & Credits"
            description="Per-school SMS metering, credit top-up logs, sender ID management, and delivery tracking."
          />
          <Card padded={false}>
            <EmptyState
              title="SMS metering is scheduled for Phase 6"
              description="Gateway provider integration and per-tenant credit billing will be built in a dedicated phase using server-side environment secrets."
            />
          </Card>
        </>
      )}

      {activeNav === 'audit-logs' && (
        <>
          <PageHeader
            meta="Planned · Phase 2"
            title="Audit Logs"
            description="Immutable record of privileged platform and school-level actions stored in MySQL via Prisma."
          />
          <Card padded={false}>
            <EmptyState
              title="Audit logging storage is not configured yet"
              description="The server-side AuditLogger contract is ready in src/server/modules/audit. Persistent event logs begin once MySQL migrations are enabled."
            />
          </Card>
        </>
      )}
    </PortalShell>
  );
}
