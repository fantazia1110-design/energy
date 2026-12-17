import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  getWarehouseById,
  getWarehouseStock,
  updateWarehouse,
  WarehouseError,
} from '@/lib/warehouse-service';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(request, '/api/warehouses', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null,
) {
  try {
    const { id } = await params;
    const warehouse = await getWarehouseById(database, id, identity?.organizationId);
    const stock = await getWarehouseStock(database, id, identity?.organizationId);
    return NextResponse.json({ success: true, data: { warehouse, stock } });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 404 });
    }
    console.error('Error fetching warehouse:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المستودع' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const updated = await updateWarehouse(db, id, {
      code: body.code,
      name: body.name,
      type: body.type,
      section: body.section !== undefined ? parseSectionValue(body.section) : undefined,
      address: body.address,
      manager: body.manager,
      phone: body.phone,
      notes: body.notes,
      isDefault: body.isDefault,
      isActive: body.isActive,
    });
    return NextResponse.json({ success: true, data: updated, message: 'تم تحديث المستودع' });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error updating warehouse:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث المستودع' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await updateWarehouse(db, id, { isActive: false, isDefault: false });
    return NextResponse.json({ success: true, message: 'تم تعطيل المستودع' });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error deleting warehouse:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تعطيل المستودع' },
      { status: 500 }
    );
  }
}
