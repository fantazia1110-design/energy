import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { currencies } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { sanitizeCurrencySymbol } from '@/lib/currency-symbol';

export const dynamic = 'force-dynamic';

/**
 * مزامنة العملات المحلية مع قاعدة البيانات.
 * POST /api/currencies/sync  body: { currencies: [...], deleteMissing: bool }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const list = Array.isArray(body?.currencies) ? body.currencies : [];
    const deleteMissing = body?.deleteMissing === true;
    if (list.length === 0) {
      return NextResponse.json({ success: true, data: [], message: 'لا توجد عملات للحفظ.' });
    }

    const existingRows = await db.select().from(currencies);
    const keptIds = new Set<string>(existingRows.map((r) => r.id));
    const upserted: Array<{ id: string; code: string }> = [];

    const failed: Array<{ code: string; error: string }> = [];

    for (const c of list) {
      const code = String(c.code || '').trim();
      const nm =
        c.name && typeof c.name === 'object'
          ? c.name
          : { ar: String(c.name || c.code || '') };
      if (!code || !nm.ar) continue;

      try {
        // رمز آمن لترميز WIN1256: الرموز غير المدعومة (₺, ₹ ...) تُطبَّع لكود العملة
        const symbol = sanitizeCurrencySymbol(String(c.symbol || ''), code);
        const rate = String(c.rate || '1').trim() || '1';
        const isDefault = Boolean(c.isDefault);
        const isActive = c.isActive !== false;

        const byCode = existingRows.find(
          (r) => String(r.code).trim().toLowerCase() === code.toLowerCase()
        );

        if (byCode) {
          await db
            .update(currencies)
            .set({
              name: nm,
              symbol,
              rate,
              isDefault,
              isActive,
            })
            .where(eq(currencies.id, byCode.id));
          keptIds.add(byCode.id);
          upserted.push({ id: byCode.id, code });

          if (isDefault) {
            await db
              .update(currencies)
              .set({ isDefault: false })
              .where(sql`${currencies.id} != ${byCode.id} AND ${currencies.isDefault} = true`);
          }
        } else {
          const newId = uuidv4();
          const maxSort = await db
            .select({ v: sql<number>`COALESCE(MAX(${currencies.sortOrder}), -1)` })
            .from(currencies);
          const sortOrder = (Number(maxSort[0]?.v) || -1) + 1;

          await db.insert(currencies).values({
            id: newId,
            code,
            name: nm,
            symbol,
            rate,
            isDefault,
            isActive,
            sortOrder,
          });
          keptIds.add(newId);
          upserted.push({ id: newId, code });

          if (isDefault) {
            await db
              .update(currencies)
              .set({ isDefault: false })
              .where(sql`${currencies.id} != ${newId} AND ${currencies.isDefault} = true`);
          }
        }
      } catch (itemError) {
        // لا نُسقط المزامنة بالكامل بسبب عملة واحدة
        console.error(`Error syncing currency ${code}:`, itemError);
        failed.push({
          code,
          error: itemError instanceof Error ? itemError.message : 'unknown error',
        });
      }
    }

    if (deleteMissing) {
      for (const row of existingRows) {
        if (keptIds.has(row.id)) continue;
        if (row.isDefault) continue;
        const stillRelevant = list.some(
          (c: { code?: string }) =>
            String(c.code || '').trim().toLowerCase() === String(row.code).trim().toLowerCase()
        );
        if (stillRelevant) continue;
        await db.delete(currencies).where(eq(currencies.id, row.id));
      }
    }

    return NextResponse.json({
      success: true,
      data: upserted,
      failed: failed.length > 0 ? failed : undefined,
      message:
        failed.length > 0
          ? `تم حفظ ${upserted.length} عملة، وتعذّر حفظ ${failed.length}.`
          : 'تم حفظ العملات في قاعدة البيانات بنجاح',
    });
  } catch (error) {
    console.error('Error syncing currencies:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حفظ العملات.' },
      { status: 500 }
    );
  }
}
