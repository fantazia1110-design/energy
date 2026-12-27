/* ═══ primutils المركزي — ملفات مدموجة في primitives-utils.ts (بانر باسم كل ملف أصلي). ═══ */

import { P } from '@/design/system';
import React, { type ReactNode } from 'react';
import { getCategory } from '@/lib/core';
import { ProductCard, Stable, TableAction } from '@/design/primitives';

/* ═════════ src/design/form/schema.ts (مدمج) ═════════ */
export type FieldControl =
  | 'text'
  | 'number'
  | 'money'
  | 'measure'
  | 'select'
  | 'date'
  | 'datetime'
  | 'toggle'
  | 'checkbox';

export type FieldValue = string | number | boolean | null | undefined;

export interface FieldOption {
  value: string;
  label: string;
  color?: string;
  disabled?: boolean;
  unitType?: string;
}

export interface FieldSchema {
  /** Stable form-control ID. Falls back to name when omitted. */
  id?: string;
  /** Data key used by controlled values and the renderer onChange callback. */
  name: string;
  control: FieldControl;
  label?: ReactNode;
  /** Plain-text accessible name for controls whose canonical API requires one. */
  ariaLabel?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  value?: FieldValue;
  onChange?: (value: FieldValue) => void;
  options?: readonly FieldOption[];
  unitId?: string;
  currencyId?: string;
  unitType?: string;
  unitSymbol?: string;
  currencySymbol?: string;
  accent?: string;
  searchable?: boolean;
  min?: string;
  max?: string;
  inputType?: 'text' | 'email' | 'password' | 'tel' | 'url';
  /** Class applied to the field shell. */
  className?: string;
  /** Class applied to the underlying control only. */
  controlClassName?: string;
}

export interface FieldSectionSchema {
  id: string;
  title?: string;
  description?: string;
  fields: readonly FieldSchema[];
}

/* ═════════ src/design/primitives/card/ProductCard.parts.ts (مدمج) ═════════ */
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

/* ═════════ src/design/primitives/field/field-layout.ts (مدمج) ═════════ */
/* Mark actual layout, not class-name conventions. Shared by canonical Fields.
 * One observer per type, reference-counted parents, no polling or value reads. */
const parents = new Map<HTMLElement, number>();
let resizeObserver: ResizeObserver | undefined;
let mutationObserver: MutationObserver | undefined;
let frame = 0;
function update(parent: HTMLElement) {
  const style = getComputedStyle(parent);
  const row = ['grid', 'inline-grid'].includes(style.display) ||
    (['flex', 'inline-flex'].includes(style.display) && ['row', 'row-reverse'].includes(style.flexDirection));
  const value = row ? 'row' : 'stack';
  if (parent.dataset.fieldLayout !== value) parent.dataset.fieldLayout = value;
}
function refresh() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => parents.forEach((_, parent) => update(parent)));
}
export function registerFieldLayout(parent: HTMLElement) {
  if (!parents.size) {
    resizeObserver = new ResizeObserver(entries => entries.forEach(entry => update(entry.target as HTMLElement)));
    mutationObserver = new MutationObserver(refresh);
    window.addEventListener('resize', refresh);
  }
  const count = parents.get(parent) ?? 0;
  parents.set(parent, count + 1);
  if (!count) {
    resizeObserver?.observe(parent);
    mutationObserver?.observe(parent, {attributes:true, attributeFilter:['class','style']});
  }
  update(parent);
  return () => {
    const remaining = (parents.get(parent) ?? 1) - 1;
    if (remaining) parents.set(parent, remaining);
    else {
      parents.delete(parent);
      resizeObserver?.unobserve(parent);
      delete parent.dataset.fieldLayout;
      // MutationObserver has no per-target unobserve: rebuild remaining targets.
      mutationObserver?.disconnect();
      parents.forEach((_, target) => mutationObserver?.observe(target, {attributes:true, attributeFilter:['class','style']}));
    }
    if (!parents.size) {
      resizeObserver?.disconnect();mutationObserver?.disconnect();
      resizeObserver=undefined;mutationObserver=undefined;
      cancelAnimationFrame(frame);window.removeEventListener('resize', refresh);
    }
  };
}

/* ═════════ src/design/primitives/table/actionKinds.ts (مدمج) ═════════ */
export type TableActionKind = 'info' | 'success' | 'edit' | 'danger' | 'secondary';

function actionText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(actionText).join(' ');
  if (React.isValidElement<{children?: React.ReactNode}>(node)) return actionText(node.props.children);
  return '';
}

/** Compatibility resolver for existing row buttons. New TableAction consumers
 * can supply kind explicitly; no per-page color dictionaries are needed. */
export function tableActionKind(label: string | undefined, children?: React.ReactNode): TableActionKind {
  const text = `${label || ''} ${actionText(children)}`;
  if (/حذف|إلغاء|الغاء|رفض|إيقاف|ايقاف|delete|cancel|reject/i.test(text)) return 'danger';
  if (/تعديل|تحرير|edit/i.test(text)) return 'edit';
  if (/دفعة|دفع|سداد|تحصيل|اعتماد|تأكيد|استلام|بدء|إكمال|اكتمال|إتمام|complete|approve|pay|start/i.test(text)) return 'success';
  if (/كشف|طباعة|تحميل|تصدير|فتح|تفاصيل|print|download|statement|open/i.test(text)) return 'info';
  return 'secondary';
}

/* ═════════ src/design/primitives/table/numCell.ts (مدمج) ═════════ */
/**
 * أرقام الجداول: نص عادي بأرقام ثابتة العرض، من غير كبسولة.
 * ممنوع نستخدم font-mono جوّه خلية جدول: badge-unified.css بيحوّله لكبسولة كود.
 */
export const NUM_CELL = 'tabular-nums whitespace-nowrap';
