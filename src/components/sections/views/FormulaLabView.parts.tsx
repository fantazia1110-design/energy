'use client';

import { UNIT_KG } from '@/lib/unit-defaults';
import React from 'react';
import { formatMoneyLean } from '@/lib/display-format';
import { MODULE_COLORS } from '@/config/sections';
import { toBaseFactor, calculateQuantityFromPercentage, validatePercentageSum } from '@/lib/utils';
import { CostingError, lineAmount } from '@/domain/costing/amounts';
import type { Formula } from '@/lib/formula-store';
import type { PricingSnapshot } from '@/lib/pricing-drafts';
import type { LabStepId } from '@/components/formula/LabWizard';
import { FLVP_COLORS } from '@/design/palette/screens/formulas';

// ===== دوال مساعدة ومكونات مأخوذة من FormulaDetailView =====

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

export function ingGrams(ing: { quantity?: number; materialUnit?: string }) {
  return (ing.quantity || 0) * ((toBaseFactor(ing.materialUnit || UNIT_KG) || 1) * 1000);
}

export function ingCostOf(ing: { quantity?: number; materialUnit?: string; price?: number }) {
  return (ingGrams(ing) / 1000) * (ing.price || 0);
}

export function fmtCost(n: number) {
  return formatMoneyLean(n);
}
// بطاقة إحصائية صغيرة داخل كارت التحذير — نسخة مصغرة وحمرا
export function WarnStat({ label, value, c, cl, icon }: { label: string; value: React.ReactNode; c: string; cl: string; icon: React.ReactNode }) {
  const rgb = hexToRgb(c);
  return (
    <div
      className="bravo-warn-stat-parts relative flex flex-col items-center justify-center gap-0.5 dsr-chip py-1.5 px-1 text-center overflow-hidden flvp-auto-1"
      
     style={{ ['--flvp-dyn-1' as string]: `linear-gradient(145deg, ${cl}, ${c})`, ['--flvp-dyn-2' as string]: 'var(--flp-white)', ['--flvp-dyn-3' as string]: 'var(--px-1-5) solid var(--flp-white-70)', ['--bravo-warn-rgb' as string]: `${rgb.r},${rgb.g},${rgb.b}` }}>
      <span className="si-formula-lab-parts-1 flex items-center justify-center w-7 h-7 dsr-pill bg-[color:var(--sys-surface)] shrink-0 relative z-[2] leading-none" >{icon}</span>
      <p className="si-formula-lab-parts-2 text-xs font-black relative z-[2]" >{label}</p>
      <p suppressHydrationWarning className="si-formula-lab-parts-3 text-lg font-black relative z-[2] m-0" ><span className="num-text">{value}</span></p>
    </div>
  );
}

// صندوق قيمة للمكونات (الكمية، النسبة، السعر، التكلفة) — نفس ألوان التركيبات بالظبط
export function ValueBox({ value, c, cl }: { value: React.ReactNode; c: string; cl: string }) {
  const rgb = hexToRgb(c);
  return (
    <div
      className="bravo-vbox ingredient-box relative h-16 dsr-control flex items-center justify-center overflow-hidden text-center flvp-auto-2"
      
     style={{ ['--flvp-dyn-1' as string]: `linear-gradient(145deg, ${cl}, ${c})`, ['--flvp-dyn-2' as string]: 'var(--flp-white)', ['--bravo-vbox-rgb' as string]: `${rgb.r},${rgb.g},${rgb.b}` }}>
      <div className="bravo-vbox-edge-top flvp-auto-3"   style={{ ['--flvp-dyn-4' as string]: `linear-gradient(90deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)`, ['--flvp-dyn-5' as string]: 'height var(--ds-t-0p3) var(--ds-ease-default)' }} />
      <div className="bravo-vbox-edge-bottom flvp-auto-4"   style={{ ['--flvp-dyn-4' as string]: `linear-gradient(90deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)`, ['--flvp-dyn-6' as string]: 'height var(--ds-t-0p3) var(--ds-ease-default) var(--ds-t-0p05)' }} />
      <div className="bravo-vbox-edge-right flvp-auto-5"   style={{ ['--flvp-dyn-7' as string]: `linear-gradient(180deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)` }} />
      <div className="bravo-vbox-edge-left flvp-auto-6"   style={{ ['--flvp-dyn-7' as string]: `linear-gradient(180deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)` }} />
      <div className="si-formula-lab-parts-4" />
      <p suppressHydrationWarning className="si-formula-lab-parts-5 text-2xl font-black relative z-[2] m-0" ><span className="num-text">{value}</span></p>
    </div>
  );
}

export function round2(n: number) { return Math.round(n * 100) / 100; }

export function statusLabel(s: Formula['status']) {
  return s === 'approved' ? 'معتمدة' : s === 'testing' ? 'تحت الاختبار' : s === 'archived' ? 'مؤرشفة' : 'مسودة';
}

/** محوّل لون شفاف إلى لون ثابت صريح: percentage نحو الأبيض (موجب) أو الأسود (سالب) */
export function shade(hex: string, pct: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = pct < 0 ? 0 : 255;
  const p = Math.min(100, Math.abs(pct)) / 100;
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/**
 * التكلفة الحية المتوقعة لتركيبة جاهزة — خامات بالأسعار الحالية، نفس رقم جدول المكونات.
 *
 * مقياس عرض للقراءة فقط: لو وصلت بيانات غير صالحة (سعر/كمية سالبة) لا نكسر القائمة
 * ولا نحسب رقمًا مضلّلًا — القيمة تُرفض وتُمنع من الإدخال، وهنا نرجّع صفرًا للعرض.
 */
export function previewLiveCost(f: Formula, materials: RawMaterial[]): number {
  const size = parseFloat(f.baseBatchSize) || 0;
  if (size <= 0) return 0;
  let raw = 0;
  try {
    for (const ing of (f.ingredients || []).filter((x) => x.materialName)) {
      const material = materials.find((m) => m.name === ing.materialName);
      const price = ing.price && ing.price > 0 ? ing.price : material?.price || 0;
      raw += lineAmount(calculateQuantityFromPercentage(size, ing.percentage || 0), price);
    }
  } catch (error) {
    if (error instanceof CostingError) return 0;
    throw error;
  }
  return round2(raw);
}

export function resolveSnapshotStep(s: PricingSnapshot): LabStepId {
  if (
    !s.formulaName?.trim() ||
    !s.formulaDescription?.trim() ||
    !s.formulaCategory?.trim() ||
    !s.formulaCode?.trim() ||
    !s.formulaStatus ||
    !s.formulaQuality?.trim() ||
    !(Number(s.batchSize) > 0) ||
    !s.batchUnit
  ) return 1;
  const rows = (s.ingredients || []).filter((ing) => ing.materialName);
  if (rows.length === 0 || !validatePercentageSum(rows.map((ing) => ing.percentage)).valid) return 2;
  if (!(Number(s.productWeight) > 0) || !(Number(s.productPcs) > 0) || !(Number(s.sellPrice) > 0)) return 4;
  return 5;
}

export interface RawMaterial {
  id: string;
  name: string;
  scientificName?: string;
  price: number;
  unit: string;
  available: number;
  category: string;
}

export interface Ingredient {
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

export interface ProductionCosts {
  packaging: number;
  labor: number;
  electricity: number;
  water: number;
  transport: number;
  overhead: number;
  other: number;
  wastagePercent: number;
}
export const initialCosts: ProductionCosts = {
  packaging: 0,
  labor: 0,
  electricity: 0,
  water: 0,
  transport: 0,
  overhead: 0,
  other: 0,
  wastagePercent: 3,
};

// التركيبة المعروضة في المعمل عند عدم اختيار تركيبة جاهزة — بيانات فاضية لحالة التركيبة الجديدة
export const EMPTY_LAB_FORMULA: Formula = {
  id: 'empty-lab-formula',
  code: '',
  name: '',
  category: '',
  categoryColor: 'category-detergents',
  emoji: '🧴',
  description: '',
  baseBatchSize: '',
  batchUnit: UNIT_KG,
  targetPh: '',
  targetViscosity: '',
  status: 'draft',
  currentVersion: 0,
  ingredientsCount: 0,
  estimatedCost: '',
  products: [],
  ingredients: [],
  steps: [],
  warnings: [],
  tips: [],
  createdAt: '',
  updatedAt: '',
};

export function round4r(n: number) {
  return Math.round(n * 10000) / 10000;
}
export const LabIngBox = function LabIngBox({ c, cl, children, value }: { c: string; cl: string; children?: React.ReactNode; value?: React.ReactNode }) {
  const rgb = hexToRgb(c);
  return (
    <div
      className="bravo-lab-ing ingredient-box relative h-16 dsr-control flex items-center justify-center overflow-hidden text-center flvp-auto-7"
      
     style={{ ['--flvp-dyn-1' as string]: `linear-gradient(145deg, ${cl}, ${c})`, ['--flvp-dyn-2' as string]: 'var(--flp-white)', ['--bravo-lab-ing-rgb' as string]: `${rgb.r},${rgb.g},${rgb.b}` }}>
      <div className="bravo-lab-ing-edge-top flvp-auto-3"   style={{ ['--flvp-dyn-4' as string]: `linear-gradient(90deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)`, ['--flvp-dyn-5' as string]: 'height var(--ds-t-0p3) var(--ds-ease-default)' }} />
      <div className="bravo-lab-ing-edge-bottom flvp-auto-4"   style={{ ['--flvp-dyn-4' as string]: `linear-gradient(90deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)`, ['--flvp-dyn-6' as string]: 'height var(--ds-t-0p3) var(--ds-ease-default) var(--ds-t-0p05)' }} />
      <div className="bravo-lab-ing-edge-right flvp-auto-5"   style={{ ['--flvp-dyn-7' as string]: `linear-gradient(180deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)` }} />
      <div className="bravo-lab-ing-edge-left flvp-auto-6"   style={{ ['--flvp-dyn-7' as string]: `linear-gradient(180deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)` }} />
      <div className="si-formula-lab-parts-4" />
      {value !== undefined
        ? <p suppressHydrationWarning className="si-formula-lab-parts-5 text-2xl font-black relative z-[2] m-0" ><span className="num-text">{value}</span></p>
        : <div className="relative z-[2] w-full h-full flex items-center justify-center">{children}</div>}
    </div>
  );
};

export const LabPickBox = function LabPickBox({ children }: { children: React.ReactNode }) {
  const c = MODULE_COLORS['formula-lab'].main;
  const cl = FLVP_COLORS.amber400;
  const rgb = hexToRgb(c);
  return (
    <div
      className="bravo-lab-pick ing-pick-box ingredient-box relative h-16 dsr-control flex items-center justify-center overflow-hidden text-center flvp-auto-8"
      
     style={{ ['--flvp-dyn-8' as string]: `linear-gradient(135deg, ${c}, var(--flp-amber-700))`, ['--flvp-dyn-2' as string]: 'var(--flp-white)', ['--bravo-lab-pick-rgb' as string]: `${rgb.r},${rgb.g},${rgb.b}` }}>
      <div className="bravo-lab-pick-edge-top flvp-auto-3"   style={{ ['--flvp-dyn-4' as string]: `linear-gradient(90deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)`, ['--flvp-dyn-5' as string]: 'height var(--ds-t-0p3) var(--ds-ease-default)' }} />
      <div className="bravo-lab-pick-edge-bottom flvp-auto-4"   style={{ ['--flvp-dyn-4' as string]: `linear-gradient(90deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)`, ['--flvp-dyn-6' as string]: 'height var(--ds-t-0p3) var(--ds-ease-default) var(--ds-t-0p05)' }} />
      <div className="bravo-lab-pick-edge-right flvp-auto-5"   style={{ ['--flvp-dyn-7' as string]: `linear-gradient(180deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)` }} />
      <div className="bravo-lab-pick-edge-left flvp-auto-6"   style={{ ['--flvp-dyn-7' as string]: `linear-gradient(180deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)` }} />
      <div className="si-formula-lab-parts-4" />
      <div className="relative z-[2] w-full h-full flex items-center justify-center">{children}</div>
    </div>
  );
};
export const LabOrangePickBox = function LabOrangePickBox({ children }: { children: React.ReactNode }) {
  const c = FLVP_COLORS.amber600;
  const cl = FLVP_COLORS.amber400;
  const rgb = hexToRgb(c);
  return (
    <div
      className="bravo-orange-pick orange-pick-box ingredient-box relative h-14 dsr-control flex items-center justify-center overflow-hidden text-center flvp-auto-9"
      
     style={{ ['--flvp-dyn-9' as string]: 'linear-gradient(135deg, var(--flp-amber-400), var(--flp-amber-600))', ['--flvp-dyn-2' as string]: 'var(--flp-white)', ['--bravo-orange-pick-rgb' as string]: `${rgb.r},${rgb.g},${rgb.b}`, ['--sc' as string]: c, ['--sc-light' as string]: cl, ['--sc-soft' as string]: shade(c, 92) }}>
      <div className="bravo-orange-pick-edge-top flvp-auto-3"   style={{ ['--flvp-dyn-4' as string]: `linear-gradient(90deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)`, ['--flvp-dyn-5' as string]: 'height var(--ds-t-0p3) var(--ds-ease-default)' }} />
      <div className="bravo-orange-pick-edge-bottom flvp-auto-4"   style={{ ['--flvp-dyn-4' as string]: `linear-gradient(90deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)`, ['--flvp-dyn-6' as string]: 'height var(--ds-t-0p3) var(--ds-ease-default) var(--ds-t-0p05)' }} />
      <div className="bravo-orange-pick-edge-right flvp-auto-5"   style={{ ['--flvp-dyn-7' as string]: `linear-gradient(180deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)` }} />
      <div className="bravo-orange-pick-edge-left flvp-auto-6"   style={{ ['--flvp-dyn-7' as string]: `linear-gradient(180deg, transparent, ${cl}, var(--flp-white), ${cl}, transparent)` }} />
      <div className="si-formula-lab-parts-4" />
      <div className="relative z-[2] w-full h-full flex items-center justify-center">{children}</div>
    </div>
  );
};
