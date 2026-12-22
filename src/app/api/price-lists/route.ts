import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { priceLists, priceListItems, products } from '@/db/schema';
import { and, eq, inArray, isNull, or } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';
import { parsePriceListInput } from '@/lib/price-list-input';

export const dynamic = 'force-dynamic';

// GET /api/price-lists?section=&kind= — القوائم مع بنودها (شرائح الكمية).
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/price-lists', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const section = parseSectionValue(request.nextUrl.searchParams.get('section'));
    const kind = request.nextUrl.searchParams.get('kind');
    const lists = await database.select().from(priceLists).where(and(
      section ? or(eq(priceLists.section, section), isNull(priceLists.section)) : undefined,
      kind ? eq(priceLists.kind, kind) : undefined,
      identity ? or(eq(priceLists.organizationId, identity.organizationId), isNull(priceLists.organizationId)) : undefined,
    )).orderBy(priceLists.createdAt);
    const items = lists.length
      ? await database.select().from(priceListItems)
          .where(inArray(priceListItems.priceListId, lists.map((l) => l.id)))
          .orderBy(priceListItems.minQuantity)
      : [];
    return NextResponse.json({
      success: true,
      data: lists.map((list) => ({ ...list, items: items.filter((i) => i.priceListId === list.id) })),
    });
  } catch (error) {
    console.error('Error fetching price lists:', error);
    return NextResponse.json({ success: false, error: 'تعذر تحميل قوائم الأسعار' }, { status: 500 });
  }
}

// POST /api/price-lists — إنشاء قائمة ببنودها في معاملة واحدة.
export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/price-lists', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const parsed = parsePriceListInput(await request.json());
    if ('error' in parsed) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    const input = parsed.value;

    const created = await database.transaction(async (tx) => {
      if (input.items.length) {
        const productIds = [...new Set(input.items.map((i) => i.productId))];
        const found = await tx.select({ id: products.id, section: products.section }).from(products)
          .where(inArray(products.id, productIds));
        if (found.length !== productIds.length) {
          throw Object.assign(new Error('أحد منتجات قائمة الأسعار غير موجود'), { status: 400 });
        }
        if (input.section && found.some((prod) => prod.section && prod.section !== input.section)) {
          throw Object.assign(new Error('أحد المنتجات من قسم آخر غير قسم قائمة الأسعار'), { status: 400 });
        }
      }
      // افتراضية واحدة لكل (نوع، قسم): إلغاء افتراضية القوائم المماثلة أولاً.
      if (input.isDefault) {
        await tx.update(priceLists).set({ isDefault: false, updatedAt: new Date() }).where(and(
          eq(priceLists.kind, input.kind),
          input.section ? eq(priceLists.section, input.section) : isNull(priceLists.section),
          eq(priceLists.isDefault, true),
          identity ? eq(priceLists.organizationId, identity.organizationId) : isNull(priceLists.organizationId),
        ));
      }
      const now = new Date();
      const [list] = await tx.insert(priceLists).values({
        id: uuidv4(),
        ...(identity && { organizationId: identity.organizationId }),
        section: input.section,
        name: input.name,
        kind: input.kind,
        isDefault: input.isDefault,
        isActive: input.isActive,
        effectiveFrom: input.effectiveFrom,
        effectiveTo: input.effectiveTo,
        notes: input.notes,
        createdAt: now,
        updatedAt: now,
      }).returning();
      const items = input.items.length
        ? await tx.insert(priceListItems).values(input.items.map((item) => ({
            id: uuidv4(), priceListId: list.id, ...item, createdAt: now, updatedAt: now,
          }))).returning()
        : [];
      return { ...list, items };
    });
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 400) {
      return NextResponse.json({ success: false, error: (error as Error).message }, { status: 400 });
    }
    console.error('Error creating price list:', error);
    return NextResponse.json({ success: false, error: 'تعذر إنشاء قائمة الأسعار' }, { status: 500 });
  }
}
