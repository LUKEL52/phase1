import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isValidEmail,
  isValidSchoolCode,
  isValidUuid,
  validateSchoolDraft,
} from '../src/shared/validation.ts';
import { resolveTenantContext } from '../src/server/middleware/tenantContext.ts';
import type { RequestWithAuth } from '../src/server/middleware/requireAuth.ts';
import { canAccessPortal, hasRoleInMembership } from '../src/server/modules/rbac/index.ts';
import { buildTenantPhotoKey } from '../src/server/modules/storage/index.ts';
import type { Response } from 'express';

const SCHOOL_A = '11111111-1111-4111-8111-111111111111';
const SCHOOL_B = '22222222-2222-4222-8222-222222222222';

describe('Shared input validation', () => {
  it('validates UUIDs, emails, and school codes safely', () => {
    assert.equal(isValidUuid(SCHOOL_A), true);
    assert.equal(isValidUuid('not-a-uuid'), false);
    assert.equal(isValidEmail('admin@school.edu.gh'), true);
    assert.equal(isValidEmail('invalid-email'), false);
    assert.equal(isValidSchoolCode('ACC-001'), true);
    assert.equal(isValidSchoolCode('a'), false);
  });

  it('rejects incomplete school onboarding drafts and returns field errors', () => {
    const result = validateSchoolDraft({
      name: 'A',
      code: '!',
      region: '',
      contactEmail: 'wrong',
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.name);
    assert.ok(result.errors.code);
    assert.ok(result.errors.region);
    assert.ok(result.errors.contactEmail);
  });

  it('normalizes valid school onboarding drafts', () => {
    const result = validateSchoolDraft({
      name: '  Example Basic School  ',
      code: 'ebs-01',
      region: 'Greater Accra',
      contactEmail: 'ADMIN@EXAMPLE.EDU.GH',
    });
    assert.equal(result.ok, true);
    assert.deepEqual(result.value, {
      name: 'Example Basic School',
      code: 'EBS-01',
      region: 'Greater Accra',
      contactEmail: 'admin@example.edu.gh',
    });
  });
});

describe('Tenant isolation guard', () => {
  function runGuard(req: Partial<RequestWithAuth>) {
    let capturedError: unknown = null;
    const mockReq = {
      header: (name: string) => {
        const headers = (req as { headers?: Record<string, string> }).headers ?? {};
        return headers[name.toLowerCase()];
      },
      auth: req.auth,
    } as RequestWithAuth;

    resolveTenantContext(mockReq, {} as Response, (err?: unknown) => {
      capturedError = err ?? null;
    });

    return { req: mockReq, error: capturedError as { statusCode?: number; code?: string } | null };
  }

  it('fails closed when no active school membership exists', () => {
    const { error } = runGuard({ auth: undefined });
    assert.equal(error?.statusCode, 403);
    assert.equal(error?.code, 'TENANT_MEMBERSHIP_REQUIRED');
  });

  it('rejects browser header attempting to override school_id', () => {
    const { error } = runGuard({
      headers: { 'x-school-id': SCHOOL_B },
      auth: {
        userId: 'user-1',
        email: 'staff@example.edu.gh',
        memberships: [],
        activeMembership: {
          id: 'mem-1',
          userId: 'user-1',
          schoolId: SCHOOL_A,
          scope: 'school',
          roleKeys: ['headteacher'],
          status: 'active',
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      },
    } as Partial<RequestWithAuth>);

    assert.equal(error?.statusCode, 403);
    assert.equal(error?.code, 'TENANT_MISMATCH');
  });

  it('sets server-derived tenantContext when membership matches', () => {
    const { req, error } = runGuard({
      headers: { 'x-school-id': SCHOOL_A },
      auth: {
        userId: 'user-1',
        email: 'staff@example.edu.gh',
        memberships: [],
        activeMembership: {
          id: 'mem-1',
          userId: 'user-1',
          schoolId: SCHOOL_A,
          scope: 'school',
          roleKeys: ['teacher', 'parent_guardian'],
          status: 'active',
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      },
    } as Partial<RequestWithAuth>);

    assert.equal(error, null);
    assert.equal(req.tenantContext?.schoolId, SCHOOL_A);
    assert.deepEqual(req.tenantContext?.roles, ['teacher', 'parent_guardian']);
  });
});

describe('RBAC and storage key helpers', () => {
  it('supports multi-role active memberships and rejects revoked memberships', () => {
    const active = {
      id: 'mem-1',
      userId: 'u-1',
      schoolId: SCHOOL_A,
      scope: 'school' as const,
      roleKeys: ['teacher' as const, 'parent_guardian' as const],
      status: 'active' as const,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    };
    const revoked = { ...active, status: 'revoked' as const };

    assert.equal(hasRoleInMembership(active, 'teacher'), true);
    assert.equal(hasRoleInMembership(active, 'parent_guardian'), true);
    assert.equal(hasRoleInMembership(active, 'accountant'), false);
    assert.equal(canAccessPortal(revoked, ['teacher']), false);
  });

  it('builds tenant-isolated photo object keys', () => {
    assert.equal(
      buildTenantPhotoKey(SCHOOL_A, 'student', 'stu-42', 'jpg'),
      `schools/${SCHOOL_A}/students/stu-42.jpg`,
    );
  });
});
