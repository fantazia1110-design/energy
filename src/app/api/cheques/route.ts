import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { parseSectionValue } from '@/lib/api-section';
import { ChequeError, createCheque, listCheques } from '@/lib/cheques-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/cheques', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listCheques(database, {
      ...(identity && { organizationId: identity.organizationId }),
      direction: sp.get('direction'),
      status: sp.get('status'),
      supplierId: sp.get('supplier'),
      customerId: sp.get('customer'),
      section: parseSectionValue(sp.get('section')),
      dueBefore: sp.get('dueBefore'),
      limit: sp.get('limit') ? Math.min(500, Math.max(1, parseInt(sp.get('limit') as string, 10) || 100)) : undefined,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching cheques:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء جلب الشيكات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/cheques', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    const cheque = await database.transaction(async (tx) => {
      const created = await createCheque(tx, {
        direction: body.direction,
        chequeNumber: body.chequeNumber,
        bankName: body.bankName,
        branchName: body.branchName,
        amount: body.amount,
        currencyCode: body.currencyCode,
        issueDate: body.issueDate,
        dueDate: body.dueDate,
        supplierId: body.supplierId,
        customerId: body.customerId,
        section: parseSectionValue(body.section),
        referenceType: body.referenceType,
        referenceId: body.referenceId,
        notes: body.notes,
        organizationId: identity ? identity.organizationId : body.organizationId,
        createdBy: identity ? identity.userId : body.createdBy,
      });
      if (!identity) await recordAudit(tx, {
        userId: body.createdBy ?? null,
        organizationId: body.organizationId ?? null,
        action: 'create',
        entityType: 'cheque',
        entityId: created.id,
        newData: {
          direction: created.direction,
          chequeNumber: created.chequeNumber,
          amount: created.amount,
          dueDate: created.dueDate,
        },
        ...requestAuditContext(request),
      });
      return created;
    });
    return NextResponse.json({
      success: true,
      data: cheque,
      message: cheque.direction === 'issued' ? 'تم إصدار الشيك وخصمه من رصيد المورد' : 'تم استلام الشيك وخصمه من رصيد العميل',
    }, { status: 201 });
  } catch (error) {
    if (error instanceof ChequeError) {
      return NextResponse.json({ success: false, error: error.message, details: error.details }, { status: error.status });
    }
    console.error('Error creating cheque:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء تسجيل الشيك' }, { status: 500 });
  }
}
