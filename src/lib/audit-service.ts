import { auditLogs } from '@/db/schema';
import type { DbExecutor } from './server-db';

/** أنواع العمليات المسجّلة في سجل التدقيق (نصية للحفاظ على المرونة) */
export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'archive'
  | 'approve'
  | 'cancel'
  | 'complete'
  | 'post'
  | 'transfer'
  | 'pay'
  | 'receive'
  | 'sell'
  | 'return'
  | 'login'
  | 'logout'
  | (string & {});

export interface AuditRecordInput {
  userId?: string | null;
  organizationId?: string | null;
  action: AuditAction;
  entityType: string;
  /** يجب أن يكون UUID صالحاً لجدول audit_logs، وإلا يُتجاهل */
  entityId?: string | null;
  oldData?: unknown;
  newData?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function asUuidOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  return UUID_RE.test(value) ? value : null;
}

/**
 * يسجّل عملية في سجل التدقيق داخل نفس معاملة العملية الأصلية (atomic).
 * لا يُسقط العملية التجارية إذا فشل التسجيل (يُكتفى بالتنبيه في السجل).
 */
export async function recordAudit(
  tx: DbExecutor,
  input: AuditRecordInput
): Promise<void> {
  try {
    await tx.insert(auditLogs).values({
      organizationId: asUuidOrNull(input.organizationId),
      userId: asUuidOrNull(input.userId),
      action: String(input.action).slice(0, 50),
      entityType: String(input.entityType).slice(0, 50),
      entityId: asUuidOrNull(input.entityId),
      oldData: input.oldData ?? null,
      newData: input.newData ?? null,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    });
  } catch (error) {
    console.error('recordAudit failed:', error);
  }
}

/** يستخرج سياق الطلب (IP + User-Agent) لتسجيله في سجل التدقيق */
export function requestAuditContext(request: {
  headers: { get(name: string): string | null };
}): { ipAddress: string | null; userAgent: string | null } {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0]!.trim() : request.headers.get('x-real-ip');
  return {
    ipAddress: ip || null,
    userAgent: request.headers.get('user-agent'),
  };
}
