import { useState } from 'react';
import { PortalShell, type PortalNavItem } from '../components/layout/PortalShell.tsx';
import { Card, EmptyState, PageHeader } from '../components/ui/index.ts';
import type { PortalId } from '../shared/types.ts';

const NAV_ITEMS: PortalNavItem[] = [
  { id: 'overview', label: 'Overview', section: 'Family Workspace' },
  { id: 'children', label: 'My Children', section: 'Family Workspace' },
  { id: 'reports', label: 'Academic Reports', section: 'Academics' },
  { id: 'attendance', label: 'Attendance Summary', section: 'Academics' },
  { id: 'fees', label: 'Fees & Receipts', section: 'Finance' },
  { id: 'notices', label: 'School Notices', section: 'Communication' },
];

const PLACEHOLDER_COPY: Record<string, { phase: string; title: string; description: string }> = {
  children: {
    phase: 'Phase 3',
    title: 'My Children',
    description: 'View linked student profiles verified by the school administration.',
  },
  reports: {
    phase: 'Phase 4',
    title: 'Academic Reports',
    description: 'Download approved terminal report cards and view teacher remarks.',
  },
  attendance: {
    phase: 'Phase 3',
    title: 'Attendance Summary',
    description: 'Review termly attendance logs and absence notifications for linked wards.',
  },
  fees: {
    phase: 'Phase 5',
    title: 'Fees & Receipts',
    description: 'Check current term fee balances in GHS and download official payment receipts.',
  },
  notices: {
    phase: 'Phase 6',
    title: 'School Notices',
    description: 'Receive announcements, term dates, and event updates from your child’s school.',
  },
};

export function ParentPortal({
  onSwitchPortal,
}: {
  onSwitchPortal: (target: PortalId | 'selector') => void;
}) {
  const [activeNav, setActiveNav] = useState('overview');
  const detail = PLACEHOLDER_COPY[activeNav];

  return (
    <PortalShell
      portalId="parent"
      portalName="Parent & Guardian Portal"
      roleContextLabel="Parent / Guardian Shell"
      navItems={NAV_ITEMS}
      activeNavId={activeNav}
      onSelectNav={setActiveNav}
      onSwitchPortal={onSwitchPortal}
    >
      {activeNav === 'overview' ? (
        <>
          <PageHeader
            meta="Portal 04 · Placeholder Layout Shell"
            title="Parent & Guardian Portal"
            description="Private family workspace for viewing approved academic progress, attendance updates, official notices, and school fee records."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card title="Private guardian access">
              <p className="text-sm text-slate-600 leading-relaxed">
                Parents and guardians will only ever access data for students explicitly linked to
                their verified account by the school.
              </p>
            </Card>
            <Card title="Mobile-friendly by default">
              <p className="text-sm text-slate-600 leading-relaxed">
                Built with responsive drawers, legible typography, and single-column summaries so
                families across Ghana can follow school updates comfortably on mobile devices.
              </p>
            </Card>
          </div>

          <Card padded={false}>
            <EmptyState
              title="Guardian records activate in later phases"
              description="No sample children, fees, or notices are loaded in Phase 1. Use the navigation menu to review planned portal sections."
            />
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
              description="This placeholder view establishes the Parent & Guardian Portal structure prior to Phase 2+ feature development."
            />
          </Card>
        </>
      )}
    </PortalShell>
  );
}
