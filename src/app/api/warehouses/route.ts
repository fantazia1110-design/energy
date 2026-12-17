import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  listWarehouses,
  createWarehouse,
  WarehouseError,
} from '@/lib/warehouse-service';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/warehouses', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listWarehouses(database, {
      section: sp.get('section'),
      search: sp.get('search'),
      includeInactive: sp.get('includeInactive') === 'true',
      ...(identity && { organizationId: identity.organizationId }),
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching warehouses:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المستودعات' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/warehouses', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    const section = parseSectionValue(body.section);
    const created = await createWarehouse(database, {
      organizationId: identity?.organizationId ?? body.organizationId ?? null,
      code: body.code || null,
      name: body.name,
      type: body.type || 'main',
      section,
      address: body.address || null,
      manager: body.manager || null,
      phone: body.phone || null,
      notes: body.notes || null,
      isDefault: Boolean(body.isDefault),
    }, { tenantOrganizationId: identity?.organizationId });
    return NextResponse.json({
      success: true,
      data: { ...created, name: created.name },
      message: 'تم إضافة المستودع بنجاح',
    });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error creating warehouse:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة المستودع' },
      { status: 500 }
    );
  }
}
