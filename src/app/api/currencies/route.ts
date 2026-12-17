import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { currencies } from '@/db/schema';
import { eq, isNull, or, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// GET /api/currencies — كل العملات مرتبة (الافتراضية أولاً)
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/currencies', (_req, database, identity) => readList(database, identity), db);
}

async function readList(database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const rows = await database
      .select()
      .from(currencies)
      .where(identity ? or(eq(currencies.organizationId, identity.organizationId), isNull(currencies.organizationId)) : undefined)
      .orderBy(sql`${currencies.isDefault} desc, ${currencies.sortOrder} asc, ${currencies.code} asc`);
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching currencies:', error);
    return NextResponse.json({ success: false, error: 'تعذر تحميل العملات.' }, { status: 500 });
  }
}

// POST /api/currencies — إنشاء عملة جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const code = String(body?.code || '').trim();
    const name = body?.name && typeof body.name === 'object' ? body.name : { ar: String(body?.name || '') };
    const symbol = String(body?.symbol || '').trim();
    const rateRaw = body?.rate;
    const rate = typeof rateRaw === 'number' ? String(rateRaw) : String(rateRaw || '1').trim() || '1';
    const isDefault = Boolean(body?.isDefault);
    const isActive = body?.isActive !== false;

    if (!code || !name.ar) {
      return NextResponse.json({ success: false, error: 'كود العملة واسمها مطلوبان.' }, { status: 400 });
    }
    if (!symbol) {
      return NextResponse.json({ success: false, error: 'رمز العملة مطلوب.' }, { status: 400 });
    }

    const duplicate = await db
      .select({ id: currencies.id })
      .from(currencies)
      .where(sql`lower(${currencies.code}) = lower(${code})`)
      .limit(1);
    if (duplicate.length > 0) {
      return NextResponse.json({ success: false, error: 'يوجد عملة بنفس الكود مسبقاً.' }, { status: 409 });
    }

    const maxSort = await db
      .select({ v: sql<number>`COALESCE(MAX(${currencies.sortOrder}), -1)` })
      .from(currencies);
    const sortOrder = (Number(maxSort[0]?.v) || -1) + 1;

    if (isDefault) {
      await db.update(currencies).set({ isDefault: false }).where(eq(currencies.isDefault, true));
    }

    const [created] = await db
      .insert(currencies)
      .values({
        id: uuidv4(),
        code,
        name,
        symbol,
        rate,
        isDefault,
        isActive,
        sortOrder,
      })
      .returning();

    return NextResponse.json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating currency:', error);
    return NextResponse.json({ success: false, error: 'تعذر إنشاء العملة.' }, { status: 500 });
  }
}
