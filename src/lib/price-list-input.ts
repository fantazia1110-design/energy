/** تحقق مدخلات قوائم الأسعار (المرحلة 2) — نقي وقابل للاختبار. */
import { dec, gt, gte, toFixed } from './decimal';

export interface PriceListInput {
  name: { ar: string; en?: string; fr?: string };
  kind: 'retail' | 'wholesale' | 'custom';
  section: string | null;
  isDefault: boolean;
  isActive: boolean;
  effectiveFrom: Date | null;
  effectiveTo: Date | null;
  notes: string | null;
  items: Array<{ productId: string; minQuantity: string; unitPrice: string }>;
}

const SECTIONS = new Set(['detergents', 'cosmetics', 'perfumes']);
const KINDS = new Set(['retail', 'wholesale', 'custom']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseDate(value: unknown): Date | null | 'invalid' {
  if (value === undefined || value === null || value === '') return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? 'invalid' : date;
}

/** يرجع { value } أو { error } — لا قيم صامتة: سعر صفر/سالب وشريحة مكررة مرفوضة. */
export function parsePriceListInput(body: unknown): { value: PriceListInput } | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'بيانات قائمة الأسعار مطلوبة' };
  const b = body as Record<string, unknown>;
  const rawName = b.name;
  const name = rawName && typeof rawName === 'object'
    ? rawName as { ar?: unknown; en?: unknown; fr?: unknown }
    : { ar: rawName };
  const ar = typeof name.ar === 'string' ? name.ar.trim() : '';
  if (!ar) return { error: 'اسم قائمة الأسعار مطلوب' };

  const kind = b.kind === undefined || b.kind === null || b.kind === '' ? 'custom' : String(b.kind);
  if (!KINDS.has(kind)) return { error: 'نوع قائمة الأسعار غير صالح (retail أو wholesale أو custom)' };

  const section = b.section === undefined || b.section === null || b.section === '' ? null : String(b.section);
  if (section !== null && !SECTIONS.has(section)) return { error: 'قسم قائمة الأسعار غير صالح' };

  const effectiveFrom = parseDate(b.effectiveFrom);
  const effectiveTo = parseDate(b.effectiveTo);
  if (effectiveFrom === 'invalid' || effectiveTo === 'invalid') return { error: 'تاريخ سريان قائمة الأسعار غير صالح' };
  if (effectiveFrom && effectiveTo && effectiveFrom > effectiveTo) {
    return { error: 'بداية سريان قائمة الأسعار بعد نهايتها' };
  }

  const rawItems = b.items === undefined ? [] : b.items;
  if (!Array.isArray(rawItems)) return { error: 'بنود قائمة الأسعار يجب أن تكون قائمة' };
  const items: PriceListInput['items'] = [];
  const seen = new Set<string>();
  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') return { error: 'بند قائمة أسعار غير صالح' };
    const item = raw as Record<string, unknown>;
    const productId = String(item.productId || '');
    if (!UUID.test(productId)) return { error: 'منتج بند قائمة الأسعار غير صالح' };
    const minQuantity = dec(item.minQuantity === undefined || item.minQuantity === null ? '1' : String(item.minQuantity));
    const unitPrice = dec(item.unitPrice === undefined || item.unitPrice === null ? '' : String(item.unitPrice));
    if (!gte(minQuantity, 0)) return { error: 'الحد الأدنى لكمية شريحة السعر لا يمكن أن يكون سالباً' };
    if (!gt(unitPrice, 0)) return { error: 'سعر بند قائمة الأسعار يجب أن يكون أكبر من صفر' };
    const key = `${productId}:${toFixed(minQuantity, 4)}`;
    if (seen.has(key)) return { error: 'شريحة سعر مكررة لنفس المنتج والكمية في القائمة' };
    seen.add(key);
    items.push({ productId, minQuantity: toFixed(minQuantity, 4), unitPrice: toFixed(unitPrice, 4) });
  }

  return {
    value: {
      name: {
        ar,
        ...(typeof name.en === 'string' && name.en.trim() ? { en: name.en.trim() } : {}),
        ...(typeof name.fr === 'string' && name.fr.trim() ? { fr: name.fr.trim() } : {}),
      },
      kind: kind as PriceListInput['kind'],
      section,
      isDefault: Boolean(b.isDefault),
      isActive: b.isActive !== false,
      effectiveFrom,
      effectiveTo,
      notes: typeof b.notes === 'string' && b.notes.trim() ? b.notes.trim() : null,
      items,
    },
  };
}
