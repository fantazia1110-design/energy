import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { units } from '@/db/schema';
import { and, eq, isNull, ne, or, sql } from 'drizzle-orm';
import { requireUserPermission } from '@/lib/user-admin-guard';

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
 *
 * محمي بجلسة + صلاحية settings:edit + Origin/CSRF، ومقيد بمؤسسة الجلسة
 * (صفوف المؤسسة أو الصفوف العامة القديمة بلا مؤسسة).
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const list = Array.isArray(body?.units) ? body.units : [];
  const deleteMissing = body?.deleteMissing === true;
  /* مزامنة كاملة/حذف = settings:edit. إضافة وحدة جديدة من نموذج مادة خام
     مسموحة لمن ينشئ مواد خام، لكن إدخالًا فقط: لا تعديل ولا حذف لقائم. */
  let guard = await requireUserPermission(request, 'settings:edit', { mutation: true });
  let insertOnly = false;
  if (!guard.ok && !deleteMissing) {
    const creator = await requireUserPermission(request, 'raw_materials:create', { mutation: true });
    if (creator.ok) {
      guard = creator;
      insertOnly = true;
    }
  }
  if (!guard.ok) return guard.response;
  const organizationId = guard.user.organizationId;

  try {
    if (list.length === 0) {
      return NextResponse.json({ success: true, data: [], message: 'لا توجد وحدات للحفظ' });
    }

    /* أساسية واحدة لكل نوع: **آخر** معلّمة في النوع تغلب — نفس قاعدة
       saveUnits في العميل (تعيين أساسية جديدة يضيفها/يحرّكها بعد القديمة)،
       فلا تُرفض في الخادم أساسية اختارها المستخدم فعلًا. */
    const lastBaseIndex = new Map<string, number>();
    list.forEach((u: Record<string, unknown>, i: number) => {
      if (u.isBase) lastBaseIndex.set(toUnitType(String(u.type || 'piece')), i);
    });
    list.forEach((u: Record<string, unknown>, i: number) => {
      u.isBase = lastBaseIndex.get(toUnitType(String(u.type || 'piece'))) === i;
    });

    const existingRows = await db
      .select()
      .from(units)
      .where(or(eq(units.organizationId, organizationId), isNull(units.organizationId)));
    /* الصفوف التي لمستها هذه المزامنة فعلًا — الحذف يقتصر على ما عداها.
       (كان يبدأ بكل الصفوف فلا يُحذف شيء أبدًا عند deleteMissing.) */
    const keptIds = new Set<string>();
    const upserted: Array<{ id: string; symbol: string }> = [];
    const failed: Array<{ symbol: string; error: string }> = [];
    const seenSymbols = new Set<string>();
    const baseUpserts: Array<{ id: string; type: UnitTypeValue }> = [];

    for (const u of list) {
      const symbol = String(u.symbol || '').trim().slice(0, 20);
      const nm = String(u.name || '').trim();
      if (!symbol || !nm) {
        failed.push({ symbol: symbol || '?', error: 'رمز أو اسم الوحدة مفقود' });
        continue;
      }
      if (seenSymbols.has(symbol)) {
        failed.push({ symbol, error: 'رمز وحدة مكرر في نفس المزامنة' });
        continue;
      }
      seenSymbols.add(symbol);

      try {
        const type = toUnitType(String(u.type || 'piece'));
        const isBase = insertOnly ? false : Boolean(u.isBase);
        const factor = Number(u.conversionFactor);
        /* decimal(15,6): قيم خارج النطاق تُرفض للوحدة وحدها لا للمزامنة كلها */
        if (!Number.isFinite(factor) || factor <= 0 || factor >= 1e9) {
          failed.push({ symbol, error: 'معامل تحويل غير صالح' });
          continue;
        }
        const conversionFactor = isBase ? '1' : String(factor);

        // اقتران بالرمز أولًا؛ الاسم وحده لا يكفي لو الرمز مختلفًا لوحدة أخرى
        const bySymbol = existingRows.find((r) => String(r.symbol).trim() === symbol);
        const byName = bySymbol
          ? undefined
          : existingRows.find(
              (r) =>
                ((r.name as { ar?: string })?.ar || '').trim() === nm &&
                !list.some(
                  (x: { symbol?: string }) =>
                    String(x.symbol || '').trim() === String(r.symbol).trim() &&
                    String(x.symbol || '').trim() !== symbol,
                ),
            );

        if (bySymbol) {
          if (insertOnly) {
            keptIds.add(bySymbol.id);
            upserted.push({ id: bySymbol.id, symbol });
            continue;
          }
          await db
            .update(units)
            .set({ name: { ar: nm }, type, isBase, conversionFactor })
            .where(eq(units.id, bySymbol.id));
          keptIds.add(bySymbol.id);
          upserted.push({ id: bySymbol.id, symbol });
        } else if (byName) {
          if (insertOnly) {
            keptIds.add(byName.id);
            upserted.push({ id: byName.id, symbol });
            continue;
          }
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
            organizationId,
            name: { ar: nm },
            symbol,
            type,
            isBase,
            conversionFactor,
          });
          keptIds.add(newId);
          upserted.push({ id: newId, symbol });
        }
        if (isBase) baseUpserts.push({ id: upserted[upserted.length - 1].id, type });
      } catch (itemError) {
        console.error(`Error syncing unit ${symbol}:`, itemError);
        failed.push({
          symbol,
          error: itemError instanceof Error ? itemError.message : 'unknown error',
        });
      }
    }

    /* أساسية جديدة تُلغي أي أساسية قديمة من نفس النوع في القاعدة حتى
       لو لم تكن في قائمة هذه المزامنة الجزئية — وإلا يبقى نوع بأساسيتين. */
    for (const b of baseUpserts) {
      await db
        .update(units)
        .set({ isBase: false })
        .where(
          and(
            ne(units.id, b.id),
            eq(units.type, b.type),
            eq(units.isBase, true),
            or(eq(units.organizationId, organizationId), isNull(units.organizationId)),
          ),
        );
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
      failed: failed.length > 0 ? failed : undefined,
      message:
        failed.length > 0
          ? `تم حفظ ${upserted.length} وحدة، وتعذّر حفظ ${failed.length}.`
          : 'تم حفظ وحدات القياس في قاعدة البيانات بنجاح',
    });
  } catch (error) {
    console.error('Error syncing units:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حفظ وحدات القياس' },
      { status: 500 }
    );
  }
}
