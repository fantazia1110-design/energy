import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { settings } from '@/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

export const dynamic = 'force-dynamic';
const keyFor = (section: string | null) => `warehouse_sections:${section || 'all'}`;

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/warehouse-sections', readList, db);
}
async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const key = keyFor(request.nextUrl.searchParams.get('section'));
    const orgId = identity?.organizationId ?? null;
    const rows = await database.select().from(settings).where(and(eq(settings.key, key), orgId ? eq(settings.organizationId, orgId) : isNull(settings.organizationId)));
    const value = rows[0]?.value;
    return NextResponse.json({ success: true, data: Array.isArray(value) ? value : [] });
  } catch (error) {
    console.error('Error fetching warehouse sections:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء جلب أقسام المخزن' }, { status: 500 });
  }
}
export async function PUT(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/warehouse-sections', null, saveList, db);
}
async function saveList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    const list = Array.isArray(body.data) ? body.data.slice(0, 100) : null;
    if (!list) return NextResponse.json({ success: false, error: 'بيانات الأقسام غير صحيحة' }, { status: 400 });
    const clean = list.map((s: Record<string, unknown>) => ({
      id: String(s.id || '').slice(0, 60),
      name: String(s.name || '').slice(0, 80),
      desc: String(s.desc || '').slice(0, 120),
      img: typeof s.img === 'string' && (s.img.startsWith('/images/') || s.img.startsWith('data:image/')) ? s.img.slice(0, 400000) : '/images/3d/d-stock.png',
      tone: String(s.tone || 'blue').slice(0, 20),
      itemType: ['raw_material', 'product', 'packaging', 'all'].includes(String(s.itemType)) ? String(s.itemType) : 'all',
    })) .filter((s: { id: string; name: string }) => s.id && s.name);
    const key = keyFor(typeof body.section === 'string' ? body.section : null);
    const orgId = identity?.organizationId ?? null;
    const [existing] = await database.select({ id: settings.id }).from(settings)
      .where(and(eq(settings.key, key), orgId ? eq(settings.organizationId, orgId) : isNull(settings.organizationId))).limit(1);
    if (existing) {
      await database.update(settings).set({ value: clean, updatedAt: new Date() }).where(eq(settings.id, existing.id));
    } else {
      await database.insert(settings).values({ key, value: clean, organizationId: orgId });
    }
    return NextResponse.json({ success: true, data: clean, message: 'تم حفظ أقسام المخزن' });
  } catch (error) {
    console.error('Error saving warehouse sections:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء حفظ أقسام المخزن' }, { status: 500 });
  }
}
