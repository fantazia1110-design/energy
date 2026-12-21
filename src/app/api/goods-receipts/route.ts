import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { parseSectionValue } from '@/lib/api-section';
import {
  listGoodsReceipts,
  receiveGoods,
  validateTenantReceipt,
  PurchaseError,
  type ReceiveGoodsParams,
} from '@/lib/purchasing-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/goods-receipts', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listGoodsReceipts(database, {
      ...(identity && { organizationId: identity.organizationId }),
      supplierId: sp.get('supplier'),
      poId: sp.get('po'),
      section: parseSectionValue(sp.get('section')),
      limit: sp.get('limit') ? Math.min(500, Math.max(1, parseInt(sp.get('limit') as string, 10) || 100)) : undefined,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching goods receipts:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب إذونات الاستلام' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/goods-receipts', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    if (identity && typeof body.isCredit !== 'boolean') return NextResponse.json({ success: false, error: 'حدد طريقة الاستلام النقدي أو الآجل' }, { status: 400 });
    const params: ReceiveGoodsParams = {
      supplierId: body.supplierId,
      poId: body.poId,
      section: parseSectionValue(body.section),
      receiptDate: body.receiptDate,
      isCredit: Boolean(body.isCredit),
      notes: body.notes,
      organizationId: identity ? identity.organizationId : body.organizationId,
      createdBy: identity ? identity.userId : body.createdBy,
      warehouseId: body.warehouseId || null,
      currencyCode: body.currencyCode,
      discountAmount: body.discountAmount,
      taxAmount: body.taxAmount,
      shippingAmount: body.shippingAmount,
      customsAmount: body.customsAmount,
      lines: Array.isArray(body.lines) ? body.lines : [],
    };

    const result = await database.transaction(async (tx) => {
      if (identity) await validateTenantReceipt(tx, params, identity.organizationId);
      const received = await receiveGoods(tx, params, { strictWarehouse: Boolean(identity) });
      if (!identity) await recordAudit(tx, {
        userId: params.createdBy ?? null,
        organizationId: params.organizationId ?? null,
        action: 'receive',
        entityType: 'goods_receipt',
        entityId: received.receipt.id,
        newData: {
          grnNumber: received.receipt.grnNumber,
          poId: received.receipt.poId,
          total: received.receipt.total,
          isCredit: received.receipt.isCredit,
        },
        ...requestAuditContext(request),
      });
      return received;
    });

    return NextResponse.json({
      success: true,
      data: result.receipt,
      total: result.total.toString(),
      message: 'تم تسجيل الاستلام وتحديث المخزون',
    });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error receiving goods:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تسجيل الاستلام' },
      { status: 500 }
    );
  }
}
