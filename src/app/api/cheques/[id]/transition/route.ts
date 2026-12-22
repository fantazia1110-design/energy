import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { ChequeError, transitionCheque } from '@/lib/cheques-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { cheques } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

// POST /api/cheques/[id]/transition { action: 'clear' | 'bounce' | 'cancel', date?, reason? }
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return isolatedTenantMutation(request, '/api/cheques', id, (req, database, identity) => transition(req, id, database, identity), db);
}

async function transition(
  request: NextRequest,
  id: string,
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null
) {
  try {
    const body = await request.json();
    const [guardRow] = await database.select({ section: cheques.section }).from(cheques).where(eq(cheques.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'الشيك غير موجود' }, { status: 404 });
    }
    const cheque = await database.transaction(async (tx) => {
      const updated = await transitionCheque(tx, id, {
        action: body.action,
        date: body.date,
        reason: body.reason,
        organizationId: identity ? identity.organizationId : body.organizationId,
        createdBy: identity ? identity.userId : body.createdBy,
      });
      if (!identity) await recordAudit(tx, {
        userId: body.createdBy ?? null,
        organizationId: body.organizationId ?? null,
        action: 'update',
        entityType: 'cheque',
        entityId: updated.id,
        newData: { action: body.action, status: updated.status, chequeNumber: updated.chequeNumber },
        ...requestAuditContext(request),
      });
      return updated;
    });
    const messages: Record<string, string> = {
      cleared: cheque.direction === 'issued' ? 'تم صرف الشيك من البنك' : 'تم تحصيل الشيك في البنك',
      bounced: 'تم تسجيل ارتداد الشيك وإعادة رصيد الطرف',
      cancelled: 'تم إلغاء الشيك وإعادة رصيد الطرف',
    };
    return NextResponse.json({
      success: true,
      data: cheque,
      message: messages[cheque.status] || 'تم تحديث الشيك',
    });
  } catch (error) {
    if (error instanceof ChequeError) {
      return NextResponse.json({ success: false, error: error.message, details: error.details }, { status: error.status });
    }
    console.error('Error transitioning cheque:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء تحديث الشيك' }, { status: 500 });
  }
}
