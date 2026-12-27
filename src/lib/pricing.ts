/* ═══ pricing المركزي — ملفات مدموجة في pricing.ts (بانر باسم كل ملف أصلي). ═══ */

import { type Dec, cssFontName, cssFontStack, dec, fixText, formatDate, formatDateTime, formatTime, gt, gte, toFixed } from '@/lib/core';
import { UNIT_G, UNIT_KG } from '@/lib/units';
import { DECK_COLORS } from '@/design/palette/screens/core';
import { P } from '@/design/system';

/* ═════════ src/lib/price-list-input.ts (مدمج) ═════════ */
/** تحقق مدخلات قوائم الأسعار (المرحلة 2) — نقي وقابل للاختبار. */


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

const SECTIONS = new Set(['detergents']);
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

/* ═════════ src/lib/price-resolution.ts (مدمج) ═════════ */
/**
 * حلّ سعر البيع الفعّال (المرحلة 2 من التدقيق) — دوال نقية قابلة للاختبار.
 *
 * الأولوية عند إنشاء فاتورة:
 *   1) قائمة أسعار مطلوبة صراحةً (priceListId) — لو غير سارية/غير موجودة: خطأ، لا سقوط صامت.
 *   2) قائمة الأسعار المعيّنة للعميل (customers.price_list_id).
 *   3) القائمة الافتراضية لنوع السعر والقسم (is_default).
 *   4) سعر المنتج نفسه حسب نوع السعر (جملة/تجزئة) مع سقوط للآخر لو صفر.
 * داخل القائمة: شريحة الكمية الأعلى التي تحقّقها الكمية (min_quantity <= quantity).
 * كل الأسعار هنا بالعملة الأساسية؛ التحويل لعملة الفاتورة في خدمة البيع.
 */


export type PriceType = 'retail' | 'wholesale';
export type PriceListKind = PriceType | 'custom';
export type PriceSource = 'explicit' | 'price_list' | 'product_wholesale' | 'product_retail';

export interface PriceListLike {
  id: string;
  kind: string;
  section?: string | null;
  isDefault?: boolean | null;
  isActive?: boolean | null;
  effectiveFrom?: Date | string | null;
  effectiveTo?: Date | string | null;
}

export interface PriceListItemLike {
  productId: string;
  minQuantity: string | number;
  unitPrice: string | number;
}

export function parsePriceType(value: unknown): PriceType | null {
  if (value === undefined || value === null || value === '') return null;
  return value === 'retail' || value === 'wholesale' ? value : null;
}

export function isValidPriceTypeInput(value: unknown): boolean {
  return value === undefined || value === null || value === '' || parsePriceType(value) !== null;
}

function toTime(value: Date | string | null | undefined): number | null {
  if (!value) return null;
  const t = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(t) ? t : null;
}

/** سارية = نشطة وداخل نافذة السريان (effective_to شامل). */
export function isPriceListEffective(list: PriceListLike, at: Date): boolean {
  if (list.isActive === false) return false;
  const from = toTime(list.effectiveFrom);
  const to = toTime(list.effectiveTo);
  const now = at.getTime();
  if (from !== null && now < from) return false;
  if (to !== null && now > to) return false;
  return true;
}

export interface ChosenPriceList {
  list: PriceListLike | null;
  /** نوع السعر الفعّال بعد اختيار القائمة (قائمة جملة ⇒ wholesale). */
  priceType: PriceType;
  /** خطأ صريح عندما تُطلب قائمة بعينها ولا تصلح — لا نبيع بسعر آخر بصمت. */
  error?: string;
}

export function choosePriceList(
  lists: PriceListLike[],
  options: {
    requestedId?: string | null;
    customerListId?: string | null;
    priceType?: PriceType | null;
    section: string;
    at: Date;
  },
): ChosenPriceList {
  const requestedType: PriceType = options.priceType ?? 'retail';
  const sectionOk = (l: PriceListLike) => !l.section || l.section === options.section;
  const usable = (l: PriceListLike) => sectionOk(l) && isPriceListEffective(l, options.at);
  const typeOf = (l: PriceListLike): PriceType =>
    l.kind === 'wholesale' || l.kind === 'retail' ? l.kind : requestedType;

  if (options.requestedId) {
    const list = lists.find((l) => l.id === options.requestedId);
    if (!list) return { list: null, priceType: requestedType, error: 'قائمة الأسعار المطلوبة غير موجودة' };
    if (!sectionOk(list)) return { list: null, priceType: requestedType, error: 'قائمة الأسعار المطلوبة تخص قسماً آخر' };
    if (!isPriceListEffective(list, options.at)) {
      return { list: null, priceType: requestedType, error: 'قائمة الأسعار المطلوبة غير سارية حالياً' };
    }
    return { list, priceType: typeOf(list) };
  }

  if (options.customerListId) {
    const assigned = lists.find((l) => l.id === options.customerListId);
    // قائمة عميل منتهية/لقسم آخر: نسقط للافتراضية/سعر المنتج بدل إيقاف البيع،
    // ويُسجَّل مصدر السعر على بند الفاتورة فيظهر ما حدث.
    if (assigned && usable(assigned)) return { list: assigned, priceType: typeOf(assigned) };
  }

  const fallback = lists
    .filter((l) => l.isDefault && l.kind === requestedType && usable(l))
    .sort((a, b) => a.id.localeCompare(b.id))[0];
  if (fallback) return { list: fallback, priceType: requestedType };

  return { list: null, priceType: requestedType };
}

/** شريحة الكمية: أعلى min_quantity تحقّقه الكمية؛ سعر صفر/سالب = غير مضبوط ويُتجاهل. */
export function pickPriceListItem(
  items: PriceListItemLike[],
  productId: string,
  quantity: Dec,
): PriceListItemLike | null {
  let best: PriceListItemLike | null = null;
  for (const item of items) {
    if (item.productId !== productId) continue;
    const minQty = dec(item.minQuantity);
    const price = dec(item.unitPrice);
    if (!gt(price, 0) || !gte(quantity, minQty)) continue;
    if (!best || gt(minQty, dec(best.minQuantity)) ||
        (minQty === dec(best.minQuantity) && price < dec(best.unitPrice))) {
      best = item;
    }
  }
  return best;
}

/**
 * سعر المنتج حسب النوع. الأسعار الافتراضية في المخطط '0' لا null،
 * فالسقوط القديم (retail ?? wholesale) كان ميتاً: صفر يعني «غير مضبوط».
 */
export function effectiveProductPrice(
  product: { wholesalePrice?: string | number | null; retailPrice?: string | number | null },
  priceType: PriceType,
): { price: Dec; source: PriceSource } {
  const wholesale = dec(product.wholesalePrice ?? '0');
  const retail = dec(product.retailPrice ?? '0');
  if (priceType === 'wholesale') {
    return gt(wholesale, 0)
      ? { price: wholesale, source: 'product_wholesale' }
      : { price: retail, source: 'product_retail' };
  }
  return gt(retail, 0)
    ? { price: retail, source: 'product_retail' }
    : { price: wholesale, source: 'product_wholesale' };
}

/** السعر الافتراضي بالعملة الأساسية: بند القائمة أولاً ثم سعر المنتج بالنوع. */
export function resolveDefaultUnitPriceBase(input: {
  product: { id: string; wholesalePrice?: string | number | null; retailPrice?: string | number | null };
  priceType: PriceType;
  listItems: PriceListItemLike[];
  quantity: Dec;
}): { priceBase: Dec; source: PriceSource } {
  const item = pickPriceListItem(input.listItems, input.product.id, input.quantity);
  if (item) return { priceBase: dec(item.unitPrice), source: 'price_list' };
  const fallback = effectiveProductPrice(input.product, input.priceType);
  return { priceBase: fallback.price, source: fallback.source };
}

/* ═════════ src/lib/pricing-deck.ts (مدمج) ═════════ */
/* ══════════════════════════════════════════════════════════════════════
 *  تصدير بريزنتيشن خطوات التسعير — صورة PNG + PDF + Excel
 *  بيصدّر الـ presentation كله (5 خطوات) بالألوان الكاملة:
 *  أخضر بالكامل لو ربح، أحمر بالكامل لو خسارة.
 *  كل الألوان inline عشان الـ rasterization يطلع بنفس الشكل بالظبط.
 * ══════════════════════════════════════════════════════════════════════ */




export const PRES_ART_SRCS: Record<string, string> = {
  mat: '/icons/raw-materials-lab.png',
  op: '/icons/pres-2-factory.png',
  total: '/icons/pres-3-scale.png',
  sell: '/icons/pres-4-tag.png',
  trend: '/icons/pres-5-trend.png',
};

export type DeckCard = { l: string; v: string };
export type DeckPage = {
  key: string;
  title: string;
  label: string;
  big: string;
  icon: string;
  cards: DeckCard[];
  notes: string[];
};
export type DeckRow = { label: string; detail: string; piece: string; order: string; pct: string };
export type DeckMat = { name: string; grams: string; pct: string; price: string; cost: string };
export type DeckOp = { name: string; categoryLabel: string; kindLabel: string; amount: string; share: string };

export type DeckData = {
  down: boolean;
  headline: string;
  /** صورة المنتج كـ data URL — بتظهر فوق الغلاف. فاضية = مفيش صورة */
  productImage?: string;
  /** درجة جودة التركيبة — تظهر كشارة في الغلاف ورؤوس الصفحات. */
  quality?: { label: string; color: string };
  summary: DeckCard[];
  pages: DeckPage[];
  table: DeckRow[];
  materials: DeckMat[];
  opRows: DeckOp[];
  warnings: string[];
  stamp: string;
};

/* ---------- الثيم: أخضر بالكامل أو أحمر بالكامل ---------- */
type Theme = {
  grad: string;
  gradSoft: string;
  deep: string;
  mid: string;
  text: string;
  sub: string;
  row: string;
  row2: string;
  border: string;
  bg: string;
  chip: string;
  onGrad: string;
  state: string;
};

function theme(down: boolean): Theme {
  return down
    ? {
        grad: `linear-gradient(145deg,${DECK_COLORS.red400} 0%,${DECK_COLORS.red700} 100%)`,
        gradSoft: `linear-gradient(145deg,${DECK_COLORS.red200} 0%,${DECK_COLORS.red300} 100%)`,
        deep: `${DECK_COLORS.red900}`,
        mid: `${DECK_COLORS.red800}`,
        text: `${DECK_COLORS.red900}`,
        sub: `${DECK_COLORS.red700}`,
        row: `${DECK_COLORS.cfdeaea}`,
        row2: `${DECK_COLORS.cfff5f5}`,
        border: `${DECK_COLORS.red600}`,
        bg: `${DECK_COLORS.red50}`,
        chip: `linear-gradient(145deg,${DECK_COLORS.red500} 0%,${DECK_COLORS.red700} 100%)`,
        onGrad: `${DECK_COLORS.white}`,
        state: 'خسارة',
      }
    : {
        grad: `linear-gradient(145deg,${DECK_COLORS.green400} 0%,${DECK_COLORS.green700} 100%)`,
        gradSoft: `linear-gradient(145deg,${DECK_COLORS.green200} 0%,${DECK_COLORS.green300} 100%)`,
        deep: `${DECK_COLORS.green900}`,
        mid: `${DECK_COLORS.green800}`,
        text: `${DECK_COLORS.green900}`,
        sub: `${DECK_COLORS.green700}`,
        row: `${DECK_COLORS.ce9fbee}`,
        row2: `${DECK_COLORS.cf6fef9}`,
        border: `${DECK_COLORS.green600}`,
        bg: `${DECK_COLORS.green50}`,
        chip: `linear-gradient(145deg,${DECK_COLORS.green500} 0%,${DECK_COLORS.green700} 100%)`,
        onGrad: `${DECK_COLORS.white}`,
        state: 'ربح',
      };
}

const esc = (s: string) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/* Arabic-only ranges (without Arabic-Indic digits) so numeric strings stay on the Latin stack. */
const AR_LETTERS__pricingdeck = /[\u0621-\u063A\u0641-\u064A\u066E-\u066F\u0671-\u06D3\u06FA-\u06FC\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
const hasArabic__pricingdeck = (s: string) => AR_LETTERS__pricingdeck.test(String(s));
const isNumericValue__pricingdeck = (s: string) =>
  !hasArabic__pricingdeck(s) && !/[A-Za-z]/.test(String(s)) && /[0-9\u0660-\u0669\u06F0-\u06F9]/.test(String(s));
const fontFor__pricingdeck = (s: string, fontAr: string, fontEn: string, fontNumber: string) =>
  isNumericValue__pricingdeck(s) ? fontNumber : hasArabic__pricingdeck(s) ? fontAr : fontEn;

/* ---------- تحميل الرسومات كـ data URI (عشان تتضمّن في التصدير) ---------- */
const _iconCache: Record<string, string> = {};

export async function loadIcons(): Promise<Record<string, string>> {
  const keys = Object.keys(PRES_ART_SRCS);
  await Promise.all(
    keys.map(async (k) => {
      if (_iconCache[k]) return;
      try {
        const res = await fetch(PRES_ART_SRCS[k]);
        const blob = await res.blob();
        _iconCache[k] = await new Promise<string>((ok, bad) => {
          const fr = new FileReader();
          fr.onload = () => ok(String(fr.result));
          fr.onerror = () => bad(fr.error);
          fr.readAsDataURL(blob);
        });
      } catch {
        _iconCache[k] = '';
      }
    })
  );
  return _iconCache;
}

export const DECK_W = 1240;

/* ---------- توليد HTML كامل لكل الخطوات ---------- */
export function buildDeckHtml(d: DeckData, icons: Record<string, string>): string {
  const t = theme(d.down);
  /* المستند مفتوح في iframe/window مستقل، فبنحقن خطوط الواجهة من مصدرها
     المركزي بدل ما نكرر الـ stack هنا. */
  const fontAr = cssFontStack('--font-ar');
  const fontEn = cssFontStack('--font-en');
  const fontNumber = cssFontStack('--font-number');
  const icon = (k: string, size = 132) =>
    icons[k] ? `<img src="${icons[k]}" width="${size}" height="${size}" style="display:block;object-fit:contain"/>` : '';

  const card = (c: DeckCard) => `
    <div style="background:${t.row2};border:var(--p-px-2) solid ${t.border}40;border-radius:var(--p-px-14);padding:var(--p-px-12) var(--p-px-14);box-sizing:border-box;overflow:hidden">
      <div style="font-size:var(--p-px-13-5);font-weight:700;color:${t.sub};margin-bottom:var(--p-px-6);line-height:1.4">${esc(c.l)}</div>
      <div dir="ltr" style="font-size:var(--p-px-22);font-weight:${isNumericValue__pricingdeck(c.v) ? 700 : 900};color:${t.deep};font-family:${fontFor__pricingdeck(c.v, fontAr, fontEn, fontNumber)};line-height:1.2">${esc(c.v)}</div>
    </div>`;

  const page = (p: DeckPage, i: number) => {
    const pct = Math.round(((i + 1) / d.pages.length) * 100);
    return `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);page-break-after:always;break-after:page;font-family:${fontAr}">

      <div style="display:flex;align-items:center;gap:var(--p-px-12);background:${t.chip};border-radius:var(--p-px-16);padding:var(--p-px-12) var(--p-px-18);color:${t.onGrad};box-sizing:border-box">
        <span style="font-size:var(--p-px-19);font-weight:900">بريزنتيشن خطوات التسعير</span>
        <span style="flex:1"></span>
        <span style="font-size:var(--p-px-13);opacity:.95">${esc(d.headline)}</span>
        ${d.quality ? `<span style="font-size:var(--p-px-13);font-weight:900;background:${d.quality.color};border:var(--p-px-2) solid P['rgba-255-255-255-55'];border-radius:var(--p-px-999);padding:var(--p-px-4) var(--p-px-14)">${esc(d.quality.label)}</span>` : ''}
        <span dir="ltr" style="font-size:var(--p-px-22);font-weight:700;font-family:${fontEn};background:P['rgba-255-255-255-22'];border:var(--p-px-2) solid P['rgba-255-255-255-55'];border-radius:var(--p-px-999);padding:var(--p-px-2) var(--p-px-14)">${pct}%</span>
        <span style="font-size:var(--p-px-13);font-weight:900;background:${t.gradSoft};color:${t.deep};border-radius:var(--p-px-999);padding:var(--p-px-4) var(--p-px-14)">${t.state}</span>
      </div>

      <div style="height:var(--p-px-8);background:P['rgba-0-0-0-10'];border-radius:var(--p-px-999);margin:var(--p-px-12) 0 var(--p-px-16);overflow:hidden">
        <div style="height:100%;width:${pct}%;background:${t.grad};border-radius:var(--p-px-999)"></div>
      </div>

      <div style="display:flex;align-items:center;gap:var(--p-px-22);background:${t.grad};border-radius:var(--p-px-20);padding:var(--p-px-20) var(--p-px-24);box-shadow:0 var(--p-px-10) var(--p-px-26) -12px P['rgba-0-0-0-55'];box-sizing:border-box">
        <div style="flex:0 0 var(--p-px-150);height:var(--p-px-150);display:flex;align-items:center;justify-content:center">${icon(p.icon, 140)}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:var(--p-px-13);font-weight:800;color:P['rgba-255-255-255-92']">خطوة ${i + 1} من ${d.pages.length}</div>
          <div style="font-size:var(--p-px-31);font-weight:900;color:${DECK_COLORS.white2};line-height:1.25;margin:var(--p-px-3) 0">${esc(p.title)}</div>
          <div style="font-size:var(--p-px-15);font-weight:700;color:P['rgba-255-255-255-9']">${esc(p.label)}</div>
        </div>
        <div dir="ltr" style="flex:0 0 auto;background:P['rgba-255-255-255-94'];color:${t.deep};border-radius:var(--p-px-16);padding:var(--p-px-12) var(--p-px-20);font-size:var(--p-px-30);font-weight:${isNumericValue__pricingdeck(p.big) ? 700 : 900};font-family:${fontFor__pricingdeck(p.big, fontAr, fontEn, fontNumber)}">${esc(p.big)}</div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(${p.cards.length <= 3 ? Math.max(1, p.cards.length) : p.cards.length === 4 ? 2 : 3},1fr);gap:var(--p-px-12);margin-top:var(--p-px-16)">
        ${p.cards.map(card).join('')}
      </div>

      <ul style="list-style:none;margin:var(--p-px-16) 0 0;padding:0;display:flex;flex-direction:column;gap:var(--p-px-9)">
        ${p.notes
          .map(
            (n) => `<li style="background:${t.row};border:var(--p-px-2) solid ${t.border}55;border-inline-start:var(--p-px-7) solid ${t.border};border-radius:var(--p-px-10);padding:var(--p-px-11) var(--p-px-15);font-size:var(--p-px-14-5);font-weight:700;color:${t.text};line-height:1.65;box-sizing:border-box">${esc(n)}</li>`
          )
          .join('')}
      </ul>

      <div style="display:flex;align-items:center;margin-top:var(--p-px-16);font-size:var(--p-px-12);font-weight:700;color:${t.sub}">
        <span>${esc(d.stamp)}</span>
        <span style="flex:1"></span>
        <span>صفحة ${i + 1} من ${d.pages.length}</span>
      </div>
    </section>`;
  };

  const sumRow = (c: DeckCard) => `
    <div style="background:${t.row2};border:var(--p-px-2) solid ${t.border}40;border-radius:var(--p-px-14);padding:var(--p-px-13) var(--p-px-15);box-sizing:border-box;overflow:hidden">
      <div style="font-size:var(--p-px-13-5);font-weight:700;color:${t.sub};margin-bottom:var(--p-px-6);line-height:1.4">${esc(c.l)}</div>
      <div dir="ltr" style="font-size:var(--p-px-22);font-weight:${isNumericValue__pricingdeck(c.v) ? 700 : 900};color:${t.deep};font-family:${fontFor__pricingdeck(c.v, fontAr, fontEn, fontNumber)};line-height:1.2">${esc(c.v)}</div>
    </div>`;

  const cover = `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.grad};padding:var(--p-px-40);page-break-after:always;break-after:page;font-family:${fontAr};display:flex;flex-direction:column;justify-content:center;min-height:var(--p-px-640)">
      <div style="text-align:center">
        ${
          d.productImage
            ? `<div style="width:var(--p-px-200);height:var(--p-px-200);margin:0 auto var(--p-px-20);background:P['rgba-255-255-255-96'];border:var(--p-px-4) solid P['rgba-255-255-255-7'];border-radius:var(--p-px-36);display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 var(--p-px-18) var(--p-px-40) -14px P['rgba-0-0-0-5']"><img src="${d.productImage}" style="max-width:100%;max-height:100%;object-fit:contain"/></div>`
            : ''
        }
        <div style="display:flex;justify-content:center;align-items:center;gap:var(--p-px-12);flex-wrap:wrap">
          <div style="display:inline-block;background:P['rgba-255-255-255-2'];border:var(--p-px-3) solid P['rgba-255-255-255-6'];border-radius:var(--p-px-999);padding:var(--p-px-8) var(--p-px-26);color:${DECK_COLORS.white2};font-size:var(--p-px-16);font-weight:900">${esc(d.headline)}</div>
          ${d.quality ? `<div style="display:inline-block;background:${d.quality.color};border:var(--p-px-3) solid P['rgba-255-255-255-6'];border-radius:var(--p-px-999);padding:var(--p-px-8) var(--p-px-26);color:${DECK_COLORS.white2};font-size:var(--p-px-16);font-weight:900">الجودة: ${esc(d.quality.label)}</div>` : ''}
        </div>
        <h1 style="color:${DECK_COLORS.white2};font-size:var(--p-px-52);font-weight:900;margin:var(--p-px-20) 0 var(--p-px-8);line-height:1.2">بريزنتيشن خطوات التسعير</h1>
        <div style="color:P['rgba-255-255-255-95'];font-size:var(--p-px-24);font-weight:800;margin-bottom:var(--p-px-26)">5 خطوات من الخامات لحد النتيجة الصافية</div>
        <div style="display:inline-block;background:${t.gradSoft};color:${t.deep};border-radius:var(--p-px-20);padding:var(--p-px-16) var(--p-px-46);font-size:var(--p-px-36);font-weight:900">الحالة: ${t.state}</div>
        <div style="margin-top:var(--p-px-26);display:flex;justify-content:center;gap:var(--p-px-14);flex-wrap:wrap">
          ${['mat', 'op', 'total', 'sell', 'trend'].map((k) => `<div style="width:var(--p-px-112);height:var(--p-px-112);background:P['rgba-255-255-255-16'];border:var(--p-px-2) solid P['rgba-255-255-255-4'];border-radius:var(--p-px-20);display:flex;align-items:center;justify-content:center">${icon(k, 96)}</div>`).join('')}
        </div>
      </div>
    </section>`;

  const sum = `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);page-break-after:always;break-after:page;font-family:${fontAr}">
      <div style="background:${t.chip};color:${t.onGrad};border-radius:var(--p-px-16);padding:var(--p-px-14) var(--p-px-20);font-size:var(--p-px-21);font-weight:900">الملخص الكامل — ${esc(d.headline)}</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:var(--p-px-12);margin-top:var(--p-px-16)">${d.summary.map(sumRow).join('')}</div>
      ${
        d.warnings.length
          ? `<ul style="list-style:none;margin:var(--p-px-16) 0 0;padding:0;display:flex;flex-direction:column;gap:var(--p-px-9)">
              ${d.warnings
                .map(
                  (w) => `<li style="background:${t.row};border:var(--p-px-2) dashed ${t.border};border-radius:var(--p-px-10);padding:var(--p-px-10) var(--p-px-14);font-size:var(--p-px-14-5);font-weight:800;color:${t.text}">${esc(w)}</li>`
                )
                .join('')}
             </ul>`
          : ''
      }
    </section>`;

  const thead = `<tr>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">البند</th>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">التفصيل</th>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">للقطعة</th>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">للطلبية</th>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">النسبة</th>
    </tr>`;

  const body = (rows: string[][]) =>
    rows
      .map(
        (r, i) => `<tr style="background:${i % 2 ? t.row : t.row2}">
          ${r
            .map((c, j) => {
              const numeric = j >= 2 && isNumericValue__pricingdeck(c);
              const w = j === 0 ? 800 : numeric ? 700 : 600;
              return `<td dir="${j >= 2 ? 'ltr' : 'rtl'}" style="border:var(--p-px-1) solid ${t.border}55;padding:var(--p-px-9) var(--p-px-10);font-size:var(--p-px-14);font-family:${fontFor__pricingdeck(c, fontAr, fontEn, fontNumber)};font-weight:${w};color:${j === 0 ? t.text : t.deep};text-align:${j >= 2 ? 'center' : j === 0 ? 'right' : 'center'}">${esc(c)}</td>`;
            })
            .join('')}
        </tr>`
      )
      .join('');

  const data = `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);page-break-after:always;break-after:page;font-family:${fontAr}">
      <div style="background:${t.chip};color:${t.onGrad};border-radius:var(--p-px-16);padding:var(--p-px-14) var(--p-px-20);font-size:var(--p-px-21);font-weight:900">جدول بيانات التسعير</div>
      <table style="width:100%;border-collapse:collapse;margin-top:var(--p-px-14)" dir="rtl">${thead}<tbody>${body(d.table.map((r) => [r.label, r.detail, r.piece, r.order, r.pct]))}</tbody></table>
    </section>`;

  const matSec = d.materials.length
    ? `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);page-break-after:always;break-after:page;font-family:${fontAr}">
      <div style="background:${t.chip};color:${t.onGrad};border-radius:var(--p-px-16);padding:var(--p-px-14) var(--p-px-20);font-size:var(--p-px-21);font-weight:900">تفاصيل الخامات</div>
      <table style="width:100%;border-collapse:collapse;margin-top:var(--p-px-14)" dir="rtl">
        <tr>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">الخامة</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">الوزن</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">النسبة</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">سعر الكيلو</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">التكلفة</th>
        </tr>
        ${body(d.materials.map((m) => [m.name, m.grams, m.pct, m.price, m.cost]))}
      </table>
    </section>`
    : '';

  const opSec = d.opRows.length
    ? `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);font-family:${fontAr}">
      <div style="background:${t.chip};color:${t.onGrad};border-radius:var(--p-px-16);padding:var(--p-px-14) var(--p-px-20);font-size:var(--p-px-21);font-weight:900">تفاصيل تكاليف التشغيل</div>
      <table style="width:100%;border-collapse:collapse;margin-top:var(--p-px-14)" dir="rtl">
        <tr>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">البند</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">الفئة</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">النوع</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">المبلغ</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">من التكلفة</th>
        </tr>
        ${body(d.opRows.map((o) => [o.name, o.categoryLabel, o.kindLabel, o.amount, o.share]))}
      </table>
    </section>`
    : '';

  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>تقرير التسعير</title></head>
    <body style="margin:0;padding:0;background:${t.deep}">${cover}${sum}${d.pages.map(page).join('')}${data}${matSec}${opSec}</body></html>`;
}

/* ---------- PNG: تحويل الـ HTML لصورة عبر SVG foreignObject ---------- */
async function rasterize(html: string, width: number, scale: number): Promise<Blob> {
  const H = await new Promise<number>((ok, bad) => {
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.setAttribute('title', 'deck-measure');
    f.style.cssText = `position:fixed;left:-100000px;top:0;width:${width}px;height:var(--p-px-900);border:0;visibility:hidden`;
    f.srcdoc = html;
    f.onload = () => {
      const go = () => {
        try {
          const doc = f.contentDocument;
          if (!doc?.body || !doc.documentElement) {
            bad(new Error('تعذّر تجهيز التقرير'));
            return;
          }
          const h = Math.max(doc.body.scrollHeight, doc.body.getBoundingClientRect().height, doc.documentElement.scrollHeight);
          ok(Math.ceil(h));
        } catch (e) {
          bad(e);
        }
      };
      f.onload = null;
      if (f.contentDocument && f.contentDocument.readyState === 'complete') setTimeout(go, 60);
      else setTimeout(go, 260);
    };
    document.body.appendChild(f);
    setTimeout(() => {
      try {
        document.body.removeChild(f);
      } catch {
        /* الإطار اتشال خلاص */
      }
    }, 20000);
  });

  const body = html.replace(/^[\s\S]*?<body[^>]*>/i, '').replace(/<\/body>[\s\S]*$/i, '');
  const xhtml = `<div xmlns="http://www.w3.org/1999/xhtml" dir="rtl" lang="ar" style="width:${width}px;margin:0;padding:0">${body}</div>`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${H * scale}" viewBox="0 0 ${width} ${H}">` +
    `<foreignObject x="0" y="0" width="${width}" height="${H}">${xhtml}</foreignObject></svg>`;

  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const img = new Image();
  await new Promise<void>((ok, bad) => {
    img.onload = () => ok();
    img.onerror = () => bad(new Error('فشل تحويل التقرير لصورة'));
    img.src = url;
  });

  const cv = document.createElement('canvas');
  cv.width = Math.ceil(width * scale);
  cv.height = Math.ceil(H * scale);
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('تعذّر تجهيز اللوحة');
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('تعذّر حفظ الصورة');
  return blob;
}

export async function exportDeckPng(d: DeckData, icons: Record<string, string>, scale = 2): Promise<Blob> {
  return rasterize(buildDeckHtml(d, icons), DECK_W, scale);
}

/* ---------- PDF: طباعة الـ HTML كله (أخضر/أحمر كامل) ---------- */
export function exportDeckPdf(d: DeckData, icons: Record<string, string>): boolean {
  const t = theme(d.down);
  const html = buildDeckHtml(d, icons).replace(
    '</head>',
    `<style>
      @page{size:${DECK_W}px ${Math.round(DECK_W * 0.707)}px;margin:0}
      html,body{margin:0;padding:0;background:${DECK_COLORS.white2};-webkit-print-color-adjust:exact;print-color-adjust:exact}
      section{page-break-after:always;break-after:page}
      section:last-child{page-break-after:auto;break-after:auto}
      *{-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important}
      table,div,ul{page-break-inside:avoid;break-inside:avoid}
      @media screen{body{background:${t.deep};padding:var(--p-px-14)}}
    </style></head>`
  );

  const w = window.open('', '_blank', 'width=1280,height=900');
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => {
    try { w.print(); } catch { /* المتصفح منع الطباعة */ }
  }, 900);
  return true;
}

/* ═════════ src/lib/pricing-deck-excel.ts (مدمج) ═════════ */
/* ══════════════════════════════════════════════════════════════════════
 *  تصدير Excel — ملف متعدد الأوراق بالألوان الكاملة
 *  أخضر بالكامل لو ربح / أحمر بالكامل لو خسارة + كل الرسومات
 * ══════════════════════════════════════════════════════════════════════ */



type X = {
  deep: string;
  mid: string;
  text: string;
  sub: string;
  rowA: string;
  rowB: string;
  border: string;
  state: string;
  accent: string;
};

const XL = (down: boolean): X =>
  down
    ? {
        deep: 'FF7F1D1D',
        mid: 'FF991B1B',
        text: 'FF7F1D1D',
        sub: 'FFB91C1C',
        rowA: 'FFFDE8E8',
        rowB: 'FFFFF5F5',
        border: 'FFDC2626',
        state: 'خسارة',
        accent: 'FFEF4444',
      }
    : {
        deep: 'FF14532D',
        mid: 'FF166534',
        text: 'FF14532D',
        sub: 'FF15803D',
        rowA: 'FFE9FBEE',
        rowB: 'FFF6FEF9',
        border: 'FF16A34A',
        state: 'ربح',
        accent: 'FF22C55E',
      };

/* الخطوط تُقرأ من :root وقت التصدير، مش من ثابت اتحمّل مرة واحدة. */
const fontEn = () => cssFontName('--font-en');
const fontAr = () => cssFontName('--font-ar');
const fontNumber = () => cssFontName('--font-number');
/* Arabic-only ranges (without Arabic-Indic digits) so numeric cells stay on the Latin stack. */
const AR_LETTERS = /[\u0621-\u063A\u0641-\u064A\u066E-\u066F\u0671-\u06D3\u06FA-\u06FC\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
const hasArabic = (s: string) => AR_LETTERS.test(String(s));
const isNumericValue = (s: string) =>
  !hasArabic(s) && !/[A-Za-z]/.test(String(s)) && /[0-9\u0660-\u0669\u06F0-\u06F9]/.test(String(s));
const fontFor = (s: string) => (isNumericValue(s) ? fontNumber() : hasArabic(s) ? fontAr() : fontEn());

const thin = (c: string) => ({ style: 'thin' as const, color: { argb: c } });
const boxAll = (c: string) => ({ top: thin(c), left: thin(c), bottom: thin(c), right: thin(c) });

function title(ws: import('exceljs').Worksheet, c: X, text: string, span: number, row: number) {
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: fontAr(), size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.mid } };
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.mergeCells(row, 1, row, span);
  for (let i = 1; i <= span; i++) ws.getCell(row, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.mid } };
  ws.getRow(row).height = 30;
}

function sub(ws: import('exceljs').Worksheet, c: X, text: string, span: number, row: number) {
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: fontAr(), size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.accent } };
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.mergeCells(row, 1, row, span);
  for (let i = 1; i <= span; i++) ws.getCell(row, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.accent } };
  ws.getRow(row).height = 24;
}

function head(ws: import('exceljs').Worksheet, c: X, cols: string[], row: number) {
  cols.forEach((h, i) => {
    const cell = ws.getCell(row, i + 1);
    cell.value = h;
    cell.font = { name: fontAr(), size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.deep } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = boxAll(c.border);
  });
  ws.getRow(row).height = 26;
}

function dataRow(ws: import('exceljs').Worksheet, c: X, vals: string[], row: number, span: number) {
  const fill = row % 2 === 0 ? c.rowA : c.rowB;
  vals.forEach((v, i) => {
    const cell = ws.getCell(row, i + 1);
    cell.value = v;
    cell.font = { name: fontFor(v), size: 11, bold: i === 0 && !isNumericValue(v), color: { argb: i === 0 ? c.text : c.deep } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
    cell.alignment = { vertical: 'middle', horizontal: i === 0 ? 'right' : 'center', wrapText: true };
    cell.border = boxAll(c.border);
  });
  void span;
  ws.getRow(row).height = 22;
}

function note(ws: import('exceljs').Worksheet, c: X, text: string, row: number, span: number) {
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: fontAr(), size: 11, bold: true, color: { argb: c.text } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
  cell.alignment = { vertical: 'middle', horizontal: 'right', wrapText: true };
  cell.border = boxAll(c.border);
  ws.mergeCells(row, 1, row, span);
  for (let i = 1; i <= span; i++) {
    ws.getCell(row, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
    ws.getCell(row, i).border = boxAll(c.border);
  }
  ws.getRow(row).height = 22;
}

function widths(ws: import('exceljs').Worksheet, w: number[]) {
  w.forEach((v, i) => {
    ws.getColumn(i + 1).width = v;
  });
}

function rtl(ws: import('exceljs').Worksheet) {
  ws.views = [{ rightToLeft: true, state: 'frozen', ySplit: 0 }];
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
}

export async function exportDeckExcel(d: DeckData, icons: Record<string, string>): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const c = XL(d.down);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'BRAVO — تسعير المنتجات';
  wb.created = new Date();

  /* ---------- ورقة الغلاف ---------- */
  const s0 = wb.addWorksheet('الغلاف');
  rtl(s0);
  s0.columns = [{ width: 30 }, { width: 26 }, { width: 26 }, { width: 26 }];
  const big = s0.getCell('A2');
  big.value = 'بريزنتيشن خطوات التسعير';
  big.font = { name: fontFor(String(big.value)), size: 28, bold: true, color: { argb: 'FFFFFFFF' } };
  big.alignment = { vertical: 'middle', horizontal: 'center' };
  s0.mergeCells('A2:D2');
  for (let i = 1; i <= 4; i++) s0.getCell(2, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.mid } };
  s0.getRow(2).height = 46;

  const stt = s0.getCell('A3');
  stt.value = `الحالة: ${c.state}`;
  stt.font = { name: fontFor(String(stt.value)), size: 18, bold: true, color: { argb: c.deep } };
  stt.alignment = { vertical: 'middle', horizontal: 'center' };
  s0.mergeCells('A3:D3');
  for (let i = 1; i <= 4; i++) s0.getCell(3, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
  s0.getRow(3).height = 32;

  const hl = s0.getCell('A4');
  hl.value = d.quality ? `${d.headline} — الجودة: ${d.quality.label}` : d.headline;
  hl.font = { name: fontFor(String(hl.value)), size: 13, bold: true, color: { argb: c.sub } };
  hl.alignment = { vertical: 'middle', horizontal: 'center' };
  s0.mergeCells('A4:D4');
  s0.getRow(4).height = 24;

  /* 🖼️ صورة المنتج فوق الملخص — data URL ⇒ base64 لـ ExcelJS */
  let afterImage = 6;
  if (d.productImage) {
    const mime = (d.productImage.split(',')[0] || '').toLowerCase();
    const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpeg' : 'png';
    const b64 = d.productImage.split(',')[1] || '';
    if (b64) {
      const im = wb.addImage({ base64: b64, extension: ext });
      s0.addImage(im, { tl: { col: 0.15, row: 4.2 }, ext: { width: 150, height: 150 } });
      s0.mergeCells('A5:D5');
      s0.getRow(5).height = 100;
      afterImage = 7;
    }
  }

  let r = afterImage;
  title(s0, c, 'الملخص الكامل', 4, r++);
  for (const card of d.summary) {
    const a = s0.getCell(r, 1);
    a.value = card.l;
    a.font = { name: fontFor(String(a.value)), size: 12, bold: true, color: { argb: c.text } };
    a.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
    a.alignment = { vertical: 'middle', horizontal: 'right' };
    a.border = boxAll(c.border);
    const b = s0.getCell(r, 2);
    b.value = card.v;
    b.font = { name: fontFor(card.v), size: 13, bold: !isNumericValue(card.v), color: { argb: c.deep } };
    b.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
    b.alignment = { vertical: 'middle', horizontal: 'center' };
    b.border = boxAll(c.border);
    s0.mergeCells(r, 2, r, 4);
    for (let i = 2; i <= 4; i++) {
      s0.getCell(r, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
      s0.getCell(r, i).border = boxAll(c.border);
    }
    s0.getRow(r).height = 24;
    r++;
  }
  r++;
  title(s0, c, 'الخطوات بالتفصيل', 4, r++);
  for (let i = 0; i < d.pages.length; i++) {
    const p = d.pages[i];
    const a = s0.getCell(r, 1);
    a.value = `${i + 1}. ${p.title}`;
    a.font = { name: fontFor(String(a.value)), size: 12, bold: true, color: { argb: c.text } };
    a.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowB } };
    a.alignment = { vertical: 'middle', horizontal: 'right', wrapText: true };
    a.border = boxAll(c.border);
    const b = s0.getCell(r, 2);
    b.value = `${p.label} — ${p.big}`;
    b.font = { name: fontFor(String(b.value)), size: 12, bold: true, color: { argb: c.deep } };
    b.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowB } };
    b.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    b.border = boxAll(c.border);
    s0.mergeCells(r, 2, r, 4);
    for (let k = 2; k <= 4; k++) {
      s0.getCell(r, k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowB } };
      s0.getCell(r, k).border = boxAll(c.border);
    }
    s0.getRow(r).height = 24;
    r++;
  }
  r++;
  title(s0, c, 'الرسومات', 4, r++);
  let imgRow = r;
  const keys = ['mat', 'op', 'total', 'sell', 'trend'];
  keys.forEach((k, i) => {
    const id = icons[k];
    if (!id) return;
    const b64 = id.split(',')[1] || '';
    if (!b64) return;
    const im = wb.addImage({ base64: b64, extension: 'png' });
    s0.addImage(im, { tl: { col: 0.15 + i, row: imgRow - 1 }, ext: { width: 110, height: 110 } });
  });
  s0.getRow(imgRow).height = 92;
  r = imgRow + 7;
  if (d.warnings.length) {
    title(s0, c, 'تنبيهات', 4, r++);
    for (const w of d.warnings) note(s0, c, w, r++, 4);
  }
  s0.getCell(r + 1, 1).value = d.stamp;
  s0.getCell(r + 1, 1).font = { name: fontFor(String(d.stamp)), size: 10, color: { argb: c.sub } };

  /* ---------- ورقة: الخطوات (5 خطوات كاملة) ---------- */
  const s1 = wb.addWorksheet('الخطوات');
  rtl(s1);
  widths(s1, [6, 22, 26, 24, 46, 34]);
  let q = 1;
  s1.getRow(q).height = 8;
  q++;
  for (let i = 0; i < d.pages.length; i++) {
    const p = d.pages[i];
    const pct = Math.round(((i + 1) / d.pages.length) * 100);
    sub(s1, c, `خطوة ${i + 1} من ${d.pages.length} — ${p.title}  (${pct}%)`, 6, q++);
    head(s1, c, ['البند', 'القيمة', 'التفصيل', 'الحالة'], q);
    q++;
    dataRow(s1, c, [p.label, p.big, p.title, c.state], q++, 6);
    for (const card of p.cards) dataRow(s1, c, [card.l, card.v, '', ''], q++, 6);
    for (const n of p.notes) note(s1, c, n, q++, 6);
    q++;
  }

  /* ---------- ورقة: جدول البيانات ---------- */
  const s2 = wb.addWorksheet('جدول البيانات');
  rtl(s2);
  widths(s2, [26, 34, 24, 24, 18]);
  title(s2, c, 'جدول بيانات التسعير', 5, 1);
  head(s2, c, ['البند', 'التفصيل', 'للقطعة', 'للطلبية', 'النسبة'], 3);
  let z = 4;
  for (const row of d.table) dataRow(s2, c, [row.label, row.detail, row.piece, row.order, row.pct], z++, 5);

  /* ---------- ورقة: الخامات ---------- */
  if (d.materials.length) {
    const s3 = wb.addWorksheet('الخامات');
    rtl(s3);
    widths(s3, [34, 22, 18, 24, 24]);
    title(s3, c, 'تفاصيل الخامات', 5, 1);
    head(s3, c, ['الخامة', 'الوزن', 'النسبة', 'سعر الكيلو', 'التكلفة'], 3);
    let y = 4;
    for (const m of d.materials) dataRow(s3, c, [m.name, m.grams, m.pct, m.price, m.cost], y++, 5);
  }

  /* ---------- ورقة: التشغيل ---------- */
  if (d.opRows.length) {
    const s4 = wb.addWorksheet('تكاليف التشغيل');
    rtl(s4);
    widths(s4, [34, 26, 18, 24, 20]);
    title(s4, c, 'تفاصيل تكاليف التشغيل', 5, 1);
    head(s4, c, ['البند', 'الفئة', 'النوع', 'المبلغ', 'من التكلفة'], 3);
    let x2 = 4;
    for (const o of d.opRows) dataRow(s4, c, [o.name, o.categoryLabel, o.kindLabel, o.amount, o.share], x2++, 5);
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ═════════ src/lib/pricing-drafts.ts (مدمج) ═════════ */
/* ══════════════════════════════════════════════════════════════════════
 *  سجل التسعير والمسودات — كل تركيبة ليها سجل خاص بيها
 * ══════════════════════════════════════════════════════════════════════
 *  المشكلة: كل خانة في صفحة التسعير كانت `useState` عادية، فلما المستخدم
 *  يطلع من الصفحة أو يعمل تحديث كل شغله بيضيع. هنا بنخزن الحالة كاملة:
 *
 *   • «الحفظ التلقائي» — آخر حالة لكل تركيبة على حدة ( بيرجع لوحده ).
 *   • «السجل» — لقطات متسلسلة، كل واحدة باسم تركيبتها ووقتِها.
 *
 *  السجل **منظّم حسب التركيبة**: كل تركيبة عندها قائمتها، وكل لقطة
 *  فيها كل بياناتها (الاسم، الحجم، الوزن، القطع، السعر، المواد،
 *  وبنود تكاليف التشغيل).
 *
 *  localStorage عن قصد — الداتا صغيرة (أرقام + صورة data URL واحدة لكل
 *  تركيبة، مش نسخة في كل لقطة).
 */





export interface DraftIngredient {
  id: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  materialPrice: number;
  percentage: number;
  quantity: number;
  cost: number;
  available: number;
  notes: string;
}

export interface DraftOperatingRow {
  id: string;
  name: string;
  category: string;
  mode: 'amount' | 'perPiece' | 'percent';
  value: string;
}

export interface DraftCosts {
  packaging: number;
  labor: number;
  electricity: number;
  water: number;
  transport: number;
  overhead: number;
  other: number;
  wastagePercent: number;
}

export interface PricingSnapshot {
  formulaName: string;
  formulaDescription: string;
  formulaCategory: string;
  formulaStatus: string;
  formulaCode: string;
  /** درجة جودة التركيبة المختارة من مخزن الجودات */
  formulaQuality?: string;
  formulaImage: string;
  /** رمز التركيبة (emoji) — بيتعرض كمعاينة لما مفيش صورة */
  formulaEmoji: string;
  batchSize: number;
  batchUnit: string;
  productWeight: string;
  productWeightUnit: string;
  productPcs: string;
  autoPieces: boolean;
  sellPrice: string;
  targetProfitAmount: number;
  wastagePercent: number;
  costs?: DraftCosts;
  ingredients: DraftIngredient[];
  operatingRows: DraftOperatingRow[];
  /** حالة تخطي خطوة تكاليف التشغيل في معالج التركيبة */
  costsSkipped?: boolean;
  /* ── أرقام التسعير وقت ما اتحفظت اللقطة (عشان السجل يوريها) ── */
  costPiece: number;
  totalCost: number;
  netProfit: number;
  /** هامش الربح من المبيعات % */
  netPct: number;
  /** العائد على التكلفة % */
  roe: number;
  /** هل أرقام التسعير صالحة؟ `false` = عدد القطع غير متاح (وحدة مجهولة) —
   *  فتُعرض الأرقام المعتمدة على القطع «—» ولا تُقرأ كقيمة مالية حقيقية.
   *  لقطات قديمة/مستوردة بلا الحقل = `true`. */
  metricsAvailable: boolean;
}

/** لقطة قديمة من غير أرقام التسعير — بنملاها بصفر */
export type DraftMetrics = Pick<PricingSnapshot, 'costPiece' | 'totalCost' | 'netProfit' | 'netPct' | 'roe'>;

export const ZERO_METRICS: DraftMetrics = { costPiece: 0, totalCost: 0, netProfit: 0, netPct: 0, roe: 0 };

/**
 * يملا أي حقل ناقص في اللقطة، وبيصحّح ترميز أي نص تالف جوّاها.
 * لازم تنادي على كل قراءة من المخزن: لقطات قديمة اتحفظت قبل ما الحقول
 * دي تتضاف (وأهمها `ingredients` / `operatingRows` / أرقام الربح) فكانت
 * `undefined`، وبعضها اتحفظ بترميز غلط من لخبطة PowerShell.
 */
export function normalizeSnapshot(raw: unknown): PricingSnapshot {
  const s = (raw ?? {}) as Partial<PricingSnapshot>;
  const T = fixText; // النصوص المحفوظة ممكن تكون تالفة ترميز (شوف lib/encoding)
  return {
    formulaName: T(s.formulaName || ''),
    formulaDescription: T(s.formulaDescription || ''),
    formulaCategory: T(s.formulaCategory || ''),
    formulaStatus: s.formulaStatus || '',
    formulaCode: T(s.formulaCode || ''),
    formulaQuality: T(s.formulaQuality || ''),
    formulaImage: s.formulaImage || '',
    formulaEmoji: s.formulaEmoji || '🧴',
    batchSize: Number(s.batchSize) || 0,
    batchUnit: T(s.batchUnit || UNIT_KG),
    productWeight: s.productWeight ?? '',
    productWeightUnit: T(s.productWeightUnit || UNIT_G),
    productPcs: s.productPcs ?? '',
    autoPieces: s.autoPieces ?? true,
    sellPrice: s.sellPrice ?? '',
    targetProfitAmount: Number(s.targetProfitAmount) || 0,
    wastagePercent: Number(s.wastagePercent) || 0,
    costs: s.costs && typeof s.costs === 'object'
      ? {
          packaging: Number(s.costs.packaging) || 0,
          labor: Number(s.costs.labor) || 0,
          electricity: Number(s.costs.electricity) || 0,
          water: Number(s.costs.water) || 0,
          transport: Number(s.costs.transport) || 0,
          overhead: Number(s.costs.overhead) || 0,
          other: Number(s.costs.other) || 0,
          wastagePercent: Number(s.costs.wastagePercent) || 0,
        }
      : undefined,
    ingredients: (Array.isArray(s.ingredients) ? s.ingredients : []).map((i) => ({ ...i, materialName: T(i.materialName || ''), materialUnit: T(i.materialUnit || ''), notes: T(i.notes || '') })),
    operatingRows: (Array.isArray(s.operatingRows) ? s.operatingRows : []).map((r) => ({ ...r, name: T(r.name || ''), category: T(r.category || '') })),
    costsSkipped:
      s.costsSkipped ??
      ((Array.isArray(s.operatingRows) ? s.operatingRows.length : 0) === 0 &&
        (Number(s.productWeight) > 0 || !!s.sellPrice)),
    costPiece: Number(s.costPiece) || 0,
    totalCost: Number(s.totalCost) || 0,
    netProfit: Number(s.netProfit) || 0,
    netPct: Number(s.netPct) || 0,
    roe: Number(s.roe) || 0,
    /* غياب الحقل = لقطة قديمة/مستوردة قبل إضافة العلم ⇒ أرقامها كانت محسوبة فعليًا */
    metricsAvailable: s.metricsAvailable !== false,
  };
}

export interface PricingDraft {
  id: string;
  at: number;
  label: string;
  /** اسم التركيبة (للعرض) */
  formulaName: string;
  formulaCode: string;
  /** مفتاح التجميع — الكود لو موجود وإلا الاسم */
  key: string;
  data: PricingSnapshot;
}

const LIVE_KEY = 'bravo:pricing-live-v1';
const DRAFTS_KEY = 'bravo:pricing-drafts-v1';
/** الصور — نسخة واحدة لكل تركيبة (مش متكررة في كل لقطة) */
const IMAGES_KEY = 'bravo:pricing-images-v1';
/** أقصى عدد لقطات لكل تركيبة */
const MAX_PER_FORMULA = 15;
/** أقصى عدد إجمالي */
const MAX_TOTAL = 200;

/** آخر رسالة خطأ في الكتابة (الحصة اتملت) — الواجهة بتعرضها */
let lastWriteError = '';
/** آخر رسالة خطأ في الكتابة */
export function getWriteWarning(): string {
  return lastWriteError;
}

/**
 * مفتاح التركيبة: الكود لو موجود وإلا الاسم.
 * عشان تغيير اسم التركيبة مايقسّمش سجلها، ولما اتنين تركيبات بنفس
 * الاسم ما يتمدجوش في كارت واحد.
 */
export function groupKey(name: string, code?: string): string {
  const c = fixText((code || '').trim());
  if (c) return `code:${c}`;
  const n = fixText((name || '').trim());
  return `name:${n || 'تركيبة بدون اسم'}`;
}

/** مفتاح اللقطة (يرجّع للمفتاح الجديد، ويتعامل مع اللقطات القديمة) */
export function draftKey(d: PricingDraft): string {
  return d.key || groupKey(d.formulaName, d.formulaCode || d.data?.formulaCode);
}

/** مفاتيح كارت السجل (FormulaGroup) — لو واحد منها وصل كمفتاح في خريطة
 *  الحفظ التلقائي يبقى الخريطة متلوثة (كنتalhut سببه spread للكارت كله). */
const GROUP_KEYS = new Set(['key', 'name', 'code', 'category', 'image', 'emoji', 'count', 'lastAt', 'live', 'items']);

/** بتتحقق إن القيمة لقطة تسعير فعلاً (مش كارت سجل تسرّب للمخزن) */
function isSnapshot(v: unknown): boolean {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const o = v as Record<string, unknown>;
  if ('items' in o || 'lastAt' in o || 'count' in o) return false;
  return 'formulaName' in o || 'sellPrice' in o || 'batchSize' in o;
}

/**
 * لقطة فاضية تماماً (لا اسم ولا مواد ولا أرقام) — مش بنحفظها.
 * كانت بتتخزّن تحت اسم «تركيبة بدون اسم» وتظهر في السجل بكل الخانات
 * «—»، وما بتتنضفش غير لو المستخدم حذفها بنفسه.
 */
export function isEmptySnapshot(s: PricingSnapshot): boolean {
  const pcsNum = Number(s.productPcs);
  const hasPieces = Boolean(s.productPcs) && (!Number.isNaN(pcsNum) && pcsNum > 0);
  const hasIng = Array.isArray(s.ingredients) && s.ingredients.some((i) => i.materialId || i.materialName.trim() || Number(i.quantity) > 0 || Number(i.cost) > 0);
  const hasOp = Array.isArray(s.operatingRows) && s.operatingRows.some((r) => r.name.trim() || Number(r.value) > 0);
  const hasBatch = Boolean(s.batchSize) && s.batchSize > 0;
  const hasSell = s.sellPrice.trim() && Number(s.sellPrice) > 0;
  const hasWeight = s.productWeight.trim() && Number(s.productWeight) > 0;
  const hasProfit = Number(s.targetProfitAmount) > 0 || Number(s.wastagePercent) > 0;

  // صرفت الافتراضية فقط؟ نصفار الإضافي وندقق
  const name = (s.formulaName || '').trim();
  const code = (s.formulaCode || '').trim();
  const cat = (s.formulaCategory || '').trim();
  const desc = (s.formulaDescription || '').trim();
  const img = (s.formulaImage || '').trim();
  const quality = (s.formulaQuality || '').trim();
  const hasMeta = Boolean(name || code || cat || desc || img || quality);

  return !(hasMeta || hasIng || hasOp || hasBatch || hasSell || hasWeight || hasProfit || hasPieces);
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** بيشيل الصور من القيمة (أكبر جزء في الحجم) — للحصة اللي قربت تتملي */
function stripImages(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((d) => {
      const draft = d as PricingDraft;
      if (!draft || typeof draft !== 'object' || !draft.data) return draft;
      return { ...draft, data: { ...draft.data, formulaImage: '' } };
    });
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = v && typeof v === 'object' ? { ...(v as Record<string, unknown>), formulaImage: '' } : v;
    }
    return out;
  }
  return value;
}

function write(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    lastWriteError = '';
    return true;
  } catch {
    /* الحصة اتملت — أول حاجة: من غير صور */
    try {
      window.localStorage.setItem(key, JSON.stringify(stripImages(value)));
      lastWriteError = 'مساحة التخزين قربت تتملي — اتشالت الصور من السجل الجديد';
      return true;
    } catch {
      /* لسه مش كافي — نقصنا أقدم اللقطات واحدة واحدة */
      if (Array.isArray(value)) {
        let list = value as PricingDraft[];
        while (list.length > 1) {
          list = list.slice(0, Math.max(1, Math.floor(list.length * 0.75)));
          try {
            window.localStorage.setItem(key, JSON.stringify(stripImages(list)));
            lastWriteError = 'مساحة التخزين اتملت — اتشالت أقدم اللقطات';
            return true;
          } catch {
            /* كمّل نقص */
          }
        }
      }
      lastWriteError = 'مساحة التخزين ممتلئة — مش قادر نحفظ أي لقطة جديدة';
      return false;
    }
  }
}

/* ── الصور: نسخة واحدة لكل تركيبة ── */
function readImages(): Record<string, string> {
  const raw = read<Record<string, string>>(IMAGES_KEY, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function saveImage(key: string, dataUri: string): void {
  if (!dataUri) return;
  const imgs = readImages();
  if (imgs[key] === dataUri) return;
  imgs[key] = dataUri;
  write(IMAGES_KEY, imgs);
}

function dropImage(key: string): void {
  const imgs = readImages();
  if (!(key in imgs)) return;
  delete imgs[key];
  write(IMAGES_KEY, imgs);
}

/** كل الحالات المحفوظة تلقائياً — واحد لكل تركيبة */
export function loadLiveAll(): Record<string, PricingSnapshot> {
  const raw = read<Record<string, PricingSnapshot> | PricingSnapshot | null>(LIVE_KEY, null);
  if (!raw) return {};
  const out: Record<string, PricingSnapshot> = {};
  const put = (key: string, value: unknown) => {
    if (GROUP_KEYS.has(key)) return; // مفاتيح كارت السجل — مش تركيبات
    if (!isSnapshot(value)) return;
    const s = normalizeSnapshot(value);
    if (isEmptySnapshot(s)) return; // مسودة فاضية — مش بتتخزّن
    const k = groupKey(s.formulaName, s.formulaCode);
    out[k] = s;
    if (s.formulaImage) saveImage(k, s.formulaImage);
  };

  if (!Array.isArray(raw) && typeof raw === 'object' && ('formulaName' in raw || 'sellPrice' in raw)) {
    // نسخة قديمة: snapshot واحدة بلا خريطة
    const s = normalizeSnapshot(raw);
    if (!isEmptySnapshot(s)) out[groupKey(s.formulaName, s.formulaCode)] = s;
  } else if (!Array.isArray(raw) && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, PricingSnapshot>)) put(k, v);
  }

  /* تنظيف + ترحيل المفاتيح (الاسم القديم → الكود الجديد) */
  if (!Array.isArray(raw) && typeof raw === 'object') {
    const before = Object.keys(raw as object);
    const after = Object.keys(out);
    const sameKeys = before.length === after.length && before.every((k) => k in out);
    if (!sameKeys) write(LIVE_KEY, out);
  }

  return out;
}

/** يحفظ آخر حالة لكل تركيبة على حدة — واللقطة الفاضية بتتشال بدل ما تتحفظ */
export function saveLive(data: PricingSnapshot): void {
  const snap = normalizeSnapshot(data);
  const key = groupKey(snap.formulaName, snap.formulaCode);
  const all = loadLiveAll();
  if (isEmptySnapshot(snap)) {
    if (key in all) {
      delete all[key];
      write(LIVE_KEY, all);
    }
    return;
  }
  all[key] = snap;
  write(LIVE_KEY, all);
  if (snap.formulaImage) saveImage(key, snap.formulaImage);
}

/** يكتب خريطة الحفظ التلقائي كما هي (من غير أي دمج تلقائي) — وبيشيل الفاضي */
export function saveLiveMap(map: Record<string, PricingSnapshot>): void {
  const clean: Record<string, PricingSnapshot> = {};
  for (const [k, v] of Object.entries(map)) {
    if (GROUP_KEYS.has(k)) continue;
    if (!isSnapshot(v)) continue;
    const s = normalizeSnapshot(v);
    if (isEmptySnapshot(s)) continue;
    clean[k] = s;
  }
  write(LIVE_KEY, clean);
}

/** كل المسودات — الأحدث أولاً (ولقطات فاضية بتتشال) */
export function loadDrafts(): PricingDraft[] {
  const list = read<PricingDraft[]>(DRAFTS_KEY, []);
  if (!Array.isArray(list)) return [];
  // لقطات قديمة ممكن تفتقد حقول — نملاها قبل ما الواجهة تقراها
  const imgs = readImages();
  let changed = false;
  const out = list
    .filter((d) => d && typeof d === 'object')
    .map((d) => {
      const data = normalizeSnapshot(d.data);
      const key = d.key || groupKey(d.formulaName, d.formulaCode || data.formulaCode);
      /* صورة قديمة جوّه اللقطة — ننقلها لمكان واحد ونمسحها من اللقطة */
      if (data.formulaImage) {
        imgs[key] = data.formulaImage;
        changed = true;
      }
      const stripped = { ...data, formulaImage: '' };
      if (!d.key || d.data?.formulaImage) changed = true;
      return {
        ...d,
        data: stripped,
        key,
        formulaName: d.formulaName ?? data.formulaName,
        formulaCode: d.formulaCode ?? data.formulaCode,
      };
    })
    .filter((d) => !isEmptySnapshot(d.data));
  if (changed) {
    write(DRAFTS_KEY, out);
    write(IMAGES_KEY, imgs);
  }
  return out;
}

/**
 * يحفظ لقطة جديدة في سجل التركيبة بتاعتها.
 * لو اللقطة مطابقة لآخر واحدة فيها مش بنكرّرها، وبنقفل العدد عند
 * MAX_PER_FORMULA لكل تركيبة (والقديم في السجل بيتشال) — من غير ما نمسح
 * لقطات تركيبات تانية.
 */
export function saveDraft(data: PricingSnapshot, label?: string): PricingDraft | null {
  const snap = normalizeSnapshot(data);
  if (isEmptySnapshot(snap)) return null; // لقطة فاضية — مش بنسجّلها
  const key = groupKey(snap.formulaName, snap.formulaCode);
  const list = loadDrafts();
  const fingerprint = (d: PricingSnapshot) => JSON.stringify({ ...d, formulaImage: '' });
  const mine = list.filter((d) => draftKey(d) === key);
  const last = mine[0];
  if (last && fingerprint(last.data) === fingerprint(snap)) return last;

  const draft: PricingDraft = {
    id: `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    label: (label ?? snap.formulaName ?? '').trim() || 'تركيبة بدون اسم',
    formulaName: snap.formulaName || 'تركيبة بدون اسم',
    formulaCode: snap.formulaCode || '',
    key,
    data: { ...snap, formulaImage: '' },
  };
  /* الأحدث في الأول، وبعدين نقص اللي زاد عن الحد لكل تركيبة */
  const all = [draft, ...list];
  const seen: Record<string, number> = {};
  const kept: PricingDraft[] = [];
  for (const d of all) {
    const k = draftKey(d);
    const c = (seen[k] || 0) + 1;
    if (c > MAX_PER_FORMULA) continue;
    seen[k] = c;
    kept.push(d);
  }
  write(DRAFTS_KEY, kept.slice(0, MAX_TOTAL));
  if (snap.formulaImage) saveImage(key, snap.formulaImage);
  return draft;
}

export function deleteDraft(id: string): void {
  write(DRAFTS_KEY, loadDrafts().filter((d) => d.id !== id));
}

/** إعادة تسمية لقطة */
export function renameDraft(id: string, label: string): void {
  const list = loadDrafts();
  const next = list.map((d) => (d.id === id ? { ...d, label: (label || '').trim() || d.formulaName || 'تركيبة بدون اسم' } : d));
  write(DRAFTS_KEY, next);
}

/** يمسح الحفظ التلقائي لتركيبة واحدة — من غير ما يمسح سجلها */
export function clearLive(key: string): void {
  const all = loadLiveAll();
  if (!(key in all)) return;
  delete all[key];
  write(LIVE_KEY, all);
}

/** بيلاقي مفتاح التركيبة من اسمها أو من مفتاحها */
function resolveKey(input: string): string {
  const all = loadLiveAll();
  if (input in all) return input;
  const byName = Object.entries(all).find(([, s]) => s.formulaName === input);
  if (byName) return byName[0];
  const draft = loadDrafts().find((d) => d.key === input || d.formulaName === input);
  return draft ? draftKey(draft) : input;
}

/** يمسح سجل تركيبة واحدة بس (كامل — بما فيها الحفظ التلقائي والصورة) */
export function clearFormula(nameOrKey: string): void {
  const key = resolveKey(nameOrKey);
  write(DRAFTS_KEY, loadDrafts().filter((d) => draftKey(d) !== key));
  const all = loadLiveAll();
  delete all[key];
  write(LIVE_KEY, all);
  dropImage(key);
}

export function clearDrafts(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DRAFTS_KEY);
  } catch {
    /* تجاهل */
  }
}

/* ── التصدير والاستيراد ── */
/** تصدير السجل كله أو مفاتيح محددة بس (نتيجة البحث/الفلتر) */
export function exportDrafts(keys?: string[]): string {
  const only = keys ? new Set(keys) : null;
  const keep = (k: string) => !only || only.has(k);
  const live = Object.fromEntries(Object.entries(loadLiveAll()).filter(([k]) => keep(k)));
  const drafts = loadDrafts().filter((d) => keep(draftKey(d)));
  const images = Object.fromEntries(Object.entries(readImages()).filter(([k]) => keep(k)));
  return JSON.stringify({ live, drafts, images }, null, 2);
}

/** تصدير تركيبة واحدة بس (الحفظ التلقائي + لقطاتها + صورتها) */
export function exportFormula(key: string): string {
  const k = resolveKey(key);
  const live = loadLiveAll();
  const drafts = loadDrafts().filter((d) => draftKey(d) === k);
  const imgs = readImages();
  return JSON.stringify({ formula: k, live: live[k] || null, drafts, image: imgs[k] || '' }, null, 2);
}

function csvCell(v: string | number): string {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** جدول السجل (رأس + صفوف) — بيتستخدم في CSV و Excel */
export interface DraftsTable {
  head: string[];
  rows: (string | number)[][];
}

const TABLE_HEAD = [
  'التركيبة', 'الكود', 'القسم', 'الحالة', 'الوقت', 'الحجم', 'وحدة الحجم', 'وزن القطعة', 'وحدة الوزن',
  'القطع', 'سعر البيع', 'تكلفة القطعة', 'إجمالي التكلفة', 'صافي الربح', 'من المبيعات %', 'من التكلفة %',
  'الهالك %', 'عدد المواد', 'بنود تشغيل', 'اسم النسخة',
];

/** خلية رقمية: قيمتها إن كانت أرقام التسعير صالحة، وإلا «—» بدل صفر مضلل */
const metricCell = (s: PricingSnapshot, v: number): string | number => (s.metricsAvailable ? v : '—');

function rowOf(s: PricingSnapshot, label: string, at: string): (string | number)[] {
  return [
    s.formulaName, s.formulaCode, s.formulaCategory, s.formulaStatus, at,
    s.batchSize, s.batchUnit, s.productWeight, s.productWeightUnit, s.productPcs, s.sellPrice,
    metricCell(s, s.costPiece), s.totalCost, metricCell(s, s.netProfit),
    metricCell(s, s.netPct), metricCell(s, s.roe), s.wastagePercent,
    (s.ingredients || []).length, (s.operatingRows || []).length, label,
  ];
}

function atText(t: number): string {
  return formatDateTime(t);
}

/** جدول كل السجل — (أو مفاتيح محددة بس) */
export function draftsTable(keys?: string[]): DraftsTable {
  const only = keys ? new Set(keys) : null;
  const keep = (k: string) => !only || only.has(k);
  const rows: (string | number)[][] = [];
  for (const [k, s] of Object.entries(loadLiveAll())) if (keep(k)) rows.push(rowOf(s, 'حفظ تلقائي', atText(Date.now())));
  for (const d of loadDrafts()) if (keep(draftKey(d))) rows.push(rowOf(d.data, d.label, atText(d.at)));
  return { head: TABLE_HEAD, rows };
}

/** جدول تركيبة واحدة بس */
export function formulaTable(key: string): DraftsTable {
  const k = resolveKey(key);
  const rows: (string | number)[][] = [];
  const live = loadLiveAll();
  if (live[k]) rows.push(rowOf(live[k], 'حفظ تلقائي', atText(Date.now())));
  for (const d of loadDrafts().filter((x) => draftKey(x) === k)) rows.push(rowOf(d.data, d.label, atText(d.at)));
  return { head: TABLE_HEAD, rows };
}

/** تصدير السجل كله CSV (للإكسل) — صف لكل لقطة (أو مفاتيح محددة بس) */
export function exportDraftsCsv(keys?: string[]): string {
  const t = draftsTable(keys);
  /* BOM عشان الإكسل يفتح العربي صح */
  return `\uFEFF${[t.head, ...t.rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
}

/** تصدير تركيبة واحدة CSV */
export function exportFormulaCsv(key: string): string {
  const t = formulaTable(key);
  return `\uFEFF${[t.head, ...t.rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}`;
}

export function importDrafts(json: string): number {
  const parsed = JSON.parse(json) as {
    live?: Record<string, PricingSnapshot> | PricingSnapshot | null;
    drafts?: PricingDraft[];
    images?: Record<string, string>;
  };
  if (parsed.live) {
    const incoming = Array.isArray(parsed.live)
      ? loadLiveAll()
      : 'formulaName' in (parsed.live as PricingSnapshot)
        ? loadLiveAll()
        : (parsed.live as Record<string, PricingSnapshot>);
    write(LIVE_KEY, { ...incoming, ...loadLiveAll() });
  }
  if (parsed.images && typeof parsed.images === 'object') {
    write(IMAGES_KEY, { ...readImages(), ...parsed.images });
  }
  const incoming = Array.isArray(parsed.drafts) ? parsed.drafts : [];
  if (incoming.length) {
    const normalized = incoming.map((d) => {
      const data = normalizeSnapshot(d.data);
      return { ...d, data: { ...data, formulaImage: '' }, key: d.key || groupKey(d.formulaName, d.formulaCode || data.formulaCode) };
    });
    write(DRAFTS_KEY, [...normalized, ...loadDrafts()].slice(0, MAX_TOTAL));
  }
  return incoming.length;
}

const numFromCell = (v: unknown): number => {
  const n = Number(String(v ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

/**
 * استيراد نسخ من صفوف جدول (CSV/Excel) بنفس أعمدة التصدير.
 * التفاصيل الكاملة للمواد مش موجودة في الجدول — بتستورد أرقام التسعير
 * والاسم والوقت، والمواد بتفضل فاضية.
 */
export function importTableRows(rows: (string | number)[][], head: (string | number)[] = TABLE_HEAD): number {
  const H = head.map((h) => String(h ?? '').trim());
  const col = (name: string) => {
    const i = H.indexOf(name);
    return i >= 0 ? i : TABLE_HEAD.indexOf(name);
  };
  const idx = {
    name: col('التركيبة'), code: col('الكود'), category: col('القسم'), status: col('الحالة'), at: col('الوقت'),
    size: col('الحجم'), sizeUnit: col('وحدة الحجم'), weight: col('وزن القطعة'), weightUnit: col('وحدة الوزن'),
    pcs: col('القطع'), price: col('سعر البيع'), costPiece: col('تكلفة القطعة'), totalCost: col('إجمالي التكلفة'),
    profit: col('صافي الربح'), netPct: col('من المبيعات %'), roe: col('من التكلفة %'), waste: col('الهالك %'),
    label: col('اسم النسخة'),
  };
  const cell = (r: (string | number)[], i: number) => (i >= 0 ? r[i] : '');
  const created: PricingDraft[] = [];
  rows.forEach((r, n) => {
    if (!r || !r.length) return;
    const name = String(cell(r, idx.name) ?? '').trim();
    if (!name) return;
    if (String(cell(r, idx.label) ?? '').trim() === 'حفظ تلقائي') return;
    const snap = normalizeSnapshot({
      formulaName: name,
      formulaCode: String(cell(r, idx.code) ?? '').trim(),
      formulaCategory: String(cell(r, idx.category) ?? '').trim(),
      formulaStatus: String(cell(r, idx.status) ?? '').trim(),
      batchSize: numFromCell(cell(r, idx.size)),
      batchUnit: String(cell(r, idx.sizeUnit) ?? '').trim() || UNIT_KG,
      productWeight: String(cell(r, idx.weight) ?? '').replace(/[^\d.-]/g, ''),
      productWeightUnit: String(cell(r, idx.weightUnit) ?? '').trim() || UNIT_G,
      productPcs: String(cell(r, idx.pcs) ?? '').replace(/[^\d.-]/g, ''),
      sellPrice: String(cell(r, idx.price) ?? '').replace(/[^\d.-]/g, ''),
      costPiece: numFromCell(cell(r, idx.costPiece)),
      totalCost: numFromCell(cell(r, idx.totalCost)),
      netProfit: numFromCell(cell(r, idx.profit)),
      netPct: numFromCell(cell(r, idx.netPct)),
      roe: numFromCell(cell(r, idx.roe)),
      /* عمود التكلفة/القطعة «—» في الملف = أرقام قطع غير متاحة وقت التصدير */
      metricsAvailable: String(cell(r, idx.costPiece) ?? '').trim() !== '—',
      wastagePercent: numFromCell(cell(r, idx.waste)),
      ingredients: [],
      operatingRows: [],
    });
    if (isEmptySnapshot(snap)) return;
    const atRaw = String(cell(r, idx.at) ?? '').trim();
    const parsedAt = Date.parse(atRaw);
    created.push({
      id: `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${n}`,
      at: Number.isFinite(parsedAt) ? parsedAt : Date.now(),
      label: String(cell(r, idx.label) ?? '').trim() || name,
      formulaName: snap.formulaName,
      formulaCode: snap.formulaCode,
      key: groupKey(snap.formulaName, snap.formulaCode),
      data: snap,
    });
  });
  if (created.length) write(DRAFTS_KEY, [...created, ...loadDrafts()].slice(0, MAX_TOTAL));
  return created.length;
}

/* ── نسخة احتياطية سريعة (للتراجع عن الحذف) ── */
export interface DraftsBackup {
  live: Record<string, PricingSnapshot>;
  drafts: PricingDraft[];
  images: Record<string, string>;
}

export function backupDrafts(): DraftsBackup {
  return { live: loadLiveAll(), drafts: loadDrafts(), images: readImages() };
}

export function restoreBackup(b: DraftsBackup): void {
  write(DRAFTS_KEY, b.drafts);
  write(LIVE_KEY, b.live);
  write(IMAGES_KEY, b.images);
}

/* ── المقارنة بين لقطتين ── */
export interface DiffRow {
  label: string;
  a: string;
  b: string;
  changed: boolean;
}

export interface MaterialDiff {
  name: string;
  status: 'added' | 'removed' | 'changed' | 'same';
  a: string;
  b: string;
}

export interface SnapshotDiff {
  rows: DiffRow[];
  materials: MaterialDiff[];
  changedCount: number;
}

function numText(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return String(Math.round(n * 100) / 100);
}

/** الفرق بين لقطتين: الأرقام + المواد (مضافة/متشالة/متغيّرة) */
export function diffSnapshots(a: PricingSnapshot, b: PricingSnapshot): SnapshotDiff {
  const rows: DiffRow[] = [];
  const push = (label: string, av: string, bv: string) => {
    rows.push({ label, a: av, b: bv, changed: av !== bv });
  };
  push('الحجم', `${numText(a.batchSize)} ${a.batchUnit}`, `${numText(b.batchSize)} ${b.batchUnit}`);
  push('وزن القطعة', `${a.productWeight} ${a.productWeightUnit}`, `${b.productWeight} ${b.productWeightUnit}`);
  push('القطع', String(a.productPcs || '—'), String(b.productPcs || '—'));
  push('سعر البيع', String(a.sellPrice || '—'), String(b.sellPrice || '—'));
  const m = (s: PricingSnapshot, v: number) => (s.metricsAvailable ? numText(v) : '—');
  push('تكلفة القطعة', m(a, a.costPiece), m(b, b.costPiece));
  push('إجمالي التكلفة', numText(a.totalCost), numText(b.totalCost));
  push('صافي الربح', m(a, a.netProfit), m(b, b.netProfit));
  push('من المبيعات', a.metricsAvailable ? `${numText(a.netPct)}%` : '—', b.metricsAvailable ? `${numText(b.netPct)}%` : '—');
  push('من التكلفة', a.metricsAvailable ? `${numText(a.roe)}%` : '—', b.metricsAvailable ? `${numText(b.roe)}%` : '—');
  push('الهالك', `${numText(a.wastagePercent)}%`, `${numText(b.wastagePercent)}%`);
  push('عدد المواد', String((a.ingredients || []).length), String((b.ingredients || []).length));
  push('بنود تشغيل', String((a.operatingRows || []).length), String((b.operatingRows || []).length));

  const keyOf = (i: DraftIngredient) => (i.materialName || i.materialId || '').trim().toLowerCase();
  const mapA = new Map((a.ingredients || []).map((i) => [keyOf(i), i]));
  const mapB = new Map((b.ingredients || []).map((i) => [keyOf(i), i]));
  const materials: MaterialDiff[] = [];
  for (const [k, ib] of mapB) {
    const ia = mapA.get(k);
    const line = (i?: DraftIngredient) => (i ? `${numText(i.quantity)} ${i.materialUnit} · ${numText(i.cost)}` : '—');
    if (!ia) materials.push({ name: ib.materialName || ib.materialId, status: 'added', a: '—', b: line(ib) });
    else {
      const changed = line(ia) !== line(ib);
      materials.push({ name: ib.materialName || ib.materialId, status: changed ? 'changed' : 'same', a: line(ia), b: line(ib) });
    }
  }
  for (const [k, ia] of mapA) {
    if (mapB.has(k)) continue;
    materials.push({ name: ia.materialName || ia.materialId, status: 'removed', a: `${numText(ia.quantity)} ${ia.materialUnit} · ${numText(ia.cost)}`, b: '—' });
  }
  const changedCount = rows.filter((r) => r.changed).length + materials.filter((m) => m.status !== 'same').length;
  return { rows, materials, changedCount };
}

/* ── مساحة التخزين ── */
export function storageUsage(): { used: number; quota: number; pct: number } {
  if (typeof window === 'undefined') return { used: 0, quota: 0, pct: 0 };
  let used = 0;
  for (const k of [LIVE_KEY, DRAFTS_KEY, IMAGES_KEY]) {
    const v = window.localStorage.getItem(k);
    if (v) used += v.length * 2; // UTF-16
  }
  const quota = 5 * 1024 * 1024;
  return { used, quota, pct: Math.min(100, Math.round((used / quota) * 100)) };
}

/* ── تجميع السجل حسب التركيبة ── */
export interface FormulaGroup {
  key: string;
  name: string;
  code: string;
  category: string;
  image: string;
  /** رمز التركيبة — يظهر في الكارت لما مفيش صورة */
  emoji: string;
  count: number;
  lastAt: number;
  /** آخر حالة محفوظة تلقائياً (لو موجودة) */
  live?: PricingSnapshot;
  items: PricingDraft[];
}

export function groupByFormula(): FormulaGroup[] {
  const live = loadLiveAll();
  const imgs = readImages();
  const map = new Map<string, FormulaGroup>();

  const touch = (key: string, name: string): FormulaGroup => {
    let g = map.get(key);
    if (!g) {
      g = {
        key,
        name: name || key,
        code: '',
        category: '',
        image: imgs[key] || live[key]?.formulaImage || '',
        emoji: live[key]?.formulaEmoji || '🧴',
        count: 0,
        lastAt: 0,
        live: live[key],
        items: [],
      };
      map.set(key, g);
    }
    return g;
  };

  for (const d of loadDrafts()) {
    const key = draftKey(d);
    const g = touch(key, d.formulaName || d.data.formulaName);
    g.items.push(d);
    g.count += 1;
    g.lastAt = Math.max(g.lastAt, d.at);
    if (!g.code) g.code = d.data.formulaCode || '';
    if (!g.category) g.category = d.data.formulaCategory || '';
    if (!g.image) g.image = imgs[key] || d.data.formulaImage || '';
    if (g.emoji === '🧴') g.emoji = d.data.formulaEmoji || g.emoji;
    if (g.name === g.key) g.name = d.formulaName || g.name;
  }
  // التركيبات اللي ليها حفظ تلقائي بس من غير لقطات لسه
  for (const [key, snap] of Object.entries(live)) {
    const g = touch(key, snap.formulaName || key);
    g.live = snap;
    g.lastAt = Math.max(g.lastAt, Date.now());
    if (!g.code) g.code = snap.formulaCode || '';
    if (!g.category) g.category = snap.formulaCategory || '';
    if (!g.image) g.image = imgs[key] || snap.formulaImage || '';
    g.emoji = snap.formulaEmoji || g.emoji;
  }

  return [...map.values()].sort((a, b) => b.lastAt - a.lastAt);
}

/** «منذ كذا» بالعربي — مختصر */
export function timeAgo(at: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 45) return 'الآن';
  const m = Math.floor(s / 60);
  if (m < 60) return `منذ ${m} دقيقة`;
  const h = Math.floor(m / 60);
  if (h < 24) return `منذ ${h} ساعة`;
  const d = Math.floor(h / 24);
  if (d < 30) return `منذ ${d} يوم`;
  return formatDate(at);
}

export function clockAt(at: number): string {
  return formatTime(at);
}
