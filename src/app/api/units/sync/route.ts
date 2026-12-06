import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { units } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

const TYPE_VALUES = ['weight', 'volume', 'piece', 'percentage'] as const;
type UnitTypeValue = (typeof TYPE_VALUES)[number];

function toUnitType(raw: string): UnitTypeValue {
  if ((TYPE_VALUES as readonly string[]).includes(raw)) return raw as UnitTypeValue;
  if (raw === 'count') return 'piece';
  return 'piece';
}

/**
 * يحفظ قائمة الوحدات المحلية في قاعدة البيانات لتظهر عبر /api/units في كل شاشات
 * البرنامج. لا يحذف الوحدات المستخدمة في سجلات أخرى، ويضيف/يحدّث البقية.
 *
 * POST /api/units/sync  body: { units: [{ id?, name, symbol, type, isBase, conversionFactor }] }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const list = Array.isArray(body?.units) ? body.units : [];
    const deleteMissing = body?.deleteMissing === true;
    if (list.length === 0) {
      return NextResponse.json({ success: true, data: [], message: 'لا توجد وحدات للحفظ' });
    }

    const existingRows = await db.select().from(units);
    const keptIds = new Set<string>(existingRows.map((r) => r.id));

    const upserted: Array<{ id: string; symbol: string }> = [];
    const insertedBareIds: string[] = [];

    for (const u of list) {
      const symbol = String(u.symbol || '').trim();
      const nm = String(u.name || '').trim();
      if (!symbol || !nm) continue;

      const type = toUnitType(String(u.type || 'piece'));
      const isBase = Boolean(u.isBase);
      const factor = Number(u.conversionFactor);
      const conversionFactor = Number.isFinite(factor) && factor > 0 ? String(factor) : '1';

      // اقتران بالرمز عبر قاعدة البيانات (إن وُجدت وحدة بنفس الرمز)
      const bySymbol = existingRows.find((r) => String(r.symbol).trim() === symbol);
      const byName = existingRows.find(
        (r) => ((r.name as { ar?: string })?.ar || '').trim() === nm
      );

      if (bySymbol) {
        await db
          .update(units)
          .set({ name: { ar: nm }, type, isBase, conversionFactor })
          .where(eq(units.id, bySymbol.id));
        keptIds.add(bySymbol.id);
        upserted.push({ id: bySymbol.id, symbol });
      } else if (byName) {
        await db
          .update(units)
          .set({ symbol, type, isBase, conversionFactor })
          .where(eq(units.id, byName.id));
        keptIds.add(byName.id);
        upserted.push({ id: byName.id, symbol });
      } else {
        const newId = uuidv4();
        await db.insert(units).values({
          id: newId,
          name: { ar: nm },
          symbol,
          type,
          isBase,
          conversionFactor,
        });
        keptIds.add(newId);
        insertedBareIds.push(newId);
        upserted.push({ id: newId, symbol });
      }
    }

    // حذف وحدات DB غير الموجودة في القائمة المحلية وغير المستخدمة في سجلات أخرى
    // (يحدث فقط عند طلب صريح deleteMissing=true — عند حذف وحدة أو استعادة الافتراضية)
    if (deleteMissing) {
      for (const row of existingRows) {
        if (keptIds.has(row.id)) continue;
        const nm = (row.name as { ar?: string })?.ar || '';
        const stillRelevant = list.some(
          (u: { symbol?: string; name?: string }) =>
            String(u.symbol || '').trim() === String(row.symbol).trim() ||
            String(u.name || '').trim() === nm.trim()
        );
        if (stillRelevant) continue;

        const refCount = await db.execute(
          sql`SELECT (
          (SELECT count(*)::int FROM raw_materials WHERE unit_id = ${row.id}) +
          (SELECT count(*)::int FROM production_batches WHERE batch_unit_id = ${row.id}) +
          (SELECT count(*)::int FROM formula_versions WHERE batch_unit_id = ${row.id}) +
          (SELECT count(*)::int FROM formula_ingredients WHERE unit_id = ${row.id}) +
          (SELECT count(*)::int FROM packaging WHERE capacity_unit_id = ${row.id}) +
          (SELECT count(*)::int FROM production_consumption WHERE unit_id = ${row.id}) +
          (SELECT count(*)::int FROM inventory_movements WHERE unit_id = ${row.id})
        ) AS refs`
        );
        const refs = Number((refCount.rows?.[0] as { refs?: number | string } | undefined)?.refs ?? 0);
        if (refs > 0) continue;
        await db.delete(units).where(eq(units.id, row.id));
      }
    }

    return NextResponse.json({
      success: true,
      data: upserted,
      message: 'تم حفظ وحدات القياس في قاعدة البيانات بنجاح',
    });
  } catch (error) {
    console.error('Error syncing units:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حفظ وحدات القياس' },
      { status: 500 }
    );
  }
}