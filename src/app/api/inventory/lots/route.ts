import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { parseSectionValue } from '@/lib/api-section';
import { listLotsWithAlerts } from '@/lib/lot-service';
import type { LotItemType } from '@/lib/lot-fefo';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ITEM_TYPES = new Set(['raw_material', 'product', 'packaging']);
const STATUSES = new Set(['active', 'depleted', 'quarantined', 'disposed']);

/**
 * GET /api/inventory/lots — اللوتات وتنبيهات الصلاحية (هجرة 023).
 * مرشحات: itemType, itemId, warehouseId, section, status,
 * expiringWithinDays (تشمل المنتهية), expiredOnly=1, includeDepleted=1,
 * warnDays (افتراضي 30), limit, page. الترتيب FEFO: الأقرب انتهاءً أولاً.
 * الرد: data + summary (expired/critical/warning/noExpiry) + pagination.
 */
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/inventory/lots', readLots, db);
}

async function readLots(
  request: NextRequest,
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null,
) {
  try {
    const params = request.nextUrl.searchParams;
    const itemType = params.get('itemType');
    const itemId = params.get('itemId');
    const warehouseId = params.get('warehouseId');
    const status = params.get('status');
    const rawSection = params.get('section');
    const section = parseSectionValue(rawSection);
    const expiringRaw = params.get('expiringWithinDays');
    const warnRaw = params.get('warnDays');
    const limitRaw = params.get('limit');
    const pageRaw = params.get('page');

    const bad =
      (rawSection && !section) ||
      (itemType && !ITEM_TYPES.has(itemType)) ||
      (status && !STATUSES.has(status)) ||
      (itemId && !UUID.test(itemId)) ||
      (warehouseId && !UUID.test(warehouseId)) ||
      (expiringRaw !== null && !/^\d{1,4}$/.test(expiringRaw)) ||
      (warnRaw !== null && !/^\d{1,4}$/.test(warnRaw)) ||
      (limitRaw !== null && (!/^\d{1,4}$/.test(limitRaw) || Number(limitRaw) < 1)) ||
      (pageRaw !== null && (!/^\d{1,6}$/.test(pageRaw) || Number(pageRaw) < 1));
    if (bad) {
      return NextResponse.json(
        { success: false, error: 'مرشحات اللوتات غير صالحة' },
        { status: 400 },
      );
    }

    const result = await listLotsWithAlerts(database, {
      itemType: (itemType as LotItemType) || null,
      itemId,
      warehouseId,
      section,
      status,
      // وضع العزل: لوتات الشركة فقط (مثل حركات المخزون، لا لوتات بلا مالك)
      organizationId: identity ? identity.organizationId : null,
      expiringWithinDays: expiringRaw === null ? null : Number(expiringRaw),
      expiredOnly: params.get('expiredOnly') === '1',
      includeDepleted: params.get('includeDepleted') === '1',
      warnDays: warnRaw === null ? 30 : Number(warnRaw),
      limit: limitRaw === null ? 500 : Number(limitRaw),
      page: pageRaw === null ? 1 : Number(pageRaw),
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('Error fetching stock lots:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب اللوتات' },
      { status: 500 },
    );
  }
}
