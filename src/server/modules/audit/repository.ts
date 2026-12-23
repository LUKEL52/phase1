import type { AuditLogDto } from '../../../shared/types.ts';
import { getPrismaClient } from '../../db/prisma.ts';
import type { AuditEventInput } from './index.ts';

export interface AuditRepository {
  append(event: AuditEventInput): Promise<AuditLogDto>;
  listPlatformLogs(limit?: number): Promise<AuditLogDto[]>;
  listSchoolLogs(schoolId: string, limit?: number): Promise<AuditLogDto[]>;
}

function parseMetadataJson(raw: string | null): Record<string, string | number | boolean | null> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string | number | boolean | null>;
    }
    return null;
  } catch {
    return null;
  }
}

export class PrismaAuditRepository implements AuditRepository {
  async append(event: AuditEventInput): Promise<AuditLogDto> {
    const prisma = getPrismaClient();
    const row = await prisma.auditLog.create({
      data: {
        actorUserId: event.actorUserId,
        schoolId: event.schoolId,
        action: event.action.slice(0, 100),
        resourceType: event.resourceType.slice(0, 64),
        resourceId: event.resourceId?.slice(0, 64) ?? null,
        metadataJson: event.metadata ? JSON.stringify(event.metadata) : null,
        requestId: event.requestId?.slice(0, 64) ?? null,
      },
      include: {
        actor: { select: { email: true } },
      },
    });

    return {
      id: row.id,
      actorUserId: row.actorUserId,
      actorEmail: row.actor.email,
      schoolId: row.schoolId,
      action: row.action,
      resourceType: row.resourceType,
      resourceId: row.resourceId,
      metadata: parseMetadataJson(row.metadataJson),
      requestId: row.requestId,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async listPlatformLogs(limit = 50): Promise<AuditLogDto[]> {
    const prisma = getPrismaClient();
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const rows = await prisma.auditLog.findMany({
      take: safeLimit,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { email: true } } },
    });
    return rows.map((row) => ({
      id: row.id,
      actorUserId: row.actorUserId,
      actorEmail: row.actor.email,
      schoolId: row.schoolId,
      action: row.action,
      resourceType: row.resourceType,
      resourceId: row.resourceId,
      metadata: parseMetadataJson(row.metadataJson),
      requestId: row.requestId,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async listSchoolLogs(schoolId: string, limit = 50): Promise<AuditLogDto[]> {
    const prisma = getPrismaClient();
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const rows = await prisma.auditLog.findMany({
      where: { schoolId },
      take: safeLimit,
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { email: true } } },
    });
    return rows.map((row) => ({
      id: row.id,
      actorUserId: row.actorUserId,
      actorEmail: row.actor.email,
      schoolId: row.schoolId,
      action: row.action,
      resourceType: row.resourceType,
      resourceId: row.resourceId,
      metadata: parseMetadataJson(row.metadataJson),
      requestId: row.requestId,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
