'use client';
import React from 'react';
import { QualityBadge, qualityMeta } from '@/design/primitives';
/* ═══ formula المركزي — ملفات مدموجة في formula.tsx (بانر باسم كل ملف أصلي). ═══ */

import { AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BadgeDollarSign, Beaker, Boxes, Building2, Calculator, ChartNoAxesCombined, Check, CheckCircle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ClipboardList, Coins, Copy, Download, Eraser, Factory, FileText, FlaskConical, History, ImageDown, Info, Layers, LayoutGrid, Lightbulb, ListChecks, ListOrdered, LockKeyhole, type LucideIcon, Package, Pause, Pencil, Percent, PercentCircle, Play, Plus, PlusCircle, Ruler, Save, Scale, Search, Sheet, Sparkles, Sprout, Tag, Tags, Target, Thermometer, Timer, Trash2, TrendingDown, TrendingUp, Wallet, Wrench, X, Zap } from 'lucide-react';
import { type ReactNode, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { FILTER_CATEGORIES, FILTER_DESIGNS, FILTER_DESIGN_COUNT, FILTER_DESIGN_STORAGE_KEY, type FilterCategory } from '@/config/category-filter';
import { DEFAULT_FORMULA_CARD_DESIGN, FORMULA_CARD_DESIGNS, FORMULA_CARD_DESIGN_EVENT, FORMULA_CARD_DESIGN_STORAGE_KEY } from '@/config/formula-card-designs';
import { MODULE_COLORS, moduleCssVars } from '@/config/sections';
import { BlockRenderer } from '@/design/blocks';
import { CE_COLORS, CE_PALETTE_HEXES, DEFAULT_MP_ACCENT, ING_COLORS, LW_COLORS, MP_COLORS, MSC_COLORS, PPSP_COLORS, PPS_COLORS, makeCePalette } from '@/design/palette/screens/core';
import { AutoGrowTextarea, Button, CardShell, CategoryFilterStrip, CountText, CurrencyBadge, Field, FieldLabel, FormCard, HeaderActionButton, Img, Modal, MoneyAmount, RMStatusPill, RequirementBadge, Select, Stable, StatCard, StatusBadge, TBody, TD, TH, THead, TR, Table, TextField, UnitSelect, useToast } from '@/design/primitives';
import { priceFromMargin } from '@/domain/costing/margins';
import { resolveMaterialLine } from '@/domain/costing/material-line';
import { type PricingTotals, computePricingTotals } from '@/domain/costing/pricing';
import { roundMoney } from '@/domain/costing/rounding';
import { detailSurface } from '@/lib/core';
import { formatDateTime, formatMoneyLean, formatPercent } from '@/lib/core';
import { downloadBlob } from '@/lib/core';
import { readLocalFormulaRevisions } from '@/lib/formula';
import { getFormula } from '@/lib/formula';
import { useFormat } from '@/lib/hooks';
import { formatNumber as formatNumber__ProductPricingSectionmath } from '@/lib/core';
import { type DeckData, exportDeckPdf, exportDeckPng, loadIcons } from '@/lib/pricing';
import { exportDeckExcel } from '@/lib/pricing';
import { round2 } from '@/lib/core';
import { UNIT_G } from '@/lib/units';
import { formatCurrency, formatNumber, getNumberLocale, parseLocalizedNumber, resolveUnit } from '@/lib/core';

export * from '@/design/primitives';
/* ═════════ src/components/formula/CostEntryTables/index.ts (مدمج) ═════════ */
/* واجهة موحّدة — استيرادات './CostEntryTables' القديمة تفضل شغالة */

/* ═════════ src/components/formula/CostEntryTables/totals.ts (مدمج) ═════════ */
/**
 * أدوات بنود التكاليف التشغيلية — تحويل مدخلات الجدول إلى أرقام وتجميع أنواعها.
 *
 * الحدود: هذه أدوات عرض/إدخال لجداول التشغيل فقط (تسمح بنص عربي وأرقام محلية
 * وتصفّر ما لا يُقرأ). أما **معادلات التكلفة والهامش** فمصدرها الوحيد
 * `src/domain/costing` — لا تُضف هنا حسابًا ماليًا.
 *
 * رفض السالب: حقول بنود التشغيل ترفض القيمة السالبة برسالة تحقق صريحة في
 * `view.tsx` (قرار المالك). `nonNeg` هنا تبقى حارسًا داخليًا للمجاميع القادمة
 * من بيانات قديمة محفوظة، لا مسار إدخال.
 */

export type CostKind = 'fixed' | 'variable' | 'semi';

/** أي قيمة → رقم آمن (NaN/Infinity/null/undefined → 0) */
export function num(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** رقم غير سالب (للكميات والأسعار والمجاميع) */
export function nonNeg(v: unknown): number {
  return Math.max(0, num(v));
}

/** مجاميع التكلفة حسب النوع — تُستخدم لتجميع كل جدول */
export interface KindTotals {
  fixed: number;
  variable: number;
  semi: number;
  total: number;
}

export function emptyKindTotals(): KindTotals {
  return { fixed: 0, variable: 0, semi: 0, total: 0 };
}

/** يدمج عدة مجاميع نوعية في مجموع واحد */
export function mergeKinds(...parts: KindTotals[]): KindTotals {
  const out = emptyKindTotals();
  for (const p of parts) {
    out.fixed += nonNeg(p.fixed);
    out.variable += nonNeg(p.variable);
    out.semi += nonNeg(p.semi);
  }
  out.total = out.fixed + out.variable + out.semi;
  return out;
}

/** النسبة المئوية لجزء من كل (0-100، صفر عند إجمالي صفر) */
export function sharePct(part: unknown, total: unknown): number {
  const t = num(total);
  if (t <= 0) return 0;
  const p = (nonNeg(part) / t) * 100;
  return Math.min(100, Math.max(0, p));
}

/** نسبة محصورة بين 0 و 100 */
export function clampPct(v: unknown): number {
  return Math.min(100, Math.max(0, num(v)));
}

/* ═════════ src/components/formula/CostEntryTables/types.ts (مدمج) ═════════ */
/* ============================================================
   أنواع تكاليف التشغيل — مُستخرجة كما هي من CostEntryTables.tsx
   ============================================================ */



export interface EntryShared {
  /** كمية الإنتاج (للوحدة) */
  qty: number;
  /** أساس النسب (خامات + تصنيع) لطرق النسبة المئوية */
  base: number;
  /** يبلّغ الأب بالإجمالي (يُستدعى عند أي تغيير) */
  onTotal: (t: KindTotals) => void;
}

export type OperatingCategory = string;
export type OperatingMode = 'amount' | 'perPiece' | 'percent';
export type OperatingKind = 'fixed' | 'variable' | 'semi';

export interface OperatingCostRow {
  id: string;
  /** معرف الفئة (default أو مخصص) */
  category: OperatingCategory;
  /** اسم البند */
  name: string;
  /** المبلغ المباشر للبند، أو النسبة % من الأساس */
  value: string;
  /** مبلغ مباشر أم نسبة % */
  mode: OperatingMode;
}

/** فئة بعناصرها البصرية وطبيعتها (ثابتة/متغيرة/شبه متغيرة) */
export interface OperCatMeta {
  value: string;
  label: string;
  addLabel: string;
  dot: string;
  c: string;
  deep: string;
  light: string;
  soft: string;
  icon: React.ReactNode;
  kind: OperatingKind;
  /** الفئات الافتراضية لا يمكن حذفها */
  builtin?: boolean;
}

/** إجمالي المربعات: توزيع لكل فئة + صناديق ثابت/متغير/شبه متغير */
export interface OperatingTotals {
  byCat: Record<string, number>;
  fixed: number;
  variable: number;
  semi: number;
  total: number;
  manufacturing: number;
}

/** سطر تفصيلي واحد في جدول التشغيل (بند واحد بفئته) */
export interface OperatingDetail {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  mode: OperatingMode;
  value: string;
  /** المبلغ المحسوب: قيمة مباشرة أو نسبة من الأساس */
  amount: number;
  kind: OperatingKind;
  kindLabel: string;
  color: string;
  deep: string;
}

/* ═════════ src/components/formula/CostEntryTables/logic.ts (مدمج) ═════════ */
/* ============================================================
   منطق تكاليف التشغيل (دوال نقية) — مُستخرج كما هو من CostEntryTables.tsx
   ============================================================ */




export const KIND_LABEL: Record<OperatingKind, string> = {
  fixed: 'ثابت',
  variable: 'متغير',
  semi: 'شبه متغير',
};

export const nid = () => `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;

export function toNum(v: string | number): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const p = parseLocalizedNumber(v);
  return Number.isFinite(p) ? p : 0;
}

export const KIND_META: { key: OperatingKind; label: string; desc: string }[] = [
  { key: 'variable', label: 'متغير', desc: 'يتبدل مع حجم الإنتاج — مثل: خامات، كهرباء خط الإنتاج، تغليف، عمولة بيع.' },
  { key: 'fixed', label: 'ثابت', desc: 'لا يتغير مع كمية الإنتاج في الفترة — مثل: إيجار، مرتبات إدارية ثابتة، تأمين.' },
  { key: 'semi', label: 'شبه متغير', desc: 'له جزء ثابت وجزء متغير — مثل: صيانة دورية + صيانة إضافية، رواتب أساسية + حوافز.' },
];

export function sameOperating(a: OperatingTotals, b: OperatingTotals): boolean {
  if (a.fixed !== b.fixed || a.variable !== b.variable || a.semi !== b.semi || a.total !== b.total || a.manufacturing !== b.manufacturing) return false;
  const keys = new Set([...Object.keys(a.byCat), ...Object.keys(b.byCat)]);
  for (const k of keys) {
    if ((a.byCat[k] ?? 0) !== (b.byCat[k] ?? 0)) return false;
  }
  return true;
}

export const namePlaceholder = (category: OperatingCategory): string => {
  switch (category) {
    case 'packaging':
      return 'اسم عنصر التعبئة';
    case 'labor':
      return 'اسم بند العمالة';
    case 'electricity':
      return 'اسم بند الكهرباء';
    case 'waste':
      return 'اسم الهالك / الهادر';
    case 'other':
      return 'اسم المصروف';
    default:
      return 'اسم البند';
  }
};

export function blankRow(category: OperatingCategory): Omit<OperatingCostRow, 'id'> {
  return { category, name: '', value: '', mode: 'amount' };
}

/** البنود الافتراضية بدون أي مبلغ جاهز — المستخدم يكتب بنفسه */
export const initialRows = (): OperatingCostRow[] => [
  { ...blankRow('packaging'), id: 'operating-1', name: 'عبوات وتغليف' },
  { ...blankRow('labor'), id: 'operating-2', name: 'عمالة' },
  { ...blankRow('electricity'), id: 'operating-3', name: 'كهرباء' },
  { ...blankRow('other'), id: 'operating-4', name: 'مصاريف أخرى' },
  { ...blankRow('waste'), id: 'operating-5', name: 'هالك / هادر' },
];

/** ترحيل الفئات القديمة للفئات الخمس المدموجة */
export function normalizeCategory(category: string, name: string): OperatingCategory {
  if (category === 'manufacturing') {
    if (/كهرب/.test(name)) return 'electricity';
    if (/عمال/.test(name)) return 'labor';
    return 'other';
  }
  if (category === 'overhead' || category === 'extra') return 'other';
  return category;
}

export function normalizeRows(rows: OperatingCostRow[]): OperatingCostRow[] {
  return rows.map((row) => {
    const category = normalizeCategory(row.category, row.name);
    return category === row.category ? row : { ...row, category };
  });
}

export function operatingShare(row: OperatingCostRow, base: number, pieces: number): number {
  if (row.mode === 'percent') {
    return base > 0 ? (clampPct(toNum(row.value)) / 100) * base : 0;
  }
  const amount = nonNeg(toNum(row.value));
  if (row.mode === 'perPiece') return pieces > 0 ? amount * pieces : 0;
  return amount;
}

/* ═════════ src/components/formula/CostEntryTables/view.tsx (مدمج) ═════════ */
/**
 * ============================================================
 *  🧮 تكاليف التشغيل — مربعات كهرمانية جنب بعض
 *  كل بند مربع واحد بنفس شكل خانات «بيانات التركيبة» بالظبط:
 *  مربع كهرماني + نص أبيض، ويحمل اسم البند وفئته
 *  ومفتاح «مبلغ / نسبة %» وقيمته وأزرار تكرار وحذف.
 *  يجمع: التعبئة + العمالة + الكهرباء + مصاريف أخرى،
 *  مع إمكانية إضافة فئات مخصصة جديدة (اسم + لون + نوع ثابت/متغير).
 *  كل بند يقبل مبلغاً مباشراً أو نسبة % من الأساس، وتحته
 *  شريط إحصائيات بالإجمالي والتفصيل لكل فئة.
 * ============================================================
 */



















/* ============================================================
   الأنواع والمنطق النقي → CostEntryTables.types.ts / CostEntryTables.logic.ts
   (تُعاد تصديرها هنا لأن بقية المشروع يستوردها من هذا المسار)
   ============================================================ */

/* ---------------- الفئات الافتراضية: اللون + الأيقونة + الطبيعية ---------------- */

const DEFAULT_CATEGORIES: OperCatMeta[] = [
  { value: 'packaging', label: 'التعبئة', addLabel: 'إضافة عنصر', dot: CE_COLORS.cyan500, c: CE_COLORS.cyan500, deep: CE_COLORS.cyan700, light: CE_COLORS.cyan400, soft: CE_COLORS.cyan200, icon: <Package size={14} />, kind: 'variable', builtin: true },
  { value: 'labor', label: 'العمالة', addLabel: 'إضافة بند', dot: CE_COLORS.orange600, c: CE_COLORS.orange600, deep: CE_COLORS.orange700, light: CE_COLORS.orange400, soft: CE_COLORS.orange200, icon: <Factory size={14} />, kind: 'variable', builtin: true },
  { value: 'electricity', label: 'الكهرباء', addLabel: 'إضافة بند', dot: CE_COLORS.blue600, c: CE_COLORS.blue600, deep: CE_COLORS.blue700, light: CE_COLORS.blue400, soft: CE_COLORS.blue100, icon: <Zap size={14} />, kind: 'variable', builtin: true },
  { value: 'other', label: 'مصاريف أخرى', addLabel: 'إضافة مصروف', dot: CE_COLORS.amber600, c: CE_COLORS.amber600, deep: CE_COLORS.amber700, light: CE_COLORS.amber400, soft: CE_COLORS.amber200, icon: <Building2 size={14} />, kind: 'variable', builtin: true },
  { value: 'waste', label: 'الهالك / الهادر', addLabel: 'إضافة هالك', dot: CE_COLORS.red900, c: CE_COLORS.red700, deep: CE_COLORS.red950, light: CE_COLORS.red600, soft: CE_COLORS.red200, icon: <Trash2 size={14} />, kind: 'variable', builtin: true },
];

const CAT_PALETTES = CE_PALETTE_HEXES.map(makeCePalette);
/** القيمة الابتدائية للإجمالي: أصفار — المستخدم يكتب المبالغ بنفسه */
export function initialOperatingTotals(): OperatingTotals {
  const byCat: Record<string, number> = {};
  DEFAULT_CATEGORIES.forEach((c) => (byCat[c.value] = 0));
  return { byCat, fixed: 0, variable: 0, semi: 0, total: 0, manufacturing: 0 };
}

/* ---------------- مفتاح مبلغ/نسبة داخل المربع ---------------- */

const MODE_CONFIG: Record<OperatingMode, { label: string; icon: React.ReactNode; sub: string; hint: string }> = {
  amount: { label: 'للطلبية', icon: <Coins size={17} strokeWidth={2.4} />, sub: 'إجمالي الطلبية', hint: 'مبلغ إجمالي للطلبية كلها — يُدفع مرة واحدة للطلبية' },
  perPiece: { label: 'للقطعة', icon: <Tags size={17} strokeWidth={2.4} />, sub: 'لكل وحدة', hint: 'مبلغ لكل وحدة تُضرب بعدد القطع لإجمالي الطلبية' },
  percent: { label: 'نسبة %', icon: <PercentCircle size={17} strokeWidth={2.4} />, sub: 'من الأساس', hint: 'نسبة مئوية من الأساس (خامات + تصنيع)' },
};

const ModePills = memo(function ModePills({
  mode,
  onChange,
}: {
  mode: OperatingMode;
  onChange: (m: OperatingMode) => void;
}) {
  return (
    <div
      role="group"
      aria-label="طريقة الحساب: للطلبية أو للقطعة أو نسبة مئوية"
      className="si-cost-entry-1"
    >
      {(['amount', 'perPiece', 'percent'] as const).map((m) => {
        const active = mode === m;
        const { label, icon, sub, hint } = MODE_CONFIG[m];
        return (
          <Button
            bare
            key={m}
            type="button"
            onClick={() => onChange(m)}
            ariaPressed={active}
            title={hint}
            className={`${'bravo-mode-pill' + (active ? ' bravo-mode-pill--active' : '')} ce-auto-1`}
            
           style={{ ['--ce-dyn-1' as string]: active ? 'var(--ce-amber-800)' : 'var(--ce-white-88)', ['--ce-dyn-2' as string]: active
                ? 'var(--px-1-5) solid var(--ce-white)'
                : 'var(--px-1-5) solid transparent', ['--ce-dyn-3' as string]: active
                ? '0 var(--px-6) var(--px-16) -6px var(--ce-black-50), inset 0 var(--px-1-5) 0 var(--ce-white)'
                : 'none', ['--ce-dyn-4' as string]: active ? 'none' : '0 var(--px-1) var(--px-2) var(--ce-black-45)' }}>
            <span className="mode-pill-inner">
            <span
              aria-hidden
              
             className="ce-auto-2" style={{ ['--ce-dyn-5' as string]: active ? 'var(--ce-white)' : 'var(--ce-white)', ['--ce-dyn-6' as string]: active
                  ? 'linear-gradient(150deg, var(--ce-amber-400), var(--ce-amber-600) 62%, var(--ce-amber-700))'
                  : 'linear-gradient(150deg, var(--ce-amber-400-85), var(--ce-amber-700-75))', ['--ce-dyn-7' as string]: active
                  ? '0 var(--px-4) var(--px-10) -4px var(--ce-c-78350f-75), inset 0 var(--px-1) 0 var(--ce-white-55)'
                  : 'inset 0 var(--px-1) 0 var(--ce-white-30)' }}>
              {icon}
            </span>
            <span className="si-cost-entry-2">{label}</span>
            <span  className="ce-auto-3" style={{ ['--ce-dyn-8' as string]: active ? 0.75 : 0.6 }}>
              {sub}
            </span>
            </span>
          </Button>
        );
      })}
    </div>
  );
});

/* ---------------- مربع بند واحد ---------------- */

const OperatingBox = memo(function OperatingBox({
  row,
  share,
  base,
  baseUnavailable = false,
  pieces,
  total,
  meta,
  categories,
  dragging,
  dropTarget,
  onField,
  onCategory,
  onMode,
  onDuplicate,
  onRemove,
  onEditCategory,
  onDragStartRow,
  onDragOverRow,
  onDropRow,
  onDragEndRow,
}: {
  row: OperatingCostRow;
  share: number;
  base: number;
  /** الأساس (تكلفة الخامات) غير متاح — بنود النسبة تُعرض «—» لا صفرًا */
  baseUnavailable?: boolean;
  pieces: number;
  total: number;
  meta: OperCatMeta;
  categories: OperCatMeta[];
  dragging: boolean;
  dropTarget: boolean;
  onField: (id: string, field: 'name' | 'value', value: string) => void;
  onCategory: (id: string, category: OperatingCategory) => void;
  onMode: (id: string, mode: OperatingMode) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onEditCategory: (category: OperatingCategory) => void;
  onDragStartRow: (id: string) => void;
  onDragOverRow: (id: string) => void;
  onDropRow: (id: string) => void;
  onDragEndRow: () => void;
}) {
  const sharePctOfTotal = total > 0 ? (share / total) * 100 : 0;

  return (
    <div
      className="lab-box ce-auto-4"
      draggable
      onDragStart={(e) => {
        const t = e.target as HTMLElement;
        if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.closest('button')) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', row.id);
        onDragStartRow(row.id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOverRow(row.id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDropRow(row.id);
      }}
      onDragEnd={onDragEndRow}
      
     style={{ ['--ce-dyn-9' as string]: 'grab', ['--ce-dyn-10' as string]: dragging ? 0.45 : 1, ['--ce-dyn-11' as string]: dropTarget ? 'var(--px-3) solid var(--ce-amber-400)' : 'var(--px-3) solid transparent', ['--ce-dyn-12' as string]: 'opacity var(--ds-t-0p2) var(--ds-ease-default), outline-color var(--ds-t-0p2) var(--ds-ease-default), transform var(--ds-t-0p2) var(--ds-ease-default)' }}>
      {/* اسم البند + أزرار الإجراءات في المنتصف */}
      <div className="si-cost-entry-3">
        <div className="si-cost-entry-4">
          <div className="si-cost-entry-5">
            <label className="si-cost-entry-6 op-label" >اسم البند</label>
            <span
              className="op-cat-badge ce-auto-5"
              
             style={{ ['--ce-dyn-13' as string]: `linear-gradient(135deg, ${meta.c}, ${meta.deep})`, ['--ce-dyn-14' as string]: `0 var(--px-4) var(--px-10) -4px ${meta.deep}aa, inset 0 var(--px-1) 0 var(--ce-white-35)` }}>
              {meta.label}
            </span>
          </div>
          <div className="si-cost-entry-7">
            <div className="si-cost-entry-8">
              <Button
                bare
                type="button"
                title="تعديل الفئة"
                ariaLabel="تعديل الفئة"
                className="bravo-op-edit ce-icon-btn ce-op-edit-static"
                style={{
                  ['--op-edit-bg' as string]: `linear-gradient(135deg, ${meta.c}, ${meta.deep})`,
                  ['--op-edit-sh' as string]: `0 var(--px-4) var(--px-10) -4px ${meta.deep}aa`,
                  ['--op-edit-sh-hover' as string]: `0 var(--px-8) var(--px-16) -6px ${meta.deep}cc`,
                } as React.CSSProperties}
                onClick={() => onEditCategory(row.category)}
              >
                <Pencil size={16} strokeWidth={2.8} />
              </Button>
              <span className="si-cost-entry-9">تعديل</span>
            </div>
            <div className="si-cost-entry-8">
              <Button
                bare
                type="button"
                title="تكرار"
                ariaLabel="تكرار البند"
                className="bravo-op-dup ce-icon-btn ce-auto-6"
                
                onClick={() => onDuplicate(row.id)}
              >
                <Copy size={15} />
              </Button>
              <span className="si-cost-entry-9">تكرار</span>
            </div>
            <div className="si-cost-entry-8">
              <Button
                bare
                type="button"
                title="حذف"
                ariaLabel="حذف البند"
                className="bravo-op-del ce-icon-btn ce-auto-7"
                
                onClick={() => onRemove(row.id)}
               style={{ ['--ce-dyn-15' as string]: 'var(--op-del-bg)' }}>
                <Trash2 size={15} />
              </Button>
              <span className="si-cost-entry-9">حذف</span>
            </div>
          </div>
        </div>
        <div className="si-cost-entry-10">
          <span
            aria-hidden
            title={meta.label}
            
           className="ce-auto-8" style={{ ['--ce-dyn-16' as string]: meta.dot, ['--ce-dyn-17' as string]: `0 0 0 var(--px-2) ${meta.dot}55` }} />
          <TextField
            plain
            className="op-white-field ce-auto-9"
            value={row.name}
            onChange={(v) => onField(row.id, 'name', v)}
            placeholder={namePlaceholder(row.category)}
            ariaLabel="اسم البند"
            
           />
        </div>
      </div>

      {/* الفئة — قائمة منسدلة */}
      <div className="si-cost-entry-11">
        <label className="si-cost-entry-12 op-label" >الفئة</label>
        <div
          className="op-cat-box ce-cat-box"
          style={{ ['--cat-c' as string]: meta.c, ['--cat-deep' as string]: meta.deep } as React.CSSProperties}
        >
          <Select
            options={categories.map((c) => ({ value: c.value, label: c.label }))}
            value={row.category}
            valueLabel={meta.label}
            aria-label="الفئة"
            popupClassName="lab-amber-popup"
            onChange={(v) => onCategory(row.id, v as OperatingCategory)}
          />
        </div>
      </div>

      {/* طريقة الحساب — عرض كامل */}
      <div className="si-cost-entry-11">
        <ModePills mode={row.mode} onChange={(m) => onMode(row.id, m)} />
      </div>

      {/* القيمة — مربع أبيض مع وحدة داخلية */}
      <div>
        <div className="si-cost-entry-13">
          <label className="si-cost-entry-14 op-label" >
            {row.mode === 'percent' ? 'النسبة % من الأساس' : row.mode === 'perPiece' ? 'تكلفة القطعة' : 'القيمة المباشرة (للطلبية)'}
          </label>
          <span
            
            title={
              row.mode === 'percent'
                ? 'نسبة مئوية من الأساس (خامات + تصنيع)'
                : row.mode === 'perPiece'
                  ? 'مبلغ لكل وحدة تُضرب بعدد القطع لإجمالي الطلبية'
                  : 'مبلغ ثابت للطلبية كلها'
            }
           className="ce-auto-10">
            {MODE_CONFIG[row.mode].icon}
            <span className="si-cost-entry-15">{MODE_CONFIG[row.mode].label.toUpperCase()}</span>
          </span>
        </div>
        {row.mode === 'percent' && (
          <span className="op-label-note" suppressHydrationWarning>الأساس {baseUnavailable ? '—' : <MoneyAmount plain value={base} />}</span>
        )}
        {row.mode === 'perPiece' && (
          <span className="op-label-note" suppressHydrationWarning>عدد القطع {formatNumber(pieces, 0)}</span>
        )}
        {row.mode === 'amount' && (
          <span className="op-label-note" suppressHydrationWarning>نسبة {formatNumber(sharePctOfTotal, 1)}% من الإجمالي</span>
        )}
        <div className="op-money">
          <TextField
            plain
            className="op-white-field op-value-field ce-auto-11"
            value={row.value}
            onChange={(v) => onField(row.id, 'value', v)}
            placeholder="0"
            inputMode="decimal"
            lang="en"
            dir="ltr"
            ariaLabel={row.mode === 'percent' ? 'النسبة %' : row.mode === 'perPiece' ? 'تكلفة القطعة' : 'المبلغ للطلبية'}
            
           />
          {row.mode === 'percent' ? (
            <span className="op-suffix">%</span>
          ) : (
            /* العملة جوه مربع المبلغ بس — بقالب شارات موحّد بلون الفئة */
            <span className="si-cost-entry-16 op-suffix" >
              <CurrencyBadge variant="text" size="xs" accent={meta.c} />
            </span>
          )}
        </div>
        <p className="si-cost-entry-17 op-share" suppressHydrationWarning >
          {baseUnavailable && row.mode === 'percent'
            ? <>—</>
            : row.mode === 'percent'
            ? <>تُعادل <MoneyAmount plain value={share} /> — {formatNumber(clampPct(toNum(row.value)), 1)}% من الأساس</>
            : row.mode === 'perPiece'
              ? <>للطلبية <MoneyAmount plain value={share} /> (<MoneyAmount plain value={share / pieces} /> للقطعة × {formatNumber(pieces, 0)})</>
              : <>المساهمة من الإجمالي <MoneyAmount plain value={share} /> ({formatNumber(sharePctOfTotal, 1)}%)</>}
        </p>
      </div>
    </div>
  );
});

/* ---------------- مربع إحصائي (نفس الشكل الكهرماني) ---------------- */

/* شريحة Metrics أفقية — أيقونة + تسمية وقيمة فوق بعضها (لنسبة/للطلبية/للقطعة) */
const MetricChip = memo(function MetricChip({
  icon,
  label,
  value,
  title,
  c,
  deep,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  title?: string;
  c?: string;
  deep?: string;
}) {
  const deepC = deep ?? CE_COLORS.amber800;
  const mainC = c ?? 'var(--ce-amber-700)';
  return (
    <div
      className="si-cost-entry-18 op-metric-chip bravo-metric-chip"
      title={title}
    >
      <span
        aria-hidden
        
       className="ce-auto-12" style={{ ['--ce-dyn-18' as string]: `linear-gradient(145deg, ${mainC}, ${deepC})` }}>
        {icon}
      </span>
      <span className="si-cost-entry-19">
        <span className="si-cost-entry-20">{label}</span>
        <span
          className="si-cost-entry-21 op-mini-v"
        >
          {value}
        </span>
      </span>
    </div>
  );
});

const StatBox = memo(function StatBox({
  icon,
  c,
  light,
  soft,
  deep,
  label,
  value,
  count,
  countLabel,
  countTitle,
  ratio,
  ratioLabel,
  ratioTitle,
  pct,
  canRemove,
  onEdit,
  onRemove,
  perPiece,
  perOrder,
  perPieceTitle,
  perOrderTitle,
  addLabel,
  onAdd,
}: {
  icon: React.ReactNode;
  c: string;
  light: string;
  soft: string;
  deep: string;
  label: string;
  value: React.ReactNode;
  count: string;
  countLabel: string;
  countTitle: string;
  ratio: string;
  ratioLabel: string;
  ratioTitle: string;
  pct: number;
  canRemove?: boolean;
  onEdit?: () => void;
  onRemove?: () => void;
  perPiece: React.ReactNode;
  perOrder: React.ReactNode;
  perPieceTitle: string;
  perOrderTitle: string;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <div
      className="bravo-cost-stat-box ce-auto-13"
      
     style={{ ['--ce-dyn-19' as string]: `var(--px-1-5) solid ${soft}`, ['--ce-dyn-20' as string]: `linear-gradient(145deg, ${light}, ${c})` }}>
      {onEdit && (
        <Button
          bare
          type="button"
          title="تعديل الفئة"
          ariaLabel="تعديل الفئة"
          className="bravo-stat-edit ce-stat-icon-btn ce-stat-edit-static"
          onClick={onEdit}
          style={{
            ['--sb-c' as string]: c,
            ['--sb-deep' as string]: deep,
            ['--sb-sh' as string]: `0 var(--px-4) var(--px-12) -4px ${deep}cc`,
            ['--sb-sh-hover' as string]: `0 var(--px-8) var(--px-16) -6px ${deep}e6`,
          } as React.CSSProperties}
        >
          <Pencil size={15} strokeWidth={2.8} />
        </Button>
      )}
      {canRemove && (
        <Button
          bare
          type="button"
          title="حذف الفئة"
          ariaLabel="حذف الفئة"
          className="bravo-stat-remove ce-stat-icon-btn ce-auto-14"
          onClick={onRemove}
          
         style={{ ['--ce-dyn-23' as string]: 'var(--sb-rm-op)', ['--ce-dyn-24' as string]: 'var(--sb-rm-bg)' }}>
          <X size={12} />
        </Button>
      )}
      <p className="si-cost-entry-22">
        <span className="si-cost-entry-23">{icon}</span>
        {label}
      </p>
      <p className="si-cost-entry-24">{value}</p>

      {/* مربعات سفلية واضحة: عدد البنود + النسبة — بلون الفئة ونص أبيض */}
      <div className="si-cost-entry-25">
        <div className="op-mini-chip ce-auto-15" title={countTitle}  style={{ ['--chip-c' as string]: c, ['--ce-dyn-25' as string]: `linear-gradient(145deg, ${c}, ${deep})`, ['--ce-dyn-26' as string]: `0 var(--px-4) var(--px-10) -4px ${deep}88` }}>
          <span className="si-cost-entry-26 op-mini-k" >{countLabel}</span>
          <span className="si-cost-entry-27 op-mini-v" >{count}</span>
        </div>
        <MetricChip icon={<PercentCircle size={16} />} label={ratioLabel} value={ratio} title={ratioTitle} c={c} deep={deep} />
      </div>

      {/* التكلفة للطلبية والتكلفة للقطعة */}
      <div className="si-cost-entry-28">
        <MetricChip icon={<ClipboardList size={16} />} label="للطلبية" value={perOrder} title={perOrderTitle} c={c} deep={deep} />
        <MetricChip icon={<Package size={16} />} label="للقطعة" value={perPiece} title={perPieceTitle} c={c} deep={deep} />
      </div>

      <div className="op-share-bar" title={ratioTitle}>
        <span   className="ce-auto-16" style={{ ['--ce-dyn-27' as string]: `${pct}%` }} />
      </div>

      {/* إضافة بند لهذه الفئة */}
      <Button
        bare
        type="button"
        onClick={onAdd}
        title={`${addLabel} — ${label}`}
        className="bravo-stat-add ce-auto-17"
        
       style={{ ['--ce-dyn-28' as string]: `linear-gradient(135deg, ${c}, ${deep})` }}>
        <PlusCircle size={13} />
        {addLabel}
      </Button>
    </div>
  );
});
/* ---------------- فورم مركزي على نفس نمط فورمات البرنامج ---------------- */

const CenterModal = memo(function CenterModal({
  title,
  subtitle,
  icon,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <BlockRenderer
      id="overlay"
      variant="dialog"
      isOpen
      onClose={onClose}
      title={title}
      subtitle="تعبئة وعمالة وكهرباء ومصاريف أخرى"
      icon={Tags}
      size="full"
      className="form-tinted"
      footer={footer}
    >
      <div className="frm">
        <div className="frm-head">
          <span className="frm-head-ic">{icon}</span>
          <div className="frm-head-tx">
            <p className="frm-title">{title}</p>
            <p className="frm-sub">{subtitle}</p>
          </div>
        </div>
        {children}
      </div>
    </BlockRenderer>
  );
});

/* ---------------- نموذج إضافة/تعديل فئة ---------------- */

const CategoryForm = memo(function CategoryForm({
  title,
  submitLabel,
  initial,
  onSubmit,
  onClose,
}: {
  title: string;
  submitLabel: string;
  initial?: OperCatMeta | null;
  onSubmit: (patch: { label: string; kind: OperatingKind; base: string }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.label ?? '');
  const [palette, setPalette] = useState(() => {
    if (!initial) return 0;
    const i = CAT_PALETTES.findIndex((p) => p.c === initial.c);
    return i >= 0 ? i : 0;
  });
  const [kind, setKind] = useState<OperatingKind>(initial?.kind ?? 'variable');

  const submit = () => {
    if (!name.trim()) return;
    onSubmit({ label: name.trim(), kind, base: CAT_PALETTES[palette].c });
  };

  return (
    <CenterModal
      title={title}
      subtitle="الاسم واللون والطبيعة — الإضافة والتعديل بنفس الفورم"
      icon={<Tags size={20} />}
      onClose={onClose}
      footer={
        <>
          <HeaderActionButton
            label={submitLabel}
            icon={initial ? <Check size={20} /> : <PlusCircle size={20} />}
            color={CE_COLORS.amber600}
            colorLight={CE_COLORS.amber400}
            index={0}
            onClick={submit}
            disabled={!name.trim()}
          />
          <HeaderActionButton
            label="إلغاء"
            icon={<X size={20} />}
            color={CE_COLORS.red600}
            colorLight={CE_COLORS.red200}
            index={1}
            onClick={onClose}
          />
        </>
      }
    >
      <div className="si-cost-entry-29">
        <div className="si-cost-entry-30">
          <label className="si-tbv-1 op-label" >
            اسم الفئة
            <span className="op-label-note">مثال: النقل، الصيانة، المرتبات</span>
          </label>
          <TextField
            plain
            className="op-white-field ce-auto-18"
            value={name}
            onChange={setName}
            placeholder="اكتب اسم الفئة"
            ariaLabel="اسم الفئة"
            
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
            }}
           />
        </div>

        <div className="si-cost-entry-30">
          <label className="si-tbv-1 op-label" >
            طبيعة التكلفة
            <span className="op-label-note">تظهر في شرائح الإجمالي: ثابت / متغير / شبه متغير</span>
          </label>
          <div className="si-cost-entry-32">
            {KIND_META.map((k) => {
              const kindColors: Record<string, { c: string; deep: string; light: string }> = {
                fixed: { c: CE_COLORS.blue600, deep: CE_COLORS.blue700, light: CE_COLORS.blue400 },
                variable: { c: CE_COLORS.orange600, deep: CE_COLORS.orange700, light: CE_COLORS.orange400 },
                semi: { c: CE_COLORS.cyan500, deep: CE_COLORS.cyan700, light: CE_COLORS.cyan400 },
              };
              const kc = kindColors[k.key];
              const active = kind === k.key;
              return (
                <Button
                  bare
                  key={k.key}
                  type="button"
                  onClick={() => setKind(k.key)}
                  ariaPressed={active}
                  className={'bravo-kind-btn ce-kind-btn-static' + (active ? ' bravo-kind-btn--active' : '')}
                  style={{
                    ['--kb-border' as string]: active ? `var(--px-2) solid ${kc.deep}` : 'var(--px-1-5) solid var(--ce-white-25)',
                    ['--kb-bg' as string]: active
                      ? `linear-gradient(145deg, ${kc.light}, ${kc.c})`
                      : 'linear-gradient(145deg, var(--ce-white-08), var(--ce-white-04))',
                    ['--kb-fg' as string]: active ? 'var(--ce-white)' : 'var(--ce-white-90)',
                    ['--kb-sh-active' as string]: `0 var(--px-4) var(--px-12) -4px ${kc.deep}88, inset 0 var(--px-1) 0 var(--ce-white-50)`,
                  } as React.CSSProperties}
                >
                  <span  className="ce-auto-19" style={{ ['--ce-dyn-33' as string]: active ? '0 var(--px-1) var(--px-2) var(--ce-black-30)' : 'none' }}>{k.label}</span>
                  <span  className="ce-auto-20" style={{ ['--ce-dyn-34' as string]: active ? 'var(--ce-white-90)' : 'var(--ce-white-70)' }}>{k.desc}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="frm-colors">
          <label className="si-tbv-1 op-label" >
            لون الفئة
            <span className="op-label-note"><CountText value={CAT_PALETTES.length} /> لون للاختيار</span>
          </label>
          <div className="frm-swatches">
            {CAT_PALETTES.map((p, i) => (
              <Button
                bare
                key={p.c}
                type="button"
                className="frm-swatch ce-auto-21"
                ariaLabel={`لون ${i + 1}`}
                ariaPressed={palette === i}
                onClick={() => setPalette(i)}
                
                onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.92)'; }}
                onMouseUp={(e) => { e.currentTarget.style.transform = palette === i ? 'scale(1.05)' : 'scale(1)'; }}
               style={{ ['--ce-dyn-35' as string]: `linear-gradient(145deg, ${p.light}, ${p.c})`, ['--ce-dyn-36' as string]: palette === i ? `0 0 0 var(--px-3) ${p.c}, 0 0 0 var(--px-6) ${p.soft}` : 'inset 0 var(--px-1) 0 var(--ce-white-45)' }} />
            ))}
          </div>
          <div className="si-cost-entry-33">
            لون الفئة سيظهر في مربعات الإحصائيات وتحت اسم البند
          </div>
        </div>
      </div>
    </CenterModal>
  );
});

/* ============================================================
 *  القسم
 * ============================================================ */

export const OperatingCostsTable = memo(function OperatingCostsTable({
  base,
  baseUnavailable = false,
  pieces,
  onTotals,
  onDetails,
  initialRows: seedRows,
  headerActions,
  guide,
}: {
  base: number;
  /** تكلفة الخامات غير متاحة ⇒ الأساس مجهول: بنود النسبة تُعرض «—» */
  baseUnavailable?: boolean;
  pieces: number;
  onTotals: (t: OperatingTotals) => void;
  onDetails?: (d: OperatingDetail[]) => void;
  /** بنود محفوظة من مسودة سابقة — بتترجّع بالظبط زي ما كانت */
  initialRows?: OperatingCostRow[] | null;
  /** أزرار هيدر الخطوة (الحالة + شرح الخطوة) لما الكارت يكون مدمج مع الخطوة */
  headerActions?: React.ReactNode;
  /** شرح الخطوة — يتعرض أول الكارت */
  guide?: React.ReactNode;
}) {
  const STORAGE_KEY = 'bravo-operating-costs';

  const loadSavedRows = useCallback((): OperatingCostRow[] | null => {
    try {
      if (typeof window === 'undefined') return null;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed.rows) ? parsed.rows : null;
    } catch {
      return null;
    }
  }, []);

  const saveRows = useCallback((nextRows: OperatingCostRow[]) => {
    try {
      if (typeof window === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows: nextRows, savedAt: Date.now() }));
    } catch {}
  }, []);

  const [rows, setRows] = useState<OperatingCostRow[]>(() => {
    // البيانات المحفوظة في المتصفح أولوية على seedRows
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.rows) && parsed.rows.length) {
            return normalizeRows(parsed.rows);
          }
        }
      } catch {}
    }
    const source = seedRows && seedRows.length ? seedRows : initialRows();
    return normalizeRows(source);
  });

  // تحميل البيانات المحفوظة من المتصفح بعد أول render (localStorage غير متاح على السيرفر)
  useEffect(() => {
    const saved = loadSavedRows();
    if (saved && saved.length) {
      setRows(normalizeRows(saved));
    }
  }, [loadSavedRows]);

  const lastSeed = useRef<OperatingCostRow[] | null | undefined>(undefined);
  useEffect(() => {
    if (seedRows == null) return;
    // لا نُOverride البيانات إذا كان هناك بيانات محفوظة في المتصفح
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.rows) && parsed.rows.length) return;
        }
      } catch {}
    }
    if (lastSeed.current === seedRows) return;
    lastSeed.current = seedRows;
    setRows(normalizeRows(seedRows.length ? seedRows : initialRows()));
  }, [seedRows]);
  useEffect(() => {
    saveRows(rows);
  }, [rows, saveRows]);
  const [categories, setCategories] = useState<OperCatMeta[]>(DEFAULT_CATEGORIES);
  const { success, error, warning } = useToast();

  const metaMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.value, c])), [categories]);

  const onField = useCallback((id: string, field: 'name' | 'value', value: string) => {
    /* قرار المالك: القيمة السالبة تُرفض برسالة تحقق صريحة — لا تُصفَّر بصمت.
       الصفر وما فوقه يمرّان كما هما (البند الصفري لا يدخل الإجمالي). */
    if (field === 'value' && toNum(value) < 0) {
      error('قيمة مرفوضة', 'المبلغ لا يمكن أن يكون سالبًا — اكتب صفرًا أو قيمة موجبة.');
      return;
    }
    setRows((prev) => {
      const current = prev.find((r) => r.id === id);
      if (!current || current[field] === value) return prev;
      return prev.map((r) => (r.id === id ? { ...r, [field]: value } : r));
    });
  }, [error]);

  /* تغيير الفئة — التغيير ظاهر في الصف نفسه، مفيش داعي إشعار */
  const onCategory = useCallback((id: string, category: OperatingCategory) => {
    setRows((prev) => {
      const current = prev.find((r) => r.id === id);
      if (!current || current.category === category) return prev;
      return prev.map((r) => (r.id === id ? { ...r, ...blankRow(category), id, name: r.name } : r));
    });
  }, []);

  /* تغيير طريقة الحساب — نفس الكلام */
  const onMode = useCallback((id: string, mode: OperatingMode) => {
    setRows((prev) => {
      const current = prev.find((r) => r.id === id);
      if (!current || current.mode === mode) return prev;
      return prev.map((r) => (r.id === id ? { ...r, mode } : r));
    });
  }, []);

  /* تكرار البند — الصف الجديد بيظهر قدامك */
  const duplicateRow = useCallback((id: string) => {
    setRows((prev) => {
      const i = prev.findIndex((r) => r.id === id);
      if (i < 0) return prev;
      const next = [...prev];
      next.splice(i + 1, 0, { ...prev[i], id: nid() });
      return next;
    });
  }, []);

  const removeRow = useCallback(
    (id: string) => {
      const target = rows.find((r) => r.id === id);
      setRows((prev) => (prev.some((r) => r.id === id) ? prev.filter((r) => r.id !== id) : prev));
      warning('تم حذف البند', target?.name ? `اتشال «${target.name}» من التكاليف` : undefined);
    },
    [rows, warning],
  );

  /* ---- ترتيب البنود بالسحب والإفلات ---- */
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const dragIdRef = useRef<string | null>(null);

  const startDrag = useCallback((id: string) => {
    dragIdRef.current = id;
    setDragId(id);
  }, []);

  const endDrag = useCallback(() => {
    dragIdRef.current = null;
    setDragId(null);
    setDropId(null);
  }, []);

  const dropRow = useCallback(
    (targetId: string) => {
      const sourceId = dragIdRef.current;
      setRows((prev) => {
        const from = prev.findIndex((r) => r.id === sourceId);
        const to = prev.findIndex((r) => r.id === targetId);
        if (from < 0 || to < 0 || from === to) return prev;
        const next = [...prev];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        return next;
      });
      endDrag();
    },
    [endDrag],
  );

  /* ---- إضافة بند مباشرة (بياناته بتتكتب جواه المربع) ---- */
  const addRow = useCallback((category: OperatingCategory) => {
    setRows((prev) => [...prev, { ...blankRow(category), id: nid() }]);
  }, []);

  /* ---- إضافة/تعديل/حذف فئة ---- */
  const [catForm, setCatForm] = useState<{ mode: 'add' } | { mode: 'edit'; value: string } | null>(null);
  const [catPickOpen, setCatPickOpen] = useState(false);

  const closeCatForm = useCallback(() => setCatForm(null), []);

  const addCategory = useCallback(
    (label: string, kind: OperatingKind, base: string) => {
      const pal = makeCePalette(base);
      const value = `cat-${nid()}`;
      setCategories((prev) => [
        ...prev,
        { value, label, addLabel: `إضافة ${label}`, dot: pal.dot, c: pal.c, deep: pal.deep, light: pal.light, soft: pal.soft, icon: <Tags size={14} />, kind },
      ]);
      closeCatForm();
      addRow(value);
      success('تمت إضافة الفئة', `«${label}» اتضافت كفئة ${KIND_META.find((k) => k.key === kind)?.label ?? ''}`);
    },
    [addRow, closeCatForm, success],
  );

  const updateCategory = useCallback(
    (value: string, label: string, kind: OperatingKind, base: string) => {
      const pal = makeCePalette(base);
      setCategories((prev) =>
        prev.map((c) => (c.value === value ? { ...c, label, addLabel: `إضافة ${label}`, kind, dot: pal.dot, c: pal.c, deep: pal.deep, light: pal.light, soft: pal.soft } : c)),
      );
      closeCatForm();
      success('تم حفظ تعديل الفئة', `«${label}» — ${KIND_META.find((k) => k.key === kind)?.label ?? ''}`);
    },
    [closeCatForm, success],
  );

  const removeCategory = useCallback(
    (value: string) => {
      const target = categories.find((c) => c.value === value);
      if (!target || target.builtin) return;
      setCategories((prev) => prev.filter((c) => c.value !== value));
      setRows((prev) => prev.filter((r) => r.category !== value));
      warning('تم حذف الفئة', `«${target.label}» وكل بنودها اتشالت من الحساب`);
    },
    [categories, warning],
  );

  const calculated = useMemo(() => rows.map((row) => ({ row, share: operatingShare(row, base, pieces) })), [rows, base, pieces]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    rows.forEach((r) => {
      c[r.category] = (c[r.category] ?? 0) + 1;
    });
    return c;
  }, [rows]);

  const totals = useMemo<OperatingTotals>(() => {
    const byCat: Record<string, number> = {};
    let fixed = 0;
    let variable = 0;
    let semi = 0;

    calculated.forEach(({ row, share }) => {
      byCat[row.category] = (byCat[row.category] ?? 0) + share;
      const kind = metaMap[row.category]?.kind ?? 'variable';
      if (kind === 'fixed') fixed += share;
      else if (kind === 'semi') semi += share;
      else variable += share;
    });

    const total = fixed + variable + semi;
    return { byCat, fixed, variable, semi, total, manufacturing: byCat.manufacturing ?? 0 };
  }, [calculated, metaMap]);

  const lastTotalsKey = useRef('');
  useEffect(() => {
    const key = [
      totals.fixed,
      totals.variable,
      totals.semi,
      totals.total,
      totals.manufacturing,
      ...Object.keys(totals.byCat)
        .sort()
        .map((k) => `${k}:${totals.byCat[k]}`),
    ].join('|');
    if (lastTotalsKey.current === key) return;
    lastTotalsKey.current = key;
    onTotals(totals);
  }, [totals, onTotals]);

  /* ═══ جدول التشغيل: تفاصيل كل بند بالفئة — يتبعت للأعلى عشان يتعمل بيه جدول كامل ═══ */
  const details = useMemo<OperatingDetail[]>(
    () =>
      calculated.map(({ row, share }) => {
        const meta = metaMap[row.category] ?? DEFAULT_CATEGORIES[0];
        return {
          id: row.id,
          name: row.name.trim() || 'بند بدون اسم',
          category: row.category,
          categoryLabel: meta.label,
          mode: row.mode,
          value: row.value,
          amount: share,
          kind: meta.kind,
          kindLabel: KIND_LABEL[meta.kind],
          color: meta.c,
          deep: meta.deep,
        };
      }),
    [calculated, metaMap],
  );

  const lastDetailsKey = useRef('');
  useEffect(() => {
    const key = details.map((d) => `${d.id}|${d.name}|${d.category}|${d.mode}|${d.value}|${d.amount}|${d.kindLabel}`).join('~');
    if (lastDetailsKey.current === key) return;
    lastDetailsKey.current = key;
    onDetails?.(details);
  }, [details, onDetails]);

  const sharePct = (v: number) => (totals.total > 0 ? (v / totals.total) * 100 : 0);
  const wasteBasePct = base > 0 ? (totals.byCat.waste ?? 0) / base * 100 : 0;
  const groupTotal = (c: OperatingCategory): number => totals.byCat[c] ?? 0;
  /** تكلفة القطعة = تكلفة الطلبية ÷ عدد القطع */
  const perPiece = useCallback((orderValue: number) => (pieces > 0 ? orderValue / pieces : 0), [pieces]);

  return (
    <FormCard
      className="op-main"
      bodyClassName="op-main-body"
      title="تكاليف التشغيل"
      subtitle="تعبئة وعمالة وكهرباء ومصاريف أخرى — للطلبية وللقطعة"
      icon={Factory}
      actions={headerActions}
    >
      {guide || (
        <div className="si-cost-entry-34">
          <p className="si-cost-entry-35">شرح الخطوة</p>
          <p className="si-tbv-1">
            أضف بُنود الفئات <strong className="si-cost-entry-36">(التعبئة، العمالة، الكهرباء، مصاريف أخرى، الهالك/الهادر)</strong> بأي من الثلاث طرق:
          </p>
          <ul className="si-cost-entry-37">
            <li><strong>للطلبية:</strong> مبلغ إجمالي للطلبية كلها (يُقَسّم على عدد القطع).</li>
            <li><strong>لكل قطعة:</strong> مبلغ لكل وحدة — يُضرب تلقائيًا × عدد القطع.</li>
            <li><strong>نسبة %:</strong> نسبة من الأساس (تكلفة الخامات + المكونات + مواد التعبئة).</li>
          </ul>
          <p className="si-cost-entry-38">
            رتب البنود بالسحب والإفلات • الإجمالي يُحسب تلقائيًا من كل الفئات • لكل فئة مربع إحصائيات برقمها وحصتها من الإجمالي وقيمتها للقطعة.
          </p>
        </div>
      )}

      {/* شبكة البنود — ترتيب بسحب المربع */}
      <div
        className="si-cost-entry-39 op-items-grid"
      >
        {calculated.length === 0 && (
          <div
            role="status"
            className="si-cost-entry-40"
          >
            <Factory size={36}   className="ce-auto-22" />
            <p className="si-cost-entry-41">لا توجد بنود تشغيل بعد</p>
            <p className="si-cost-entry-42">
              أضف بندًا لأي فئة من مربعات الإحصائيات (إضافة عنصر / إضافة بند / إضافة مصروف / إضافة هالك)،
              أو اضغط «تعديل فئة» لإدارة الفئات نفسها.
            </p>
          </div>
        )}
        {calculated.map(({ row, share }) => (
          <OperatingBox
            key={row.id}
            row={row}
            share={share}
            base={base}
            baseUnavailable={baseUnavailable}
            pieces={pieces}
            total={totals.total}
            meta={metaMap[row.category] ?? DEFAULT_CATEGORIES[0]}
            categories={categories}
            dragging={dragId === row.id}
            dropTarget={dropId === row.id && dragId !== row.id}
            onField={onField}
            onCategory={onCategory}
            onMode={onMode}
            onDuplicate={duplicateRow}
            onRemove={removeRow}
            onEditCategory={(category) => setCatForm({ mode: 'edit', value: category })}
            onDragStartRow={startDrag}
            onDragOverRow={setDropId}
            onDropRow={dropRow}
            onDragEndRow={endDrag}
          />
        ))}
      </div>

      {/* الإجمالي */}
      <div className="si-cost-entry-43">
        <div
            className="si-cost-entry-44 lab-box op-total-card"
          >
          <div className="si-cost-entry-45">
            <span
              className="si-cost-entry-46"
            >
              <Wallet size={20} />
            </span>
            <div>
              <p className="si-cost-entry-47">
                إجمالي التكاليف التشغيلية
              </p>
              <p className="si-cost-entry-48">
                مجموع كل الفئات (ثابت + متغير + شبه متغير) — للطلبية كلها
              </p>
            </div>
          </div>
          {/* الإجمالي — داخل مربع مثل مربعات الإحصائيات */}
          <div
            className="op-total-box bravo-op-total-box ce-total-box-static"
            title="إجمالي تكاليف التشغيل = مجموع كل الفئات (ثابت + متغير + شبه متغير) — للطلبية كلها"
          >
            <span className="si-cost-entry-49">الإجمالي</span>
            <span className="si-cost-entry-50">
              <MoneyAmount plain value={totals.total} />
            </span>
            <span
              title="تكلفة القطعة = إجمالي تكاليف التشغيل ÷ عدد القطع"
              className="si-cost-entry-51"
            >
              للقطعة: {pieces > 0 ? <MoneyAmount plain value={perPiece(totals.total)} /> : <span className="si-cost-entry-52">0 قطعة</span>}
            </span>
          </div>
        </div>
      </div>

      {/* الإحصائيات — مربعات كهرمانية، كل فئة بنقطة لونها */}
      <div
        className="si-cost-entry-53 op-stats-grid"
      >
          {['packaging', 'labor', 'electricity', 'other', 'waste'].map((catValue) => {
            const c = categories.find((cat) => cat.value === catValue);
            if (!c) return null;
            const n = counts[c.value] ?? 0;
            if (n === 0) return null;
            const total = groupTotal(c.value);
            const isWaste = c.value === 'waste';
            const isOther = c.value === 'other';
            return (
              <StatBox
                key={c.value}
                icon={c.icon}
                c={c.c}
                light={c.light}
                soft={c.soft}
                deep={c.deep}
                label={c.label}
                value={<MoneyAmount plain value={total} accent={c.deep} />}
                count={n === 0 ? '0' : formatNumber(n, 0)}
                countLabel="عدد البنود"
                countTitle={`عدد البنود في فئة ${c.label}`}
                ratio={formatNumber(isWaste ? wasteBasePct : sharePct(total), 1) + '%'}
                ratioLabel={isWaste ? 'نسبة الهالك' : 'من إجمالي التكاليف'}
                ratioTitle={isWaste ? 'نسبة الهالك من الأساس' : isOther ? 'نسبة مصاريف أخرى من إجمالي التكاليف' : 'نسبة الفئة من إجمالي التكاليف'}
                pct={isWaste ? Math.min(100, wasteBasePct) : sharePct(total)}
                perPiece={<MoneyAmount plain value={perPiece(total)} />}
                perOrder={<MoneyAmount plain value={total} />}
                perPieceTitle={`${c.label} — تكلفة القطعة = تكلفة الطلية ÷ عدد القطع`}
                perOrderTitle={`${c.label} — إجمالي تكلفة الفئة في الطلية`}
                addLabel={c.addLabel}
                onAdd={() => addRow(c.value)}
                onEdit={() => setCatForm({ mode: 'edit', value: c.value })}
                canRemove={!c.builtin}
                onRemove={() => removeCategory(c.value)}
              />
            );
          })}
      </div>

      {/* إضافة بنود + إضافة فئة */}
      {/* إضافة فئة جديدة فقط — أزرار بنود كل فئة موجودة جوه مربعات الإحصائيات */}
      <div className="si-cost-entry-54">
        <Button
          bare
          type="button"
          onClick={() => setCatForm({ mode: 'add' })}
          className="form-card-action bravo-op-header-action ce-auto-23"
          
        >
          <Tags size={15} />
          إضافة فئة
        </Button>
        <Button
          bare
          type="button"
          onClick={() => setCatPickOpen(true)}
          className="form-card-action bravo-op-header-action ce-auto-23"
          
        >
          <Pencil size={15} />
          تعديل فئة
        </Button>
      </div>

      {/* اختيار فئة للتعديل */}
      {catPickOpen && (
        <CenterModal
          title="تعديل فئة"
          subtitle="اختر الفئة لتعديل اسمها أو لونها أو طبيعتها"
          icon={<Pencil size={20} />}
          onClose={() => setCatPickOpen(false)}
        >
          <div className="si-cost-entry-55">
            {categories.map((c) => (
              <Button
                bare
                key={c.value}
                type="button"
                className="frm-card"
                onClick={() => {
                  setCatPickOpen(false);
                  setCatForm({ mode: 'edit', value: c.value });
                }}
              >
                <span className="si-cost-entry-56 frm-card-t" >
                  <span
                    aria-hidden
                    
                   className="ce-auto-24" style={{ ['--ce-dyn-37' as string]: c.c, ['--ce-dyn-38' as string]: `0 0 0 var(--px-2) ${c.c}55` }} />
                  {c.label}
                </span>
                <span className="frm-card-d">{KIND_LABEL[c.kind]}</span>
              </Button>
            ))}
          </div>
        </CenterModal>
      )}

      {/* نموذج إضافة/تعديل فئة */}
      {catForm && (
        <CategoryForm
          key={catForm.mode === 'edit' ? catForm.value : 'add'}
          title={catForm.mode === 'edit' ? 'تعديل بيانات الفئة' : 'اسم الفئة الجديدة'}
          submitLabel={catForm.mode === 'edit' ? 'حفظ التعديل' : 'إضافة الفئة'}
          initial={catForm.mode === 'edit' ? categories.find((c) => c.value === catForm.value) ?? null : null}
          onSubmit={(patch) =>
            catForm.mode === 'edit'
              ? updateCategory(catForm.value, patch.label, patch.kind, patch.base)
              : addCategory(patch.label, patch.kind, patch.base)
          }
          onClose={closeCatForm}
        />
      )}

      {/* مسافة بعد النموذج */}
      <div className="si-cost-entry-57" />
    </FormCard>
  );
});

/* ═════════ src/components/formula/CostTable.tsx (مدمج) ═════════ */
/**
 * ============================================================
 *  قالب جداول التكلفة والتسعير والربحية — نسخة طبق الأصل من
 *  شكل جدول 🏭 تكلفة التصنيع (نفس الهيدر/الصفوف/الأزرار/
 *  المدخلات/القوائم/الحواف/التوهج/الوقوف/الملخص).
 *  الفارق الوحيد المسموح: البيانات + الأعمدة + لون الـAccent.
 * ============================================================
 */










export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

/** مزج لونين — لاشتقاق الدرجات الفاتحة من لون القسم */
export function mix(hex1: string, hex2: string, t: number): string {
  const a = hexToRgb(hex1);
  const b = hexToRgb(hex2);
  const m = (x: number, y: number) => Math.round(x + (y - x) * t);
  const to = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${to(m(a.r, b.r))}${to(m(a.g, b.g))}${to(m(a.b, b.b))}`;
}

/** شارة ثابتة (مثل المبلغ أو النسبة المئوية) */
export function CostStaticLabel({ text, a, size = 'sm' }: { text: string; a: CostAccent; size?: 'xs' | 'sm' | 'base' }) {
  const rgb = hexToRgb(a.c);
  const lt1 = mix(a.c, CE_COLORS.white, 0.62);
  const lt2 = mix(a.c, CE_COLORS.white, 0.3);
  const lt1rgb = hexToRgb(lt1);
  const lt2rgb = hexToRgb(lt2);
  const dark = mix(a.c, CE_COLORS.black, 0.12);

  const sz = size === 'xs' ? 'text-xs' : size === 'sm' ? 'text-sm' : 'text-base';

  return (
    <div
 className="ing-pick-box orange-pick-box ingredient-box bravo-cost-static relative dsr-control flex items-center justify-center overflow-hidden text-center shrink-0"
 style={{
        background: `linear-gradient(135deg, ${a.c}, ${dark})`,
        color: 'var(--ct-white)',
        transition: 'box-shadow var(--ds-t-0p35) var(--ds-ease-default), border var(--ds-t-0p35) var(--ds-ease-default), filter var(--ds-t-0p35) var(--ds-ease-default)',
        ['--bravo-cost-static-shadow-idle' as string]: `0 var(--px-4) var(--px-12) -4px rgba(${rgb.r},${rgb.g},${rgb.b},0.45)`,
        ['--bravo-cost-static-shadow-hover' as string]: `0 0 0 var(--px-2) rgba(${lt1rgb.r},${lt1rgb.g},${lt1rgb.b},0.95), 0 0 var(--px-20) rgba(${lt2rgb.r},${lt2rgb.g},${lt2rgb.b},0.5), 0 var(--px-14) var(--px-28) -6px rgba(${rgb.r},${rgb.g},${rgb.b},0.65)`,
        ['--bravo-cost-static-border-hover' as string]: `var(--px-1-5) solid rgba(${lt1rgb.r},${lt1rgb.g},${lt1rgb.b},0.95)`,
        height: 'var(--px-44)', // Smaller height for label
        width: 'auto',
        padding: '0 var(--rem-0-85)',
      } as React.CSSProperties}
    >
      <span className={`${sz} font-black text-[color:var(--sys-surface)] ct-auto-1`} >
        {text}
      </span>
    </div>
  );
}

/* ---------------- الألوان ---------------- */

/** حزمة ألوان القسم — تُمرر لكل جدول بلونه الخاص */
export interface CostAccent {
  /** اللون الرئيسي (العناوين + المربعات) */
  c: string;
  /** الغامق (تدرج الهيدر) */
  deep: string;
  /** الفاتح (تدرج + حدود الصف) */
  light: string;
  /** فاتح جداً (حدود الكارت + الفوتر) */
  soft: string;
  /** خلفية الصف الفاتحة */
  rowBg0: string;
  rowBg1: string;
  rowBg2: string;
}

/** لغة الأرقام حسب إعدادات البرنامج (غربي/عربي) */
export function costLang(): 'ar-EG' | 'en' {
  try {
    return getNumberLocale() === 'ar-EG' ? 'ar-EG' : 'en';
  } catch {
    return 'en';
  }
}

/* ---------------- الأنماط المشتركة (تُزرع مرة واحدة) ---------------- */

/**
 * نفس تجاوزات جدول التصنيع للقوائم المنسدلة:
 * الزر شفاف تماماً والمربع الملون هو الظاهر — بلا أي بنفسجي.
 */
export function CostTableStyles() {
  // الأنماط انتقلت إلى src/design/screens/formula-tables.css (طبقة التصميم).
  return null;
}

/* ---------------- المربع الملون (نسخة معممة من LabOrangePickBox) ---------------- */

/** نفس مربع طريقة الحساب بالظبط — بلون القسم الممرر */
export function CostPickBox({ c, cl, children, className = '' }: { c: string; cl: string; children: React.ReactNode; className?: string }) {
  const rgb = hexToRgb(c);
  // نفس درجات LabPickBox: حلقة فاتحة جداً + توهج فاتح (مشتقة من لون القسم)
  const lt1 = mix(c, CE_COLORS.white, 0.62);
  const lt2 = mix(c, CE_COLORS.white, 0.3);
  const lt1rgb = hexToRgb(lt1);
  const lt2rgb = hexToRgb(lt2);
  // تدرّج الخلفية في المرجع: لون القسم ← نسخة أغمق منه (وليس أفتح)
  const dark = mix(c, CE_COLORS.black, 0.12);
  return (
    <div
 className={`ing-pick-box orange-pick-box ingredient-box bravo-cost-pick relative h-16 dsr-control flex items-center justify-center overflow-hidden text-center ${className} ct-auto-2`}
 style={{ ['--ct-dyn-2' as string]: `linear-gradient(135deg, ${c}, ${dark})`, ['--bravo-cost-pick-shadow-idle' as string]: `0 var(--px-4) var(--px-12) -4px rgba(${rgb.r},${rgb.g},${rgb.b},0.45)`, ['--bravo-cost-pick-shadow-hover' as string]: `0 0 0 var(--px-2) rgba(${lt1rgb.r},${lt1rgb.g},${lt1rgb.b},0.95), 0 0 var(--px-20) rgba(${lt2rgb.r},${lt2rgb.g},${lt2rgb.b},0.5), 0 var(--px-14) var(--px-28) -6px rgba(${rgb.r},${rgb.g},${rgb.b},0.65)`, ['--bravo-cost-pick-border-hover' as string]: `var(--px-1-5) solid rgba(${lt1rgb.r},${lt1rgb.g},${lt1rgb.b},0.95)`, ['--bravo-cost-pick-edge-h' as string]: `linear-gradient(90deg, transparent, ${lt2}, var(--ct-white), ${lt2}, transparent)`, ['--bravo-cost-pick-edge-v' as string]: `linear-gradient(180deg, transparent, ${lt2}, var(--ct-white), ${lt2}, transparent)`, ['--sc' as string]: c, ['--sc-light' as string]: mix(c, CE_COLORS.white, 0.92), ['--sc-soft' as string]: mix(c, CE_COLORS.white, 0.62) }}>
      <div className="bravo-cost-pick-edge bravo-cost-pick-edge-top ct-auto-3"   />
      <div className="bravo-cost-pick-edge bravo-cost-pick-edge-bottom ct-auto-4"   />
      <div className="bravo-cost-pick-edge bravo-cost-pick-edge-right ct-auto-5"   />
      <div className="bravo-cost-pick-edge bravo-cost-pick-edge-left ct-auto-6"   />
      <div className="ct-auto-7" />
      <div className="relative z-[2] w-full h-full flex items-center justify-center">{children}</div>
    </div>
  );
}

/* ---------------- هيكل الكارت ---------------- */

export interface CostHeader {
  label: string;
  span: number;
}

/** خريطة حرفية حتى يولّد Tailwind كل الأعمدة (ممنوع البناء الديناميكي) */
export const SPAN_CLASS: Record<number, string> = {
  0: 'hidden',
  1: 'col-span-1',
  2: 'col-span-2',
  3: 'col-span-3',
  4: 'col-span-4',
  5: 'col-span-5',
  6: 'col-span-6',
  7: 'col-span-7',
  8: 'col-span-8',
  9: 'col-span-9',
  10: 'col-span-10',
  11: 'col-span-11',
  12: 'col-span-12',
};

interface CostCardProps {
  a: CostAccent;
  title: string;
  icon: React.ReactNode;
  headers: CostHeader[];
  children: React.ReactNode;
  /** صفوف مرقمة بشارة (افتراضي: نعم) */
  hasIndex?: boolean;
  /** عمود أزرار جانبي (تكرار/حذف) */
  hasActions?: boolean;
}

/** حاوية الجدول — نفس كارت التصنيع (بدون كلاس card حتى لا تمسه القواعد العامة) */
export function CostCard({ a, title, icon, headers, children, hasIndex = true, hasActions = false }: CostCardProps) {
  return (
    <div
 className="costtbl bravo-cost-card ct-auto-8"
 style={{ ['--ct-dyn-3' as string]: `linear-gradient(180deg, ${mix(a.c, CE_COLORS.black, 0.75)} 0%, ${mix(a.c, CE_COLORS.black, 0.85)} 100%)`, ['--ct-dyn-4' as string]: `var(--px-1-5) solid ${a.soft}`, ['--ct-dyn-5' as string]: `var(--px-4) solid ${a.c}`, ['--bravo-cost-card-shadow-hover' as string]: `0 var(--px-32) var(--px-64) -18px ${a.c}55, 0 0 0 var(--px-1) ${a.c}22, inset 0 var(--px-1) 0 var(--ct-white-80)`, ['--cta' as string]: a.c, ['--cta-deep' as string]: a.deep, ['--cta-light' as string]: a.light, ['--cta-soft' as string]: a.soft }}>
      <div className="card-header ct-auto-9" style={{ ['--ct-dyn-6' as string]: `linear-gradient(135deg, ${a.c}, ${a.deep})` }}>
        <h3 className="font-black text-xl flex items-center gap-2 text-[color:var(--sys-surface)]">
          <span className="inline-flex items-center">{icon}</span>
          {title}
        </h3>
      </div>
      <div className="card-body p-4 space-y-3">
        <div className="flex items-center gap-2 mb-3 dsr-control border border-transparent p-2 pl-1.5">
          {hasIndex && <span className="w-10 shrink-0" aria-hidden="true" />}
          <div className="flex-1 min-w-0 grid grid-cols-12 gap-2 items-center text-base font-extrabold">
            {headers.map((h, i) => (
              <span
                key={i}
 className={`${SPAN_CLASS[h.span] ?? 'col-span-1'} bravo-cost-head-pill dsr-chip overflow-hidden text-[color:var(--sys-surface)] text-center py-2.5 shadow-md transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 hover:scale-[1.03] hover:brightness-110 ct-auto-10`}
 style={{ ['--ct-dyn-7' as string]: a.c, ['--bravo-cost-head-shadow-idle' as string]: `0 var(--px-6) var(--px-14) -6px ${a.c}88`, ['--bravo-cost-head-shadow-hover' as string]: `0 var(--px-10) var(--px-22) -8px ${a.c}aa` }}>
                {h.label}
              </span>
            ))}
          </div>
          {hasActions && <div className="w-[var(--p-px-96)] shrink-0 pl-2" aria-hidden="true" />}
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------------- الصف ---------------- */

/** صف بيانات — نفس صف المكونات: شارة مرقمة + شبكة + أزرار جانبية */
export function CostRow({
  a,
  index,
  onDup,
  onDel,
  dupTitle = 'تكرار الصف',
  delTitle = 'حذف الصف',
  side,
  children,
}: {
  a: CostAccent;
  index?: number;
  onDup?: () => void;
  onDel?: () => void;
  dupTitle?: string;
  delTitle?: string;
  side?: React.ReactNode;
  children: React.ReactNode;
}) {
  const hasSide = onDup !== undefined || onDel !== undefined || side !== undefined;
  // نفس تدرج صف الخامة: غامق بلون القسم مع تدرج خفيف
  const rowBg = `linear-gradient(145deg, ${mix(a.c, CE_COLORS.black, 0.6)} 0%, ${mix(a.c, CE_COLORS.black, 0.7)} 55%, ${mix(a.c, CE_COLORS.black, 0.75)} 100%)`;
  const borderIdle = mix(a.c, CE_COLORS.white, 0.75);
  const borderHov = mix(a.c, CE_COLORS.white, 0.6);
  return (
    <div
 className="group/row bravo-cost-row relative mb-3 flex items-center gap-2 dsr-control border p-2 pl-1.5 overflow-hidden transition-all duration-[var(--ds-t-0p3)] ct-auto-11"
 style={{ ['--ct-dyn-8' as string]: rowBg, ['--bravo-cost-row-border-idle' as string]: borderIdle, ['--bravo-cost-row-border-hover' as string]: borderHov, ['--bravo-cost-row-shadow-idle' as string]: `0 var(--px-8) var(--px-20) -12px ${a.c}59`, ['--bravo-cost-row-shadow-hover' as string]: `0 var(--px-16) var(--px-36) -14px ${a.c}80` }}>
      <span className="pointer-events-none absolute top-0 left-0 right-0 h-[var(--p-px-3)] opacity-60 ct-auto-12" style={{ ['--ct-dyn-9' as string]: `linear-gradient(90deg, ${a.c}, ${a.light}, ${a.soft})` }} />
      <span className="pointer-events-none absolute top-0 bottom-0 left-0 transition-all duration-[var(--ds-t-0p3)] w-0 group-hover/row:w-1.5 ct-auto-13" style={{ ['--ct-dyn-10' as string]: `linear-gradient(to bottom, ${a.c}, ${a.deep}, ${a.light})` }} />
      {index !== undefined && (
        <span
 className="grid place-items-center w-10 h-10 shrink-0 dsr-chip text-[color:var(--sys-surface)] text-lg font-black transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 hover:scale-110 hover:brightness-110 ct-auto-14"
 style={{ ['--ct-dyn-7' as string]: a.c, ['--ct-dyn-11' as string]: `0 var(--px-4) var(--px-10) -4px ${a.c}88` }}>
          {index + 1}
        </span>
      )}
      <div className="flex-1 min-w-0 grid grid-cols-12 gap-2 items-center">{children}</div>
      {hasSide && (
        <div className="flex flex-col items-center justify-center self-stretch shrink-0 pl-2 w-[var(--p-px-96)]">
          {onDup !== undefined && (
            <Button
              bare
              type="button"
              title={dupTitle}
 className="relative flex items-center justify-center dsr-chip transition-all duration-[var(--ds-t-0p3)] hover:shadow-lg hover:brightness-110 active:scale-95 ct-auto-15"
              
              onClick={onDup}
 style={{ ['--ct-dyn-6' as string]: `linear-gradient(135deg, ${a.c}, ${a.deep})`, ['--ct-dyn-12' as string]: `0 var(--px-4) var(--px-12) -4px ${a.c}88` }}>
              <span className="flex items-center justify-center gap-1">
                <Copy size={16} strokeWidth={2} className="shrink-0" />
                <span className="w-[var(--p-px-36)] text-center leading-none text-[var(--p-rem-0-92)] font-black">تكرار</span>
              </span>
            </Button>
          )}
          {onDel !== undefined && (
            <Button
              bare
              type="button"
              title={delTitle}
 className="cost-del-btn relative flex items-center justify-center dsr-chip transition-all duration-[var(--ds-t-0p3)] hover:shadow-lg hover:brightness-110 active:scale-95 ct-auto-16"
              
              onClick={onDel}
            >
              <span className="flex items-center justify-center gap-1">
                <X size={16} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="shrink-0" />
                <span className="w-[var(--p-px-36)] text-center leading-none text-[var(--p-rem-0-92)] font-black">حذف</span>
              </span>
            </Button>
          )}
          {side}
        </div>
      )}
    </div>
  );
}

/** خلية شبكية */
export function CostCell({ span, children, center = false }: { span: number; children: React.ReactNode; center?: boolean }) {
  return <div className={`${SPAN_CLASS[span] ?? 'col-span-1'}${center ? ' flex items-center justify-center' : ''}`}>{children}</div>;
}

/* ---------------- الأزرار ---------------- */

/** زر الإضافة — نفس زر التصنيع الأبيض */
export function CostAddBtn({ a, onClick, label }: { a: CostAccent; onClick: () => void; label: string }) {
  return (
    <Button
      bare
      onClick={onClick}
 className="inline-flex items-center gap-2 px-5 py-2.5 dsr-control font-extrabold text-sm shadow-xl transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-1 hover:shadow-2xl hover:brightness-110 active:scale-95 ct-auto-17"
 style={{ ['--ct-dyn-6' as string]: `linear-gradient(135deg, ${a.c}, ${a.deep})`, ['--ct-dyn-13' as string]: `var(--px-1-5) solid ${a.light}`, ['--ct-dyn-14' as string]: `0 var(--px-8) var(--px-20) -6px ${a.c}59` }}>
      <Plus size={18} /> {label}
    </Button>
  );
}

/* ---------------- التذييل (الإجمالي) ---------------- */

/** شريط الإجمالي — نفس تذييل التصنيع */
export function CostFooter({
  a,
  totalLabel,
  totalValue,
  unitLabel,
  unitValue,
  sub,
  onAdd,
  addLabel,
  hideAdd,
}: {
  a: CostAccent;
  totalLabel: string;
  totalValue: number;
  unitLabel?: string;
  unitValue?: number;
  /** سطر حر تحت الإجمالي (بدون لصق قيمة بعده) */
  sub?: string;
  onAdd?: () => void;
  addLabel?: string;
  hideAdd?: boolean;
}) {
  return (
    <div
 className="mt-5 dsr-control p-5 text-[color:var(--sys-surface)] overflow-hidden relative ct-auto-18"
 style={{ ['--ct-dyn-15' as string]: `linear-gradient(145deg, ${a.c}, ${a.light})`, ['--ct-dyn-16' as string]: `var(--px-2) solid ${a.soft}`, ['--ct-dyn-17' as string]: `0 var(--px-10) var(--px-28) -12px ${a.c}73` }}>
      <span className="pointer-events-none absolute top-0 left-0 right-0 h-[var(--p-px-4)] ct-auto-19" style={{ ['--ct-dyn-18' as string]: `linear-gradient(90deg, var(--ct-white), ${a.soft}, ${a.c})` }} />
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="grid place-items-center w-11 h-11 dsr-control bg-[color:color-mix(in_srgb,var(--sys-surface)_20%,transparent)] backdrop-blur-md border border-[color:color-mix(in_srgb,var(--sys-surface)_30%,transparent)] shadow-md transition-all duration-[var(--ds-t-0p3)] hover:scale-110 hover:shadow-lg">
            <Calculator size={22} className="text-[color:var(--sys-surface)]" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] tracking-wide ct-auto-20" >{totalLabel}</p>
            <p className="text-3xl font-black tracking-tight leading-none mt-1 ct-auto-1" ><MoneyAmount plain value={totalValue} /></p>
            {unitLabel !== undefined && (
              <p className="text-xs font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_85%,transparent)] mt-1">
                {unitLabel}: <MoneyAmount plain value={unitValue ?? 0} />
              </p>
            )}
            {sub !== undefined && (
              <p className="text-sm font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_90%,transparent)] mt-1.5 leading-snug ct-auto-20" >
                {sub}
              </p>
            )}
          </div>
        </div>
        {!hideAdd && onAdd && <CostAddBtn a={a} onClick={onAdd} label={addLabel ?? 'إضافة'} />}
      </div>
    </div>
  );
}

/* ---------------- خلايا الإدخال ---------------- */

const whiteInput = 'w-full bg-transparent outline-none text-center text-[color:var(--sys-surface)] placeholder:text-[color:color-mix(in_srgb,var(--sys-surface)_60%,transparent)]';

/** ظل توضيح النصوص البيضاء فوق الخلفيات الملونة */
const CLEAR_TEXT: React.CSSProperties = { textShadow: '0 var(--p-px-1) var(--p-px-3) var(--ct-black-35)' };

/** خانة نصية بيضاء موسطة */
export function CostText({
  value,
  onChange,
  placeholder,
  size = 'base',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  size?: 'xs' | 'sm' | 'base';
}) {
  const sz = size === 'xs' ? 'text-xs' : size === 'sm' ? 'text-sm' : 'text-base';
  return (
    <TextField
      plain
 className={`${whiteInput} ${sz} font-black placeholder:font-bold px-2`}
 style={CLEAR_TEXT}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
  );
}

/** خانة رقمية — أرقام حسب الإعدادات، بلا عداد */
export function CostNum({
  value,
  onChange,
  placeholder = '0',
  size = 'base',
}: {
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  size?: 'sm' | 'base' | 'lg';
}) {
  const sz = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-base';
  return (
    <TextField
      plain
      type="text"
      inputMode="decimal"
      lang={costLang()}
      dir="ltr"
 className={`${whiteInput} ${sz} font-black tabular-nums px-2`}
 style={CLEAR_TEXT}
      value={value === 0 || value === '0' ? '' : String(value ?? '')}
      onChange={onChange}
      placeholder={placeholder}
    />
  );
}

/** خانة مبلغ — الرقم بعرضه بالظبط + شارة العملة ملاصقة */
export function CostMoney({
  value,
  onChange,
  placeholder = '0',
  accent,
}: {
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  accent?: string;
}) {
  const s = value === 0 || value === '0' ? '' : String(value ?? '');
  return (
    <div className="flex items-center justify-center gap-1 px-2 w-full min-w-0">
      <TextField
        plain
        type="text"
        inputMode="decimal"
        lang={costLang()}
        dir="ltr"
 className="shrink-0 tabular-nums text-lg font-black text-[color:var(--sys-surface)] bg-transparent outline-none text-center placeholder:text-[color:color-mix(in_srgb,var(--sys-surface)_70%,transparent)] ct-auto-21"
        
        value={s}
        onChange={onChange}
        placeholder={placeholder}
 style={{ ['--ct-dyn-19' as string]: `${Math.max(s.length, 1)}ch` }} />
      <CurrencyBadge variant="text" size="sm" className="shrink-0" accent={accent} />
    </div>
  );
}

/** قائمة منسدلة داخل مربع ملون */
export function CostSelect({
  a,
  value,
  options,
  placeholder,
  onChange,
}: {
  a: CostAccent;
  value: string;
  options: { value: string; label: string }[];
  placeholder: string;
  onChange: (v: string) => void;
}) {
  return (
    <Select
 className="ing-pick-inner orange-pick-inner"
      placeholder={placeholder}
      options={options}
      value={value}
      searchable
      searchPlaceholder="ابحث..."
      /* نفس مرجع جدول المكونات تماماً: نفس القالب (lab-tinted-popup)
         = تدرّج غامق/فاتح + شريط بحث غامق + خيارات بيضاء بخطوط فاصلة.
         الاختلاف الوحيد المسموح: درجة اللون المأخوذة من لون الجدول نفسه. */
      popupClassName="lab-tinted-popup"
      styleVars={{
        '--sc': a.c,
        '--sc-light': mix(a.c, CE_COLORS.white, 0.92),
        '--sc-soft': mix(a.c, CE_COLORS.white, 0.62),
        '--tp-base': a.c,
        '--tp-deep': a.deep,
        '--tp-soft': a.soft,
        '--tp-search': mix(a.deep, CE_COLORS.black, 0.16),
      }}
      onChange={onChange}
    />
  );
}

/** عرض ثابت أبيض موسط (للجداول المحسوبة) */
export function CostStatic({ children, size = 'base' }: { children: React.ReactNode; size?: 'xs' | 'sm' | 'base' | 'lg' }) {
  const sz = size === 'xs' ? 'text-xs' : size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-base';
  return <div className={`w-full ${sz} font-black text-[color:var(--sys-surface)] text-center px-2 leading-relaxed`} style={CLEAR_TEXT}>{children}</div>;
}

/** مبلغ محسوب — الرقم + الشارة */
export function CostStaticMoney({ value, accent }: { value: number; accent?: string }) {
  return (
    <div className="flex items-center justify-center px-2 w-full min-w-0">
      <MoneyAmount plain value={value} accent={accent} />
    </div>
  );
}

/** نسبة محسوبة */
export function CostStaticPct({ value }: { value: number }) {
  return <div className="w-full text-base font-black text-[color:var(--sys-surface)] text-center tabular-nums">{formatNumber(value)}%</div>;
}

/* ═════════ src/components/formula/CostIntelligenceSection.tsx (مدمج) ═════════ */
/**
 * ============================================================
 *  قسم إدارة التكاليف — تكاليف التشغيل
 *  مربعات كهرمانية جنب بعض، كل بند له مبلغ أو نسبة % من الأساس.
 *  البنود المدموجة: التعبئة والعمالة والكهرباء ومصاريف أخرى،
 *  وأي فئة مضافة تحدد طبيعتها (ثابت/متغير/شبه متغير) عند إنشائها.
 * ============================================================
 */




export interface CostIntelligenceProps {
  raw: number;
  batchSize: number;
  batchUnit: string;
  ingCount: number;
  sellPrice: number;
  formulaName: string;
  /** عدد القطع في الطلبية — لحساب تكلفة القطعة من تكلفة الطلبية */
  pieces: number;
}

function CostIntelligenceSectionInner({
  raw,
  baseUnavailable = false,
  pieces,
  onOperating,
  onOperatingDetails,
  initialRows,
  className,
  headerActions,
  guide,
}: CostIntelligenceProps & {
  /** تكلفة الخامات غير متاحة (سطر غير صالح) ⇒ لا أساس للأساسات النسبية */
  baseUnavailable?: boolean;
  onOperating?: (t: OperatingTotals) => void;
  onOperatingDetails?: (d: OperatingDetail[]) => void;
  initialRows?: OperatingCostRow[] | null;
  className?: string;
  headerActions?: React.ReactNode;
  guide?: React.ReactNode;
}) {
  const [operating, setOperating] = useState<OperatingTotals>(initialOperatingTotals);

  const handleOperating = useCallback(
    (next: OperatingTotals) => {
      setOperating((prev) => (sameOperating(prev, next) ? prev : next));
      onOperating?.(next);
    },
    [onOperating],
  );

  const base = Math.max(0, raw);

  return (
    <div className={className ?? 'mt-8'}>
      <CostTableStyles />

      <OperatingCostsTable
        base={base}
        baseUnavailable={baseUnavailable}
        pieces={Math.max(0, pieces || 0)}
        onTotals={handleOperating}
        onDetails={onOperatingDetails}
        initialRows={initialRows}
        headerActions={headerActions}
        guide={guide}
      />
    </div>
  );
}

export const CostIntelligenceSection = memo(CostIntelligenceSectionInner);

/* ═════════ src/components/formula/quality.tsx (مدمج) ═════════ */
/**
 * واجهة توافق — انتقل أصل درجات الجودة إلى `src/design/quality/quality-meta.tsx`
 * ليستخدمه كل من الكتلة `quality-family` وباقي الشاشات دون استيراد من الكتلة.
 *
 * لا تُضف كودًا هنا؛ عدّل الملف الأصلي.
 */

/* ═════════ src/components/formula/FormulaDesignCard.tsx (مدمج) ═════════ */
/** إيموجي جديد (Unicode 13+) مش موجود في خطوط ويندوز/لينكس فبيظهر مربع فارغ: نبدله بأقرب إيموجي قديم */
const EMOJI_FALLBACK: Record<string, string> = { '\u{1FAB5}': '\u{1F333}', '\u{1FAB7}': '\u{1F338}', '\u{1FAB4}': '\u{1F331}', '\u{1FAA9}': '\u{1F3B5}' };
const safeEmoji = (e?: string) => (e && EMOJI_FALLBACK[e]) || e || '\u{1F9EA}';

/** الحد الأدنى من بيانات التركيبة اللي كل التصاميم بتحتاجها */
export interface FormulaCardData {
  id: string;
  code?: string;
  name: string;
  description?: string;
  category: string;
  status: string;
  emoji?: string;
  image?: string;
  quality?: string;
}

/** اختيار تصميم الكارت — نفس نمط فلتر الأقسام، محفوظ محلياً ومتزامن بين التبويبات */
function subscribeDesign(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FORMULA_CARD_DESIGN_STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(FORMULA_CARD_DESIGN_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(FORMULA_CARD_DESIGN_EVENT, onChange);
  };
}

function getDesignSnapshot(): number {
  try {
    const raw = window.localStorage.getItem(FORMULA_CARD_DESIGN_STORAGE_KEY);
    const n = raw ? parseInt(raw, 10) : DEFAULT_FORMULA_CARD_DESIGN;
    return FORMULA_CARD_DESIGNS.some((d) => d.id === n) ? n : DEFAULT_FORMULA_CARD_DESIGN;
  } catch {
    return DEFAULT_FORMULA_CARD_DESIGN;
  }
}

const getServerDesignSnapshot = () => DEFAULT_FORMULA_CARD_DESIGN;

export function useFormulaCardDesign() {
  const design = React.useSyncExternalStore(
    subscribeDesign,
    getDesignSnapshot,
    getServerDesignSnapshot,
  );

  const setDesign = (n: number) => {
    const safe = FORMULA_CARD_DESIGNS.some((d) => d.id === n) ? n : DEFAULT_FORMULA_CARD_DESIGN;
    try {
      window.localStorage.setItem(FORMULA_CARD_DESIGN_STORAGE_KEY, String(safe));
      window.dispatchEvent(new Event(FORMULA_CARD_DESIGN_EVENT));
    } catch {
      /* التخزين غير متاح — التصميم يفضّل لجلسة العمل الحالية فقط */
    }
  };

  return { design, setDesign };
}

/**
 * كارت التركيبة — التصميم المعتمد الوحيد «حقل اللون».
 * الشارات عناصر مستقلة داخل شبكة المحتوى، وكل شارة تحتفظ بلونها وشكلها
 * الأصلي بدل ما تتسطّح في قالب واحد.
 */
export function FormulaDesignCard({
  design,
  formula,
  catCount = 0,
  accent,
  accentLight,
  sectionColor,
  actions,
  onOpen,
  selectionControl,
  preview = false,
  className = '',
  selected = false,
  animationDelay,
}: {
  design: number;
  formula: FormulaCardData;
  catCount?: number;
  accent?: string;
  accentLight?: string;
  /** لون القسم الرئيسي (detergents) */
  sectionColor?: string;
  actions?: React.ReactNode;
  onOpen?: () => void;
  selectionControl?: React.ReactNode;
  preview?: boolean;
  className?: string;
  selected?: boolean;
  /** تأخير دخول الكارت في الشبكة (يُمرَّر من الفهرس حسب ترتيب العنصر) */
  animationDelay?: string;
}) {
  const safeDesign = FORMULA_CARD_DESIGNS.some((d) => d.id === design)
    ? design
    : DEFAULT_FORMULA_CARD_DESIGN;

  const clickable = typeof onOpen === 'function' && !preview;

  /* المتغيرات الديناميكية تمرّ عبر moduleCssVars — المسار الوحيد المسموح للـ CSS vars */
  const cardVars: Record<string, string> = {};
  if (accent) cardVars['--fcd-accent'] = accent;
  if (accentLight) cardVars['--fcd-accent-light'] = accentLight;
  if (sectionColor) cardVars['--fcd-section'] = sectionColor;
  if (animationDelay) cardVars['animation-delay'] = animationDelay;

  return (
    <article
      className={`fcd-card fcd-d${safeDesign}${preview ? ' is-preview' : ''}${className ? ` ${className}` : ''}`}
      style={moduleCssVars(null, cardVars)}
      data-design={safeDesign}
      data-selected={selected ? 'true' : undefined}

      {...(clickable && onOpen ? detailSurface(onOpen) : {})}
    >
      <div className="fcd-media">
        <span className="fcd-media-frame">
          {formula.image ? (
            <Img src={formula.image} alt={formula.name} draggable={false} />
          ) : (
            <span className="fcd-emoji" aria-hidden="true">{safeEmoji(formula.emoji)}</span>
          )}
        </span>
      </div>

      <div className="fcd-content">
        <span className="fcd-cat rm-status-pill">
          {formula.category}
          <b className="fcd-count"><Stable>{formatNumber(catCount, 0)}</Stable></b>
        </span>
        <span className="fcd-status"><StatusBadge status={formula.status} /></span>
        <span className="fcd-quality"><QualityBadge id={formula.quality} /></span>
        {formula.code && (
          <span className="fcd-code rm-code" lang="en" dir="ltr">
            {formula.code}
          </span>
        )}

        <h2 className="fcd-name">{formula.name}</h2>
        {formula.description && <p className="fcd-desc">{formula.description}</p>}

        <div className="fcd-actions">{actions}</div>
      </div>

      {selectionControl}
    </article>
  );
}

/* ═════════ src/components/formula/FormulaRevisionHistory.tsx (مدمج) ═════════ */
interface Revision {id?:string;version:number;createdAt?:string;changeReason?:string;totalCost?:string;pricing?:Record<string,unknown>}
export function FormulaRevisionHistory({id,pricing=false}:{id?:string;pricing?:boolean}){
 const [open,setOpen]=useState(false),[rows,setRows]=useState<Revision[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');const format=useFormat();
 useEffect(()=>{if(!open||!id)return;const controller=new AbortController();
 void(async()=>{setBusy(true);setError('');
 const local:Revision[]=pricing?[]:readLocalFormulaRevisions(id).map(row=>({id:`local-${row.id}`,version:row.version,createdAt:row.savedAt,changeReason:`نسخة محلية — ${row.note}`}));
 const current=pricing?undefined:getFormula(id);
 if(current)local.unshift({id:'local-current',version:current.currentVersion,createdAt:current.updatedAt,changeReason:'النسخة الحالية في المتصفح'});
 if(!/^[0-9a-f-]{36}$/i.test(id)){setRows(local);setBusy(false);return;}
 try{const response=await fetch(pricing?`/api/formula-pricing?history=1&formulaId=${encodeURIComponent(id)}`:`/api/formulas/${encodeURIComponent(id)}`,{signal:controller.signal});const json=await response.json();if(!response.ok||!json.success)throw new Error(json.error||'تعذر تحميل النسخ');if(!controller.signal.aborted)setRows(pricing?json.data.map((f:{currentVersion:number;updatedAt?:string;pricing?:Record<string,unknown>})=>({version:f.currentVersion,createdAt:f.updatedAt,pricing:f.pricing})):[...local,...(json.data.versions||[])]);}catch(e){if(!controller.signal.aborted){if(local.length)setRows(local);else setError(e instanceof Error?e.message:'تعذر التحميل');}}finally{if(!controller.signal.aborted)setBusy(false);}})();return()=>controller.abort();},[id,open,pricing]);
 const accent=MODULE_COLORS[pricing?'formula-lab':'formulas'];
 return <><Button type="button" variant="primary" disabled={!id} onClick={()=>setOpen(true)}><History size={18}/>نسخ التركيبة</Button>
 <Modal isOpen={open} onClose={()=>setOpen(false)} title={pricing?'نسخ التركيبة والتسعير':'نسخ التركيبة'} subtitle="كل حفظ جديد يحتفظ بنسخة؛ طلبيات التصنيع السابقة تظل مرتبطة بنسختها." icon={History} size="full" accent={{main:accent.main,light:accent.light,soft:accent.soft}}>
 {busy?<p role="status">جارٍ تحميل النسخ…</p>:error?<p role="alert">{error}</p>:!rows.length?<p>لا توجد نسخ مؤرشفة بعد. تظهر النسخ عند حفظ التركيبة في قاعدة البيانات.</p>:<div className="formula-revision-history">{rows.map((row,index)=><div className="formula-revision-entry" key={row.id||row.version}>
 <StatCard label="نسخة التركيبة" value={format.number(row.version,0)} icon={<History size={20}/>} subtitle={row.createdAt?format.dateTime(row.createdAt):undefined} index={index}/>
 {row.changeReason&&<p>{row.changeReason}</p>}
 {row.totalCost!=null&&<p>تكلفة الخامات المحفوظة: {format.money(Number(row.totalCost))}</p>}
 {row.pricing&&<dl>{Object.entries({labor:'العمالة',electricity:'الكهرباء',water:'المياه',transport:'النقل',overhead:'المصروفات العامة',other:'أخرى',packaging:'التعبئة',sellPrice:'سعر البيع'}).map(([key,label])=>row.pricing?.[key]!=null&&<div key={key}><dt>{label}</dt><dd>{format.money(Number(row.pricing[key]))}</dd></div>)}</dl>}
 </div>)}</div>}
 </Modal></>;
}

/* ═════════ src/components/formula/IngredientTemplate.tsx (مدمج) ═════════ */
/* ============================================================
   القالب الواحد لجدول «المكوّنات والكميات» (تفصيل الخامات والنسب
   والكميات وتكلفتها). يُستخدم في: تعديل/إضافة التركيبة، المعمل
   (تكلفة وتسعير الطلبية)، وعرض التركيبة — بنفس الصناديق والتأثيرات
   والبنفسجي. نسخة التعديل 6 أعمدة (+ وحدة القياس + أزرار)، ونسخة
   العرض 5 أعمدة (بلا حذف/تكرار/قائمة منسدلة).
   ============================================================ */

export function hexToRgb__IngredientTemplate(hex: string) {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

// حقل عددي حر: أثناء الكتابة يعرض بالضبط ما يكتبه المستخدم (بالفاصلة العشرية وغيرها)
// ولا يُعبَّأ على قيمة منسّقة إلا عند ترك الحقل (فقدان التركيز) أو تغيّر خارجي.
export function DraftNumericInput({ value, onCommit, className, placeholder, autoWidth, suffix }: {
  value: string;
  onCommit: (v: string) => void;
  className?: string;
  placeholder?: string;
  autoWidth?: boolean;
  suffix?: React.ReactNode;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) Promise.resolve().then(() => setDraft(value));
  }, [value, focused]);
  const baseProps = {
    plain: true,
    type: 'text',
    inputMode: 'decimal' as const,
    lang: 'en',
    dir: 'ltr' as const,
    value: draft,
    placeholder,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    onChange: (v: string) => { setDraft(v); onCommit(v); },
  };
  if (autoWidth) {
    return (
      <span dir="ltr" className="inline-flex items-center justify-center ing-auto-1" >
        <TextField
          {...baseProps}
          className={`${className} ing-auto-2`}
          
         style={{ ['--ing-dyn-1' as string]: `${Math.max(draft.length, 1)}ch` }} />
        <span  className="ing-auto-3">{suffix}</span>
      </span>
    );
  }
  return (
    <TextField
      {...baseProps}
      className={`${className} ing-auto-4`}
      
     />
  );
}

// صندوق قيمة ملوّن (الكمية/النسبة/السعر/التكلفة) — نفس تأثير الوقوف والشعاع
export const IngValueBox = memo(function IngValueBox({ c, cl, children, value, issue = false }: { c: string; cl: string; children?: React.ReactNode; value?: React.ReactNode; issue?: boolean }) {
  // لون الصندوق الأصلي يفضل كما هو حتى مع نقص المخزون؛ التنبيه في إطار الصف
  const toneC = c;
  const toneCss = c;
  const toneCl = cl;
  const toneRing = issue ? 'var(--ing-red-200-95)' : 'var(--ing-c-ddd6fe-95)';
  const toneGlow = issue ? 'var(--ing-red-400-55)' : 'var(--ing-violet-400-50)';
  const rgb = hexToRgb__IngredientTemplate(toneC);
  return (
    <div
      className={`ingredient-box bravo-ing-value-box relative h-16 dsr-control flex items-center justify-center overflow-hidden text-center${issue ? ' is-issue' : ''} ing-auto-5`}
      
     style={{ ['--ing-dyn-2' as string]: `linear-gradient(145deg, ${toneCl}, ${toneCss})`, ['--bravo-ing-v-shadow-idle' as string]: `0 var(--px-4) var(--px-12) -4px rgba(${rgb.r},${rgb.g},${rgb.b},0.45)`, ['--bravo-ing-v-shadow-hover' as string]: `0 0 0 var(--px-2) ${toneRing}, 0 0 var(--px-20) ${toneGlow}, 0 var(--px-14) var(--px-28) -6px rgba(${rgb.r},${rgb.g},${rgb.b},0.65)`, ['--bravo-ing-v-border-hover' as string]: `var(--px-1-5) solid ${toneRing}`, ['--bravo-ing-v-edge-h' as string]: `linear-gradient(90deg, transparent, ${toneCl}, var(--ing-white), ${toneCl}, transparent)`, ['--bravo-ing-v-edge-v' as string]: `linear-gradient(180deg, transparent, ${toneCl}, var(--ing-white), ${toneCl}, transparent)` }}>
      <div className="bravo-ing-v-edge bravo-ing-v-edge-top ing-auto-6"   />
      <div className="bravo-ing-v-edge bravo-ing-v-edge-bottom ing-auto-7"   />
      <div className="bravo-ing-v-edge bravo-ing-v-edge-right ing-auto-8"   />
      <div className="bravo-ing-v-edge bravo-ing-v-edge-left ing-auto-9"   />
      <div   className="ing-auto-10" />
      {value !== undefined
        ? <p suppressHydrationWarning className="text-2xl font-black relative z-[2] m-0 ing-auto-11" ><span className="num-text">{value}</span></p>
        : <div className="relative z-[2] w-full h-full flex items-center justify-center">{children}</div>}
    </div>
  );
});

// صندوق الاسم/الوحدة (بنفسجي افتراضيًا) — للقائمة المنسدلة في التعديل أو النص في العرض
export const IngPickBox = memo(function IngPickBox({ children, issue = false }: { children: React.ReactNode; issue?: boolean }) {
  const toneC = 'var(--ing-accent, var(--ing-violet-600))';
  const toneDark = 'var(--ing-accent-dark, var(--ing-violet-700))';
  const toneLight = 'var(--ing-accent-light, var(--ing-violet-400))';
  const toneRing = issue ? 'var(--ing-red-200-95)' : 'var(--ing-ring, var(--ing-c-ddd6fe-95))';
  const toneGlow = issue ? 'var(--ing-red-400-55)' : 'var(--ing-glow, var(--ing-violet-400-50))';
  const toneDeep = issue ? 'var(--ing-red-700-65)' : 'var(--ing-deep, var(--ing-violet-600-65))';
  const toneShadow = issue ? 'var(--ing-red-700-45)' : 'var(--ing-shadow, var(--ing-violet-600-45))';
  return (
    <div
      className={`ing-pick-box ingredient-box bravo-ing-pick-box relative h-16 dsr-control flex items-center justify-center overflow-hidden text-center${issue ? ' is-issue' : ''} ing-auto-12`}
      
     style={{ ['--ing-dyn-3' as string]: `linear-gradient(135deg, ${toneC}, ${toneDark})`, ['--bravo-ing-p-shadow-idle' as string]: `0 var(--px-4) var(--px-12) -4px ${toneShadow}`, ['--bravo-ing-p-shadow-hover' as string]: `0 0 0 var(--px-2) ${toneRing}, 0 0 var(--px-20) ${toneGlow}, 0 var(--px-14) var(--px-28) -6px ${toneDeep}`, ['--bravo-ing-p-border-hover' as string]: `var(--px-1-5) solid ${toneRing}`, ['--bravo-ing-p-edge-h' as string]: `linear-gradient(90deg, transparent, ${toneLight}, var(--ing-white), ${toneLight}, transparent)`, ['--bravo-ing-p-edge-v' as string]: `linear-gradient(180deg, transparent, ${toneLight}, var(--ing-white), ${toneLight}, transparent)` }}>
      <div className="bravo-ing-p-edge bravo-ing-p-edge-top ing-auto-13"   />
      <div className="bravo-ing-p-edge bravo-ing-p-edge-bottom ing-auto-14"   />
      <div className="bravo-ing-p-edge bravo-ing-p-edge-right ing-auto-15"   />
      <div className="bravo-ing-p-edge bravo-ing-p-edge-left ing-auto-16"   />
      <div   className="ing-auto-10" />
      <div className="relative z-[2] w-full h-full flex flex-col items-center justify-center px-3">{children}</div>
    </div>
  );
});

// شارة الوحدة في العرض — نفس تدرّج وتوهج مربعات الجدول
export const IngUnitPill = function IngUnitPill({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="bravo-ing-unit-pill inline-flex items-center justify-center px-2.5 py-0.5 text-[color:var(--sys-surface)] ing-auto-17"
      
     style={{ ['--bravo-ing-pill-border-hover' as string]: `var(--px-1-5) solid var(--ing-ring, var(--ing-c-ddd6fe-95))`, ['--bravo-ing-pill-shadow-idle' as string]: `0 var(--px-4) var(--px-12) -4px var(--ing-shadow, var(--ing-violet-600-45))`, ['--bravo-ing-pill-shadow-hover' as string]: `0 0 0 var(--px-2) var(--ing-ring, var(--ing-c-ddd6fe-95)), 0 0 var(--px-20) var(--ing-glow, var(--ing-violet-400-50)), 0 var(--px-14) var(--px-28) -6px var(--ing-deep, var(--ing-violet-600-65))` }}>
      {children}
    </span>
  );
};

// شارة الرقم التسلسلي للمكوّن — تدرّج بنفسجي موحّد
export const IngNumberBadge = function IngNumberBadge({ idx, issue = false }: { idx: number; issue?: boolean }) {
  return (
    <span
      className={`ing-num-badge grid place-items-center w-10 h-10 shrink-0 dsr-chip text-[color:var(--sys-surface)] text-lg font-black shadow-md transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 hover:scale-110 hover:brightness-110 ${issue ? 'shadow-[color:color-mix(in_srgb,var(--sys-danger)_60%,transparent)] hover:shadow-[color:color-mix(in_srgb,var(--sys-danger)_60%,transparent)]' : 'shadow-[color:color-mix(in_srgb,var(--sys-brand)_60%,transparent)] hover:shadow-[color:color-mix(in_srgb,var(--sys-brand)_60%,transparent)]'} ing-auto-18`}
      
     style={{ ['--ing-dyn-4' as string]: 'linear-gradient(135deg, var(--ing-accent, var(--ing-violet-600)), var(--ing-accent-dark, var(--ing-violet-700)))' }}>
      {idx + 1}
    </span>
  );
};

// بطاقة ملخص (الإجمالي/النسب/الكمية/التكلفة) بتأثير الوقوف والأشعة
export const IngSummaryCard = memo(function IngSummaryCard({ label, value, icon, c, cl }: { label: string; value: React.ReactNode; icon: React.ReactNode; c: string; cl: string }) {
  return (
    <div
      className="ing-summary-card bravo-ing-summary-card relative flex flex-col items-center justify-center gap-1 dsr-chip p-3 text-center overflow-hidden ing-auto-19"
      
     style={{ ['--sc' as string]: c, ['--ing-dyn-5' as string]: `linear-gradient(145deg, ${cl}, ${c})` }}>
      <div className="bravo-ing-sum-edge bravo-ing-sum-edge-top ing-auto-20"   />
      <div className="bravo-ing-sum-edge bravo-ing-sum-edge-bottom ing-auto-21"   />
      <div className="bravo-ing-sum-edge bravo-ing-sum-edge-right ing-auto-22"   />
      <div className="bravo-ing-sum-edge bravo-ing-sum-edge-left ing-auto-23"   />
      {icon}
      <p className="text-sm font-extrabold relative z-[2] ing-auto-24" >{label}</p>
      <p suppressHydrationWarning className="text-2xl font-black relative z-[2] m-0 ing-auto-11" ><span className="num-text">{value}</span></p>
    </div>
  );
});

const HEADER_PILL = 'ing-head-pill dsr-chip overflow-hidden text-[color:var(--sys-surface)] text-center py-2.5 shadow-md shadow-[color:color-mix(in_srgb,var(--sys-brand)_60%,transparent)] transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 hover:scale-[1.03] hover:brightness-110 hover:shadow-lg hover:shadow-[color:color-mix(in_srgb,var(--sys-brand)_80%,transparent)]';
const HEADER_BG = { background: 'linear-gradient(135deg, var(--ing-accent, var(--ing-violet-600)), var(--ing-accent-dark, var(--ing-violet-700)))' };

// الترويسة الموحّدة: نسخة التعديل 6 أعمدة ونسخة العرض 5 أعمدة
export function IngTableHeader({ variant }: { variant: 'edit' | 'view' }) {
  if (variant === 'view') {
    return (
      <div className="grid grid-cols-12 gap-2 px-1.5 pb-2 text-sm font-extrabold">
        <span className={`col-span-4 ${HEADER_PILL}`} style={HEADER_BG}>المواد الخام</span>
        <span className={`col-span-2 ${HEADER_PILL}`} style={HEADER_BG}>الكمية</span>
        <span className={`col-span-2 ${HEADER_PILL}`} style={HEADER_BG}>النسبة %</span>
        <span className={`col-span-2 ${HEADER_PILL}`} style={HEADER_BG}>سعر الكيلو</span>
        <span className={`col-span-2 ${HEADER_PILL}`} style={HEADER_BG}>التكلفة الإجمالية للمادة الخام</span>
      </div>
    );
  }
  return (
    <div className="ing-head-row flex items-center gap-2 mb-3">
      <div className="ing-head-grid flex-1 min-w-0 grid grid-cols-12 gap-2 text-sm font-extrabold">
        <span className={`col-span-3 ${HEADER_PILL}`} style={HEADER_BG}>المواد الخام</span>
        <span className={`col-span-2 ${HEADER_PILL}`} style={HEADER_BG}>وحدة القياس</span>
        <span className={`col-span-2 ${HEADER_PILL}`} style={HEADER_BG}>الكمية</span>
        <span className={`col-span-1 ${HEADER_PILL}`} style={HEADER_BG}>النسبة %</span>
        <span className={`col-span-2 ${HEADER_PILL}`} style={HEADER_BG}>سعر الكيلو</span>
        <span className={`col-span-2 ${HEADER_PILL}`} style={HEADER_BG}>التكلفة الكلية</span>
      </div>
      <div className="w-[var(--p-px-96)] shrink-0 pl-2"></div>
    </div>
  );
}

export interface IngEditRowProps {
  idx: number;
  materialOptions: { value: string; label: string }[];
  materialValue: string;
  unitOptions: { value: string; label: string }[];
  unitValue: string;
  qtyText: string;
  pctText: string;
  pctDisplay: string;
  pctEditable: boolean;
  priceText: string;
  costText: string;
  stockIssue?: boolean;
  onPick: (v: string) => void;
  onUnit: (v: string) => void;
  onWeight: (v: string) => void;
  onPct: (v: string) => void;
  onPrice: (v: string) => void;
  onCopy: () => void;
  onRemove: () => void;
  priceC?: string;
  priceCl?: string;
}

// صف التعديل/الإضافة (6 أعمدة + أزرار تكرار/حذف) — موحّد للفورم والمعمل
export const IngEditRow = memo(function IngEditRow({
  idx, materialOptions, materialValue, unitOptions, unitValue, qtyText, pctText, pctDisplay, pctEditable, priceText, costText, stockIssue,
  onPick, onUnit, onWeight, onPct, onPrice, onCopy, onRemove,
  priceC = ING_COLORS.violet600, priceCl = ING_COLORS.violet400,
}: IngEditRowProps) {
  const stockPopupVars = stockIssue
    ? { '--sc': 'var(--ing-red-600)', '--sc-light': 'var(--ing-red-50)', '--sc-soft': 'var(--ing-red-200)' }
    : undefined;
  return (
    <div className={`ing-edit-row group/row relative mb-3 flex items-center gap-2 dsr-control border p-2 pl-1.5 overflow-hidden transition-all duration-[var(--ds-t-0p3)] ${stockIssue ? 'is-stock-issue' : 'hover:border-[color:var(--c-violet-300)] hover:shadow-[0_var(--p-px-16)_var(--p-px-36)_-14px_var(--p-rgba-124-58-237-0-5)]'}`} style={stockIssue ? ({
      background: 'linear-gradient(145deg, var(--ing-c-fff5f5) 0%, var(--ing-red-100) 55%, var(--ing-red-200) 100%)',
      borderColor: 'var(--ing-red-400)',
      boxShadow: '0 var(--p-px-10) var(--p-px-26) -16px var(--ing-red-600-65)',
      '--ing-ring': 'var(--ing-red-200-95)',
      '--ing-glow': 'var(--ing-red-400-55)',
      '--ing-deep': 'var(--ing-red-700-65)',
      '--ing-shadow': 'var(--ing-red-700-45)',
      '--ing-btn-shadow': '0 var(--p-px-4) var(--p-px-12) -4px var(--ing-red-700-60)',
      '--ing-row-border': 'var(--ing-red-400)',
      '--ing-row-shadow': '0 var(--p-px-10) var(--p-px-26) -16px var(--ing-red-600-65)',
      '--ing-strip-a': 'var(--ing-red-600)',
      '--ing-strip-b': 'var(--ing-red-400)',
      '--ing-strip-c': 'var(--ing-red-200)',
    } as React.CSSProperties) : { background: 'linear-gradient(145deg, var(--ing-row-a, var(--ing-white)) 0%, var(--ing-row-b, var(--ing-violet-50)) 55%, var(--ing-row-c, var(--ing-violet-100)) 100%)', borderColor: 'var(--ing-row-border, var(--ing-c-e9d5ff))', boxShadow: 'var(--ing-row-shadow, 0 var(--p-px-8) var(--p-px-20) -12px var(--ing-violet-600-35))' }}>
      <span className="pointer-events-none absolute top-0 left-0 right-0 h-[var(--p-px-3)] opacity-60 ing-auto-25"   style={{ ['--ing-dyn-6' as string]: stockIssue ? 'linear-gradient(90deg, var(--ing-red-600), var(--ing-red-400), var(--ing-red-200))' : 'linear-gradient(90deg, var(--ing-strip-a, var(--ing-violet-500)), var(--ing-strip-b, var(--ing-violet-400)), var(--ing-strip-c, var(--ing-violet-100)))' }} />
      <span className="pointer-events-none absolute top-0 bottom-0 left-0 transition-all duration-[var(--ds-t-0p3)] w-0 group-hover/row:w-1.5 ing-auto-26"   style={{ ['--ing-dyn-7' as string]: stockIssue ? 'linear-gradient(to bottom, var(--ing-red-700), var(--ing-red-600), var(--ing-red-400))' : 'linear-gradient(to bottom, var(--ing-strip-a, var(--ing-violet-500)), var(--ing-accent, var(--ing-violet-600)), var(--ing-accent-light, var(--ing-violet-400)))' }} />
      <div className="ing-row-grid flex-1 min-w-0 grid grid-cols-12 gap-2 items-center">
        <div className="ing-cell ing-cell-name col-span-3 flex items-center gap-2 min-w-0" data-label="المادة الخام"><span className="ing-cell-label">المادة الخام</span>
          <IngNumberBadge idx={idx} issue={stockIssue} />
          <div className="ing-pick-cell flex-1 min-w-0">
            <IngPickBox issue={stockIssue}>
              <Select
                className="ing-pick-inner"
                placeholder="اختر مادة خام"
                options={materialOptions}
                value={materialValue}
                popupClassName={stockIssue ? 'lab-danger-popup' : 'lab-gold-popup'} styleVars={stockPopupVars} searchable searchPlaceholder="ابحث باسم المادة..."
                onChange={onPick}
              />
            </IngPickBox>
          </div>
        </div>
        <div className="ing-cell ing-cell-unit ing-pick-cell col-span-2 h-16" data-label="وحدة القياس"><span className="ing-cell-label">وحدة القياس</span>
          <IngPickBox issue={stockIssue}>
<Select className="ing-pick-inner" placeholder="وحدة" options={unitOptions} value={unitValue} popupClassName={stockIssue ? 'lab-danger-popup' : 'lab-gold-popup'} styleVars={stockPopupVars} searchable searchPlaceholder="ابحث باسم الوحدة..." onChange={onUnit} />
          </IngPickBox>
        </div>
        <div className="ing-cell ing-cell-qty col-span-2" data-label="الكمية"><span className="ing-cell-label">الكمية</span>
          <IngValueBox c={ING_COLORS.blue600} cl={ING_COLORS.blue400} issue={stockIssue}>
            <DraftNumericInput
              className="w-full h-full bg-transparent border-none outline-none shadow-none focus:outline-none focus:shadow-none text-center text-2xl font-black text-[color:var(--sys-surface)]"
              value={qtyText}
              placeholder="0"
              onCommit={onWeight}
            />
          </IngValueBox>
        </div>
        <div className="ing-cell ing-cell-pct col-span-1" data-label="النسبة %"><span className="ing-cell-label">النسبة %</span>
          <IngValueBox c={ING_COLORS.green600} cl={ING_COLORS.green400} value={pctEditable ? undefined : pctDisplay} issue={stockIssue}>
            {pctEditable ? (
              <div dir="ltr" className="flex items-center justify-center w-full h-full px-1">
                <DraftNumericInput
                  autoWidth
                  suffix={<span className="text-2xl font-black text-[color:var(--sys-surface)] shrink-0 ing-auto-11" >%</span>}
                  className="bg-transparent border-none outline-none shadow-none focus:outline-none focus:shadow-none text-center text-2xl font-black text-[color:var(--sys-surface)] transition-colors duration-[var(--ds-t-0p3)]"
                  value={pctText}
                  placeholder="0"
                  onCommit={onPct}
                />
              </div>
            ) : null}
          </IngValueBox>
        </div>
        <div className="ing-cell ing-cell-price col-span-2" data-label="سعر الكيلو"><span className="ing-cell-label">سعر الكيلو</span>
          <IngValueBox c={priceC} cl={priceCl} issue={stockIssue}>
            <DraftNumericInput
              className="w-full h-full bg-transparent border-none outline-none shadow-none focus:outline-none focus:shadow-none text-center text-2xl font-black text-[color:var(--sys-surface)] transition-colors duration-[var(--ds-t-0p3)]"
              value={priceText}
              placeholder="0"
              onCommit={onPrice}
            />
          </IngValueBox>
        </div>
        <div className="ing-cell ing-cell-cost col-span-2" data-label="التكلفة الكلية"><span className="ing-cell-label">التكلفة الكلية</span>
          <IngValueBox c={ING_COLORS.amber600} cl={ING_COLORS.amber400} value={costText} issue={stockIssue} />
        </div>
      </div>
      <div className="flex flex-col items-center justify-center self-stretch shrink-0 pl-2 w-[var(--p-px-96)]">
        <Button bare type="button" title="تكرار الخامة" className="ing-action-btn ing-copy-btn relative flex items-center justify-center dsr-chip transition-all duration-[var(--ds-t-0p3)] hover:shadow-lg hover:brightness-110 ing-auto-27"  onClick={onCopy} style={{ ['--ing-dyn-8' as string]: 'linear-gradient(135deg, var(--ing-violet-500, #8b5cf6), var(--ing-violet-700, #6d28d9))' }}>
          <span className="flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
            </svg>
            <span className="w-[var(--p-px-36)] text-center leading-none">تكرار</span>
          </span>
        </Button>
        <Button bare type="button" title="حذف الخامة" className="ing-action-btn ing-delete-btn relative flex items-center justify-center dsr-chip transition-all duration-[var(--ds-t-0p3)] hover:shadow-lg hover:brightness-110 ing-auto-28"  onClick={onRemove}>
          <span className="flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
            <span className="w-[var(--p-px-36)] text-center leading-none">حذف</span>
          </span>
        </Button>
      </div>
    </div>
  );
});

export interface IngViewRowProps {
  idx: number;
  name: string;
  unitText: string;
  qtyText: string;
  pctText: string;
  priceNode: React.ReactNode;
  costNode: React.ReactNode;
}

// صف العرض (5 أعمدة، بلا حذف/تكرار) — نفس شكل صف التعديل
export function IngViewRow({ idx, name, unitText, qtyText, pctText, priceNode, costNode }: IngViewRowProps) {
  return (
    <div className="group/row relative mb-3 grid grid-cols-12 gap-2 items-center dsr-control border p-3 overflow-hidden transition-all duration-[var(--ds-t-0p3)] hover:border-[color:var(--c-violet-300)] hover:shadow-[0_var(--p-px-16)_var(--p-px-36)_-14px_var(--p-rgba-124-58-237-0-5)] ing-auto-29" >
      <span className="absolute top-0 left-0 right-0 h-[var(--p-px-3)] opacity-60 ing-auto-30"   />
      <span className="absolute top-0 bottom-0 left-0 transition-all duration-[var(--ds-t-0p3)] w-0 group-hover/row:w-1.5 ing-auto-31"   />
      <div className="col-span-4 flex items-center gap-3 min-w-0 min-h-[var(--p-px-54)]">
        <div className="shrink-0 flex flex-col items-center gap-1">
          <IngNumberBadge idx={idx} />
          <IngUnitPill>{unitText}</IngUnitPill>
        </div>
        <div className="min-w-0 flex-1">
          <IngPickBox>
            <p className="font-black text-lg md:text-xl text-[color:var(--sys-surface)] leading-snug w-full text-center ing-auto-11" >{name}</p>
          </IngPickBox>
        </div>
      </div>
      <div className="col-span-2"><IngValueBox value={qtyText} c={ING_COLORS.blue600} cl={ING_COLORS.blue400} /></div>
      <div className="col-span-2"><IngValueBox value={pctText} c={ING_COLORS.green600} cl={ING_COLORS.green400} /></div>
      <div className="col-span-2"><IngValueBox value={priceNode} c={ING_COLORS.violet600} cl={ING_COLORS.violet400} /></div>
      <div className="col-span-2"><IngValueBox value={costNode} c={ING_COLORS.amber600} cl={ING_COLORS.amber400} /></div>
    </div>
  );
}

/* ═════════ src/components/formula/LabWizard.tsx (مدمج) ═════════ */
export type LabStepId = 1 | 2 | 3 | 4 | 5;

export interface LabStepMeta {
  id: LabStepId;
  title: string;
  short: string;
  guide: string;
  lockedDescription?: string;
  icon: LucideIcon;
}

export interface LabRequirement {
  label: string;
  met: boolean;
}

export const LAB_STEPS: LabStepMeta[] = [
  {
    id: 1,
    title: 'معلومات التركيبة',
    short: 'الاسم وحجم الطلبية وصورة المنتج',
    guide: 'ابدأ باسم التركيبة وحجم الطلبية ووحدتها. الصورة اختيارية، لكن الاسم والحجم والوحدة هما اللي بيفتحوا خطوة المكونات.',
    icon: FlaskConical,
  },
  {
    id: 2,
    title: 'المكونات والكميات',
    short: 'الخامات والنسب والكميات والتكلفة',
    guide: 'أضف الخامات من المخزن، واضبط النسب بحيث يكون مجموعها 100% بالظبط. لازم يكون عندك مكوّن واحد على الأقل قبل تكاليف التشغيل.',
    lockedDescription: 'أضف الخامات، واضبط النسب والكميات، وراجع تكلفة المكونات وتكلفة الكيلو.',
    icon: FlaskConical,
  },
  {
    id: 3,
    title: 'تكاليف التشغيل',
    short: 'تعبئة وعمالة وكهرباء ومصاريف أخرى',
    guide: 'سجّل أي بنود تشغيل بتتحملها على الطلبية، واختار إدخال التكلفة للطلبية كلها أو لكل قطعة. الخطوة دي اختيارية وبتتخطى تلقائيًا: لو مفيش بنود، التسعير بيتفتح على طول.',
    lockedDescription: 'سجّل التعبئة والعمالة والكهرباء وأي مصاريف تشغيل — الخطوة اختيارية وبتتخطى تلقائيًا.',
    icon: Factory,
  },
  {
    id: 4,
    title: 'تسعير المنتج',
    short: 'وزن القطعة وعدد القطع وسعر البيع',
    guide: 'حدد وزن القطعة وعدد القطع وسعر البيع. النظام هيحسب تكلفة القطعة والطلبية وسعر التعادل والربح قبل ما تنتقل للمخرجات.',
    lockedDescription: 'حدد وزن القطعة وعدد القطع وسعر البيع، وراجع تكلفة القطعة والربح المتوقع.',
    icon: BadgeDollarSign,
  },
  {
    id: 5,
    title: 'المخرجات والملخص',
    short: 'الربح والتعادل وملخص الطلبية والتصدير',
    guide: 'راجع صافي الربح وتكلفة القطعة والطلبية وأقل كمية تغطي التكاليف الثابتة، ثم احفظ التركيبة أو صدّرها PDF.',
    lockedDescription: 'راجع صافي الربح ونقطة التعادل وملخص الطلبية، وصدّر النتيجة بصيغة PDF.',
    icon: ChartNoAxesCombined,
  },
];

const STATUS_LABEL: Record<'current' | 'done' | 'open' | 'locked', string> = {
  current: 'الخطوة الحالية',
  done: 'مكتملة',
  open: 'مفتوحة',
  locked: 'مقفولة',
};

export function LabStepper({
  steps,
  current,
  done,
  unlocked,
  onSelect,
}: {
  steps: LabStepMeta[];
  current: LabStepId;
  done: Record<LabStepId, boolean>;
  unlocked: (id: LabStepId) => boolean;
  onSelect: (id: LabStepId) => void;
}) {
  const completed = steps.filter((step) => done[step.id]).length;
  const pct = Math.round((completed / steps.length) * 100);
  const linePct = steps.length > 1 ? Math.min(100, Math.round((completed / (steps.length - 1)) * 100)) : 0;

  return (
    <nav className="lab-wizard-stepper" aria-label="خطوات إنشاء التركيبة">
      <div className="lab-wizard-stepper-head">
        <div>
          <span className="lab-wizard-eyebrow">
            <Sparkles size={14} />
            خطوات إنشاء التركيبة
          </span>
          <p className="lab-wizard-stepper-copy">كمّل كل خطوة عشان اللي بعدها تتفتح، وأي خطوة خلصتها تفضل ظاهرة وتقدر ترجع تعدّلها.</p>
        </div>
        <span className="lab-wizard-count" aria-live="polite">
          {completed} / {steps.length} مكتملة
        </span>
      </div>

      <div className="lab-wizard-progress" aria-hidden="true">
        <span   className="lw-auto-1" style={{ ['--lw-dyn-1' as string]: `${pct}%` }} />
      </div>

      <ol className="lab-wizard-steps" style={{ '--lab-progress': `${linePct}%` } as React.CSSProperties}>
        {steps.map((step, index) => {
          const isCurrent = current === step.id;
          const isDone = done[step.id];
          const isOpen = unlocked(step.id);
          const status: 'current' | 'done' | 'open' | 'locked' = isCurrent
            ? 'current'
            : isDone
              ? 'done'
              : isOpen
                ? 'open'
                : 'locked';
          const isCompleted = isDone && !isCurrent;
          const buttonRgb = isCompleted ? '22, 163, 74' : step.id === 2 ? '124, 58, 237' : '217, 119, 6';

          return (
            <li key={step.id} data-step={step.id} className={`lab-wizard-step-item is-${status}${step.id === 5 ? ' is-final-summary' : ''}`}>
              <Button
                bare
                type="button"
                className={`lab-wizard-step-btn bravo-lab-step-btn is-${status}${step.id === 5 ? ' is-final-summary' : ''} lw-auto-2`}
                onClick={() => onSelect(step.id)}
                disabled={!isOpen}
                ariaCurrent={isCurrent ? 'step' : undefined}
                title={!isOpen ? 'كمّل الخطوة السابقة الأول' : step.title}
                
               style={{ ['--lw-dyn-2' as string]: isCurrent ? 'var(--lwz-white)' : undefined, ['--bravo-lab-step-rgb' as string]: buttonRgb, ['--bravo-lab-step-hover-solid' as string]: isCompleted ? 'var(--lwz-green-700)' : 'var(--lwz-amber-700)' }}>
                <span
                  className="lab-wizard-step-dot lw-auto-3"
                  
                >
                  {isDone ? <Check size={17} strokeWidth={3.2} className="lab-wizard-check" aria-hidden="true" /> : !isOpen ? <LockKeyhole size={14} strokeWidth={2.6} /> : step.id}
                </span>
                <span
                  className="lab-wizard-step-text lw-auto-4"
                  
                 style={{ ['--lw-dyn-2' as string]: isCurrent ? 'var(--lwz-white)' : undefined }}>
                  <b>{step.title}</b>
                  <small style={isCurrent ? { color: 'var(--lwz-white)' } : undefined}>
                    {step.short}
                  </small>
                </span>
                <span
                  className="lab-wizard-step-status lw-auto-5"
                  
                 style={{ ['--lw-dyn-3' as string]: isCurrent || isCompleted ? 'var(--lwz-white)' : undefined }}>
                  {STATUS_LABEL[status]}
                </span>
              </Button>
              {index < steps.length - 1 && (
                <span className={`lab-wizard-connector${isDone ? ' is-done' : ''}`} aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function LabStepShell({
  id,
  meta,
  current,
  done,
  unlocked,
  requirements,
  lockedRequirements,
  integrated = false,
  children,
}: {
  id: string;
  meta: LabStepMeta;
  current: boolean;
  done: boolean;
  unlocked: boolean;
  requirements: LabRequirement[];
  lockedRequirements: LabRequirement[];
  integrated?: boolean;
  children: ReactNode | ((parts: { actions: ReactNode; guide: ReactNode }) => ReactNode);
}) {
  const [guideOverride, setGuideOverride] = useState<{ step: LabStepId; open: boolean } | null>(null);
  const guideOpen = guideOverride?.step === meta.id ? guideOverride.open : false;
  const status: 'current' | 'done' | 'open' | 'locked' = current
    ? 'current'
    : done
      ? 'done'
      : unlocked
        ? 'open'
        : 'locked';
  const visibleRequirements = unlocked ? requirements : lockedRequirements;
  const statusLabel = done ? 'مكتملة' : current ? 'الخطوة الحالية' : unlocked ? 'متاحة' : 'مقفولة';
  const badgeStatus = done ? 'done' : status;
  const StepIcon = meta.icon;
  const actions = (
    <div className="lab-step-form-actions">
      {done ? (
        <RMStatusPill bg={LW_COLORS.green600} border={LW_COLORS.green700}>
          <Check size={15} strokeWidth={3} aria-hidden="true" />
          {statusLabel}
        </RMStatusPill>
      ) : status === 'locked' ? (
        <RMStatusPill bg={LW_COLORS.red600} border={LW_COLORS.red900}>
          <LockKeyhole size={14} strokeWidth={2.8} aria-hidden="true" />
          {statusLabel}
        </RMStatusPill>
      ) : (
        <span className={`lab-step-card-status is-${badgeStatus}`}>{statusLabel}</span>
      )}
      <span className="lab-guide-control">
      <HeaderActionButton
        label={guideOpen ? 'إخفاء الشرح' : 'شرح الخطوة'}
        icon={<Info size={18} strokeWidth={2.4} />}
        color={meta.id === 2 ? LW_COLORS.violet600 : meta.id === 5 ? LW_COLORS.emerald400 : LW_COLORS.amber600}
        colorLight={meta.id === 2 ? LW_COLORS.violet400 : meta.id === 5 ? LW_COLORS.cb7ebcc : LW_COLORS.amber400}
        variant="ghost"
        gradient={true}
        index={0}
        onClick={() => setGuideOverride({ step: meta.id, open: !guideOpen })}
        ariaExpanded={guideOpen}
        ariaControls={`${id}-guide`}
        ariaLabel={`${guideOpen ? 'إخفاء' : 'عرض'} شرح ${meta.title}`}
      />
      </span>
    </div>
  );
  const guide = (
    <div className="lab-step-guide-body" id={`${id}-guide`} hidden={!guideOpen}>
      <p className="lab-step-guide-copy">
        {unlocked ? meta.guide : 'أكمل متطلبات الخطوة السابقة لفتح هذه الخطوة.'}
      </p>
      <ul>
        {visibleRequirements.map((requirement) => (
          <li key={requirement.label} className={`lab-requirement-item ${requirement.met ? 'is-met' : 'is-missing'}`}>
            <RequirementBadge met={requirement.met} label={requirement.label} tone={requirement.met ? LW_COLORS.green600 : LW_COLORS.red600} />
          </li>
        ))}
      </ul>
    </div>
  );
  const content = typeof children === 'function' ? children({ actions, guide }) : children;
  const completedRequirements = lockedRequirements.filter((item) => item.met).length;
  const lockedBlock = (
    <div className="lab-readiness" role="group" aria-label={`متطلبات ${meta.title}`}>
      <div className="lab-readiness-heading">
        <span className="lab-readiness-icon" aria-hidden="true"><StepIcon size={24} /></span>
        <div className="lab-readiness-title">
          <span className="lab-readiness-eyebrow">الخطوة {meta.id} · في انتظار اكتمال المتطلبات</span>
          <strong>{meta.title}</strong>
          <p>{meta.lockedDescription ?? meta.short}</p>
        </div>
      </div>
      {lockedRequirements.length > 0 && (
        <div className="lab-readiness-body">
          <div className="lab-readiness-summary">
            <span><LockKeyhole size={15} aria-hidden="true" /> تفتح تلقائيًا عند اكتمال الشروط</span>
            <span className="lab-step-gate-count">مكتمل {completedRequirements} من {lockedRequirements.length}</span>
          </div>
          <progress className="lab-readiness-progress" value={completedRequirements} max={lockedRequirements.length} aria-label="اكتمال شروط فتح الخطوة" />
          <ul className="lab-step-locked-gate-list" aria-label="شروط فتح الخطوة وحالتها">
            {lockedRequirements.map((requirement, index) => (
              <li key={`${requirement.label}-${index}`} className={`lab-requirement-item ${requirement.met ? 'is-met' : 'is-missing'}`}>
                <RequirementBadge met={requirement.met} label={requirement.label} tone={requirement.met ? LW_COLORS.green600 : LW_COLORS.red600} />
              </li>
            ))}
          </ul>
          <p className="lab-readiness-legend"><span>✓ مكتمل</span><span>× يحتاج استكمال</span></p>
        </div>
      )}
    </div>
  );

  return (
    <section id={id} className={`lab-step is-${status}${integrated ? ' is-integrated' : ''}`} aria-label={`${meta.title} — الخطوة ${meta.id}`}>
      <div className="lab-step-card">
        {!integrated && <header className="lab-step-card-head">
          <span className="lab-step-card-index" aria-hidden="true">
            {done ? <Check size={17} strokeWidth={3} /> : meta.id}
          </span>
          <span className="lab-step-card-title">
            <strong>{meta.title}</strong>
            <small>{meta.short}</small>
          </span>
          {status === 'locked' ? (
            <RMStatusPill bg={LW_COLORS.red600} border={LW_COLORS.red900}>
              <LockKeyhole size={14} strokeWidth={2.8} aria-hidden="true" />
              {statusLabel}
            </RMStatusPill>
          ) : (
            <span className={`lab-step-card-status is-${status}`}>{statusLabel}</span>
          )}
          <Button
            bare
            type="button"
            className="lab-step-guide-toggle"
            onClick={() => setGuideOverride({ step: meta.id, open: !guideOpen })}
            ariaExpanded={guideOpen}
            ariaControls={`${id}-guide`}
            ariaLabel={`${guideOpen ? 'إخفاء' : 'عرض'} شرح ${meta.title}`}
          >
            <Info size={17} strokeWidth={2.4} />
            <span>{guideOpen ? 'إخفاء الإرشادات' : 'شرح الخطوة'}</span>
            {guideOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </Button>
        </header>}

        {!integrated && guide}

        <div className={`lab-step-content${integrated && !unlocked ? ' has-card' : ''}`}>
          {unlocked ? (
            content
          ) : integrated ? (
            <FormCard
              className="lab-locked-card"
              title={meta.title}
              subtitle={meta.short}
              icon={StepIcon}
              actions={actions}
            >
              {guide}
              {lockedBlock}
            </FormCard>
          ) : (
            lockedBlock
          )}
        </div>
      </div>
    </section>
  );
}

export function LabWizardNav({
  current,
  total,
  currentTitle,
  hint,
  canNext,
  nextLabel,
  onPrev,
  onNext,
  onSave,
  onExport,
}: {
  current: LabStepId;
  total: number;
  currentTitle: string;
  hint: string;
  canNext: boolean;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  onSave: () => void;
  onExport: () => void;
}) {
  const isFinal = current === total;

  return (
    <div className="lab-wizard-nav">
      <div className="lab-wizard-nav-info">
        <span className="lab-wizard-nav-step">
          الخطوة {current} من {total}
        </span>
        <strong>{currentTitle}</strong>
        <small>{hint}</small>
      </div>
      <div className="lab-wizard-nav-actions">
        <HeaderActionButton
          label="السابق"
          icon={<ArrowRight size={18} />}
          color={LW_COLORS.amber600}
          colorLight={LW_COLORS.amber400}
          index={0}
          variant="ghost"
          onClick={onPrev}
          disabled={current === 1}
        />
        {isFinal ? (
          <>
            <HeaderActionButton label="حفظ التركيبة" icon={<Save size={18} />} color={LW_COLORS.amber600} colorLight={LW_COLORS.amber400} gradient index={1} onClick={onSave} />
            <HeaderActionButton label="تصدير PDF" icon={<Download size={18} />} color={LW_COLORS.amber600} colorLight={LW_COLORS.amber400} gradient index={2} onClick={onExport} />
          </>
        ) : (
          <HeaderActionButton
            label={nextLabel}
            icon={<ArrowLeft size={18} />}
            color={LW_COLORS.amber600}
            colorLight={LW_COLORS.amber400}
            gradient
            index={1}
            onClick={onNext}
            disabled={!canNext}
          />
        )}
      </div>
    </div>
  );
}

/* ═════════ src/components/formula/LinesNoteCard.tsx (مدمج) ═════════ */
export type NoteVariant = 'warning' | 'tip';

/** هوية كل نوع — اللون والأيقونة والحركة */
const THEMES: Record<NoteVariant, {
  title: string;
  Icon: LucideIcon;
  fill: string;
  stroke: string;
  strokeWidth: number;
  panel: string;
  border: string;
  borderTop: string;
  shadow: string;
  hoverShadow: string;
  iconBg: string;
  iconBorder: string;
  iconShadow: string;
  fieldBg: string;
  focusRing: string;
  anim: string;
}> = {
  warning: {
    title: 'التحذيرات',
    Icon: AlertTriangle,
    fill: 'var(--lnc-yellow-300)',
    stroke: 'var(--lnc-red-800)',
    strokeWidth: 2,
    panel: 'linear-gradient(145deg, var(--lnc-red-500), var(--lnc-red-700))',
    border: 'var(--p-px-2) solid var(--lnc-red-200)',
    borderTop: 'var(--p-px-5) solid var(--lnc-coral-300)',
    shadow: '0 var(--p-px-18) var(--p-px-40) -16px var(--lnc-red-600-65)',
    hoverShadow: '0 var(--p-px-28) var(--p-px-55) -16px var(--lnc-red-600-90)',
    iconBg: 'var(--lnc-red-200-28)',
    iconBorder: 'var(--p-px-2) solid var(--lnc-coral-300)',
    iconShadow: '0 var(--p-px-8) var(--p-px-24) -6px var(--lnc-red-800-70), inset 0 var(--p-px-1) var(--p-px-4) var(--lnc-white-35)',
    fieldBg: 'var(--lnc-red-900-25)',
    focusRing: 'var(--lnc-red-500)',
    anim: 'animate-warn',
  },
  tip: {
    title: 'النصائح',
    Icon: Lightbulb,
    fill: 'var(--lnc-yellow-300)',
    stroke: 'var(--lnc-amber-900)',
    strokeWidth: 1.8,
    panel: 'linear-gradient(145deg, var(--lnc-emerald-500), var(--lnc-emerald-700))',
    border: 'var(--p-px-2) solid var(--lnc-emerald-200)',
    borderTop: 'var(--p-px-5) solid var(--lnc-emerald-300)',
    shadow: '0 var(--p-px-18) var(--p-px-40) -16px var(--lnc-emerald-600-65)',
    hoverShadow: '0 var(--p-px-28) var(--p-px-55) -16px var(--lnc-emerald-600-90)',
    iconBg: 'var(--lnc-emerald-200-28)',
    iconBorder: 'var(--p-px-2) solid var(--lnc-emerald-300)',
    iconShadow: '0 var(--p-px-8) var(--p-px-24) -6px var(--lnc-emerald-800-70), inset 0 var(--p-px-1) var(--p-px-4) var(--lnc-white-35)',
    fieldBg: 'var(--lnc-emerald-900-25)',
    focusRing: 'var(--lnc-emerald-500)',
    anim: 'animate-tip',
  },
};

/**
 * كارت سطور (تحذيرات أو نصائح) — كل سطر = سطر مستقل بيتحرر لحاله.
 * نفس المكوّن بيرسم النوعين: التحذيرات والنصائح.
 */
export function LinesNoteCard({
  variant,
  lines,
  onChangeLine,
  placeholder,
}: {
  variant: NoteVariant;
  lines: string[];
  onChangeLine: (index: number, value: string) => void;
  placeholder: string;
}) {
  const t = THEMES[variant];
  const { Icon } = t;
  const fieldClass = variant === 'warning' ? 'warn-textarea' : 'tip-textarea';

  return (
    <div className="group bravo-lines-note relative overflow-hidden dsr-control p-5 sm:p-6 text-[color:var(--sys-surface)] cursor-default transition-all duration-[var(--ds-t-0p3)] lnc-auto-1"

 style={{ ['--lnc-dyn-1' as string]: t.panel, ['--lnc-dyn-2' as string]: t.border, ['--lnc-dyn-3' as string]: t.borderTop, ['--bravo-note-shadow-idle' as string]: t.shadow, ['--bravo-note-shadow-hover' as string]: t.hoverShadow, ['--lnc-ring' as string]: t.focusRing }}>

      <div className="lnc-auto-2" />

      <div className="relative z-10 flex flex-col items-center gap-2.5 text-center">
        <span
 className="grid place-items-center w-16 h-16 dsr-control transition-all duration-[var(--ds-t-0p3)] group-hover:rotate-[-10deg] group-hover:scale-125 group-hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_25%,transparent)] lnc-auto-3"

 style={{ ['--lnc-dyn-4' as string]: t.iconBg, ['--lnc-dyn-5' as string]: t.iconBorder, ['--lnc-dyn-6' as string]: t.iconShadow }}>
          <Icon size={40} className={t.anim} fill={t.fill} stroke={t.stroke} strokeWidth={t.strokeWidth} strokeLinejoin="round" />
        </span>

        <h3 className="text-[color:var(--sys-surface)] font-black text-2xl transition-all duration-[var(--ds-t-0p3)] group-hover:scale-110 group-hover:tracking-widest group-hover:text-[color:var(--c-yellow-100)] lnc-auto-4">
          {t.title}
        </h3>

        <div className="w-full space-y-2.5">
          {lines.map((v, i) => (
            <div key={i}
 className={`${fieldClass}-row lnc-row-hover-shadow flex items-start gap-3 dsr-control p-3 text-right text-lg font-bold leading-relaxed text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p3)] hover:-translate-x-1 hover:scale-[1.02] hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_20%,transparent)] lnc-auto-5`}

>
              <Icon size={22} className="flex-shrink-0 mt-1 transition-transform duration-[var(--ds-t-0p3)] group-hover:rotate-12 group-hover:scale-125" fill={t.fill} stroke={t.stroke} strokeWidth={2.2} />
              <AutoGrowTextarea
                rows={1}
 className={`${fieldClass} flex-1 min-w-0 resize-none overflow-hidden bg-transparent focus:outline-none lnc-auto-6`}

                value={v}
                onChange={(e) => onChangeLine(i, e.target.value)}
                placeholder={lines.length <= 1 && !v ? placeholder : ''} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═════════ src/components/formula/MaterialPickerModal.tsx (مدمج) ═════════ */
/* ============================================================
 * قوالب مشتركة لاختيار وإضافة الخامات — نفس شكل معمل المنتجات
 * تُستخدم في أي صفحة (المعمل / إضافة وتعديل التركيبات / ...)
 * ============================================================ */

export interface PickerMaterial {
  id: string;
  name: string;
  unit: string;
  price: number;
  category?: string;
}

export interface MaterialSelection {
  matId: string;
  qty: string;
  unit: string;
}

export interface UnitOption {
  value: string;
  label: string;
}

export interface PickerAccent {
  main: string;
  light: string;
  dark: string;
  border: string;
  soft: string;
  text: string;
}

const DEFAULT_ACCENT: PickerAccent = DEFAULT_MP_ACCENT;

/* ============================================================
 * قائمة وحدة مبنية من الصفر — بدون بوابة (portal) وبدون position:fixed:
 * القائمة جزء من الصف نفسه فمستحيل تهرب من الطبقات أو التأثيرات.
 * الخيارات فاتحة بنص غامق — مقروءة في كل الحالات حتى لو فشل أي تنسيق.
 * ============================================================ */
function UnitMenu({
  value,
  options,
  accent,
  onChange,
}: {
  value: string;
  options: UnitOption[];
  accent: PickerAccent;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [box, setBox] = useState({ top: 0, left: 0, width: 180 });
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const place = React.useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const need = Math.min(Math.max(options.length, 1), 5) * 44 + 20;
    const below = window.innerHeight - r.bottom;
    const upNow = below < need + 8 && r.top > need + 8;
    setUp(upNow);
    /* العرض = عرض الزر بالظبط — بدون أي توسيع */
    const w = r.width;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    setBox({ top: upNow ? r.top - 8 : r.bottom + 6, left, width: w });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const onDoc = (e: MouseEvent) => {
      if (
        wrapRef.current &&
        !wrapRef.current.contains(e.target as Node) &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node)
      )
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScroll = () => place();
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open, place]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen((o) => !o);
  };

  const cur = options.find((o) => o.value === value);

  return (
    <div ref={wrapRef} className="matpick-unit mpa-auto-1" >
      <Button
        bare
        type="button"
        onClick={toggle}
        ariaExpanded={open}
        ariaHasPopup="listbox"
        className="select-trigger mpa-auto-2"
        
      >
        <span className="select-value">{cur ? cur.label : 'الوحدة'}</span>
        <ChevronDown
          size={18}
          className="select-chevron mpa-auto-3"
          
         style={{ ['--mpa-dyn-1' as string]: open ? 'rotate(180deg)' : 'rotate(0deg)' }} />
      </Button>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="unitmenu-scroll mpa-auto-4"
            
           style={{ ['--mpa-dyn-2' as string]: 'fixed', ['--mpa-dyn-3' as string]: up ? undefined : box.top, ['--mpa-dyn-4' as string]: up ? window.innerHeight - box.top : undefined, ['--mpa-dyn-5' as string]: box.left, ['--mpa-dyn-6' as string]: box.width, ['--mpa-dyn-7' as string]: `linear-gradient(180deg, ${accent.main}, ${accent.light})`, ['--mpa-dyn-8' as string]: `var(--px-2-5) solid ${accent.border}`, ['--mpa-dyn-9' as string]: '0 var(--px-18) var(--px-42) -12px var(--mpm-slate-900-45)' }}>
            {options.map((o) => {
              const on = o.value === value;
              return (
                <Button
                  bare
                  key={o.value}
                  type="button"
                  role="option"
                  ariaSelected={on}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className="bravo-unit-option mpa-auto-5"
                
                 style={{ ['--mpa-dyn-10' as string]: 'var(--px-1-5) solid var(--mpm-white-40)', ['--mpa-dyn-11' as string]: 'var(--mpm-white)', ['--mpa-dyn-12' as string]: '0 var(--px-1) var(--px-2) var(--mpm-black-30)', ['--bravo-unit-option-bg-idle' as string]: on ? 'var(--mpm-black-22)' : 'transparent', ['--bravo-unit-option-bg-hover' as string]: 'var(--mpm-white-22)' }}>
                  {o.label}
                  {on && <Check size={15} strokeWidth={3.5} />}
                </Button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

interface MaterialPickerModalProps {
  title?: string;
  subtitle?: string;
  searchPlaceholder?: string;
  materials: PickerMaterial[];
  /** معرّفات الخامات الموجودة أصلاً في التركيبة (تظهر بالأخضر ولا تُختار) */
  addedIds?: string[];
  unitOptions: UnitOption[];
  /** إظهار محرر الكمية والوحدة ومعاينة التكلفة لكل صف محدد */
  showQtyEditor?: boolean;
  confirmLabel?: (count: number) => string;
  accent?: Partial<PickerAccent>;
  onConfirm: (selections: MaterialSelection[]) => void;
  onClose: () => void;
}

/** نافذة اختيار الخامات — اختيار متعدد مع كمية ووحدة لكل خامة */
export function MaterialPickerModal({
  title = 'إضافة مكونات',
  subtitle = 'حدد خامة أو أكثر ثم أدخل الكمية والوحدة لكل منها',
  searchPlaceholder = 'ابحث عن مادة...',
  materials,
  addedIds = [],
  unitOptions,
  showQtyEditor = true,
  confirmLabel,
  accent: accentProp,
  onConfirm,
  onClose,
}: MaterialPickerModalProps) {
  const A: PickerAccent = { ...DEFAULT_ACCENT, ...(accentProp || {}) };
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [multiSel, setMultiSel] = useState<Record<string, { qty: string; unit: string }>>({});

  const cats = useMemo(() => Array.from(new Set(materials.map((m) => m.category || '').filter(Boolean))), [materials]);

  const filtered = useMemo(
    () =>
      materials.filter(
        (m) =>
          (cat === '' || (m.category || '') === cat) &&
          (search.trim() === '' || m.name.includes(search.trim()))
      ),
    [materials, cat, search]
  );

  const toggle = (m: PickerMaterial) => {
    if (addedIds.includes(m.id)) return;
    setMultiSel((prev) => {
      if (prev[m.id]) {
        const next = { ...prev };
        delete next[m.id];
        return next;
      }
      return { ...prev, [m.id]: { qty: '', unit: m.unit } };
    });
  };

  const available = filtered.filter((m) => !addedIds.includes(m.id));
  const allChecked = available.length > 0 && available.every((m) => multiSel[m.id]);
  const selCount = Object.keys(multiSel).length;

  const confirm = () => {
    const sels = Object.entries(multiSel).map(([matId, v]) => ({ matId, qty: v.qty, unit: v.unit }));
    if (sels.length === 0) return;
    onConfirm(sels);
  };

  return (
    <BlockRenderer
      id="overlay"
      variant="dialog"
      isOpen
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={Plus}
      size="full"
      className="form-tinted matpick-modal"
      accent={{ main: A.main, light: A.light, soft: A.soft }}
      footer={
        <>
          <HeaderActionButton
            label={confirmLabel ? confirmLabel(selCount) : `إضافة المحدد (${selCount})`}
            icon={<Plus size={20} />}
            color={A.main}
            colorLight={A.soft}
            index={0}
            onClick={confirm}
            disabled={selCount === 0}
          />
          <HeaderActionButton
            label="إلغاء"
            icon={<X size={20} />}
            color={MP_COLORS.red600}
            colorLight={MP_COLORS.red200}
            index={1}
            onClick={onClose}
          />
        </>
      }
    >
      <div className="matpick" style={{ ['--mp-main' as string]: A.main, ['--mp-light' as string]: A.light, ['--mp-dark' as string]: A.dark, ['--mp-border' as string]: A.border, ['--mp-soft' as string]: A.soft, ['--mp-rowborder' as string]: A.border, ['--mp-track' as string]: A.border, ['--mp-text' as string]: A.text } as React.CSSProperties}>
        <div className="matpick-searchbar my-3 mpa-auto-6"  style={{ ['--mpa-dyn-13' as string]: `var(--px-1-5) solid ${A.border}`, ['--mpa-dyn-14' as string]: `linear-gradient(145deg, ${A.light}, ${A.main})`, ['--mpa-dyn-15' as string]: `0 var(--px-8) var(--px-20) -10px color-mix(in srgb, ${A.main} 55%, transparent), inset 0 var(--px-1) 0 var(--mpm-white-35)` }}>
          <Search size={18}   className="mpa-auto-7" style={{ ['--mpa-dyn-11' as string]: 'var(--mpm-white)' }} />
          <TextField
            plain
            type="text"
            className="matpick-search mpa-auto-8"
            placeholder={searchPlaceholder}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            name="matpick-search"
            dataLpIgnore
            dataFormType="other"
            
            value={search}
            onChange={setSearch}
           style={{ ['--mpa-dyn-11' as string]: 'var(--mpm-white)' }} />
          {search && (
            <Button bare type="button" onClick={() => setSearch('')} ariaLabel="مسح البحث"  className="mpa-auto-9" style={{ ['--mpa-dyn-11' as string]: 'var(--mpm-white)', ['--mpa-dyn-16' as string]: 'var(--mpm-red-600)', ['--mpa-dyn-17' as string]: '0 var(--px-2) var(--px-6) var(--mpm-black-25)' }}>
              <X size={15} strokeWidth={3} />
            </Button>
          )}
        </div>
        {cats.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs font-extrabold mpa-auto-10"  style={{ ['--mpa-dyn-18' as string]: A.dark }}>القسم:</span>
            <Button
              bare
              type="button"
              onClick={() => setCat('')}
              
             className="mpa-auto-11" style={{ ['--mpa-dyn-19' as string]: `var(--px-2) solid ${A.main}`, ['--mpa-dyn-20' as string]: cat === '' ? A.main : 'var(--mpm-white)', ['--mpa-dyn-21' as string]: cat === '' ? 'var(--mpm-white)' : A.dark, ['--mpa-dyn-22' as string]: cat === '' ? `0 var(--px-6) var(--px-14) -5px color-mix(in srgb, ${A.main} 60%, transparent)` : `0 var(--px-3) var(--px-8) -4px color-mix(in srgb, ${A.main} 35%, transparent)` }}>
              الكل ({materials.length})
            </Button>
            {cats.map((c) => (
              <Button
                bare
                type="button"
                key={c}
                onClick={() => setCat(cat === c ? '' : c)}
                
               className="mpa-auto-12" style={{ ['--mpa-dyn-19' as string]: `var(--px-2) solid ${A.main}`, ['--mpa-dyn-23' as string]: cat === c ? A.main : 'var(--mpm-white)', ['--mpa-dyn-24' as string]: cat === c ? 'var(--mpm-white)' : A.dark, ['--mpa-dyn-25' as string]: cat === c ? `0 var(--px-6) var(--px-14) -5px color-mix(in srgb, ${A.main} 60%, transparent)` : `0 var(--px-3) var(--px-8) -4px color-mix(in srgb, ${A.main} 35%, transparent)` }}>
                {c} ({materials.filter((x) => (x.category || '') === c).length})
              </Button>
            ))}
          </div>
        )}
        <Button
          bare
          type="button"
          disabled={available.length === 0}
          onClick={() => {
            if (allChecked) {
              setMultiSel({});
            } else {
              const next: Record<string, { qty: string; unit: string }> = {};
              available.forEach((m) => { next[m.id] = multiSel[m.id] || { qty: '', unit: m.unit }; });
              setMultiSel(next);
            }
          }}
          className="w-full mb-2 px-3 py-2 dsr-control text-sm font-extrabold transition-all duration-[var(--ds-t-0p3)] flex items-center justify-center gap-2 mpa-auto-13"
          
         style={{ ['--mpa-dyn-26' as string]: allChecked ? `linear-gradient(145deg, ${A.light}, ${A.main})` : A.soft, ['--mpa-dyn-27' as string]: allChecked ? 'var(--mpm-white)' : A.main, ['--mpa-dyn-13' as string]: `var(--px-1-5) solid ${A.border}`, ['--mpa-dyn-28' as string]: available.length === 0 ? 'not-allowed' : 'pointer', ['--mpa-dyn-29' as string]: available.length === 0 ? 0.5 : 1, ['--mpa-dyn-30' as string]: allChecked ? `0 var(--px-6) var(--px-14) -6px color-mix(in srgb, ${A.main} 65%, transparent), inset 0 var(--px-1) 0 var(--mpm-white-40)` : 'none' }}>
          <CheckCircle size={16} /> {allChecked ? 'إلغاء تحديد الكل' : `تحديد الكل (${available.length})`}
        </Button>
        <div className="overflow-y-auto space-y-2.5 p-2 matpick-scroll mpa-auto-14" >
          {filtered.map((m) => {
            const isAdded = addedIds.includes(m.id);
            const sel = multiSel[m.id];
            const isSel = !!sel;
            const qtyNum = parseFloat(sel?.qty || '') || 0;
            /* معاينة التكلفة من الوحدة الحالية — وحدة غير معروفة ⇒ لا رقم، لا صفر */
            const unitRes = resolveUnit(sel?.unit || m.unit || '');
            const previewLine = resolveMaterialLine({
              quantity: qtyNum,
              price: m.price,
              factor: unitRes.known ? unitRes.factor : null,
            });
            const costPreview = previewLine.valid ? round2(previewLine.cost ?? 0) : null;
            return (
              <div key={m.id} onClick={() => toggle(m)} title={m.name}
              className={`group/mrow relative p-3 dsr-control border-2 transition-all duration-[var(--ds-t-0p3)] ${isAdded ? 'cursor-default' : 'cursor-pointer hover:-translate-y-1 hover:shadow-[0_var(--p-px-8)_var(--p-px-16)_-4px_color-mix(in_srgb,var(--mp-main,var(--mpm-violet-600))_45%,transparent)]'}`}
              style={(isAdded
                ? { background: 'linear-gradient(145deg, var(--mpm-c-ecfdf5), var(--mpm-c-d1fae5))', borderColor: 'var(--mpm-emerald-500)', boxShadow: '0 0 0 var(--p-px-3) var(--mpm-emerald-500-20)', ['--sc' as string]: 'var(--mpm-emerald-500)' }
                : isSel
                  ? { background: A.soft, borderColor: A.main, boxShadow: `0 var(--p-px-8) var(--p-px-16) -4px color-mix(in srgb, ${A.main} 45%, transparent)`, ['--sc' as string]: A.main }
                  : { background: 'var(--mpm-white)', borderColor: 'var(--mp-rowborder, var(--mpm-c-e9d5ff))', ['--sc' as string]: A.main }) as React.CSSProperties}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1 justify-start text-right">
                    <p className="font-black break-words mpa-auto-15"  style={{ ['--mpa-dyn-31' as string]: isAdded ? 'var(--mpm-emerald-800)' : 'var(--mp-text, var(--mpm-c-1e1b4b))' }}>{m.name}</p>
                    <span className="grid place-items-center w-7 h-7 shrink-0 dsr-pill text-[color:var(--sys-surface)] shadow-md transition-all duration-[var(--ds-t-0p3)]"
                      style={isAdded
                        ? { background: 'var(--mpm-emerald-500)', boxShadow: '0 var(--p-px-4) var(--p-px-10) -3px var(--mpm-emerald-500-80)' }
                  : isSel
                    ? { background: A.main, boxShadow: `0 var(--p-px-4) var(--p-px-10) -3px color-mix(in srgb, ${A.main} 80%, transparent)`, transform: 'scale(1.1)' }
                    : { background: 'var(--mpm-white)', border: `var(--p-px-2) solid ${A.border}`, boxShadow: 'none' }}>
                      {(isAdded || isSel) && <CheckCircle size={16} strokeWidth={3} />}
                    </span>
                  </div>
                  <span className="font-black whitespace-nowrap text-sm px-3 py-1.5 dsr-chip text-[color:var(--sys-surface)] shrink-0 inline-flex items-center gap-1.5 mpa-auto-16"  style={{ ['--mpa-dyn-32' as string]: isAdded ? 'var(--mpm-emerald-500)' : `linear-gradient(145deg, ${A.light}, ${A.main})`, ['--mpa-dyn-33' as string]: isAdded ? '0 var(--px-3) var(--px-8) -2px var(--mpm-emerald-500-70)' : `0 var(--px-4) var(--px-12) -4px color-mix(in srgb, ${A.main} 65%, transparent), inset 0 var(--px-1) 0 var(--mpm-white-40)` }}>
                    <Stable><MoneyAmount plain value={m.price} accent={isAdded ? MP_COLORS.emerald500 : A.main} /></Stable>
                    <span  className="mpa-auto-17">/</span>
                    <span>{m.unit}</span>
                  </span>
                </div>
                {isAdded && <p className="text-xs font-extrabold text-[color:var(--c-green-700)] mt-1.5 flex items-center justify-center gap-1 text-center">✓ مضافة بالفعل في التركيبة</p>}
                {showQtyEditor && isSel && !isAdded && (
                  <div className="flex items-center gap-2 mt-2.5 pt-2.5 mpa-auto-18"  onClick={(e) => e.stopPropagation()} style={{ ['--mpa-dyn-34' as string]: `var(--px-1-5) dashed ${A.border}` }}>
                    <div  className="mpa-auto-19">
                      <TextField
                        plain
                        type="text" inputMode="decimal" dir="ltr" placeholder="الكمية"
                        value={sel.qty}
                        onChange={(v) => setMultiSel((prev) => ({ ...prev, [m.id]: { ...prev[m.id], qty: v.replace(/[^0-9.]/g, '') } }))}
                        className="w-full text-center font-black dsr-chip outline-none transition-all duration-[var(--ds-t-0p3)] mpa-auto-20"
                        
                       style={{ ['--mpa-dyn-35' as string]: `var(--px-2) solid ${A.border}`, ['--mpa-dyn-36' as string]: A.text, ['--mpa-dyn-11' as string]: 'var(--mpm-white)', ['--mpa-dyn-37' as string]: `0 var(--px-4) var(--px-12) -4px color-mix(in srgb, ${A.main} 35%, transparent)` }} />
                    </div>
                    <div className="shrink-0 mpa-auto-21" >
                      <UnitMenu
                        value={sel.unit}
                        options={unitOptions}
                        accent={A}
                        onChange={(v) => setMultiSel((prev) => ({ ...prev, [m.id]: { ...prev[m.id], unit: v } }))}
                      />
                    </div>
                    <span className="text-xs font-black whitespace-nowrap px-2.5 py-2 dsr-chip mpa-auto-22"  style={{ ['--mpa-dyn-11' as string]: 'var(--mpm-white)', ['--mpa-dyn-14' as string]: `linear-gradient(145deg, ${A.light}, ${A.main})`, ['--mpa-dyn-38' as string]: `0 var(--px-4) var(--px-12) -4px color-mix(in srgb, ${A.main} 65%, transparent), inset 0 var(--px-1) 0 var(--mpm-white-40)` }}>
                      = {costPreview === null
                        ? <span title={`الوحدة «${sel?.unit || m.unit || 'بدون وحدة'}» غير معروفة — التكلفة غير متاحة`}>—</span>
                        : <Stable><MoneyAmount plain value={costPreview} accent={A.main} /></Stable>}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-4 text-center text-sm font-semibold mpa-auto-23"  style={{ ['--mpa-dyn-39' as string]: 'var(--text-muted)' }}>لا توجد مواد خام — أضفها في قسم المواد الخام أولاً</div>
          )}
        </div>
      </div>
    </BlockRenderer>
  );
}

interface CreatorData {
  name: string;
  unit: string;
  price: string;
}

interface MaterialCreatorModalProps {
  title?: string;
  subtitle?: string;
  hint?: string;
  unitOptions: UnitOption[];
  initialUnit?: string;
  saving?: boolean;
  accent?: Partial<PickerAccent>;
  onClose: () => void;
  onSave: (data: CreatorData) => void;
}

/** نافذة إضافة خامة جديدة — نفس هوية نافذة الاختيار */
export function MaterialCreatorModal({
  title = 'إضافة خامة جديدة',
  subtitle = 'أدخل بيانات الخامة الجديدة',
  hint = 'سيتم حفظ الخامة في قسم المواد الخام لتظهر بعد ذلك في القائمة.',
  unitOptions,
  initialUnit = '',
  saving = false,
  accent: accentProp,
  onClose,
  onSave,
}: MaterialCreatorModalProps) {
  const A: PickerAccent = { ...DEFAULT_ACCENT, ...(accentProp || {}) };
  const [name, setName] = useState('');
  const [unit, setUnit] = useState(initialUnit || unitOptions[0]?.value || '');
  const [price, setPrice] = useState('');
  const valid = name.trim().length > 0;

  return (
    <BlockRenderer
      id="overlay"
      variant="dialog"
      isOpen
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={Plus}
      size="md"
      className="form-tinted matpick-modal"
      accent={{ main: A.main, light: A.light, soft: A.soft }}
      footer={
        <>
          <HeaderActionButton
            label={saving ? 'يتم الحفظ...' : 'إضافة'}
            icon={<Save size={20} />}
            color={A.main}
            colorLight={A.soft}
            index={0}
            onClick={() => valid && onSave({ name: name.trim(), unit, price })}
            disabled={!valid || saving}
          />
          <HeaderActionButton
            label="إلغاء"
            icon={<X size={20} />}
            color={MP_COLORS.red600}
            colorLight={MP_COLORS.red200}
            index={1}
            onClick={onClose}
          />
        </>
      }
    >
      <div className="matpick" style={{ ['--mp-main' as string]: A.main, ['--mp-light' as string]: A.light, ['--mp-dark' as string]: A.dark, ['--mp-border' as string]: A.border, ['--mp-soft' as string]: A.soft, ['--mp-rowborder' as string]: A.border, ['--mp-track' as string]: A.border, ['--mp-text' as string]: A.text } as React.CSSProperties}>
        <div className="space-y-3">
          <Field label={<>اسم الخامة</>} required>
            <TextField
              bare
              placeholder="اسم الخامة"
              value={name}
              onChange={setName}
              autoFocus
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={<>الوحدة</>}>
              <UnitMenu
                value={unit}
                options={unitOptions}
                accent={A}
                onChange={setUnit}
              />
            </Field>
            <Field label={<>السعر</>}>
              <TextField
                bare
                placeholder="السعر"
                inputMode="decimal" lang="en" dir="ltr"
                value={price}
                onChange={(v) => setPrice(v.replace(/[^0-9.]/g, ''))}
              />
            </Field>
          </div>
          <p className="text-xs font-bold mpa-auto-24"  style={{ ['--mpa-dyn-40' as string]: A.main }}>{hint}</p>
        </div>
      </div>
    </BlockRenderer>
  );
}

/* ═════════ src/components/formula/MethodStepsCard.tsx (مدمج) ═════════ */
export function cleanMethodLine(line: string): string {
  return line
    .replace(/\r/g, '')
    .replace(/[\u2022\u25CF\u25AA\u2043]\s*/g, '')
    .replace(/^\s*\d+[.)]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* الخطوات الثمانية بلون كل واحدة — الشكل ثابت مش متغيّر */
export const METHOD_STEPS: { label: string; from: string; to: string; Icon: typeof Beaker; hover: string }[] = [
  { label: 'خلط',    from: 'var(--msc-emerald-600)', to: 'var(--msc-emerald-400)', Icon: Beaker,      hover: 'var(--msc-emerald-600-75)' },
  { label: 'حرارة',  from: 'var(--msc-blue-600)',    to: 'var(--msc-blue-400)',    Icon: Thermometer, hover: 'var(--msc-blue-600-75)' },
  { label: 'وقت',    from: 'var(--msc-violet-600)',  to: 'var(--msc-violet-400)',  Icon: Timer,       hover: 'var(--msc-violet-600-75)' },
  { label: 'ضبط',    from: 'var(--msc-amber-600)',   to: 'var(--msc-amber-400)',   Icon: Wrench,      hover: 'var(--msc-amber-600-75)' },
  { label: 'قياس',   from: 'var(--msc-pink-600)',    to: 'var(--msc-pink-400)',    Icon: Ruler,       hover: 'var(--msc-pink-600-75)' },
  { label: 'وزن',    from: 'var(--msc-indigo-600)',  to: 'var(--msc-indigo-400)',  Icon: Scale,       hover: 'var(--msc-indigo-600-75)' },
  { label: 'مراجعة', from: 'var(--msc-orange-400)',  to: 'var(--msc-orange-500)',  Icon: ListChecks,  hover: 'var(--msc-orange-500-75)' },
  { label: 'تحسين',  from: 'var(--msc-teal-500)',    to: 'var(--msc-teal-400)',    Icon: Sparkles,    hover: 'var(--msc-teal-500-75)' },
];

/** صف الشرائح الثمانية — نفس المكوّن في الإضافة والتعديل وصفحة العرض */
export function MethodChips() {
  return (
    <div className="wm-chips">
      {METHOD_STEPS.map((s, i) => (
        <React.Fragment key={s.label}>
          {i> 0 && <span className="wm-sep">›</span>}
          <div className="wm-chip"
 style={{
              ['--d']: `${i * 45}ms`,
              ['--from']: s.from,
              ['--to']: s.to,
              ['--sh']: s.hover,
              ['--c']: s.from,
              ['--r']: i % 2 ? '6deg' : '-6deg',
            } as React.CSSProperties}
>
            <span className="wm-chip-icon"><s.Icon size={28} strokeWidth={2.6} /></span>
            <span className="wm-chip-label">{s.label}</span>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

/** غلاف دفتر صغير — أيقونة الشكل في الهيدر */
function MethodCover() {
  return (
    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 4.5C4 3.12 5.12 2 6.5 2H20V16.5C20 17.88 18.88 19 17.5 19H6.5C5.12 19 4 17.88 4 16.5V4.5Z" fill="url(#mCover)" stroke="var(--msc-white)" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M4 4.5C4 3.12 5.12 2 6.5 2H20V16.5C20 17.88 18.88 19 17.5 19H6.5C5.12 19 4 17.88 4 16.5V4.5Z" fill="url(#mCover2)" stroke="none" transform="translate(0 0.4)" opacity="0.9" />
      <path d="M4 4.5V19H7V4.5M7 4.5C7 3.12 5.88 2 4.5 2H4V4.5Z" fill="var(--msc-slate-200)" stroke="var(--msc-violet-400)" strokeWidth="0.6" />
      <rect x="7.5" y="3.5" width="11" height="14.5" rx="0.5" fill="var(--msc-white)" stroke="var(--msc-violet-400)" strokeWidth="0.4" />
      <line x1="9" y1="6" x2="17" y2="6" stroke="var(--msc-violet-300)" strokeWidth="0.7" strokeLinecap="round" />
      <line x1="9" y1="8" x2="17" y2="8" stroke="var(--msc-violet-300)" strokeWidth="0.7" strokeLinecap="round" />
      <line x1="9" y1="10" x2="15" y2="10" stroke="var(--msc-violet-300)" strokeWidth="0.7" strokeLinecap="round" />
      <path d="M19.2 2.6L20.6 1.2L21.4 2L20 3.4L19.2 2.6Z" fill="var(--msc-red-500)" />
      <path d="M18.6 4L19.6 3L20.4 3.8L19.4 4.8L18.6 4Z" fill="var(--msc-red-500)" />
      <defs>
        <linearGradient id="mCover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--msc-violet-500)" />
          <stop offset="1" stopColor="var(--msc-violet-700)" />
        </linearGradient>
        <linearGradient id="mCover2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--msc-white)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--msc-black)" stopOpacity="0.25" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * كارت «طريقة العمل» — وحده لوحده مش جزء من كارت المكونات.
 * بيستخدم نفس المكوّن في صفحة التركيبة الحقيقية وفي تمبليت القسم.
 */
export function MethodStepsCard({
  value,
  onChange,
  accent = MSC_COLORS.violet600,
  accentLight = MSC_COLORS.violet400,
}: {
  value: string;
  onChange: (v: string) => void;
  accent?: string;
  accentLight?: string;
}) {
  const stepsCount = value.split('\n').filter((l) => l.trim().length> 0).length;

  return (
    <CardShell className="steps-card overflow-hidden msc-auto-1" style={{ ['--msc-dyn-1' as string]: `var(--px-2) solid ${accent}50`, ['--msc-dyn-2' as string]: `0 var(--px-10) var(--px-30) -12px ${accent}55` }}>
      <div className="group/wm relative overflow-hidden flex flex-col items-center gap-2 text-center transition-all duration-[var(--ds-t-0p5)] msc-auto-2"

 style={{ ['--msc-dyn-3' as string]: `linear-gradient(135deg, ${accent}, ${accentLight})` }}>

        <span className="pointer-events-none absolute inset-0 opacity-60 msc-auto-3"   />
        <span className="pointer-events-none absolute top-0 left-0 right-0 h-[var(--p-px-3)] msc-auto-4"   />

        <span className="wm-product-icon grid place-items-center w-20 h-20 dsr-pill text-[color:var(--sys-surface)] shadow-2xl overflow-hidden msc-auto-5" style={{ ['--msc-dyn-4' as string]: `linear-gradient(135deg, var(--msc-violet-800), ${accent}, ${accentLight})` }}>
          <MethodCover />
        </span>

        <h3 className="font-black text-4xl text-[color:var(--sys-surface)] leading-tight msc-auto-6">طريقة العمل</h3>

        <MethodChips />

        {stepsCount> 0 && (
          <span className="bravo-badge py-1.5 text-[color:var(--sys-surface)] hover:scale-105 hover:brightness-110 msc-auto-7" style={{ ['--msc-dyn-5' as string]: `linear-gradient(135deg, var(--msc-violet-800), ${accent})` }}>
            {stepsCount} خطوة
          </span>
        )}
      </div>

      <div className="card-body space-y-4">
        <AutoGrowTextarea
 className="wm-ta input w-full resize-none min-h-72 leading-loose text-[color:var(--c-slate-900)] msc-auto-8"

          rows={12}
          placeholder="اكتب طريقة العمل كاملة في سطور (ضع كل خطوة في سطر مستقل مثل: تحضير الكحول — اترك الكحول العطري ليتعادل حرارته مع حرارة الغرفة)..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
         />
        <div>
          <p className="text-sm font-bold mb-2 flex items-center gap-1 msc-auto-9" style={{ ['--msc-dyn-6' as string]: accent }}>
            <ListOrdered size={16} /> معاينة الخطوات (كل سطر = خطوة)
          </p>
          <div className="px-4 py-5 max-h-[var(--p-rem-28)] overflow-y-auto msc-auto-10" style={{ ['--msc-dyn-7' as string]: `${accent}06` }}>
            <div className="flex flex-col gap-3">
              {value.split('\n').map((line, i) => {
                const t = cleanMethodLine(line);
                if (!t) return null;
                const sep = t.indexOf('—');
                const hasSep = sep> 0;
                const rawTitle = hasSep ? t.slice(0, sep).trim() : '';
                const rawDesc = hasSep ? t.slice(sep + 1).trim() : t;
                const strip = (s: string) => s.replace(/^\s*الخطوة\s*\d+\s*[.:،]?\s*/g, '').trim();
                const stepTitle = strip(rawTitle) || undefined;
                const stepText = strip(rawDesc) || undefined;
                const shownHead = stepTitle || stepText;
                const shownBody = stepText && stepTitle ? stepText : undefined;
                return (
                  <div key={i} className="group relative overflow-hidden dsr-control border-2 bg-[color:var(--sys-surface)] cursor-default transition-all duration-[var(--ds-t-0p3)] msc-step-hover-shadow msc-auto-11" style={{ ['--msc-dyn-9' as string]: `${accent}4d`, ['--msc-dyn-10' as string]: `0 var(--px-6) var(--px-18) -10px ${accent}55` }}>
                    <div className="absolute top-0 right-0 bottom-0 w-1.5 msc-auto-12" style={{ ['--msc-dyn-11' as string]: `linear-gradient(to bottom, var(--msc-violet-500), ${accent}, ${accentLight})` }} />
                    <div className="flex items-start gap-3 p-4">
                      <span
 className="wm-step-badge mt-0.5 shrink-0 grid place-items-center text-[color:var(--sys-surface)] msc-auto-13"

>
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-extrabold tracking-wide transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-700)] msc-auto-9" style={{ ['--msc-dyn-6' as string]: accent }}>الخطوة رقم {i + 1}</p>
                        {shownHead && <p className="mt-1 font-black text-xl leading-snug transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-800)] msc-auto-14">{shownHead}</p>}
                        {shownBody && stepTitle && <p className="mt-1 text-lg font-bold leading-relaxed text-[color:var(--c-slate-700)] transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-900)]">{shownBody}</p>}
                      </div>
                    </div>
                  </div>
                );
              })}
              {!value.trim() && (
                <p
 className="wm-empty-text flex items-center justify-center gap-2 text-base font-bold py-4 px-4 dsr-control border-2 border-dashed msc-auto-15"

 style={{ ['--msc-dyn-12' as string]: `${accent}44`, ['--msc-dyn-6' as string]: accent, ['--msc-dyn-13' as string]: `${accent}08` }}>
                  <ListOrdered size={18} /> سيظهر تقسيم الخطوات هنا أثناء الكتابة
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/formula/PricingOutput.tsx (مدمج) ═════════ */
export const PricingOutput = memo(function PricingOutput({
  label,
  value,
  icon,
  tone = 'plain',
  big,
  tip,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  tone?: 'plain' | 'good' | 'bad' | 'key' | 'deep' | 'deepRed' | 'deepAmber';
  big?: boolean;
  tip?: string;
}) {
  return (
    <div
      className={`bravo-pp-out pps-out pps-out-${tone}${big ? ' is-big' : ''}`}
      title={tip}
    >
      <span className="pps-out-strip" />
      {icon && (
        <span className="pps-auto-6">{icon}</span>
      )}
      <span className={`pps-out-label${big ? ' is-big' : ''}`}>{label}</span>
      <span className={`pps-out-value${big ? ' is-big' : ''}`}>
        {value}
      </span>
    </div>
  );
});

/* ═════════ src/components/formula/ProductPricingSection.math.ts (مدمج) ═════════ */
export interface FormulaPricingMeta {
  name?: string;
  description?: string;
  code?: string;
  category?: string;
  status?: string;
  quality?: string;
  image?: string;
}

export interface PricingMaterial {
  id: string;
  name: string;
  /** وزن الحصة من الطلبية بالجرام */
  grams: number;
  /** النسبة من إجمالي الطلبية % */
  pct: number;
  /** سعر الكيلوجرام */
  pricePerKg: number;
  /** التكلفة داخل الطلبية */
  cost: number;
}

/* ---------------- أدوات ---------------- */

/** منزلة واحدة — للهامش عشان مايعرضش 32.142857% */
export const round1 = (n: number) => Math.round(n * 10) / 10;

/** أقل عدد منازل يكفي لتمثيل الرقم بلا أصفار زائدة (بسقف معيّن) */
export function decimalsFor(n: number, max: number): number {
  const frac = String(Math.abs(n)).split('.')[1];
  return frac ? Math.min(max, frac.length) : 0;
}

/** رقم نظيف: منازل أقل للأرقام الكبيرة وبلا أصفار زائدة */
export function fmtW(n: number): string {
  const v = Math.abs(n);
  if (v === 0) return '0';
  if (v >= 10000) return formatNumber__ProductPricingSectionmath(n, decimalsFor(n, 0));
  if (v >= 1000) return formatNumber__ProductPricingSectionmath(n, decimalsFor(n, 1));
  if (v >= 100) return formatNumber__ProductPricingSectionmath(n, decimalsFor(n, 2));
  return formatNumber__ProductPricingSectionmath(n, decimalsFor(n, 3));
}

export const fmtPct = (n: number) => formatPercent(n, decimalsFor(n, 1));

/**
 * مبلغ للعرض العام — منزلتين بالكتير وبس.
 * formatCurrency بيمشي على الإعداد العام للبرنامج (اللي ممكن يكون 3 منازل)
 * فبيطلع «13,500.000 ج.م» — تقيلة بصرياً لمبالغ أرقام صحيحة.
 */
export function cur(n: number): string {
  return formatMoneyLean(n);
}

/* ═════════ src/components/formula/ProductPricingSection.presentation.tsx (مدمج) ═════════ */
/* ═══════════════════════════════════════════════════════════
 *  🎬 بريزنتيشن خطوات التسعير — قسم مستقل تحت كل الكروت
 *  5 خطوات مرتّبة (خامات ← تشغيل ← إجمالي ← بيع ← نتيجة)،
 *  كل رقم مرة واحدة بس — يظهر على الشاشة ويتكرر في التصدير كما هو.
 * ═══════════════════════════════════════════════════════════ */

const PRES_STEPS = [
  { key: 'mat', icon: 'mat', title: 'الخامات' },
  { key: 'op', icon: 'op', title: 'تكاليف التشغيل' },
  { key: 'total', icon: 'total', title: 'التكلفة الإجمالية' },
  { key: 'sell', icon: 'sell', title: 'سعر البيع والتعادل' },
  { key: 'net', icon: 'trend', title: 'النتيجة الصافية' },
];

const PRES_ART: Record<string, string> = {
  mat: '/icons/raw-materials-lab.png', // 1) الخامات — أدوات المعمل
  op: '/icons/pres-2-factory.png', // 2) تكاليف التشغيل — مصنع
  total: '/icons/pres-3-scale.png', // 3) التكلفة الإجمالية — ميزان
  sell: '/icons/pres-4-tag.png', // 4) سعر البيع والتعادل — وسم
  trend: '/icons/pres-5-trend.png', // 5) النتيجة الصافية — سهم
};

const PresArt = memo(function PresArt({ kind }: { kind: string }) {
  const src = PRES_ART[kind] ?? PRES_ART.mat;
  return (
    <span className="pp-pres-glyph-img">
      <Img src={src} alt="" width={512} height={512} draggable={false} />
    </span>
  );
});


/* «—» لكل رقم معتمد على عدد القطع عندما تكون وحدته غير صالحة —
   يُطبَّق على بيانات الخطوات والتصدير معًا حتى لا يُطبع رقم مخمَّن. */
const DASH = '—';
const pp = (invalid: boolean, v: number) => (invalid ? DASH : cur(v));
const ppPct = (invalid: boolean, v: number) => (invalid ? DASH : fmtPct(v));

const dlBlob = (blob: Blob, name: string) => {
  downloadBlob([blob], name, blob.type, { revokeDelayMs: 1500 });
};

const Presentation = memo(function Presentation({
  T,
  image,
  opRows,
  categoryOrder,
  materials,
  unitLabel,
  formulaMeta,
  exportToken = 0,
  pcsInvalid = false,
  materialsInvalid = false,
  onClose,
}: {
  T: PricingTotals;
  image?: string;
  opRows: { name: string; category: string; categoryLabel: string; amount: number; kindLabel: string }[];
  categoryOrder: { value: string; label: string }[];
  materials: PricingMaterial[];
  unitLabel: string;
  formulaMeta?: FormulaPricingMeta;
  exportToken?: number;
  /** عدد القطع غير متاح (وحدة مجهولة) ⇒ كل رقم معتمد عليه «—» في العرض وفي التصدير */
  pcsInvalid?: boolean;
  /** خامة غير صالحة ⇒ كل رقم مالي يعتمد عليها «—» */
  materialsInvalid?: boolean;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  /** قطع غير صالح أو خامة غير صالحة ⇒ لا رقم مالي جزئي يبدو كاملًا */
  const invalid = pcsInvalid || materialsInvalid;


  const opByCat = useMemo(() => {
    const out: { label: string; amount: number; count: number; kind: string }[] = [];
    for (const cat of categoryOrder) {
      const items = opRows.filter((d) => d.category === cat.value);
      if (items.length === 0) continue;
      out.push({
        label: cat.label,
        amount: items.reduce((s, d) => s + d.amount, 0),
        count: items.length,
        kind: items[0].kindLabel || 'متغير',
      });
    }
    return out;
  }, [opRows, categoryOrder]);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % PRES_STEPS.length), 4500);
    return () => clearTimeout(t);
  }, [playing, step]);

  /* المصدر الوحيد: مخرجات المحرك — لا حارس مكرر هنا */
  const weight = T.unitWeightValid ? T.weightInUnit : 0;
  const weightText = T.unitWeightValid ? `${fmtW(weight)} ${unitLabel}` : '—';

  // مختبر التكلفة: متغير محلي عشان نجرّب الأرقام من غير ما نغيّر البيانات
  const [opBoost, setOpBoost] = useState(0);
  const opV = roundMoney(T.opTotal * (1 + opBoost / 100));
  const totalV = roundMoney(T.matTotal + opV);
  const pieceV = roundMoney(totalV / (T.pcs > 0 ? T.pcs : 1));
  const netV = roundMoney(T.sales - totalV);
  const netPctV = T.sales > 0 ? roundMoney((netV / T.sales) * 100) : 0;
  const roeV = totalV > 0 ? roundMoney((netV / totalV) * 100) : 0;
  const hasSell = T.hasSell;
  const down = hasSell && netV < 0;
  const pending = !hasSell;

  // تنبيه: أي بند تشغيل عدّى 25% من التكلفة
  const hotCats = opByCat.filter((x) => totalV > 0 && (x.amount * (1 + opBoost / 100)) / totalV > 0.25);

  /* النسب من إجمالي التكلفة — بتتكرر في الخطوات وفي التصدير، بتتحسب مرة واحدة */
  const matShare = totalV > 0 ? (T.matTotal / totalV) * 100 : 0;
  const opShare = totalV > 0 ? (opV / totalV) * 100 : 0;
  const pieceWeight = T.pcs > 0 ? weight / T.pcs : 0;
  const beDiff = hasSell ? roundMoney(T.sell - pieceV) : 0;

  /* ---------- صفوف التصدير — 5 صفوف مرآة للخطوات الخمسة، كل رقم مرة واحدة ---------- */
  const xrows = useMemo(() => {
    const r: { label: string; detail: string; piece: string; order: string; pct: string }[] = [];
    r.push({
      label: 'الخامات',
      detail: `${fmtW(materials.length)} مادة · ${weightText}`,
      piece: pp(invalid, T.pcs > 0 ? T.matTotal / T.pcs : 0),
      order: cur(T.matTotal),
      pct: fmtPct(matShare),
    });
    r.push({
      label: 'تكاليف التشغيل',
      detail: `${fmtW(opRows.length)} بنود · ${fmtW(opByCat.length)} فئات`,
      piece: pp(invalid, T.pcs > 0 ? opV / T.pcs : 0),
      order: cur(opV),
      pct: fmtPct(opShare),
    });
    r.push({ label: 'التكلفة الإجمالية', detail: 'الخامات + التشغيل', piece: pp(invalid, pieceV), order: pp(invalid, totalV), pct: '100%' });
    r.push({ label: 'سعر البيع', detail: hasSell ? 'السعر الحالي للقطعة' : 'لم يُحدد بعد', piece: hasSell ? cur(T.sell) : '—', order: hasSell ? pp(invalid, T.sales) : '—', pct: '—' });
    r.push({
      label: pending ? 'النتيجة' : down ? 'صافي الخسارة' : 'صافي الربح',
      detail: pending
        ? 'حدّد سعر البيع الأول'
        : pcsInvalid
          ? 'أرقام القطع غير متاحة — إدخال يدوي مطلوب'
          : `${fmtPct(Math.abs(netPctV))} من المبيعات · ${fmtPct(Math.abs(roeV))} من التكلفة`,
      piece: pending ? '—' : pp(invalid, T.pcs > 0 ? netV / T.pcs : 0),
      order: pending ? '—' : pp(invalid, Math.abs(netV)),
      pct: pending ? '—' : ppPct(invalid, Math.abs(netPctV)),
    });
    return r;
  }, [materials.length, weightText, T.pcs, T.matTotal, T.sales, T.sell, opV, pieceV, totalV, netV, netPctV, roeV, down, pending, hasSell, opRows.length, opByCat.length, matShare, opShare, invalid, pcsInvalid]);


  /* الخطوات الخمس — نفس الترتيب على الشاشة وفي PNG/PDF/Excel.
     كل رقم بيظهر في مكان واحد بس، والخطوة التالية بتبني على اللي قبلها. */
  const pages = [
    {
      big: cur(T.matTotal),
      label: 'تكلفة الخامات في الطلبية كلها',
      icon: 'mat',
      cards: [
        { l: 'عدد المواد', v: fmtW(materials.length) + ' مادة' },
        { l: 'وزن الطلبية', v: weightText },
        { l: 'للقطعة', v: pp(invalid, T.pcs > 0 ? T.matTotal / T.pcs : 0) },
        { l: 'من التكلفة', v: fmtPct(matShare) },
      ],
      notes: ['تكلفة الخامة = وزنها بالكيلوجرام × سعر الكيلو.'],
    },
    {
      big: cur(opV),
      label: 'إجمالي تكاليف التشغيل',
      icon: 'op',
      cards: [
        { l: 'عدد البنود', v: fmtW(opRows.length) + ' بند' },
        { l: 'عدد الفئات', v: fmtW(opByCat.length) + ' فئة' },
        { l: 'للقطعة', v: pp(invalid, T.pcs > 0 ? opV / T.pcs : 0) },
        { l: 'من التكلفة', v: fmtPct(opShare) },
      ],
      notes: opByCat.length ? opByCat.map((x) => `${x.label}: ${cur(x.amount)}`) : ['مفيش بنود تشغيل عليها مبالغ دلوقتي.'],
    },
    {
      big: cur(totalV),
      label: 'إجمالي التكلفة — الخامات + التشغيل',
      icon: 'total',
      cards: [
        { l: 'الخامات', v: cur(T.matTotal) },
        { l: 'التشغيل', v: cur(opV) },
        { l: 'تكلفة القطعة', v: pp(invalid, pieceV) },
        { l: 'وزن القطعة', v: invalid ? DASH : fmtW(pieceWeight) + ' ' + unitLabel },
      ],
      notes: ['إجمالي التكلفة = الخامات + التشغيل — الرقم ده هو أساس التعادل والربح.'],
    },
    {
      big: hasSell ? cur(T.sell) : '—',
      label: hasSell ? 'سعر البيع الحالي للقطعة' : 'سعر البيع لسه ما اتحددش',
      icon: 'sell',
      cards: [
        { l: 'سعر التعادل', v: pp(invalid, pieceV) },
        { l: 'السعر المقترح', v: pp(invalid, T.suggested) },
        { l: 'الفرق عن التعادل', v: hasSell && !invalid ? cur(beDiff) : '—' },
        { l: 'قيمة المبيعات', v: pp(invalid, T.sales) },
      ],
      notes: ['سعر التعادل = إجمالي التكلفة ÷ عدد القطع — السعر تحته = خسارة.', 'السعر المقترح بهامش 25% على سعر البيع.'],
    },
    {
      big: pending || invalid ? '—' : cur(Math.abs(netV)),
      label: pcsInvalid ? 'أرقام القطع غير متاحة' : pending ? 'بانتظار سعر البيع' : down ? 'صافي الخسارة على الطلبية' : 'صافي الربح على الطلبية',
      icon: 'trend',
      cards: [
        { l: down ? 'خسارة القطعة' : 'ربح القطعة', v: pending ? '—' : pp(invalid, Math.abs(T.pcs > 0 ? netV / T.pcs : 0)) },
        { l: down ? 'نسبة الخسارة من المبيعات' : 'نسبة الربح من المبيعات', v: pending ? '—' : ppPct(invalid, Math.abs(netPctV)) },
        { l: 'العائد على التكلفة', v: pending ? '—' : ppPct(invalid, Math.abs(roeV)) },
        { l: 'الحالة', v: pending ? 'بانتظار السعر' : invalid ? 'غير متاح' : down ? 'خسارة' : 'ربح' },
      ],
      notes: [
        'صافي الربح = قيمة المبيعات − إجمالي التكلفة.',
        pending
          ? 'اكتب سعر البيع عشان تتحسب النتيجة — التكلفة لوحدها مش خسارة.'
          : down
            ? 'للخروج من الخسارة: زوّد السعر أو قلّل التكلفة.'
            : 'هامش مريح — تقدر تثبّت السعر وتركز على رفع المبيعات.',
      ],
    },
  ];

  /* ---------- التصدير: صورة PNG + PDF + Excel للبريزنتيشن كله ---------- */
  const qualityInfo = qualityMeta(formulaMeta?.quality);
  const deckData: DeckData = {
      down,
      headline: pending
        ? `${pcsInvalid ? DASH : fmtW(T.pcs) + ' قطعة'} · تكلفة ${pp(invalid, totalV)} · بانتظار سعر البيع`
        : `${pcsInvalid ? DASH : fmtW(T.pcs) + ' قطعة'} · تكلفة ${pp(invalid, totalV)} · ${down ? 'خسارة' : 'ربح'} ${pp(invalid, Math.abs(netV))}`,
      productImage: image,
      quality: qualityInfo ? { label: qualityInfo.label, color: qualityInfo.c } : undefined,
      stamp: `تقرير تسعير المنتجات — ${formatDateTime(new Date())}`,
      summary: [
        { l: 'عدد القطع', v: pcsInvalid ? DASH : fmtW(T.pcs) + ' قطعة' },
        { l: 'وزن الطلبية', v: weightText },
        { l: 'التكلفة الإجمالية', v: cur(totalV) },
        { l: 'تكلفة القطعة', v: pp(invalid, pieceV) },
        { l: 'سعر البيع', v: hasSell ? cur(T.sell) : '—' },
        { l: 'قيمة المبيعات', v: pp(invalid, T.sales) },
        { l: pending ? 'النتيجة' : down ? 'صافي الخسارة' : 'صافي الربح', v: pending ? '—' : pp(invalid, Math.abs(netV)) },
        { l: down ? 'نسبة الخسارة من المبيعات' : 'نسبة الربح من المبيعات', v: pending ? '—' : ppPct(invalid, Math.abs(netPctV)) },
      ],
      pages: pages.map((p, i) => ({
        ...p,
        title: PRES_STEPS[i]?.title ?? p.label,
        key: PRES_STEPS[i]?.key ?? String(i),
        icon: PRES_STEPS[i]?.icon ?? p.icon,
      })),
      table: xrows,
      materials: materials.map((m) => ({
        name: m.name,
        grams: T.unitWeightValid ? `${fmtW(m.grams / T.unitFactor)} ${unitLabel}` : '—',
        pct: fmtPct(m.pct),
        price: `${cur(m.pricePerKg)} / كجم`,
        cost: cur(m.cost),
      })),
      opRows: opRows.map((o) => ({
        name: o.name,
        categoryLabel: o.categoryLabel,
        kindLabel: o.kindLabel,
        amount: cur(o.amount),
        share: fmtPct(totalV > 0 ? (o.amount / totalV) * 100 : 0),
      })),
      warnings: invalid
        ? ['عدد القطع غير متاح (وحدة مجهولة) — إدخال يدوي مطلوب قبل الاعتماد على أي رقم للقطعة.']
        : hotCats.length
          ? hotCats.map((h) => `فئة «${h.label}» بتمثل ${fmtPct((h.amount / totalV) * 100)} من التكلفة — عالية جدًا.`)
          : down
            ? ['الطلبية خاسرة — زوّد سعر البيع أو قلّل التكلفة عشان تتخلص من الخسارة.']
            : [],
  };

  const toast = useToast();
  const [busy, setBusy] = useState<'png' | 'pdf' | 'xls' | null>(null);

  const guard = async (kind: 'png' | 'pdf' | 'xls', fn: () => Promise<void> | void) => {
    if (busy) return;
    setBusy(kind);
    try {
      await fn();
    } catch {
      toast.error('تعذر التصدير', 'حصلت مشكلة أثناء التصدير. جرّب تاني.');
    } finally {
      setBusy(null);
    }
  };

  const savePng = () =>
    guard('png', async () => {
      const icons = await loadIcons();
      const blob = await exportDeckPng(deckData, icons, 2);
      dlBlob(blob, 'بريزنتيشن-التسعير.png');
    });

  const savePdf = () =>
    guard('pdf', async () => {
      const icons = await loadIcons();
      exportDeckPdf(deckData, icons);
    });

  useEffect(() => {
    if (!exportToken) return;
    const t = setTimeout(() => { void savePdf(); }, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exportToken]);

  const saveExcel = () =>
    guard('xls', async () => {
      const icons = await loadIcons();
      const blob = await exportDeckExcel(deckData, icons);
      dlBlob(blob, 'بريزنتيشن-التسعير.xlsx');
    });

  const a = PRES_STEPS[step];
  const p = pages[step];

  /* بيانات الخطوات تفضل نصوص زي ما هي للتصدير (PDF/PNG/Excel)؛
   * تحويل المبالغ لشارة العملة الموحّدة بيحصل هنا عند الرسم على الشاشة بس. */
  const bigIsMoney = step === 0 || step === 1 || step === 2 || (step === 3 && hasSell) || (step === 4 && !pending);
  const cardIsMoney = (i: number, v: string) =>
    v !== '—' && (
      (step === 0 && i === 2) ||
      (step === 1 && i === 2) ||
      (step === 2 && i <= 2) ||
      (step === 3 && i <= 3) ||
      (step === 4 && i === 0)
    );

  const grad = pending
    ? `linear-gradient(145deg,${PPSP_COLORS.amber400},${PPSP_COLORS.amber600})`
    : down
      ? `linear-gradient(145deg,${PPSP_COLORS.red400},${PPSP_COLORS.red700})`
      : `linear-gradient(145deg,${PPSP_COLORS.green400},${PPSP_COLORS.green700})`;

  return (
    <section className={`pp-pres ${pending ? 'pp-pres-pending' : down ? 'pp-pres-loss' : 'pp-pres-profit'}`}>

      {/* الشريط الموحّد: الخطوات + التقدّم + النسبة */}
      <div className="pp-pres-bar">
        <div className="pp-pres-bar-top">
          <span className="pp-pres-bar-title">
            <Sparkles size={17} />
            بريزنتيشن خطوات التسعير
          </span>
          <span className="pp-pres-bar-sub">5 خطوات مرتّبة: خامات ← تشغيل ← إجمالي ← بيع ← نتيجة</span>
          <span className="pp-pres-bar-pct" dir="ltr">{Math.round(((step + 1) / PRES_STEPS.length) * 100)}%</span>
          <span className="pp-pres-bar-btns">
            <Button variant="bar" bare type="button"  onClick={savePng} disabled={!!busy} title="حفظ صورة PNG">
              <ImageDown size={14} />
              {busy === 'png' ? 'جاري التصدير…' : 'صورة'}
            </Button>
            <Button variant="bar" bare type="button"  onClick={savePdf} disabled={!!busy} title="طباعة أو حفظ PDF">
              <FileText size={14} />
              {busy === 'pdf' ? 'جاري التصدير…' : 'PDF'}
            </Button>
            <Button variant="bar" bare type="button"  onClick={saveExcel} disabled={!!busy} title="تنزيل Excel">
              <Sheet size={14} />
              {busy === 'xls' ? 'جاري التصدير…' : 'Excel'}
            </Button>
            <Button variant="bar" bare type="button"  onClick={() => setPlaying((v) => !v)}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? 'إيقاف' : 'تشغيل'}
            </Button>
            <Button variant="bar" bare type="button"  onClick={onClose}>
              <X size={14} />
              إخفاء
            </Button>
          </span>
        </div>

        <div className="pp-pres-bar-track">
          <span className="pp-pres-bar-fill ppsp-auto-1"   style={{ ['--ppsp-dyn-1' as string]: `${((step + 1) / PRES_STEPS.length) * 100}%`, ['--ppsp-dyn-2' as string]: grad }} />
          <span className="pp-pres-bar-head ppsp-auto-2"   style={{ ['--ppsp-dyn-1' as string]: `${((step + 1) / PRES_STEPS.length) * 100}%` }} />
          {[20, 40, 60, 80].map((t) => (
            <i key={t} className="pp-pres-bar-tick ppsp-auto-3"   style={{ ['--ppsp-dyn-3' as string]: `${t}%` }} />
          ))}
        </div>

        <div className="pp-pres-bar-steps">
          {PRES_STEPS.map((x, i) => (
            <Button
              bare
              type="button"
              key={x.key}
              onClick={() => setStep(i)}
              className={`pp-pres-bar-step${i <= step ? ' is-on' : ''}`}
              title={`خطوة ${i + 1} — ${x.title} (${Math.round(((i + 1) / PRES_STEPS.length) * 100)}%)`}
            >
              <i>{i < step ? <CheckCircle2 size={11} /> : i + 1}</i>
              {x.title}
            </Button>
          ))}
        </div>
      </div>

      <div className="pp-pres-hero ppsp-auto-4" key={step}  style={{ ['--ppsp-dyn-2' as string]: grad }}>
        {image && (
          <div className="pp-pres-prod" title="صورة المنتج">
            <Img src={image} alt="صورة المنتج" />
          </div>
        )}
        <div className="pp-pres-art">
          <span className={`pp-pres-art-in ${down ? 'is-loss' : 'is-profit'}`}>
            <PresArt kind={p.icon} />
          </span>
        </div>

        <div className="pp-pres-hero-tx">
          <span className="pp-pres-hero-step">خطوة {step + 1} من {PRES_STEPS.length} — وصلنا {Math.round(((step + 1) / PRES_STEPS.length) * 100)}%</span>
          <h3 className="pp-pres-hero-title">{a.title}</h3>
          <span className="pp-pres-hero-lb">{p.label}</span>
          {formulaMeta?.name ? (
            <span className="pp-pres-hero-prod">
              {formulaMeta.name}
              {formulaMeta.quality ? <QualityBadge id={formulaMeta.quality} /> : null}
            </span>
          ) : null}
        </div>

        <div className="pp-pres-hero-num" dir="ltr">
          {bigIsMoney ? <MoneyAmount plain value={p.big} /> : p.big}
        </div>

      </div>

      <div className="pp-pres-cards">
        {p.cards.map((c2, i) => (
          <div className="pp-pres-card ppsp-auto-5" key={c2.l}  style={{ ['--ppsp-dyn-4' as string]: `${i * 50}ms` }}>
            <span className="pp-pres-card-l">{c2.l}</span>
            <span className="pp-pres-card-v" dir="ltr">
              {cardIsMoney(i, c2.v) ? <MoneyAmount plain value={c2.v} /> : c2.v}
            </span>
          </div>
        ))}
      </div>

      <ul className="pp-pres-notes">
        {p.notes.map((n, i) => (
          <li key={i}  className="ppsp-auto-5" style={{ ['--ppsp-dyn-4' as string]: `${i * 50}ms` }}>
            <Lightbulb size={14} />
            {step === 1 && i < opByCat.length
              ? <>{opByCat[i].label}: <MoneyAmount plain value={opByCat[i].amount} /></>
              : n}
          </li>
        ))}
      </ul>

      <div className="pp-pres-nav">
        <Button bare type="button" className="pp-pres-navb" onClick={() => setStep((s) => (s + PRES_STEPS.length - 1) % PRES_STEPS.length)}>
          <ChevronRight size={16} />
          السابق
        </Button>
        <Button bare type="button" className="pp-pres-navb is-main" onClick={() => setStep((s) => (s + 1) % PRES_STEPS.length)}>
          التالي
          <ChevronLeft size={16} />
        </Button>
      </div>

      {/* لوحة: رفع/تخفيض التكلفة + تنبيه */}
      <div className="pp-pres-lab">
        <div className="pp-pres-lab-row">
          <span className="pp-pres-lab-t">تكلفة التشغيل</span>
          <span className="pp-pres-sq">
            <Button bare type="button" onClick={() => setOpBoost((v) => Math.max(-80, v - 5))} title="تخفيض 5%">
              <ArrowDown size={18} />
            </Button>
            <b dir="ltr">{opBoost > 0 ? '+' + opBoost + '%' : opBoost + '%'}</b>
            <Button bare type="button" onClick={() => setOpBoost((v) => Math.min(200, v + 5))} title="رفع 5%">
              <ArrowUp size={18} />
            </Button>
          </span>
          <span className="pp-pres-lab-v" dir="ltr"><MoneyAmount plain value={opV} /></span>
          {opBoost !== 0 && (
            <Button bare type="button" className="pp-pres-lab-reset" onClick={() => setOpBoost(0)}>
              رجوع للأصل
            </Button>
          )}
        </div>

        {hotCats.length > 0 && (
          <div className="pp-pres-warn">
            <AlertTriangle size={15} />
            انتبه: {hotCats.map((x) => x.label).join('، ')} — عدّى 25% من إجمالي التكلفة
          </div>
        )}
      </div>

    </section>
  );
});

/* ═════════ src/components/formula/ProductPricingSection.tsx (مدمج) ═════════ */
/**
 * ============================================================
 *  🧮 تسعير المنتج — تكلفة القطعة وتكلفة الطلبية واقتراحات البيع
 *  الشريط النتيجة (صافي الربح/الخسارة) ← المخرجات الناتجة عن التشغيل،
 *  ملخص الطلبية + شريط توزيع التكلفة، وتحته زر البريزنتيشن (5 خطوات مرتّبة).
 *  كل الأرقام مربوطة مباشرة بالخامات وتكاليف التشغيل،
 *  والوزن بالجرام.
 * ============================================================
 */



















/**
 * كارت موحّد الشكل مع باقي البرنامج (نفس FormCard بتاع «معلومات التركيبة»).
 * المكوّن ده بيحوّل التشكيلة القديمة (tone) للون accent في FormCard.
 */
const PricingSectionAccent=React.createContext<string|undefined>(undefined);
const Card = memo(function Card({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  tone = 'gold',
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  /** عنصر اختياري يترصّ في الناحية المقابلة لشارة العنوان */
  action?: React.ReactNode;
  children: React.ReactNode;
  tone?: 'gold' | 'violet' | 'green' | 'red';
}) {
  const sectionAccent=React.useContext(PricingSectionAccent);
  const accent =
    tone === 'gold' ? PPS_COLORS.amber600 : tone === 'green' ? PPS_COLORS.green700 : tone === 'red' ? PPS_COLORS.red600 : PPS_COLORS.violet600;

  return (
    <FormCard
      title={title}
      subtitle={subtitle}
      icon={Icon}
      accent={sectionAccent && (tone==='gold'||tone==='violet') ? sectionAccent : accent}
      actions={action}
    >
      <div className="pps-auto-1" >{children}</div>
    </FormCard>
  );
});

const Field__ProductPricingSection = memo(function Field__ProductPricingSection({
  label,
  icon,
  hint,
  tip,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  hint?: string;
  tip?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="pps-auto-2" >
      <label title={tip} className="pps-auto-3" >
        <span className="pps-auto-4" >{icon}</span>
        {label}
        {tip && (
          <span title={tip} className="pps-auto-5" >
            <Info size={12} />
          </span>
        )}
        {hint && <span className="pp-hint">{hint}</span>}
      </label>
      {children}
    </div>
  );
});

/** مربع نتيجة — نفس شكل خانات البرنامج (كهرماني) مع شريط لوني يبيّن النوع */
/** خانة على نفس نمط خانات «اسم التركيبة» — مربع كهرماني ونص أبيض */
const LabField = memo(function LabField({
  label,
  icon,
  hint,
  tip,
  sideCtrl,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  hint?: string;
  tip?: string;
  /** فيه صندوق صغير جنب الخانة — بيتزح العنوان فوق الخانة الكبيرة بس */
  sideCtrl?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="pps-auto-7" >
      <FieldLabel
        plain
        className="pp-label pp-field-label block mb-1 pps-auto-8"
        title={tip}
        label={
          <>
            <span className="pps-auto-9" >
              {icon}
              {label}
              {hint && <span className="pp-hint">{hint}</span>}
            </span>
            {sideCtrl && <span aria-hidden className="pps-auto-10"  />}
          </>
        }
      />
      {children}
    </div>
  );
});

/** مربع بعرض كامل بنفس ارتفاع خانات البرنامج (var(--p-rem-5-6)) */
const LabBox = memo(function LabBox({ children, style, className }: { children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  return (
    <div className={`lab-box pps-lab-box${className ? ` ${className}` : ''}`} style={style}>
      {children}
    </div>
  );
});

/* بلوك هوية التركيبة (الاسم/القسم/الوصف/الجودة/الحالة) اتشال من هذا الفورم
 * بالطلب — مفيش عرض للاسم أو القسم أو الوصف أو الجودة أو الحالة هنا. */

/* ══════════════════════════════════════════════════════════════════════
 *  شريط النتيجة — أول حاجة على الصفحة ويلزق مع الـ scroll
 *
 *  الرقم الكبير (صافي الربح/الخسارة على الطلبية) مكانه هنا بس —
 *  ده المصدر الوحيد ليه في الصفحة. كل رقم تاني في مكان واحد.
 * ══════════════════════════════════════════════════════════════════════ */
/* ============================================================
 *  مربع رقم واحد — معرّف بره ResBar عشان مايت remountش مع كل رندر
 * ============================================================ */
type TileData = { label: string; sub: string; value: React.ReactNode; icon: React.ReactNode; tip: string };

const Tile = memo(function Tile({ t }: { t: TileData }) {
  return (
    <div className="pp-res-tile" title={t.tip}>
      <div className="pp-res-tile-head">
        <span className="pp-res-tile-ic">{t.icon}</span>
        <span className="pp-res-tile-lb">{t.label}</span>
      </div>
      <div className="pp-res-tile-foot">
        <b className="pp-res-tile-v" dir="ltr">{t.value}</b>
        <span className="pp-res-tile-sub">{t.sub}</span>
      </div>
    </div>
  );
});

/** سبب عدم توفّر عدد القطع — الرسالة تختلف، والتقنيع واحد */
export type PcsIssue = 'units' | 'auto' | 'value' | null;

/** قيمة بديلة للحقول المعتمدة على عدد القطع عندما تكون وحدة الوزن/الطلبية غير صالحة */
const PCS_DASH = <span title="عدد القطع غير متاح — وحدة الطلبية أو وزن المنتج غير معروفة. أدخل عدد القطع يدويًا.">—</span>;

const ResBar = memo(function ResBar({
  T,
  unitLabel,
  pcsInvalid,
  materialsInvalid,
}: {
  T: PricingTotals;
  unitLabel: string;
  pcsInvalid: boolean;
  materialsInvalid: boolean;
}) {
  const pv = (node: React.ReactNode) => (pcsInvalid ? PCS_DASH : node);
  /* مادة خامة غير صالحة ⇒ كل رقم يعتمد على تكلفة الخامات «—» */
  const mv = (node: React.ReactNode) => (pcsInvalid || materialsInvalid ? PCS_DASH : node);
  /* الأرقام مقسومة مجموعتين واضحتين: التكلفة / البيع والربح.
   *  كل مجموعة 2×2 بدل 4 أعمدة مضغوطة — الأرقام بتتنفس والشرح بيبان. */
  const costTiles = [
    { label: 'تكلفة القطعة', sub: 'للقطعة', value: mv(<MoneyAmount plain value={T.costPiece} />), icon: <Scale size={16} />, tip: 'إجمالي التكلفة ÷ عدد القطع' },
    { label: 'تكلفة الخامات', sub: 'للطلبية', value: mv(<MoneyAmount plain value={T.matTotal} />), icon: <Layers size={16} />, tip: 'مجموع تكلفة كل الخامات في الطلبية' },
    { label: 'تكاليف التشغيل', sub: 'للطلبية', value: mv(<MoneyAmount plain value={T.opTotal} />), icon: <Factory size={16} />, tip: 'مجموع كل فئات تكاليف التشغيل' },
    { label: 'إجمالي التكلفة', sub: 'للطلبية', value: mv(<MoneyAmount plain value={T.grand} />), icon: <Wallet size={16} />, tip: 'تكلفة الخامات + كل تكاليف التشغيل' },
  ];
  const sellTiles = [
    { label: 'سعر البيع', sub: 'للقطعة', value: <MoneyAmount plain value={T.sell} />, icon: <Coins size={16} />, tip: 'السعر اللي بتبيع بيه القطعة الواحدة' },
    { label: T.isDown ? 'خسارة القطعة' : 'ربح القطعة', sub: 'للقطعة', value: mv(<MoneyAmount plain value={T.isDown ? Math.abs(T.profitPiece) : T.profitPiece} />), icon: <Sparkles size={16} />, tip: 'سعر البيع − تكلفة القطعة' },
    { label: 'قيمة المبيعات', sub: 'للطلبية', value: pv(<MoneyAmount plain value={T.sales} />), icon: <TrendingUp size={16} />, tip: 'سعر البيع × عدد القطع' },
    { label: T.isDown ? 'خسارة الطلبية' : 'ربح الطلبية كلها', sub: 'للطلبية', value: mv(<MoneyAmount plain value={T.isDown ? Math.abs(T.net) : T.net} />), icon: <Wallet size={16} />, tip: 'قيمة المبيعات − إجمالي التكلفة' },
  ];

  /** الكارد الكبير: الرقم الصافي + النسبة + وصف قصير، والوزن والقطع في شارات. */
  const heroLabel = T.isDown ? 'صافي الخسارة على الطلبية' : 'صافي الربح على الطلبية';
  const pctLabel = T.isDown ? 'نسبة الخسارة' : 'نسبة الربح';
  const heroPct = fmtPct(T.isDown ? Math.abs(T.netPct) : T.netPct);
  const heroNote = T.isDown
    ? 'السعر الحالي أقل من التعادل — راجع التكلفة أو ارفع سعر البيع'
    : 'بعد خصم الخامات وتكاليف التشغيل من قيمة المبيعات';

  return (
    <div className={`pp-res-bar ${T.isDown ? 'is-loss' : 'is-profit'}`} role="status" aria-label="نتيجة التسعير">
      <div className="pp-res-hero">
        <span className="pp-res-hero-ic">{T.isDown ? <TrendingDown size={30} /> : <TrendingUp size={30} />}</span>

        <div className="pp-res-hero-main">
          <span className="pp-res-hero-lb">{heroLabel}</span>
          <span className="pp-res-hero-num" dir="ltr">
            {mv(<MoneyAmount plain value={T.isDown ? Math.abs(T.net) : T.net} />)}
          </span>
          <span className="pp-res-hero-note">{heroNote}</span>
        </div>

        <div className="pp-res-hero-pct">
          <span className="pp-res-hero-pct-lb">{pctLabel}</span>
          <b className="pp-res-hero-pct-v" dir="ltr">{pcsInvalid || materialsInvalid ? '—' : heroPct}</b>
          <span className="pp-res-hero-pct-sub">من قيمة المبيعات</span>
        </div>

        <div className="pp-res-meta">
          <span className="pp-res-chip"><Boxes size={14} />{pcsInvalid ? '—' : `${fmtW(T.pcs)} قطعة`}</span>
          {T.unitWeightValid ? (
            (materialsInvalid || T.weightInUnit > 0) && (
              <span className="pp-res-chip"><Scale size={14} />{materialsInvalid ? '—' : `${fmtW(T.weightInUnit)} ${unitLabel}`}</span>
            )
          ) : (
            <span className="pp-res-chip" title="وحدة الوزن غير معروفة أو غير صالحة — لم يُحسب الوزن">
              <Scale size={14} />— وحدة الوزن غير محددة
            </span>
          )}
        </div>
      </div>

      <div className="pp-res-groups">
        <section className="pp-res-grp is-cost" aria-label="التكلفة">
          <div className="pp-res-grp-head">
            <span className="pp-res-grp-ic"><Wallet size={17} /></span>
            <span className="pp-res-grp-tx">
              <b className="pp-res-grp-h">التكلفة</b>
              <span className="pp-res-grp-sub">إجمالي المصروف على الطلبية</span>
            </span>
          </div>
          <div className="pp-res-grp-tiles is-cost">{costTiles.map((t) => <Tile key={t.label} t={t} />)}</div>
        </section>

        <section className="pp-res-grp is-sell" aria-label="البيع والربح">
          <div className="pp-res-grp-head">
            <span className="pp-res-grp-ic"><Coins size={17} /></span>
            <span className="pp-res-grp-tx">
              <b className="pp-res-grp-h">البيع والربح</b>
              <span className="pp-res-grp-sub">الإيراد والعائد الصافي</span>
            </span>
          </div>
          <div className="pp-res-grp-tiles is-sell">{sellTiles.map((t) => <Tile key={t.label} t={t} />)}</div>
        </section>
      </div>
    </div>
  );
});
/** ترتيب الفئات: الافتراضية ترتيب منطقي + أي فئات مخصصة زعل */
const RUN_CATEGORIES: { value: string; label: string; c: string; light: string; deep: string; icon: React.ReactNode }[] = [
  { value: 'packaging', label: 'التعبئة', c: PPS_COLORS.cyan500, light: PPS_COLORS.cyan400, deep: PPS_COLORS.cyan700, icon: <Package size={13} /> },
  { value: 'labor', label: 'العمالة', c: PPS_COLORS.orange600, light: PPS_COLORS.orange400, deep: PPS_COLORS.orange700, icon: <Factory size={13} /> },
  { value: 'electricity', label: 'الكهرباء', c: PPS_COLORS.blue600, light: PPS_COLORS.blue400, deep: PPS_COLORS.blue700, icon: <Zap size={13} /> },
  { value: 'other', label: 'مصاريف أخرى', c: PPS_COLORS.amber600, light: PPS_COLORS.amber400, deep: PPS_COLORS.amber700, icon: <Building2 size={13} /> },
];

/** تدرّج بنفسجي للخامات في شريط التوزيع — الأغمق = الحصة الأكبر */
const MAT_RAMP = [PPS_COLORS.violet800, PPS_COLORS.violet700, PPS_COLORS.violet600, PPS_COLORS.violet500, PPS_COLORS.violet400, PPS_COLORS.violet300, PPS_COLORS.violet200, PPS_COLORS.violet900, PPS_COLORS.purple600, PPS_COLORS.fuchsia700, PPS_COLORS.fuchsia600, PPS_COLORS.fuchsia400];

type DistSlice = { key: string; name: string; kind: 'mat' | 'op'; amount: number; share: number; color: string };


/**
 * سطر في جدول التوزيع — 4 أعمدة محاذية: نقطة | الاسم | القيمة | النسبة
 * عليه لمعة بتمشي عند الوقوف + رفع خفيف + تظليل طرفه بلون العنصر.
 */
const DistRow2 = memo(function DistRow2({
  id,
  name,
  color,
  amount,
  share,
  perPiece,
  on,
  onHover,
}: {
  id: string;
  name: string;
  color: string;
  amount: number;
  share: number;
  perPiece: string;
  on: boolean;
  onHover: (k: string | null) => void;
}) {
  return (
    <div
      className={'pp-dist-row' + (on ? ' is-on' : '')}
      title={`${name} — ${cur(amount)} للطلبية · ${perPiece} للقطعة`}
      style={{ '--d-c': color } as React.CSSProperties}
    >
      <span className="pp-dist-row-in bravo-pp-dist-row-in" onMouseEnter={() => onHover(id)} onMouseLeave={() => onHover(null)}>
        <i className="pp-dist-dot" />
        <span className="pp-dist-name">{name}</span>
        <span className="pp-dist-amt" dir="ltr">
          <MoneyAmount plain value={amount} />
        </span>
        <span className="pp-dist-pct" dir="ltr">
          {fmtPct(share)}
        </span>
      </span>
    </div>
  );
});

/** زر اقتراح بيع — والمختار منهم بيبقى واضح (لون كهرماني + وسم «مُختار») */
const SuggBtn = memo(function SuggBtn({
  onClick,
  title,
  children,
  best,
  disabled,
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  best?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      bare
      type="button"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={'pp-sugg-btn bravo-pp-sugg-btn' + (best ? ' pp-sugg-best bravo-pp-sugg-btn--best' : '')}
      ariaPressed={best ? true : undefined}
    >
      <span className="pp-sugg-txt">{children}</span>
    </Button>
  );
});

/** مجموعة نتائج بعنوان — تدرّج كامل زي مربعات الإحصائيات */
const Group = memo(function Group({
  title,
  icon,
  tone = 'green',
  scope,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  tone?: 'green' | 'amber' | 'red';
  scope?: 'piece' | 'order' | 'mixed';
  children: React.ReactNode;
}) {
  return (
    <div className={`bravo-pp-group pps-group pps-group-${tone}`}>
      <p
        className="pps-auto-11" 
      >
        {icon}
        {title}
        {scope && (
          <span
            className={`pp-scope pp-scope-${scope} pp-scope-${tone} pps-auto-12`}
            
            title={
              scope === 'piece'
                ? 'كل الأرقام في هذا المربع للقطعة الواحدة'
                : scope === 'order'
                  ? 'كل الأرقام في هذا المربع للطلبية كلها'
                  : 'المربع فيه أرقام للقطعة وأرقام للطلبية — كل سطر مكتوب عليه نوعه'
            }
          >
            {scope === 'piece' ? <Package size={13} /> : scope === 'order' ? <Boxes size={13} /> : <Layers size={13} />}
            {scope === 'piece' ? 'للقطعة الواحدة' : scope === 'order' ? 'للطلبية كلها' : 'مختلط — كل سطر عليه'}
          </span>
        )}
      </p>
      {children}
    </div>
  );
});
/* ---------------- جدول المواد ---------------- */

/* ---------------- الجدول الموحّد: خامات + بنود تشغيل + إجمالي واحد ---------------- */

const SummaryTable = memo(function SummaryTable({
  T,
  materials,
  unitLabel,
  pieces,
  pcsInvalid,
  materialsInvalid,
  opRows,
  categoryOrder,
  tone,
  emptyHint,
}: {
  T: PricingTotals;
  materials: PricingMaterial[];
  unitLabel: string;
  pieces: number;
  pcsInvalid: boolean;
  materialsInvalid: boolean;
  opRows: { id: string; name: string; category: string; categoryLabel: string; mode: 'amount' | 'perPiece' | 'percent'; value: string; amount: number; kindLabel: string; color: string; deep: string }[];
  categoryOrder: { value: string; label: string; c: string; light: string; deep: string; icon: React.ReactNode }[];
  tone: 'gold' | 'violet' | 'green' | 'red';
  emptyHint: string;
}) {
  /* لا حارس هنا: المحرك يعلن صلاحية الوحدة (`unitWeightValid`) ويرجع الوزن 0 عند عدمها */
  const pcs = Math.max(1, Math.floor(pieces) || 1);
  const pv = (node: React.ReactNode) => (pcsInvalid ? PCS_DASH : node);
  const mv = (node: React.ReactNode) => (pcsInvalid || materialsInvalid ? PCS_DASH : node);
  const matTotal = T.matTotal;
  const opTotal = T.opTotal;
  const grand = T.grand;
  const weightTotal = T.weightInUnit;

  const isEmpty = materials.length === 0 && opRows.length === 0;

  /* ── accordion: كل فئة تشغيل رأس قابل للضغط يفتح/يغلق بنودها ── */
  const liveCats = categoryOrder.filter((cat) => opRows.some((d) => d.category === cat.value));
  const [openCats, setOpenCats] = React.useState<Record<string, boolean>>({});
  const toggleCat = (k: string) => setOpenCats((v) => ({ ...v, [k]: !v[k] }));
  const allOpen = liveCats.length > 0 && liveCats.every((c) => openCats[c.value]);
  const toggleAll = () => {
    const next = !allOpen;
    const acc: Record<string, boolean> = {};
    liveCats.forEach((c) => {
      acc[c.value] = next;
    });
    setOpenCats(acc);
  };

  return (
    <div className={`bravo-pp-summary pps-summary pps-tone-${tone}`}>
      {liveCats.length > 0 && (
        <div className="pp-acc-bar">
          <span className="pp-acc-hint">
            <ChevronDown size={14} className={`pps-chevron${allOpen ? ' is-open' : ''}`} />
            {liveCats.length} فئات تشغيل — اضغط على أي فئة لفتح أو تطوي بنودها
          </span>
          <Button bare type="button" className="pp-acc-all" onClick={toggleAll} title={allOpen ? 'طي كل الفئات' : 'توسيع كل الفئات'}>
            {allOpen ? 'طي الكل' : 'توسيع الكل'}
          </Button>
        </div>
      )}

      <Table className="pps-auto-13" >
        <THead>
          <TR className="pps-chip-bg">
            <TH className="pps-th is-start">البند</TH>
            <TH className="pps-th">الوزن / القيمة</TH>
            <TH className="pps-th" title="نسبة البند من إجمالي تكلفة الطلبية">نسبة التكلفة %</TH>
            <TH className="pps-th">سعر الكيلوجرام</TH>
            <TH className="pps-th" title={`تكلفة البند في القطعة الواحدة = التكلفة ÷ ${fmtW(pcs)} قطعة`}>
              للقطعة
            </TH>
            <TH className="pps-th is-last" title="تكلفة البند في الطلبية كلها">
              التكلفة
            </TH>
          </TR>
        </THead>
        <TBody>
          {isEmpty && (
            <TR>
              <TD colSpan={6} className="pps-empty-cell">
                <span className="pps-empty-badge">
                  <AlertTriangle size={17} strokeWidth={2.6} />
                  {emptyHint}
                </span>
              </TD>
            </TR>
          )}

          {materials.map((m) => (
            <TR key={m.id} className="bravo-pp-row">
              <TD className="pps-name-cell">
                <span className="pps-auto-14">
                  <span className="pps-row-dot" />
                  <span className="pps-auto-15">{m.name}</span>
                </span>
              </TD>
              <TD className="pps-cell">{T.unitWeightValid ? fmtW(m.grams / T.unitFactor) + ' ' + unitLabel : '—'}</TD>
              <TD className="pps-cell" title={`${fmtPct(m.pct)} من وزن التركيبة`}>
                {grand > 0 ? fmtPct((m.cost / grand) * 100) : '0%'}
              </TD>
              <TD className="pps-cell"><MoneyAmount plain value={m.pricePerKg} /></TD>
              <TD className="pps-cell">
                {mv(<MoneyAmount plain value={m.cost > 0 ? m.cost / pcs : 0} />)}
              </TD>
              <TD className="pps-cell"><MoneyAmount plain value={m.cost} /></TD>
            </TR>
          ))}

          {materials.length > 0 && (
            <TR className="pps-subtotal-row">
              <TD colSpan={2} className="pps-name-cell is-compact">
                إجمالي الخامات
                <span className="pps-auto-16">
                  {fmtW(materials.length)} مادة
                </span>
              </TD>
              <TD className="pps-cell">{grand > 0 ? fmtPct((matTotal / grand) * 100) : '0%'}</TD>
              <TD className="pps-cell is-muted">—</TD>
              <TD className="pps-cell">{mv(<MoneyAmount plain value={matTotal / pcs} />)}</TD>
              <TD className="pps-cell"><MoneyAmount plain value={matTotal} /></TD>
            </TR>
          )}

          {categoryOrder.map((cat) => {
            const items = opRows.filter((d) => d.category === cat.value);
            if (items.length === 0) return null;
            const sub = items.reduce((s, d) => s + d.amount, 0);
            const isOpen = openCats[cat.value] === true;
            return (
              <React.Fragment key={cat.value}>
                <TR
                  className="pp-sum-cat pps-cat-row"
                  onClick={() => toggleCat(cat.value)}
                  title={isOpen ? `إخفاء بنود «${cat.label}»` : `عرض بنود «${cat.label}» (${items.length} بند)`}
                  aria-expanded={isOpen}
                  style={
                    {
                      ['--cat-c' as string]: cat.c,
                      ['--cat-soft' as string]: `${cat.light}26`,
                      ['--cat-soft2' as string]: `${cat.light}45`,
                      ['--cat-bg' as string]: `linear-gradient(145deg, ${cat.light}, ${cat.c})`,
                    } as React.CSSProperties
                  }
                >
                  <TD colSpan={2} className="pps-auto-17">
                    <span className="pps-auto-18">
                      {cat.icon}
                      <ChevronDown size={15} strokeWidth={3} className={`pps-chevron${isOpen ? ' is-cat-open' : ''}`} />
                      {cat.label}
                      <span className="pps-auto-19">· {items.length} بند</span>
                    </span>
                  </TD>
                  {/* بنود التشغيل ما ليهاش وزن ولا نسبة وزن — فبنحط «—» بدل 100% الوهمية */}
                  <TD className="pps-tot-cell is-compact is-dim">—</TD>
                  <TD className="pps-tot-cell is-compact is-dim">—</TD>
                  <TD className="pps-tot-cell is-compact">
                    {mv(<MoneyAmount plain value={sub > 0 && pcs > 0 ? sub / pcs : 0} />)}
                  </TD>
                  <TD className="pps-tot-cell is-compact"><MoneyAmount plain value={sub} /></TD>
                </TR>
                {isOpen &&
                  items.map((d) => (
                  <TR
                    key={d.id}
                    className="bravo-pp-row"
                    style={
                      {
                        ['--pp-row-accent' as string]: d.color,
                        ['--pp-row-dot' as string]: d.color,
                        ['--pp-cell-ink' as string]: d.deep,
                      } as React.CSSProperties
                    }
                  >
                    <TD className="pps-name-cell">
                      <span className="pps-auto-14">
                        <span className="pps-row-dot" />
                        <span className="pps-auto-15">{d.name}</span>
                      </span>
                    </TD>
                    <TD className="pps-cell">
                      {d.mode === 'percent'
                        ? `${fmtW(Number(d.value) || 0)} %`
                        : d.mode === 'perPiece'
                          ? <><MoneyAmount plain value={Number(d.value) || 0} /> / قطعة</>
                          : <MoneyAmount plain value={Number(d.value) || 0} />}
                    </TD>
                    <TD className="pps-cell">{grand > 0 ? fmtPct((d.amount / grand) * 100) : '0%'}</TD>
                    <TD className="pps-cell is-soft">—</TD>
                    <TD className="pps-cell">{mv(<MoneyAmount plain value={d.amount / pcs} />)}</TD>
                    <TD className="pps-cell"><MoneyAmount plain value={d.amount} /></TD>
                    </TR>
                  ))}
              </React.Fragment>
            );
          })}

          {opTotal > 0 && (
            <TR className="pps-subtotal-row">
              <TD colSpan={2} className="pps-name-cell is-compact">
                إجمالي تكاليف التشغيل
                <span className="pps-auto-16">
                  {fmtW(opRows.length)} بند
                </span>
              </TD>
              <TD className="pps-cell">{grand > 0 ? fmtPct((opTotal / grand) * 100) : '0%'}</TD>
              <TD className="pps-cell is-muted">—</TD>
              <TD className="pps-cell">{mv(<MoneyAmount plain value={opTotal / pcs} />)}</TD>
              <TD className="pps-cell"><MoneyAmount plain value={opTotal} /></TD>
            </TR>
          )}
        </TBody>
        {!isEmpty && (
          <tfoot>
            {/* آخر صف: التكلفة الإجمالية */}
            <TR className="pps-total-row">
              <TD className="pps-total-cell">
                التكلفة الإجمالية
                <span className="pps-total-note">
                  مجموع كل الخامات وكل بنود التشغيل
                </span>
              </TD>
              <TD className="pps-tot-cell">
                {T.unitWeightValid ? (
                  <>
                    {fmtW(weightTotal)} <span className="pps-tot-unit">{unitLabel}</span>
                  </>
                ) : (
                  <span className="pps-tot-unit" title="وحدة الوزن غير معروفة أو غير صالحة">— وحدة الوزن غير محددة</span>
                )}
              </TD>
              <TD className="pps-tot-cell">{fmtPct(100)}</TD>
              <TD className="pps-tot-cell is-soft">—</TD>
              <TD className="pps-tot-cell is-big">{mv(<MoneyAmount plain value={grand / pcs} />)}</TD>
              <TD className="pps-tot-cell is-big">{materialsInvalid ? PCS_DASH : <MoneyAmount plain value={grand} />}</TD>
            </TR>
          </tfoot>
        )}
      </Table>
      <div className="pp-sum-legend">
        <Info size={14} />
        <span><b>نسبة التكلفة</b> = تكلفة البند ÷ إجمالي التكلفة</span>
        <span><b>للقطعة</b> = تكلفة البند ÷ عدد القطع</span>
        <span><b>الوزن</b> محوّل لوحدة القطعة</span>
      </div>
    </div>
  );
});
/* ============================================================
 *  القسم
 * ============================================================ */

export const ProductPricingSection = memo(function ProductPricingSection({
  name,
  onName,
  weight,
  onWeight,
  weightUnit,
  onWeightUnit,
  unitOptions,
  unitGrams,
  pieces,
  pcsIssue = null,
  materialsIssue = null,
  onPieces,
  batchSize,
  onBatchSize,
  batchUnit,
  onBatchUnit,
  image,
  formulaMeta,
  onMetrics,
  autoPieces,
  onToggleAuto,
  sellPrice,
  onSellPrice,
  targetProfit,
  onTargetProfit,
  materials,
  operatingDetails,
  exportToken = 0,
  view = 'all',
  hideIdentityFields = false,
  headerActions,
  guide,
  className,
  qualitySlot,
  sectionAccent,
  readOnlyIdentity=false,
  consolidatedSummary=false,
  streamlinedSummary=false,
  showPresentation=true,
}: {
  sectionAccent?: string;
  readOnlyIdentity?:boolean;
  /** Manufacturing: one results summary instead of repeating hero, tiles and distribution. */
  consolidatedSummary?:boolean;
  streamlinedSummary?:boolean;
  showPresentation?:boolean;
  name: string;
  onName: (v: string) => void;
  weight: string;
  onWeight: (v: string) => void;
  weightUnit: string;
  onWeightUnit: (v: string) => void;
  unitOptions: { value: string; label: string }[];
  /** عدد الجرامات في الوحدة المختارة (جم=1، كجم=1000) */
  unitGrams: number;
  pieces: string;
  /** عدد القطع غير متاح: وحدة مجهولة · غير قابل للحساب تلقائيًا · إدخال يدوي غير صالح
   *  ⇒ الحقول المعتمدة عليه تُعرض «—» ولا تُصدَّر كأرقام مالية */
  pcsIssue?: PcsIssue;
  /** أسماء سطور الخامات غير الصالحة — وجودها يحجب تكلفة الخامات والإجماليات */
  materialsIssue?: string[] | null;
  onPieces: (v: string) => void;
  batchSize: string;
  onBatchSize: (v: string) => void;
  batchUnit: string;
  onBatchUnit: (v: string) => void;
  /** صورة المنتج (data URL) — بتظهر فوق كارت التسعير وفي البريزنتيشن */
  image?: string;
  /** بيانات التركيبة الكاملة — الاسم/الوصف/الكود/القسم/الحالة/الجودة */
  formulaMeta?: FormulaPricingMeta;
  /** أرقام التسعير — بتتبعت للأعلى عشان تتحفظ مع كل لقطة في سجل التسعير */
  /** أرقام التسعير للأعلى. `available=false` ⇒ القطع غير متاح (وحدة مجهولة):
   *  المستهلك يجب أن يعرض «—» لا أصفارًا تُقرأ كقيمة مالية حقيقية. */
  onMetrics?: (m: { costPiece: number; totalCost: number; netProfit: number; netPct: number; roe: number; available: boolean }) => void;
  autoPieces: boolean;
  onToggleAuto: () => void;
  sellPrice: string;
  onSellPrice: (v: string) => void;
  /** ربح مستهدف بالمبلغ من الطلبية كلها */
  targetProfit: number;
  onTargetProfit: (v: number) => void;
  materials: PricingMaterial[];
  operatingDetails: {
    id: string;
    name: string;
    category: string;
    categoryLabel: string;
    mode: 'amount' | 'perPiece' | 'percent';
    value: string;
    amount: number;
    kind: 'fixed' | 'variable' | 'semi';
    kindLabel: string;
    color: string;
    deep: string;
  }[];
  exportToken?: number;
  view?: 'all' | 'pricing' | 'outputs';
  hideIdentityFields?: boolean;
  headerActions?: React.ReactNode;
  guide?: React.ReactNode;
  /** كتلة الجودة — يركّبها المستضيف فوق كارت التسعير (البيانات ملك الصفحة). */
  qualitySlot?: React.ReactNode;
  className?: string;
}) {
  const [suggOpen, setSuggOpen] = React.useState(false);
  const { error } = useToast();
  /** هل بريزنتيشن خطوات التسعير مفتوح؟ */
  const [presOpen, setPresOpen] = useState(false);
  const showPricing = view !== 'outputs';
  const showOutputs = view !== 'pricing';
  const compactIdentity = hideIdentityFields || view === 'pricing';
  useEffect(() => {
    if (!showPresentation || !exportToken || view === 'pricing') return;
    queueMicrotask(() => setPresOpen(true));
  }, [exportToken, view, showPresentation]);
  /** ترتيب عرض الفئات: الترتيب المنطقي الثابت، وأي فئات مخصّصة بتتحط في الآخر */
  const categoryOrder = useMemo(() => {
    const used = new Set(operatingDetails.map((d) => d.category));
    const out: typeof RUN_CATEGORIES = RUN_CATEGORIES.filter((x) => used.has(x.value)).map((x) => ({ ...x }));
    for (const d of operatingDetails) {
      if (RUN_CATEGORIES.some((x) => x.value === d.category)) continue;
      out.push({ value: d.category, label: d.categoryLabel, c: d.color, light: d.color, deep: d.deep, icon: <PlusCircle size={13} /> });
    }
    return out;
  }, [operatingDetails]);
  /** بنود تشغيل لها مبلغ فعلي — بتتعرض مع المواد في جدول الملخص */
  const opDistRows = useMemo(() => operatingDetails.filter((d) => d.amount > 0), [operatingDetails]);
  /** إجمالي تكاليف التشغيل المعروضة في الجدول */
  /** إجمالي تكلفة الخامات في الطلبية — أساس حساب بنود التشغيل النسبية */
  const unitLabel = weightUnit || UNIT_G;
  /* ══ المحرك الوحيد لكل الأرقام — see src/domain/costing/pricing.ts ══ */
  const T = useMemo(
    () => computePricingTotals({ materials, opRows: opDistRows, pieces, sellPrice, unitGrams }),
    [materials, opDistRows, pieces, sellPrice, unitGrams],
  );
  /* حقل مالي معتمد على عدد القطع: يُستبدل بـ«—» عندما لا يكون العدد متاحًا */
  const pcsInvalid = pcsIssue !== null;
  const materialsInvalid = (materialsIssue?.length ?? 0) > 0;
  /** أي رقم يعتمد على تكلفة الخامات أو على عدد القطع لا يُعرض كرقم مالي */
  const financialInvalid = pcsInvalid || materialsInvalid;
  const pv = (node: React.ReactNode) => (pcsInvalid ? PCS_DASH : node);
  const mv = (node: React.ReactNode) => (financialInvalid ? PCS_DASH : node);
  /** الهامش بيتحسب من المحرك الواحد (T.netPct) — مصدر واحد للحقيقة.
   *  فاضي (ما فيش سعر بيع) = T.sales صفر. */
  const marginNum = T.netPct;

  /* ④ مؤشّر لون الحالة موحّد — كل مربعات النتيجة بتاخد نفس لون الربح/الخسارة */

  /* ── نسخ ملخص التسعير (⑤) ── نص واحد مختصر يتنسخ للحافظة */
  const [copied, setCopied] = React.useState(false);
  const copySummary = React.useCallback(() => {
    const lines = [
      `ملخص تسعير: ${name || 'تركيبة بدون اسم'}`,
      `حجم الطلبية: ${batchSize || 0} ${batchUnit} — ينتج ${T.pcs} قطعة`,
      `تكلفة القطعة: ${cur(T.costPiece)}`,
      `سعر البيع: ${cur(T.sell)}${T.sell > 0 ? ' للقطعة' : ''}`,
      T.hasSell ? `هامش الربح: ${fmtPct(T.netPct)}` : 'هامش الربح: —',
      `سعر التعادل: ${cur(T.breakEven)} للقطعة`,
      T.hasFixed ? `أقل كمية تغطي التكاليف الثابتة: ${T.bePieces || '—'} قطعة` : '',
      T.hasSell ? `صافي ربح الطلبية: ${cur(T.net)}` : '',
      '—',
      'من برنامج برافو',
    ].filter(Boolean);
    const text = lines.join('\n');
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, () => {
        error('فشل النسخ', 'تعذّر نسخ الملخص إلى الحافظة.');
      });
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      done();
    } catch {
      /* المتصفح رفض النسخ — نتجاهل بهدوء */
    }
    document.body.removeChild(ta);
  }, [name, batchSize, batchUnit, T, error]);

  /* أرقام التسعير بتتبعت للأعلى — عشان كل لقطة في سجل التسعير تحفظها
   *  وتعرضها (تكلفة القطعة، إجمالي التكلفة، صافي الربح، الهامش، العائد). */
  useEffect(() => {
    /* عند وحدة غير صالحة: `available=false` هو ما يحمل الحقيقة — لا يُقرأ الصفر كرقم مالي */
    onMetrics?.(
      financialInvalid
        ? { costPiece: 0, totalCost: T.grand, netProfit: 0, netPct: 0, roe: 0, available: false }
        : { costPiece: T.costPiece, totalCost: T.grand, netProfit: T.net, netPct: T.netPct, roe: T.roe, available: true },
    );
  }, [T.costPiece, T.grand, T.net, T.netPct, T.roe, onMetrics, financialInvalid]);

  /* اقتراحات البيع: هوامش شائعة محسوبة على سعر البيع.
   *
   *  المعادلة: سعر = التكلفة ÷ (1 − الهامش÷100).
   *  الرقم اللي مكتوب على الزر هو الهامش نفسه، واللي بتضغط عليه
   *  بيدخل في خانة «هدف الربح» هو نفس الرقم بالظبط (مفيش سطر «الفعلي»).
   *  كان زمان بيتقرّب السعر لأرقام حلوة بـ Math.ceil — فكان «10%» بيطلع 9.3%
   *  لأن المعادلة كانت زيادة على التكلفةمش هامش على البيع. اتشال التقريب. */
  const suggestions = useMemo(
    () => (financialInvalid ? [] : [10, 20, 25, 30, 40, 50, 60].map((m) => ({ margin: m, price: priceFromMargin(T.costPiece, m) }))),
    [T.costPiece, financialInvalid]
  );
  /** رقم الهامش اللي شايفه المستخدم في خانة «هدف الربح» — الزرار المختار بيقفل عليه */
  const pickedMargin = Math.round(marginNum);

  /**
   * شرائح شريط توزيع التكلفة: كل خامة لوحدها + كل فئة تشغيل مجمّعة.
   * المقام = T.grand (نفس رقم التكلفة الإجمالية في آخر الجدول) عشان النسب تتجمع 100%.
   * الألوان: الخامات بتاخد تدرّج بنفسجي مرتّب بالحجم (الأغمق = الأكبر)،
   *          وفئات التشغيل بألوانها الدلالية من RUN_CATEGORIES.
   */
  const distSlices = useMemo(() => {
    if (T.grand <= 0) return { mats: [], cats: [], all: [] as DistSlice[] };

    const mats = materials
      .filter((m) => m.cost > 0)
      .sort((a, b) => b.cost - a.cost)
      .map((m, i) => ({
        key: 'm:' + m.id,
        name: m.name,
        kind: 'mat' as const,
        amount: m.cost,
        share: (m.cost / T.grand) * 100,
        color: MAT_RAMP[i % MAT_RAMP.length],
      }));

    const byCat = new Map<string, { name: string; amount: number; color: string }>();
    opDistRows.forEach((d) => {
      const prev = byCat.get(d.category);
      byCat.set(d.category, {
        name: d.categoryLabel,
        amount: (prev?.amount ?? 0) + d.amount,
        color: prev?.color ?? d.color,
      });
    });
    const cats = [...byCat.entries()]
      .filter(([, v]) => v.amount > 0)
      .sort((a, b) => b[1].amount - a[1].amount)
      .map(([k, v]) => ({
        key: 'c:' + k,
        name: v.name,
        kind: 'op' as const,
        amount: v.amount,
        share: (v.amount / T.grand) * 100,
        color: v.color,
      }));

    return { mats, cats, all: [...mats, ...cats] };
  }, [materials, opDistRows, T.grand]);

  /** سعر البيع لسه ما اتحددش = مفيش خسارة وهمية، النتيجة بانتظار السعر */
  const pending = !T.hasSell;
  /** مفيش ربح = كل الكروت والأرقام بتتحول للأحمر */
  const isDown = T.hasSell && T.isDown;
  const resultTone: 'gold' | 'green' | 'red' = pending ? 'gold' : isDown ? 'red' : 'green';
  /** لون مربعات النتيجة — كل مربع بياخد لون الحالة: أحمر خسارة · أخضر ربح (كهرماني بانتظار السعر) */
  const resultBoxTone: 'deepAmber' | 'deepRed' | 'deep' = pending ? 'deepAmber' : isDown ? 'deepRed' : 'deep';

  /** العنصر اللي الماوس واقف عليه في شريط التوزيع — يربط السطر بالقطعة */
  const [distHover, setDistHover] = useState<string | null>(null);

  /** نفس بنود التشغيل — للبريزنتيشن */
  const opRowsForPres = useMemo(
    () => operatingDetails.map((d) => ({ name: d.name, category: d.category, categoryLabel: d.categoryLabel, amount: d.amount, kindLabel: d.kindLabel })),
    [operatingDetails]
  );

  // هدف الربح: نسبة % (بيتحسب من السعر) أو مبلغ من الطلبية (بيحسب السعر)
  const [marginMode, setMarginMode] = useState<'pct' | 'amount'>('pct');
  /* خانة الهامش محسوبة من سعر البيع، بس لازم تفضل قابلة للتعديل.
   *  فلو كانت controlled بالقيمة المحسوبة، المتصفح كان بيرجّع الرقم
   *  فور كل ضغطة — فمش كنت تقدر تمسح ولا تعدّل («مش بيتحرك»).
   *  الحل: أثناء التركيز الخانة ملك المستخدم (مسودة)، وبعد ما يسيبها
   *  ترجع للقيمة المحسوبة. */
  const [editingMargin, setEditingMargin] = useState(false);
  const [marginDraft, setMarginDraft] = useState('');
  const [amountDraft,setAmountDraft]=useState('');
  const marginText = editingMargin
    ? marginDraft
    : T.sales > 0
      ? String(round1(T.netPct))
      : '';
  // في وضع النسبة مش بنعمل sync هنا — الهامش بيتقري من السعر (T.netPct)
  // وأي رقم يُكتب في الخانة بيتحول لسعر في onChange. لو عملنا sync هنا
  // كان هيبقى سعر ← هامش ← سعر ← … حلقة لا نهائية.
  useEffect(() => {
    if (marginMode !== 'amount') return;
    if (T.pcs > 0) onSellPrice(String(roundMoney((T.grand + targetProfit) / T.pcs)));
  }, [targetProfit, marginMode, T.grand, T.pcs, onSellPrice]);

  /* مفيش أي كتابة تلقائية لسعر البيع هنا.
   *  كان فيه effect بيعيد كتابة الخانة بـ T.suggested (هامش مرجعي 25%)
   *  طول ما المستخدم مايمسكهاش — فكان الرقم 45.38 بيظهر لوحده من غير
   *  ما حد يكون كتبه. دلوقتي الخانة فاضية لحد ما المستخدم يكتب سعرو
   *  أو يضغط على واحد من أزرار «اقتراحات البيع». */

  return (
    <PricingSectionAccent.Provider value={sectionAccent}><div className={`${className ?? 'mt-8'} pps-auto-22`} >
      {qualitySlot}
      {/* الترتيب: مدخل ← نتيجة ← تفاصيل
          ① نموذج التسعير (الإدخال)
          ② شريط النتيجة (صافي الربح/الخسارة — الرقم الوحيد في الصفحة) ويلزق مع الـ scroll
          ③ المخرجات الناتجة عن التشغيل (النسب والتعادل وجدول التكلفة)
          ④ ملخص الطلبية (الجدول الموحّد + شريط التوزيع)
          وفي الآخر زر بريزنتيشن خطوات التسعير */}
      <div className="pp-stack">
        {/* ① تسعير المنتج الجديد */}
        {showPricing && (
        <Card
          title="تسعير المنتج الجديد"
          subtitle="اسم المنتج · حجم الطلبية · وزن القطعة · عدد القطع · سعر البيع · هامش الربح"
          icon={Calculator}
          action={
            <>
              {headerActions}
              <Button
                bare
                type="button"
                onClick={copySummary}
                className="form-card-action"
                title="نسخ ملخص التسعير كامل للحافظة"
              >
                <span className="pps-auto-23" >{copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}</span>
                {copied ? 'تم النسخ' : 'نسخ الملخص'}
              </Button>
            </>
          }
        >
          {guide}
          {/* 🖼️ صورة المنتج فوق نموذج التسعير */}
          {image && (
            <div className="pps-auto-24" >
              <div className="pp-prod-shot">
                <Img src={image} alt={name || 'صورة المنتج'} />
              </div>
              <span className="pps-auto-25" >
                صورة المنتج
              </span>
            </div>
          )}

          {/* تنبيه واحد بس (لما مفيش بيانات تكلفة) — زر النسخ بقى جنب عنوان الكارت */}
          {T.noCostData && (
            <div className="pp-facts-bar">
              <span className="pp-fact-warn">
                <AlertTriangle size={16} strokeWidth={2.6} />
                الأرقام دي مش مؤثوقة لسه — أضف خامات أو بنود تشغيل عشان التكلفة تتحسب
              </span>
            </div>
          )}

          <div className="pp-fields-grid">
            {!compactIdentity && (
            <>
            <div className="pp-span3">
            <LabField label="اسم المنتج" icon={<Package size={14} />} tip="الاسم اللي هيتسجل مع المنتج في قائمة التركيبات">
              <LabBox>
                <TextField
                  plain
                  type="text"
                  className="pps-num-input is-name"
                  placeholder="اسم المنتج"
                  value={name}
                  onChange={onName}
                  ariaLabel="اسم المنتج"
                />
              </LabBox>
            </LabField>
            </div>
            <div className="pp-span3">
            <LabField label="حجم الطلبية" icon={<Scale size={14} />} tip="الكمية اللي بتعملها مرة واحدة — منها بيحسب العدد المطلوب في الوضع التلقائي">
              {/* الرقم + الوحدة جوّه نفس المربع — الوحدة نص عادي قابل للضغط */}
              <LabBox className="is-center">
                <TextField
                  plain
                  type="text"
                  inputMode="decimal"
                  lang="en"
                  dir="ltr"
                  className="pps-num-input is-min"
                  value={batchSize}
                  onChange={onBatchSize}
                  placeholder="0"
                  ariaLabel="حجم الطلبية"
                />
                <UnitSelect options={unitOptions} value={batchUnit} placeholder={unitOptions[0]?.label} popupClassName="lab-amber-popup" onChange={(v) => onBatchUnit(v)} title="وحدة قياس حجم الطلبية" />
              </LabBox>
            </LabField>
            </div>
            </>
            )}

            <div className="pp-span3">
            <LabField label="وزن القطعة" icon={<Scale size={14} />} tip="وزن القطعة الواحدة بالوحدة المختارة — منه بيحسب العدد في الوضع التلقائي">
              {/* الرقم + الوحدة جوّه نفس المربع — الوحدة نص عادي قابل للضغط */}
              <LabBox className="is-center">
                <TextField
                  plain
                  type="text"
                  inputMode="decimal"
                  lang="en"
                  dir="ltr"
                  className="pps-num-input is-min"
                  value={weight}
                  readOnly={readOnlyIdentity}
                  onChange={onWeight}
                  placeholder="0"
                  ariaLabel="وزن القطعة"
                />
                {readOnlyIdentity?<span className="box-suffix">{weightUnit}</span>:<UnitSelect options={unitOptions} value={weightUnit} placeholder={unitOptions[0]?.label} popupClassName="lab-amber-popup" onChange={(v) => onWeightUnit(v)} title="وحدة قياس وزن القطعة" />}
              </LabBox>
            </LabField>
            </div>

            <div className="pp-span3">
            <LabField label="العدد المطلوب" icon={<Boxes size={14} />} tip="بيتحسب تلقائياً = حجم الطلبية ÷ وزن القطعة — والزر بيحوّله ليدوي">
              {/* الرقم + حالته + زر التبديل — كلهم جوّه نفس المربع */}
              <LabBox className="is-center">
                <TextField
                  plain
                  type="text"
                  inputMode="numeric"
                  lang="en"
                  dir="ltr"
                  className="pps-num-input is-min"
                  value={pieces}
                  readOnly={readOnlyIdentity}
                  onChange={onPieces}
                  placeholder="0"
                  ariaLabel="العدد المطلوب"
                />
                {!readOnlyIdentity&&<div className="box-switch" role="group" aria-label="طريقة تحديد العدد المطلوب">
                  <Button
                    bare
                    type="button"
                    className={autoPieces ? 'is-on' : ''}
                    onClick={() => { if (!autoPieces) onToggleAuto(); }}
                    ariaPressed={autoPieces}
                    title="العدد بيتحسب تلقائياً من حجم الطلبية ÷ وزن القطعة"
                  >
                    تلقائي
                  </Button>
                  <Button
                    bare
                    type="button"
                    className={!autoPieces ? 'is-on' : ''}
                    onClick={() => { if (autoPieces) onToggleAuto(); }}
                    ariaPressed={!autoPieces}
                    title="اكتب العدد المطلوب يدوي"
                  >
                    يدوي
                  </Button>
                </div>}
              </LabBox>
              {pcsInvalid && (
                <div className="pp-facts-bar" role="status">
                  <span className="pp-fact-warn">
                    <AlertTriangle size={16} strokeWidth={2.6} />
                    {pcsIssue === 'value'
                      ? 'عدد القطع غير صالح — اكتب عددًا أكبر من صفر. النتائج المعتمدة عليه تفضل «—» لحد ما يصح.'
                      : pcsIssue === 'auto'
                        ? 'عدد القطع غير متاح — حدّد وزن القطعة وحجم الطلبية، أو اكتب العدد يدويًا.'
                        : 'إدخال يدوي مطلوب — وحدة الطلبية أو وزن المنتج غير معروفة، فمش ممكن حساب عدد القطع تلقائيًا.'}
                  </span>
                </div>
              )}
              {materialsInvalid && (
                <div className="pp-facts-bar" role="status">
                  <span className="pp-fact-warn" title={materialsIssue?.join(' · ')}>
                    <AlertTriangle size={16} strokeWidth={2.6} />
                    تكلفة الخامات غير متاحة — سطر خامة بوحدة غير معروفة: {materialsIssue?.join(' · ') || 'سطر غير معروف'}. صحّح وحدة السطر (الكمية والسعر محفوظين) والإجماليات تتحسب تاني.
                  </span>
                </div>
              )}
            </LabField>
            </div>

            <div className="pp-span3">
            <LabField label="سعر البيع" icon={<Coins size={14} />} tip="سعر بيع القطعة الواحد — بيتحسب من هدف الربح لما تختاره من الاقتراحات">
              {/* الرقم + «للقطعة» جوّه نفس المربع — زي باقي الحقول بالظبط */}
              <LabBox className="is-center">
                <TextField
                  plain
                  type="text"
                  inputMode="decimal"
                  lang="en"
                  dir="ltr"
                  className="pps-num-input is-min is-profit"
                  value={sellPrice}
                  onChange={onSellPrice}
                  placeholder="0"
                  ariaLabel="سعر البيع"
                />
                <span className="box-suffix" aria-hidden>للقطعة</span>
              </LabBox>
            </LabField>
            </div>

            <div className="pp-span3">
            <LabField label="هدف الربح" icon={marginMode === 'pct' ? <Percent size={14} /> : <Wallet size={14} />} tip="بيتحسب من سعر البيع — غيّر السعر أو اكتب النسبة والاتنين بيتحدثوا">
              <LabBox className="is-center pp-target-profit-control">
                {/* الرقم وعلامته مجموعة واحدة في نص المربع.
                    flex:1 عشان يتمدد وياخد عرض المربع، وبعدين يتوسّط جواه. */}
                <div className="pp-center-value pps-auto-26" >
                    <TextField
                      plain
                      type="text"
                      inputMode="decimal"
                      lang="en"
                      dir="ltr"
                      className="pps-num-input is-margin"
                      value={marginMode === 'pct' ? marginText : editingMargin?amountDraft:targetProfit ? String(targetProfit) : ''}
                      onFocus={() => {
                        // أثناء الكتابة: الخانة ملك المستخدم — يعدّل ويمسح بحرية
                        setEditingMargin(true);
                        setMarginDraft(T.sales > 0 ? String(round1(T.netPct)) : '');
                        setAmountDraft(targetProfit?String(targetProfit):'');
                      }}
                      onBlur={() => {
                        // أول ما يسيب الخانة: يرجع للقيمة المحسوبة بالظبط
                        setEditingMargin(false);
                      }}
                      onChange={(next) => {
                        if (marginMode === 'pct') {
                          setMarginDraft(next);
                          const v = parseFloat(next);
                          // اكتب هامش → نحوّله سعر بيع.  سعر = تكلفة ÷ (1 − الهامش÷100)
                          if (!Number.isFinite(v) || v >= 100 || v <= -100) return;
                          onSellPrice(String(roundMoney(priceFromMargin(T.costPiece, v))));
                        } else {
                          setAmountDraft(next);
                          const v = parseFloat(next);
                          onTargetProfit(Number.isFinite(v) ? v : 0);
                        }
                      }}
                      placeholder="0"
                      ariaLabel={marginMode === 'pct' ? 'هامش الربح نسبة مئوية' : 'هدف الربح بالمبلغ'}
                    />
                    <span aria-hidden className="pps-percent-mark">
                      {marginMode === 'pct' ? '%' : ''}
                    </span>
                  </div>
                <div className="box-switch" role="group" aria-label="طريقة تحديد هدف الربح">
                  <Button
                    bare
                    type="button"
                    className={marginMode === 'pct' ? 'is-on' : ''}
                    onClick={() => setMarginMode('pct')}
                    ariaPressed={marginMode === 'pct'}
                    title="النسبة من سعر البيع"
                  >
                    نسبة %
                  </Button>
                  <Button
                    bare
                    type="button"
                    className={marginMode === 'amount' ? 'is-on' : ''}
                    onClick={() => setMarginMode('amount')}
                    ariaPressed={marginMode === 'amount'}
                    title="مبلغ من الطلبية كلها"
                  >
                    مبلغ
                  </Button>
                </div>
              </LabBox>
            </LabField>
            </div>
          </div>

          {/* ═══ اقتراحات البيع — لوحة داخلية تحت نتيجة البيع ═══ */}
          <div className="pp-sugg-panel">
            <div className="pp-sugg-head">
              <div className="pp-sugg-top">
                <span className="pp-sugg-chip">
                  <Lightbulb size={16} />
                  اقتراحات البيع
                </span>
                <Button
                  bare
                  type="button"
                  onClick={() => setSuggOpen((v) => !v)}
                  className="pp-sugg-toggle"
                  title={suggOpen ? 'إخفاء اقتراحات الأسعار' : 'إظهار اقتراحات الأسعار'}
                  ariaExpanded={suggOpen}
                >
                  <span className="pps-auto-23" >{suggOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</span>
                  {suggOpen ? 'إخفاء' : 'إظهار'}
                </Button>
              </div>
              <span className="pp-sub">
                اضغط على أي سعر عشان يستخدمه في خانة «سعر البيع» — كل سعر محسوب بالظبط من هامشه
              </span>
            </div>

            {suggOpen && (
            <div className="pp-sugg">
              {suggestions.map((s) => {
                const picked = s.margin === pickedMargin;
                return (
                  <SuggBtn
                    key={s.margin}
                    onClick={() => onSellPrice(String(roundMoney(s.price)))}
                    title={`سعر بيع بهامش ربح ${s.margin}% على سعر البيع — اضغط لاستخدامه`}
                    best={picked}
                    disabled={s.price <= 0}
                  >
                    هامش ربح {s.margin}%
                    <b><MoneyAmount plain value={s.price} /></b>
                    {picked && <i className="pp-sugg-picked">مُختار</i>}
                  </SuggBtn>
                );
              })}
            </div>
            )}
          </div>

          {/* النتيجة المبسطة: زر الحفظ والمسح اختفوا — البيانات بتتحفظ لحظياً */}
        </Card>
        )}

        {showOutputs && (
        <>
        {/* ② شريط النتيجة — الرقم الكبير لصافي الربح مكانه هنا بس، تحت نموذج التسعير.
            ما بيظهرش غير لما يكون فيه سعر بيع — قبل كده الأرقام كلها صفر ومستقبله. */}
        {!consolidatedSummary&&<>
        {T.hasSell && <ResBar T={T} unitLabel={unitLabel} pcsInvalid={pcsInvalid} materialsInvalid={materialsInvalid} />}

        {/* ③ المخرجات — ربح القطعة + النسب + التعادل + جدول التكلفة */}
        {!streamlinedSummary&&(<Card
          title="المخرجات الناتجة عن التشغيل"
          subtitle={
            pending
              ? 'حدّد سعر البيع عشان الربح/الخسارة تتحسب — التكلفة والتعادل ظاهرين تحت'
              : isDown
                ? 'فيها خسارة — كل الأرقام والمربعات بالأحمر'
                : 'التكلفة والربح والتعادل — كل مجموعة لوحدها'
          }
          icon={Wallet}
          tone={resultTone}
          action={headerActions}
        >
          {guide}
          {/* الربح — أخضر لو ربح، أحمر لو خسارة.
              ملاحظة: صافي الربح على الطلبية مش هنا — رقمه الكبير في شريط النتيجة فوق.
              هنا التفاصيل بس: ربح القطعة والنسب. */}
          <Group
            title={pending ? 'النتيجة بانتظار سعر البيع' : isDown ? 'الخسارة' : 'الربح'}
            icon={pending ? <Info size={15} /> : isDown ? <TrendingDown size={15} /> : <TrendingUp size={15} />}
            tone={pending ? 'amber' : isDown ? 'red' : 'green'}
            scope="mixed"
          >
            <PricingOutput label={isDown ? 'خسارة القطعة' : 'ربح القطعة'} value={pending || financialInvalid ? '—' : <MoneyAmount plain value={isDown ? Math.abs(T.profitPiece) : T.profitPiece} />} icon={isDown ? <TrendingDown size={16} /> : <TrendingUp size={16} />} tone={resultBoxTone} big tip={pending ? 'حدّد سعر البيع الأول — مفيش ربح من غير سعر' : 'سعر البيع ناقص تكلفة القطعة — السالب يعني خسارة'} />
            <PricingOutput label="نسبة الربح من المبيعات" value={pending || financialInvalid ? '—' : fmtPct(T.netPct)} icon={<Percent size={16} />} tone={resultBoxTone} big tip="صافي الربح ÷ قيمة المبيعات × 100" />
            <PricingOutput label="نسبة العائد على التكلفة" value={pending || financialInvalid ? '—' : fmtPct(T.roe)} icon={<Percent size={16} />} tone={resultBoxTone} tip="صافي الربح ÷ التكلفة × 100" />
          </Group>

          {/* التعادل والبيع — كله للقطعة.
              «تعادل +20%» و«+30%» اتشالوا من هنا لأنهم نفس أزرار «هامش ربح 20%» و«30%» في اقتراحات البيع. */}
          <Group
            title="التعادل والبيع"
            icon={<Target size={15} />}
            tone={pending ? 'amber' : isDown ? 'red' : 'green'}
            scope="piece"
          >
            <PricingOutput label="سعر التعادل" value={mv(<MoneyAmount plain value={T.breakEven} />)} icon={<Target size={16} />} tone={resultBoxTone} big tip="أقل سعر تقدر تبيع بيه من غير خسارة" />
            <PricingOutput label="السعر المقترح للبيع" value={mv(<MoneyAmount plain value={T.suggested} />)} icon={<TrendingUp size={16} />} tone={resultBoxTone} big tip="اقتراح مرجعي بهامش 25% على سعر البيع — مش مرتبط بهامشك الحالي" />
            {/* ① أقل كمية تغطّي التكاليف الثابتة — مش بس أقل سعر */}
            <PricingOutput
              label="أقل كمية تغطي التكاليف الثابتة"
              value={financialInvalid ? '—' : !T.hasFixed ? 'مفيش تكاليف ثابتة' : !T.hasSell ? '—' : T.bePieces > 0 ? `${fmtW(T.bePieces)} قطعة` : 'مش هتغطي أبداً'}
              icon={<Boxes size={16} />}
              tone={
                T.hasFixed && T.hasSell && T.bePieces > 0 && T.overBePieces < 0
                  ? 'deepRed'
                  : resultBoxTone
              }
              tip={
                !T.hasFixed
                  ? 'ما فيش بنود تشغيل ثابتة مسجّلة — فمفيش حد أدنى للكمية'
                  : 'التكاليف الثابتة ÷ (سعر البيع − التكلفة المتغيرة للقطعة) — أقل عدد قطع يغطّي مصاريفك الثابتة'
              }
            />
            {T.hasFixed && T.hasSell && T.bePieces > 0 && (
              <PricingOutput
                label="فارق الكمية عن التعادل"
                value={T.overBePieces >= 0 ? `${fmtW(T.overBePieces)} قطعة فوق التعادل` : `${fmtW(Math.abs(T.overBePieces))} قطعة ناقصة التعادل`}
                icon={T.overBePieces >= 0 ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                tone={T.overBePieces >= 0 ? 'deep' : 'deepRed'}
                tip="كمية الطلبية الحالية ناقصة أو زائدة عن حد التغطية بالكمية"
              />
            )}
</Group>

          {/* ═══ جدول التكلفة — جدول واحد مدمج: للقطعة فوق وللطلبية تحته ═══ */}
          <Group title="جدول التكلفة" icon={<Wallet size={15} />} tone={isDown ? 'red' : 'green'} scope="mixed">
            {/* جدول القطعة */}
            <p className="pps-auto-27" >
              <Package size={14} />
              القِطعة الواحدة
            </p>
            <PricingOutput label="تكلفة الخامات" value={mv(<MoneyAmount plain value={T.matPerPiece} />)} tone={isDown ? 'deepRed' : 'deep'} tip="تكلفة الخامات ÷ عدد القطع" />
            <PricingOutput label="تكاليف التشغيل" value={mv(<MoneyAmount plain value={T.opPerPiece} />)} tone={isDown ? 'deepRed' : 'deep'} tip="كل الفئات: التعبئة والعمالة والكهرباء ومصاريف أخرى — ÷ عدد القطع" />
            <PricingOutput label="إجمالي تكلفة القطعة" value={mv(<MoneyAmount plain value={T.costPiece} />)} tone={isDown ? 'deepRed' : 'deep'} big tip="الخامات + كل تكاليف التشغيل — كله للقطعة الواحدة" />

            {/* جدول الطلبية — ورا جدول القطعة */}
            <p className="pps-auto-28" >
              <Boxes size={14} />
              الطلبية كلها ({pcsInvalid ? '—' : `${fmtW(T.pcs)} قطعة`})
            </p>
            <PricingOutput label="تكلفة الخامات — للطلبية" value={<MoneyAmount plain value={T.matTotal} />} tone={isDown ? 'deepRed' : 'deep'} tip="مجموع تكلفة كل الخامات في الطلبية" />
            <PricingOutput label="تكاليف التشغيل — للطلبية" value={<MoneyAmount plain value={T.opTotal} />} tone={isDown ? 'deepRed' : 'deep'} tip="مجموع كل فئات تكاليف التشغيل من قسم تكاليف التشغيل" />
            {/* الإجمالي الكلي مش هنا — رقم «التكلفة الإجمالية» في آخر جدول الملخص تحت */}
          </Group>
        </Card>)}


        </>}

        {/* 4) ملخص الطلبية — الجدول الموحّد الوحيد + شريط التوزيع */}
        <Card
          title="ملخص الطلبية"
          subtitle={
            consolidatedSummary || streamlinedSummary ? 'تفاصيل الخامات والعبوات والتشغيل — للقطعة وللطلبية' : pending
              ? 'التكلفة والوزن جاهزين — حدّد سعر البيع عشان يظهر الربح أو الخسارة'
              : isDown
                ? 'فيها خسارة — كل الألوان بقت أحمر للتحذير'
                : 'الوزن وعدد القطع وقيمة البيع والربح — المواد وتكاليف التشغيل في جدول واحد والإجمالي بيتحسب مرة واحدة'
          }
          icon={Boxes}
          tone={resultTone}
        >
          {consolidatedSummary&&<Group title="نتيجة البيع والربح" icon={isDown?<TrendingDown size={18}/>:<TrendingUp size={18}/>} tone={pending?'amber':isDown?'red':'green'} scope="mixed">
            <PricingOutput label={isDown?'صافي خسارة الطلبية':'صافي ربح الطلبية'} value={pending||financialInvalid?'—':<MoneyAmount plain value={Math.abs(T.net)}/>} icon={isDown?<TrendingDown size={18}/>:<TrendingUp size={18}/>} tone={resultBoxTone} big/>
            <PricingOutput label="قيمة المبيعات" value={pending||financialInvalid?'—':<MoneyAmount plain value={T.sales}/>} icon={<Coins size={18}/>} tone={resultBoxTone}/>
            <PricingOutput label={isDown?'خسارة القطعة':'ربح القطعة'} value={pending||financialInvalid?'—':<MoneyAmount plain value={Math.abs(T.profitPiece)}/>} icon={<Package size={18}/>} tone={resultBoxTone}/>
            <PricingOutput label={isDown?'نسبة الخسارة من المبيعات':'نسبة الربح من المبيعات'} value={pending||financialInvalid?'—':fmtPct(Math.abs(T.netPct))} icon={<Percent size={18}/>} tone={resultBoxTone}/>
            <PricingOutput label="العائد على التكلفة" value={pending||financialInvalid?'—':fmtPct(T.roe)} icon={<Percent size={18}/>} tone={resultBoxTone}/>
          </Group>}
          <div className={isDown ? 'pp-sum pp-sum-red' : 'pp-sum pp-sum-green'}>
          {isDown && (
            <div
              className="pps-auto-29" 
            >
              <AlertTriangle size={19} strokeWidth={2.6} />
              {consolidatedSummary||streamlinedSummary?'سعر البيع أقل من تكلفة القطعة الموضحة في جدول التكلفة.':<>تحذير: سعر البيع <MoneyAmount plain value={T.sell} /> أقل من سعر التعادل <MoneyAmount plain value={T.breakEven} /> — خسارة <MoneyAmount plain value={Math.max(0, T.breakEven - T.sell)} /> للقطعة</>}
            </div>
          )}


          {consolidatedSummary&&<p className="production-unified-summary-note">جدول واحد لتكلفة الخامات والعبوات والتشغيل، للقطعة وللطلبية. سعر التعادل هو إجمالي تكلفة القطعة في آخر الجدول.</p>}
          {/* ① المواد وتكاليف التشغيل في جدول واحد */}
          <div className="pp-run-sum pps-auto-30" >
            <div className="pps-auto-31" >
              <SummaryTable
                T={T}
                materials={materials}
                unitLabel={unitLabel}
                pieces={T.pcs}
                pcsInvalid={pcsInvalid}
                materialsInvalid={materialsInvalid}
                opRows={opDistRows}
                categoryOrder={categoryOrder}
                tone={resultTone}
                emptyHint="لا توجد مواد ولا تكاليف — أضف خامات من جدول التركيبة"
              />
            </div>
          </div>



          {/* ═══ شريط توزيع التكلفة ═══
              الشريط فوق للحصة البصرية، وتحته جدول بالأعمدة المحاذية
              (الخامة | التكلفة | النسبة) مقسوم لمجموعتين: خامات + تشغيل.
              وقوف الماوس على أي سطر بيبّيقط القطعة المطابقة في الشريط. */}
          {!consolidatedSummary&&!streamlinedSummary&&(<div className={`pp-dist-bar ${T.isDown ? 'is-loss' : 'is-profit'}`}>
            <div className="pp-dist-head">
              <span className="pp-dist-title">
                <Layers size={15} />
                توزيع التكلفة على الطلبية
              </span>
              <span className="pp-dist-total" dir="ltr">
                <MoneyAmount plain value={T.grand} /> · {pcsInvalid ? '—' : `${fmtW(T.pcs)} قطعة`}
              </span>
            </div>

            {distSlices.all.length === 0 ? (
              <span className="pp-dist-empty">
                <AlertTriangle size={16} strokeWidth={2.6} />
                لا توجد مواد ولا تكاليف لتوزيعها
              </span>
            ) : (
              <>
                <div className="pp-dist-track" title="كل جزء = حصته من إجمالي تكلفة الطلبية">
                  {distSlices.all.map((s) => (
                    <span
                      key={s.key}
                      className={'pp-dist-seg' + (distHover ? (distHover === s.key ? ' is-on' : ' is-dim') : '')}
                      style={{ ['--pp-seg-w' as string]: `${s.share}%`, ['--d-c' as string]: s.color } as React.CSSProperties}
                      title={`${s.name} — ${cur(s.amount)} · ${fmtPct(s.share)}`}
                      onMouseEnter={() => setDistHover(s.key)}
                      onMouseLeave={() => setDistHover(null)}
                    />
                  ))}
                </div>

                <div className="pp-dist-groups">
                  {distSlices.mats.length > 0 && (
                    <section className="pp-dist-grp">
                      <header className="pp-dist-grp-h">
                        <span className="pp-dist-grp-t">
                          المواد المستخدمة
                          <span className="pp-dist-grp-s" dir="ltr">
                            <MoneyAmount plain value={distSlices.mats.reduce((s, x) => s + x.amount, 0)} /> ·{' '}
                            {fmtPct(distSlices.mats.reduce((s, x) => s + x.share, 0))}
                          </span>
                        </span>
                        <span className="pp-dist-col">القيمة</span>
                        <span className="pp-dist-col">النسبة</span>
                      </header>
                      {distSlices.mats.map((s) => (
                        <DistRow2
                          key={s.key}
                          id={s.key}
                          name={s.name}
                          color={s.color}
                          amount={s.amount}
                          share={s.share}
                          perPiece={financialInvalid ? '—' : cur(s.amount / T.pcs)}
                          on={distHover === s.key}
                          onHover={setDistHover}
                        />
                      ))}
                    </section>
                  )}

                  {distSlices.cats.length > 0 && (
                    <section className="pp-dist-grp">
                      <header className="pp-dist-grp-h">
                        <span className="pp-dist-grp-t">
                          تكاليف التشغيل
                          <span className="pp-dist-grp-s" dir="ltr">
                            <MoneyAmount plain value={distSlices.cats.reduce((s, x) => s + x.amount, 0)} /> ·{' '}
                            {fmtPct(distSlices.cats.reduce((s, x) => s + x.share, 0))}
                          </span>
                        </span>
                        <span className="pp-dist-col">القيمة</span>
                        <span className="pp-dist-col">النسبة</span>
                      </header>
                      {distSlices.cats.map((s) => (
                        <DistRow2
                          key={s.key}
                          id={s.key}
                          name={s.name}
                          color={s.color}
                          amount={s.amount}
                          share={s.share}
                          perPiece={financialInvalid ? '—' : cur(s.amount / T.pcs)}
                          on={distHover === s.key}
                          onHover={setDistHover}
                        />
                      ))}
                    </section>
                  )}
                </div>
              </>
            )}
          </div>)}

          </div>
        </Card>
        </>
        )}
      </div>


      {showOutputs && showPresentation && (
      <>
      {/* ═══ زر + بريزنتيشن خطوات التسعير (قسم مستقل) ═══ */}
      <Button
        bare
        type="button"
        className={`pp-pres-open ${isDown ? 'is-loss' : 'is-profit'}`}
        onClick={() => setPresOpen((v) => !v)}
      >
        {presOpen ? <ChevronUp size={19} /> : <Sparkles size={19} />}
        {presOpen ? 'إخفاء بريزنتيشن خطوات التسعير' : 'اعرض بريزنتيشن خطوات التسعير'}
      </Button>

      {presOpen && (
        <Presentation
          T={T}
          image={image}
          opRows={opRowsForPres}
          categoryOrder={categoryOrder}
          materials={materials}
          unitLabel={unitLabel}
          formulaMeta={formulaMeta}
          exportToken={exportToken}
          pcsInvalid={pcsInvalid}
          materialsInvalid={materialsInvalid}
          onClose={() => setPresOpen(false)}
        />
      )}
      </>
      )}
    </div></PricingSectionAccent.Provider>
  );
});

/* ═════════ src/components/formula/SectionFilterGallery.tsx (مدمج) ═════════ */
function subscribeDesign__SectionFilterGallery(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FILTER_DESIGN_STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('bravo:filter-design-changed', onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('bravo:filter-design-changed', onChange);
  };
}

function getDesignSnapshot__SectionFilterGallery(): number {
  try {
    const raw = window.localStorage.getItem(FILTER_DESIGN_STORAGE_KEY);
    const n = raw ? parseInt(raw, 10) : 9;
    return FILTER_DESIGNS.some((d) => d.id === n) ? n : (FILTER_DESIGNS[0]?.id ?? 9);
  } catch {
    return FILTER_DESIGNS[0]?.id ?? 9;
  }
}

const getServerDesignSnapshot__SectionFilterGallery = () => FILTER_DESIGNS[0]?.id ?? 9;

/** التصميم المختار حالياً — يُحفظ محلياً ليُستخدم في فلتر الأقسام */
export function useSectionFilterDesign() {
  const design = useSyncExternalStore(
    subscribeDesign__SectionFilterGallery,
    getDesignSnapshot__SectionFilterGallery,
    getServerDesignSnapshot__SectionFilterGallery,
  );

  const setDesign = (n: number) => {
    const safe = FILTER_DESIGNS.some((d) => d.id === n) ? n : (FILTER_DESIGNS[0]?.id ?? 9);
    try {
      window.localStorage.setItem(FILTER_DESIGN_STORAGE_KEY, String(safe));
      window.dispatchEvent(new Event('bravo:filter-design-changed'));
    } catch {
      /* ignore */
    }
  };

  return { design, setDesign };
}

interface SectionImageFilterProps {
  design: number;
  value: string;
  onChange: (id: string) => void;
  categories?: FilterCategory[];
  showResult?: boolean;
}

/** All category filters use one shared strip; legacy design ids are retained for compatibility. */
export function SectionImageFilter({ value, onChange, categories = FILTER_CATEGORIES }: SectionImageFilterProps) {
  return <CategoryFilterStrip options={categories.map(c => ({ id:c.id, label:c.label, count:c.count, image:c.image }))} value={value} onChange={onChange} />;
}

/** معرض التصاميم العشرة — يظهر داخل قسم العطور، ورقم كل تصميم ظاهر للمستخدم */
export function SectionFilterGallery({
  title = 'تصاميم فلتر الأقسام',
}: {
  title?: string;
}) {
  const { design: chosen, setDesign } = useSectionFilterDesign();
  const [active, setActive] = React.useState<Record<number, string>>(() =>
    Object.fromEntries(FILTER_DESIGNS.map((d) => [d.id, 'all'])),
  );

  return (
    <div className="sfg-root">
      <header className="sfg-hero">
        <span className="sfg-hero-icon">
          <LayoutGrid size={22} />
        </span>
        <div>
          <h2>{title}</h2>
          <p>التصميم المختار لفلتر التركيبات حسب القسم؛ كل قسم له صورة واضحة واسمه وعدّاده.</p>
        </div>
        <span className="sfg-hero-badge">{String(chosen).padStart(2, '0')}</span>
      </header>

      <div className="sfg-grid">
        {FILTER_DESIGNS.map((d) => (
          <section
            key={d.id}
            className={`sfg-card${chosen === d.id ? ' is-chosen' : ''}`}
            data-design={d.id}
          >
            <div className="sfg-card-head">
              <span className="sfg-num">{String(d.id).padStart(2, '0')}</span>
              <div className="sfg-card-title">
                <h3>{d.title}</h3>
                <p>{d.desc}</p>
              </div>
              <Button
                bare
                type="button"
                className={`sfg-choose${chosen === d.id ? ' is-chosen' : ''}`}
                onClick={() => setDesign(d.id)}
              >
                {chosen === d.id ? (
                  <>
                    <Check size={15} /> مختار
                  </>
                ) : (
                  'اختيار'
                )}
              </Button>
            </div>
            <div className="sfg-card-body">
              <SectionImageFilter
                design={d.id}
                value={active[d.id] ?? 'all'}
                onChange={(id) => setActive((prev) => ({ ...prev, [d.id]: id }))}
              />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// تصدير اسمي موازي للاسم الافتراضي — يصلح استيراد FormulasView.tsx للصيغة { SectionFilterGallery }
