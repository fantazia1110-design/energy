import { NextRequest, NextResponse } from 'next/server';
import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { centralAuditLogs } from '@/db/schema';
import { getSessionFromRequest } from '@/lib/auth';
import { requireUserPermission } from '@/lib/user-admin-guard';

export const dynamic = 'force-dynamic';

/**
 * GET /api/v1/audit — سجل التدقيق المركزي (central_audit_logs).
 *
 * يقرأ آخر 100 إجراء من التحكم المركزي (reset / update_fx / sync_fx_usd /
 * add_unit / toggle_seat / save_view_pref ...) مع المنفّذ والتوقيت والتفاصيل.
 * الصلاحية: settings:view.
 */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح — سجل الدخول' }, { status: 401 });
  }

  const guard = await requireUserPermission(request, 'settings:view');
  if (!guard.ok) return guard.response;

  try {
    const rows = await db
      .select({
        id: centralAuditLogs.id,
        action: centralAuditLogs.action,
        target: centralAuditLogs.target,
        detail: centralAuditLogs.detail,
        ipAddress: centralAuditLogs.ipAddress,
        createdAt: centralAuditLogs.createdAt,
        userId: centralAuditLogs.userId,
      })
      .from(centralAuditLogs)
      .orderBy(desc(centralAuditLogs.createdAt))
      .limit(100);

    return NextResponse.json({ success: true, count: rows.length, entries: rows });
  } catch (error) {
    console.error('Error reading central_audit_logs:', error);
    return NextResponse.json({ success: false, error: 'تعذر قراءة سجل التدقيق المركزي' }, { status: 500 });
  }
}
