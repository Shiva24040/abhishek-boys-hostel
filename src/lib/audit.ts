import prisma from './prisma';

export interface AuditLogInput {
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | Record<string, unknown> | null;
  ipAddress?: string | null;
}

/**
 * Writes an entry to audit_logs safely without interrupting the primary request if logging fails.
 */
export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    const serializedDetails =
      input.details === undefined || input.details === null
        ? null
        : typeof input.details === 'string'
        ? input.details
        : JSON.stringify(input.details);

    await prisma.auditLog.create({
      data: {
        actorId: input.actorId || null,
        actorEmail: input.actorEmail || null,
        actorRole: input.actorRole || null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId || null,
        details: serializedDetails,
        ipAddress: input.ipAddress || null,
      },
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

export function getClientIp(request?: Request): string | null {
  if (!request) return null;
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') || null;
}
