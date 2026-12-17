import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { units } from '@/db/schema';
import { and, eq, isNull, or, sql, type SQL } from 'drizzle-orm';
import { orderUnitsBySettings } from '@/lib/unit-order';

export const dynamic = 'force-dynamic';

// GET /api/units
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/units', (_req, database, identity) => readList(database, identity), db);
}

async function readList(database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const rows = await database.select().from(units)
      .where(identity ? or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId)) : undefined).orderBy(units.name);
    /* ترتيب العرض = ترتيب وحدات القياس الافتراضي في الإعدادات،
       وأي وحدات إضافية قديمة تفضل في الآخر بدل ما تختفي. */
    return NextResponse.json({ success: true, data: orderUnitsBySettings(rows) });
  } catch (error) {
    console.error('Error fetching units:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب وحدات القياس' },
      { status: 500 }
    );
  }
}

// POST /api/units  { name: { ar }, symbol, type? }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, symbol, type } = body;

    if (!name || !name.ar || !String(name.ar).trim()) {
      return NextResponse.json(
        { success: false, error: 'اسم الوحدة مطلوب' },
        { status: 400 }
      );
    }
    if (!symbol || !String(symbol).trim()) {
      return NextResponse.json(
        { success: false, error: 'رمز الوحدة مطلوب' },
        { status: 400 }
      );
    }

    // Check if unit already exists with same name
    const existing = await db
      .select()
      .from(units)
      .where(
        eq(sql`lower(${units.name}->>'ar')`, String(name.ar).trim().toLowerCase())
      )
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json({ success: true, data: existing[0], existed: true });
    }

    const unitType = (type === 'weight' || type === 'volume' || type === 'piece' || type === 'percentage') ? type : 'piece';

    const [created] = await db
      .insert(units)
      .values({
        id: uuidv4(),
        name,
        symbol: String(symbol).trim(),
        type: unitType,
        isBase: false,
      })
      .returning();

    return NextResponse.json({
      success: true,
      data: created,
      message: 'تم إضافة الوحدة بنجاح',
    });
  } catch (error) {
    console.error('Error creating unit:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة الوحدة' },
      { status: 500 }
    );
  }
}
