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
import { dec, gt, gte, type Dec } from './decimal';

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
