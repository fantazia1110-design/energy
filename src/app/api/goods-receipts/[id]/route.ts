import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { getGoodsReceipt, PurchaseError } from '@/lib/purchasing-service';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(_request, '/api/goods-receipts', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(_request: NextRequest, { params }: { params: Promise<{ id: string }> }, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ success: false }, { status: 400 });
    const data = await getGoodsReceipt(database, id, identity?.organizationId);
    if (data && sectionGuardFails((data as { section?: string | null }).section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'إذن الاستلام غير موجود' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error fetching goods receipt:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب إذن الاستلام' },
      { status: 500 }
    );
  }
}
