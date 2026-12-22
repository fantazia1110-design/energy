import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { parseSectionValue, requestedSection, sectionGuardFails } from '@/lib/api-section';
import { goodsReceipts } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { PurchaseError } from '@/lib/purchasing-service';
import { createPurchaseReturn, listPurchaseReturns } from '@/lib/purchase-returns-service';
import { InventoryError } from '@/lib/inventory-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/purchase-returns', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listPurchaseReturns(database, {
      ...(identity && { organizationId: identity.organizationId }),
      supplierId: sp.get('supplier'),
      receiptId: sp.get('receipt'),
      section: parseSectionValue(sp.get('section')),
      limit: sp.get('limit') ? Math.min(500, Math.max(1, parseInt(sp.get('limit') as string, 10) || 100)) : undefined,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching purchase returns:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء جلب مرتجعات المشتريات' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/purchase-returns', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    // إذن استلام من قسم آخر لا يُرتجع من صفحة هذا القسم.
    const wanted = requestedSection(request) ?? parseSectionValue(body.section);
    if (wanted && body.receiptId) {
      const [receipt] = await database.select({ section: goodsReceipts.section })
        .from(goodsReceipts).where(eq(goodsReceipts.id, body.receiptId)).limit(1);
      if (receipt && sectionGuardFails(receipt.section, wanted)) {
        return NextResponse.json({ success: false, error: 'إذن الاستلام غير موجود' }, { status: 404 });
      }
    }
    const result = await database.transaction(async (tx) => {
      const created = await createPurchaseReturn(tx, {
        receiptId: body.receiptId,
        lines: Array.isArray(body.lines) ? body.lines : [],
        refundMethod: body.refundMethod,
        landedRecovered: Boolean(body.landedRecovered),
        returnDate: body.returnDate,
        reason: body.reason,
        notes: body.notes,
        organizationId: identity ? identity.organizationId : body.organizationId,
        createdBy: identity ? identity.userId : body.createdBy,
      }, { strictWarehouse: Boolean(identity) });
      if (!identity) await recordAudit(tx, {
        userId: body.createdBy ?? null,
        organizationId: body.organizationId ?? null,
        action: 'return',
        entityType: 'purchase_return',
        entityId: created.purchaseReturn.id,
        newData: {
          returnNumber: created.purchaseReturn.returnNumber,
          receiptId: created.purchaseReturn.receiptId,
          total: created.purchaseReturn.total,
          balanceApplied: created.balanceApplied,
          refundAmount: created.refundAmount,
        },
        ...requestAuditContext(request),
      });
      return created;
    });
    return NextResponse.json({
      success: true,
      data: result.purchaseReturn,
      balanceApplied: result.balanceApplied,
      refundAmount: result.refundAmount,
      message: 'تم تسجيل مرتجع المشتريات وعكس المخزون ورصيد المورد',
    }, { status: 201 });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json({ success: false, error: error.message, details: error.details }, { status: error.status });
    }
    if (error instanceof InventoryError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error creating purchase return:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء تسجيل مرتجع المشتريات' }, { status: 500 });
  }
}
