import { useState } from 'react';
import { PortalShell, type PortalNavItem } from '../components/layout/PortalShell.tsx';
import { Card, EmptyState, PageHeader } from '../components/ui/index.ts';
import type { PortalId } from '../shared/types.ts';

const NAV_ITEMS: PortalNavItem[] = [
  { id: 'overview', label: 'Overview', section: 'Administration' },
  { id: 'students', label: 'Students & Admissions', section: 'People' },
  { id: 'teachers', label: 'Teachers & Staff', section: 'People' },
  { id: 'parents', label: 'Parents & Guardians', section: 'People' },
  { id: 'classes', label: 'Classes & Subjects', section: 'Academics' },
  { id: 'exams', label: 'Exams & Results', section: 'Academics' },
  { id: 'reports', label: 'Report Cards', section: 'Academics' },
  { id: 'certificates', label: 'Certificates & Awards', section: 'Academics' },
  { id: 'fees', label: 'Fees & Payments', section: 'Operations' },
  { id: 'communications', label: 'Communications', section: 'Operations' },
  { id: 'settings', label: 'School Settings', section: 'Operations' },
];

const PLACEHOLDER_COPY: Record<string, { phase: string; title: string; description: string }> = {
  students: {
    phase: 'Phase 3',
    title: 'Students & Admissions',
    description: 'Tenant-scoped student enrollment records, admission numbers, and secured photo storage will be built here.',
  },
  teachers: {
    phase: 'Phase 3',
    title: 'Teachers & Staff',
    description: 'Staff rosters, multi-role membership assignments, and subject allocations will live in this workspace.',
  },
  parents: {
    phase: 'Phase 3',
    title: 'Parents & Guardians',
    description: 'Guardian profiles and verified school-scoped links to enrolled wards will be managed here.',
  },
  classes: {
    phase: 'Phase 3',
    title: 'Classes & Subjects',
    description: 'Academic years, Ghana term schedules, class streams, and subject catalogs will be configured here.',
  },
  exams: {
    phase: 'Phase 4',
    title: 'Exams & Results',
    description: 'Assessment rules, grade scales, review workflows, and result publication locks will be implemented here.',
  },
  reports: {
    phase: 'Phase 4',
    title: 'Report Cards',
    description: 'Printable terminal report templates with headteacher and class teacher remarks will be generated here.',
  },
  certificates: {
    phase: 'Phase 6',
    title: 'Certificates & Awards',
    description: 'Academic honours, custom award criteria, and certificate issuance logs are planned for Phase 6.',
  },
  fees: {
    phase: 'Phase 5',
    title: 'Fees & Payments',
    description: 'Fee schedules in Ghana Cedis (GHS), student ledgers, payment reconciliation, and official receipts.',
  },
  communications: {
    phase: 'Phase 6',
    title: 'Communications',
    description: 'School-wide announcements, class notices, and metered SMS dispatches will be coordinated here.',
  },
  settings: {
    phase: 'Phase 2',
    title: 'School Settings',
    description: 'School branding, academic calendar defaults, and role permission policies will be managed here.',
  },
};

export function SchoolAdminPortal({
  onSwitchPortal,
}: {
  onSwitchPortal: (target: PortalId | 'selector') => void;
}) {
  const [activeNav, setActiveNav] = useState('overview');
  const detail = PLACEHOLDER_COPY[activeNav];

  return (
    <PortalShell
      portalId="school-admin"
      portalName="School Administration"
      roleContextLabel="Proprietor · Headteacher · Accountant · Secretary · Academic Officer"
      navItems={NAV_ITEMS}
      activeNavId={activeNav}
      onSelectNav={setActiveNav}
      onSwitchPortal={onSwitchPortal}
    >
      {activeNav === 'overview' ? (
        <>
          <PageHeader
            meta="Portal 02 · Placeholder Layout Shell"
            title="School Administration"
            description="Dedicated school-scoped shell designed for leadership and administrative staff. Navigation items will automatically filter by verified role permissions starting in Phase 2."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                role: 'Proprietor / Owner',
                scope: 'School governance, financial oversight, subscription status, and executive reporting.',
              },
              {
                role: 'Headteacher',
                scope: 'Daily academic leadership, result approvals, staff supervision, and student welfare.',
              },
              {
                role: 'Accountant',
                scope: 'GHS fee schedules, student billing ledgers, payment recording, and arrears tracking.',
              },
              {
                role: 'Secretary',
                scope: 'Admissions intake, guardian contact directories, official notices, and school records.',
              },
              {
                role: 'Academic Officer',
                scope: 'Class streams, subject assignments, examination setup, and report card coordination.',
              },
            ].map((item) => (
              <Card key={item.role} title={item.role}>
                <p className="text-sm text-slate-600 leading-relaxed">{item.scope}</p>
                <p className="mt-4 text-xs text-slate-500">Permission matrix finalized in Phase 2</p>
              </Card>
            ))}
          </div>

          <Card title="Tenant boundary note">
            <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
              No sample student, teacher, or financial figures are displayed in Phase 1. In
              production, every request in this portal resolves its school context exclusively
              from the authenticated user’s verified membership on the server and enforces strict
              tenant-scoped queries backed by MySQL InnoDB composite foreign keys.
            </p>
          </Card>
        </>
      ) : (
        <>
          <PageHeader
            meta={`Planned · ${detail.phase}`}
            title={detail.title}
            description={detail.description}
          />
          <Card padded={false}>
            <EmptyState
              title={`${detail.title} is scheduled for ${detail.phase}`}
              description="This navigation shell confirms layout and spacing only. Functional workflows, database tables, and role checks will be implemented after Phase 1 review."
            />
          </Card>
        </>
      )}
    </PortalShell>
  );
}
