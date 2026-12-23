import { useState } from 'react';
import { PortalShell, type PortalNavItem } from '../components/layout/PortalShell.tsx';
import { Card, EmptyState, PageHeader } from '../components/ui/index.ts';
import type { PortalId } from '../shared/types.ts';

const NAV_ITEMS: PortalNavItem[] = [
  { id: 'overview', label: 'Overview', section: 'Teaching Workspace' },
  { id: 'classes', label: 'My Classes & Subjects', section: 'Teaching Workspace' },
  { id: 'assessments', label: 'Examinations & Score Entry', section: 'Academics' },
  { id: 'reports', label: 'Report Cards', section: 'Academics' },
  { id: 'students', label: 'Student Directory', section: 'Academics' },
  { id: 'messages', label: 'Notices & Exam Updates', section: 'Communication' },
];

const PLACEHOLDER_COPY: Record<string, { phase: string; title: string; description: string }> = {
  classes: {
    phase: 'Phase 3',
    title: 'My Classes & Subjects',
    description: 'View only the classes, streams, and subjects assigned to your verified teaching membership.',
  },
  assessments: {
    phase: 'Phase 4',
    title: 'Examinations & Score Entry',
    description: 'Continuous assessment entry, examination marks, and grade submissions before approval.',
  },
  reports: {
    phase: 'Phase 4',
    title: 'Report Cards',
    description: 'Enter subject and class teacher remarks for terminal report card preparation.',
  },
  students: {
    phase: 'Phase 3',
    title: 'Student Directory',
    description: 'Profiles and academic context strictly for students enrolled in your assigned classes.',
  },
  messages: {
    phase: 'Phase 6',
    title: 'Notices & Exam Updates',
    description: 'Class-level announcements, examination schedules, and approved guardian notices.',
  },
};

export function TeacherPortal({
  onSwitchPortal,
}: {
  onSwitchPortal: (target: PortalId | 'selector') => void;
}) {
  const [activeNav, setActiveNav] = useState('overview');
  const detail = PLACEHOLDER_COPY[activeNav];

  return (
    <PortalShell
      portalId="teacher"
      portalName="Teacher Portal"
      roleContextLabel="Teaching Staff Shell"
      navItems={NAV_ITEMS}
      activeNavId={activeNav}
      onSelectNav={setActiveNav}
      onSwitchPortal={onSwitchPortal}
    >
      {activeNav === 'overview' ? (
        <>
          <PageHeader
            meta="Portal 03 · Placeholder Layout Shell"
            title="Teacher Portal"
            description="Focused classroom workspace for assigned classes, examination score entry, terminal report card remarks, and examination notices."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card title="Scoped classroom access">
              <p className="text-sm text-slate-600 leading-relaxed">
                Teachers only see students, examination schedules, and score sheets linked to their
                active class and subject allocations within their school.
              </p>
            </Card>
            <Card title="Multi-role friendly">
              <p className="text-sm text-slate-600 leading-relaxed">
                A teacher who also has a child enrolled at the same school or another participating
                school can switch seamlessly between verified memberships using one account.
              </p>
            </Card>
          </div>

          <Card padded={false}>
            <EmptyState
              title="Classroom tools activate in Phases 3 and 4"
              description="No sample classes or marks are shown in Phase 1. Select items in the sidebar to inspect the planned Teacher Portal structure."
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
              description="This placeholder view establishes the Teacher Portal layout and navigation before backend workflows are built."
            />
          </Card>
        </>
      )}
    </PortalShell>
  );
}
