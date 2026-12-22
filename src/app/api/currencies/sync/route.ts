import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { currencies } from '@/db/schema';
import { and, eq, isNull, or, sql } from 'drizzle-orm';
import { sanitizeCurrencySymbol } from '@/lib/currency-symbol';
import { requireUserPermission } from '@/lib/user-admin-guard';

export const dynamic = 'force-dynamic';

/**
 * مزامنة العملات المحلية مع قاعدة البيانات.
 * POST /api/currencies/sync  body: { currencies: [...], deleteMissing: bool }
 *
 * محمي بجلسة + صلاحية settings:edit + Origin/CSRF، ومقيد بمؤسسة الجلسة
 * (صفوف المؤسسة أو الصفوف العامة القديمة بلا مؤسسة — كود العملة فريد
 * على الجدول كله فلا توجد نسخة لكل مؤسسة أصلًا).
 */
export async function POST(request: NextRequest) {
  const guard = await requireUserPermission(request, 'settings:edit', { mutation: true });
  if (!guard.ok) return guard.response;
  const organizationId = guard.user.organizationId;

  try {
    const body = await request.json();
    const rawList = Array.isArray(body?.currencies) ? body.currencies : [];
    const deleteMissing = body?.deleteMissing === true;
    if (rawList.length === 0) {
      return NextResponse.json({ success: true, data: [], message: 'لا توجد عملات للحفظ.' });
    }

    /* أساسية واحدة بالضبط: أول معلّمة تغلب، ولو لا واحدة تُبقى الأساسية
       الحالية إن كانت في القائمة وإلا تُفرض الأولى — لا تُترك القاعدة
       بلا عملة برنامج أو بأكثر من واحدة. */
    const list = rawList.map((c: Record<string, unknown>) => ({ ...c }));
    let defaultSeen = false;
    for (const c of list) {
      if (c.isDefault && !defaultSeen) defaultSeen = true;
      else c.isDefault = false;
    }

    const existingRows = await db
      .select()
      .from(currencies)
      .where(or(eq(currencies.organizationId, organizationId), isNull(currencies.organizationId)));
    if (!defaultSeen) {
      const currentDefault = existingRows.find((r) => r.isDefault);
      const keep = currentDefault
        ? list.find(
            (c: { code?: string }) =>
              String(c.code || '').trim().toLowerCase() === String(currentDefault.code).trim().toLowerCase(),
          )
        : undefined;
      if (keep) keep.isDefault = true;
      else if (list[0]) list[0].isDefault = true;
    }

    /* الصفوف التي لمستها هذه المزامنة فعلًا — الحذف عند deleteMissing
       يقتصر على ما عداها. (كان يبدأ بكل الصفوف فلا يُحذف شيء أبدًا.) */
    const keptIds = new Set<string>();
    const upserted: Array<{ id: string; code: string }> = [];
    const failed: Array<{ code: string; error: string }> = [];
    const seenCodes = new Set<string>();
    let defaultUpserted = false;

    for (const [index, c] of list.entries()) {
      const code = String(c.code || '').trim().slice(0, 10);
      const nm =
        c.name && typeof c.name === 'object'
          ? c.name
          : { ar: String(c.name || c.code || '') };
      if (!code || !nm.ar) {
        /* عنصر تالف لا يمر صامتًا كأنه حُفظ */
        failed.push({ code: code || '?', error: 'كود أو اسم العملة مفقود' });
        continue;
      }
      if (seenCodes.has(code.toLowerCase())) {
        failed.push({ code, error: 'كود عملة مكرر في نفس المزامنة' });
        continue;
      }
      seenCodes.add(code.toLowerCase());

      try {
        // رمز آمن لترميز WIN1256: الرموز غير المدعومة (₺, ₹ ...) تُطبَّع لكود العملة
        const symbol = sanitizeCurrencySymbol(String(c.symbol || ''), code).slice(0, 20);
        const rateNum = Number(String(c.rate ?? '1').replace(/[,٬]/g, ''));
        if (!Number.isFinite(rateNum) || rateNum <= 0) {
          failed.push({ code, error: 'سعر صرف غير صالح' });
          continue;
        }
        const isDefault = Boolean(c.isDefault);
        const rate = isDefault ? '1' : String(rateNum);
        const isActive = isDefault ? true : c.isActive !== false;
        const sortOrder = Number.isFinite(Number(c.sortOrder)) ? Number(c.sortOrder) : index;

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
              sortOrder,
              updatedAt: new Date(),
            })
            .where(eq(currencies.id, byCode.id));
          keptIds.add(byCode.id);
          upserted.push({ id: byCode.id, code });
        } else {
          const newId = uuidv4();
          await db.insert(currencies).values({
            id: newId,
            organizationId,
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
        }

        if (isDefault) {
          defaultUpserted = true;
          const selfId = upserted[upserted.length - 1].id;
          await db
            .update(currencies)
            .set({ isDefault: false })
            .where(
              and(
                sql`${currencies.id} != ${selfId}`,
                eq(currencies.isDefault, true),
                or(eq(currencies.organizationId, organizationId), isNull(currencies.organizationId)),
              ),
            );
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
        /* الأساسية القديمة المحذوفة من القائمة (استعادة افتراضية بعد
           تعيين عملة مخصصة) تُحذف فعلًا ما دامت أساسية جديدة حُفظت —
           كانت تُستثنى دائمًا فترجع في قاعدة البيانات. ولو فشل حفظ
           الأساسية الجديدة تُبقى القديمة حتى لا تبقى القاعدة بلا أساسية. */
        if (row.isDefault && !defaultUpserted) continue;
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
