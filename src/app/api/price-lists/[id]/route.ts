import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { priceLists, priceListItems, products } from '@/db/schema';
import { and, eq, inArray, isNull, ne } from 'drizzle-orm';
import { parsePriceListInput } from '@/lib/price-list-input';

export const dynamic = 'force-dynamic';

// PUT /api/price-lists/[id] — تحديث القائمة واستبدال بنودها كاملة في معاملة واحدة.
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return isolatedTenantMutation(request, '/api/price-lists', id, (req, database) => updateOne(req, id, database), db);
}

async function updateOne(request: NextRequest, id: string, database: NodePgDatabase) {
  try {
    const parsed = parsePriceListInput(await request.json());
    if ('error' in parsed) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    const input = parsed.value;

    const updated = await database.transaction(async (tx) => {
      const [existing] = await tx.select({ id: priceLists.id }).from(priceLists)
        .where(eq(priceLists.id, id)).for('update').limit(1);
      if (!existing) throw Object.assign(new Error('قائمة الأسعار غير موجودة'), { status: 404 });
      if (input.items.length) {
        const productIds = [...new Set(input.items.map((i) => i.productId))];
        const found = await tx.select({ id: products.id }).from(products)
          .where(inArray(products.id, productIds));
        if (found.length !== productIds.length) {
          throw Object.assign(new Error('أحد منتجات قائمة الأسعار غير موجود'), { status: 400 });
        }
      }
      if (input.isDefault) {
        await tx.update(priceLists).set({ isDefault: false, updatedAt: new Date() }).where(and(
          eq(priceLists.kind, input.kind),
          input.section ? eq(priceLists.section, input.section) : isNull(priceLists.section),
          eq(priceLists.isDefault, true),
          ne(priceLists.id, id),
        ));
      }
      const now = new Date();
      const [list] = await tx.update(priceLists).set({
        section: input.section,
        name: input.name,
        kind: input.kind,
        isDefault: input.isDefault,
        isActive: input.isActive,
        effectiveFrom: input.effectiveFrom,
        effectiveTo: input.effectiveTo,
        notes: input.notes,
        updatedAt: now,
      }).where(eq(priceLists.id, id)).returning();
      await tx.delete(priceListItems).where(eq(priceListItems.priceListId, id));
      const items = input.items.length
        ? await tx.insert(priceListItems).values(input.items.map((item) => ({
            id: uuidv4(), priceListId: id, ...item, createdAt: now, updatedAt: now,
          }))).returning()
        : [];
      return { ...list, items };
    });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 400 || status === 404) {
      return NextResponse.json({ success: false, error: (error as Error).message }, { status });
    }
    console.error('Error updating price list:', error);
    return NextResponse.json({ success: false, error: 'تعذر تحديث قائمة الأسعار' }, { status: 500 });
  }
}

// DELETE /api/price-lists/[id] — تعطيل منطقي: الفواتير القديمة تشير للقائمة.
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return isolatedTenantMutation(request, '/api/price-lists', id, async (_req, database) => {
    try {
      const [updated] = await database.update(priceLists)
        .set({ isActive: false, isDefault: false, updatedAt: new Date() })
        .where(eq(priceLists.id, id)).returning();
      if (!updated) {
        return NextResponse.json({ success: false, error: 'قائمة الأسعار غير موجودة' }, { status: 404 });
      }
      return NextResponse.json({ success: true, data: updated });
    } catch (error) {
      console.error('Error deactivating price list:', error);
      return NextResponse.json({ success: false, error: 'تعذر تعطيل قائمة الأسعار' }, { status: 500 });
    }
  }, db);
}
