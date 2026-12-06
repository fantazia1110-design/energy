import { P } from '../../system/palette';
import { getCategory } from '@/lib/category-store';

export interface ProductData {
  id: string;
  code: string;
  sku: string;
  name: string;
  category: string;
  emoji: string;
  image?: string;
  formula: string;
  packageSize: string;
  packageUnit: string;
  productionCost: string;
  wholesalePrice: string;
  retailPrice: string;
  currentQuantity: string;
  minStock: string;
  isActive: boolean;
  /** نوع المنتج: purchased (مشتري) | manufactured (مُنتج تصنيع) — اختياري */
  productType?: string;
  /** باركود UPC/EAN — اختياري */
  barcode?: string;
}

/** شبكة الكروت — نفس شبكة الموردين بالظبط */
export const PRODUCT_GRID = 'sup-grid';

/** أرقام التصميمات المتاحة + أسماؤها (تظهر في مُبدّل التصميم) */
export const PRODUCT_DESIGNS = [
  { id: 1, name: 'التركيبات الفاخرة' },
  { id: 2, name: 'الموردين' },
  { id: 3, name: 'البسيط النظيف' },
  { id: 4, name: 'الليلي الفاخر' },
  { id: 5, name: 'المربّع المضغوط' },
  { id: 6, name: 'الأفقي العريض' },
  { id: 7, name: 'الزجاجي الملوّن' },
  { id: 8, name: 'التذكرة' },
  { id: 9, name: 'البطاقة الجانبية' },
  { id: 10, name: 'الكارت الدائري' },
  { id: 11, name: 'الأزرق العمودي' },
  { id: 12, name: 'الوردي الملكي' },
  { id: 13, name: 'الجدول المجذوب' },
  { id: 14, name: 'الأسود الذهبي' },
] as const;

export type ProductDesignId = (typeof PRODUCT_DESIGNS)[number]['id'];

export const DESIGN_STORAGE_KEY = 'bravo:products-card-design';

export function loadProductDesign(): ProductDesignId {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(DESIGN_STORAGE_KEY);
    const n = Number(raw);
    if (n >= 1 && n <= 14) return n as ProductDesignId;
  } catch { /* ignore */ }
  return 1;
}

export function saveProductDesign(id: number) {
  try { window.localStorage.setItem(DESIGN_STORAGE_KEY, String(id)); } catch { /* ignore */ }
}

export const DEFAULT_PRODUCT_COLOR = { c: P['0891b2'], cl: P['22d3ee'] };

export function categoryColorFor(name: string): { c: string; cl: string } {
  const cat = getCategory(name);
  return cat ? { c: cat.c, cl: cat.cl } : DEFAULT_PRODUCT_COLOR;
}

export type CardCtx = {
  product: ProductData;
  current: number;
  min: number;
  stockStatus: string;
  retailNum: number;
  sc: string;
  scl: string;
  catCount: number;
  href: string;
};
