'use client';
/* ═══ prim المركزي — ملفات مدموجة في primitives.tsx (بانر باسم كل ملف أصلي). ═══ */

import { AlertTriangle, ArrowRight, ArrowUpDown, Award, Barcode, Boxes, Building2, Calendar, CalendarDays, Check, CheckCircle, CheckCircle2, CheckSquare, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Clock, Coins, Crown, DollarSign, Download, Droplets, Edit, Eye, FlaskConical, Hash, Image as ImageIcon, Info, Layers, Layers3, LayoutGrid, List, Loader2, type LucideIcon, Mail, MapPin, Medal, MoreVertical, Package, Pencil, Percent, Phone, Printer, RefreshCw, RotateCcw, Ruler, Scale, Search, Smile, Square, StickyNote, Store, Tag, Trash2, Truck, Upload, UserRound, Wallet, Weight, X, XCircle } from 'lucide-react';
import { Archive, ArrowDownLeft, ArrowDownRight, ArrowLeftRight, ArrowUpRight, Banknote, BarChart3, Beaker, Bell, BookOpen, BookText, Building, Calculator, CalendarClock, ClipboardList, CreditCard, Factory, FileBarChart2, FileCheck2, FileEdit, FileSpreadsheet, FileText, Filter, Globe, Globe2, GraduationCap, History, Home, Hourglass, Landmark, ListChecks, ListOrdered, ListTree, LockKeyhole, LogOut, Megaphone, MonitorSmartphone, PackageCheck, Palette, PercentCircle, Play, PlayCircle, Plus, PlusCircle, Receipt, ReceiptText, Save, ScanBarcode, SearchX, Settings, Sheet, Shield, ShieldAlert, ShieldCheck, ShoppingBag, ShoppingCart, SlidersHorizontal, Smartphone, Sparkles, Star, Tags, Target, TrendingDown, TrendingUp, UnlockKeyhole, User, UserPlus, Users, Warehouse, Zap } from 'lucide-react';
import { type CardCtx, type FieldSchema, type FieldValue, type ProductData, type TableActionKind, categoryColorFor, registerFieldLayout, tableActionKind } from '@/design/primitives-utils';
import { CONTROL_EVENT, P, fieldIconFor, labelHasIcon, policyPageSize, readPolicy } from '@/design/system';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { type RefObject, type TextareaHTMLAttributes, createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { headerGradient } from '@/components/shell';
import { TabsDock } from '@/components/shell';
import { MODULE_COLORS, type SectionId, moduleCssVars } from '@/config/sections';
import { QM_COLORS } from '@/design/palette/screens/core';
import { DEFAULT_CURRENCY_SYMBOL, currencyFlagCountry, getProgramCurrencyCode, refresh as refreshCurrencies } from '@/lib/core';
import { detailSurface } from '@/lib/core';
import { currencySymbol, formatDate, formatPercent, useCurrencyStyle } from '@/lib/core';
import { processImageUpload } from '@/lib/core';
import { UNIT_CATEGORY_LABELS, getUnits } from '@/lib/core';
import { useNotificationColorMode } from '@/lib/core';
import { formatDigits, formatNumberInput, formatNumber as formatNumber__Text, leanDecimals, normalizeNumberInput, parseLocalizedNumber } from '@/lib/core';
import { type QualityDef, getQuality, loadQualities } from '@/lib/core';
import { sectionHref } from '@/lib/core';
import { UNIT_KG } from '@/lib/units';
import { formatNumber } from '@/lib/core';
import { Overlay, cardStyle } from '@/design/blocks';
import { DESIGN_STORAGE_KEY, PRODUCT_DESIGNS, PRODUCT_GRID, loadProductDesign, saveProductDesign, type ProductDesignId } from '@/design/primitives-utils';
import { Alert, type AlertTone } from '@/design/system';

export { Alert } from '@/design/system';
export { PRODUCT_GRID, PRODUCT_DESIGNS, DESIGN_STORAGE_KEY, loadProductDesign, saveProductDesign } from '@/design/primitives-utils';
export { Chips as FilterChips };
/* ═════════ src/design/primitives/Field.tsx (مدمج) ═════════ */
/**
 * Canonical form-control primitives. Implementations live in ./field/* (verbatim
 * originals); legacy `@/components/ui` paths are compatibility facades.
 */













/* ═════════ src/design/form/FormRenderer.tsx (مدمج) ═════════ */
export interface FormRendererProps {
  fields: readonly FieldSchema[];
  /** Controlled values keyed by FieldSchema.name. */
  values?: Readonly<Record<string, FieldValue>>;
  onChange?: (name: string, value: FieldValue) => void;
  className?: string;
  /** Render fields without an extra wrapper when the caller owns the layout. */
  rootless?: boolean;
}

function hasOwnValue(
  values: Readonly<Record<string, FieldValue>> | undefined,
  key: string,
): boolean {
  return !!values && Object.prototype.hasOwnProperty.call(values, key);
}

function numericValue(value: FieldValue): string | number {
  return typeof value === 'number' || typeof value === 'string' ? value : '';
}

function stringValue(value: FieldValue): string {
  return value == null ? '' : String(value);
}

function resolveCurrencySymbol(currencyId: string | undefined): string | undefined {
  if (!currencyId) return undefined;
  const normalized = currencyId.toUpperCase();
  const currency = refreshCurrencies().find(
    (item) => item.id === currencyId || item.code.toUpperCase() === normalized,
  );
  return currency?.symbol ?? currencySymbol(currencyId);
}

function ControlStateBoundary({
  disabled,
  readOnly,
  children,
}: {
  disabled?: boolean;
  readOnly?: boolean;
  children: React.ReactNode;
}) {
  if (!disabled && !readOnly) return <>{children}</>;
  return (
    <fieldset disabled className="contents">
      {children}
    </fieldset>
  );
}

function supportsControlId(control: FieldSchema['control']): boolean {
  return control === 'text' || control === 'number' || control === 'date' || control === 'datetime';
}

/** Data-driven form renderer that delegates every control to canonical UI components. */
export function FormRenderer({ fields, values, onChange, className, rootless = false }: FormRendererProps) {
  const [uncontrolledValues, setUncontrolledValues] = React.useState<Record<string, FieldValue>>(() => {
    const initial: Record<string, FieldValue> = {};
    fields.forEach((field) => {
      if (field.value !== undefined) initial[field.name] = field.value;
    });
    return initial;
  });

  const emitChange = (field: FieldSchema, value: FieldValue) => {
    if (!hasOwnValue(values, field.name)) {
      setUncontrolledValues((current) => ({ ...current, [field.name]: value }));
    }
    field.onChange?.(value);
    onChange?.(field.name, value);
  };

  const renderedFields = fields.map((field) => {
        const controlled = hasOwnValue(values, field.name);
        const value = controlled
          ? values?.[field.name]
          : hasOwnValue(uncontrolledValues, field.name)
            ? uncontrolledValues[field.name]
            : field.value;
        const controlId = field.id ?? field.name;
        const selectOptions: SelectOption[] = (field.options ?? []).map((option) => ({
          value: option.value,
          label: option.label,
          color: option.color,
          disabled: option.disabled,
        }));

        let control: React.ReactNode = null;
        switch (field.control) {
          case 'text':
            control = (
              <TextField
                id={controlId}
                name={field.name}
                label={field.label}
                hint={field.hint}
                error={field.error}
                required={field.required}
                type={field.inputType ?? 'text'}
                value={stringValue(value)}
                placeholder={field.placeholder}
                disabled={field.disabled}
                readOnly={field.readOnly}
                className={field.controlClassName}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'number':
            control = (
              <NumberField
                id={controlId}
                name={field.name}
                value={numericValue(value)}
                placeholder={field.placeholder}
                required={field.required}
                disabled={field.disabled}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'money':
            control = (
              <MeasureField
                value={numericValue(value)}
                onChange={(nextValue) => emitChange(field, nextValue)}
                badge="currency"
                currencySymbol={field.currencySymbol ?? resolveCurrencySymbol(field.currencyId)}
                accent={field.accent}
                placeholder={field.placeholder}
                readOnly={field.readOnly}
              />
            );
            break;
          case 'measure':
            control = (
              <MeasureField
                value={numericValue(value)}
                onChange={(nextValue) => emitChange(field, nextValue)}
                badge="unit"
                unitId={field.unitId}
                unitSymbol={field.unitSymbol}
                unitType={field.unitType}
                accent={field.accent}
                placeholder={field.placeholder}
                readOnly={field.readOnly}
              />
            );
            break;
          case 'select':
            control = (
              <Select
                options={selectOptions}
                value={stringValue(value)}
                placeholder={field.placeholder}
                disabled={field.disabled}
                searchable={field.searchable}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'date':
          case 'datetime':
            control = (
              <DateTimePicker
                id={controlId}
                name={field.name}
                mode={field.control === 'date' ? 'date' : 'datetime'}
                value={stringValue(value)}
                placeholder={field.placeholder}
                required={field.required}
                disabled={field.disabled}
                ariaLabel={field.ariaLabel ?? (typeof field.label === 'string' ? field.label : undefined)}
                min={field.min}
                max={field.max}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'toggle':
            control = (
              <Switch
                label={typeof field.label === 'string' ? field.label : undefined}
                checked={value === true}
                disabled={field.disabled}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'checkbox':
            control = (
              <Checkbox
                label={typeof field.label === 'string' ? field.label : undefined}
                checked={value === true}
                disabled={field.disabled}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
        }

        if (field.control === 'text') {
          return (
            <React.Fragment key={field.name}>
              {control}
            </React.Fragment>
          );
        }

        return (
          <Field
            key={field.name}
            label={field.control === 'toggle' || field.control === 'checkbox' ? undefined : field.label}
            htmlFor={supportsControlId(field.control) ? controlId : undefined}
            error={field.error}
            hint={field.hint}
            required={field.required}
            className={field.className}
          >
            <ControlStateBoundary disabled={field.disabled} readOnly={field.readOnly}>
              {control}
            </ControlStateBoundary>
          </Field>
        );
  });

  if (rootless) return <React.Fragment>{renderedFields}</React.Fragment>;

  return <div className={className}>{renderedFields}</div>;
}

/* ═════════ src/design/primitives/badgeTone.ts (مدمج) ═════════ */
/** fallback كهرماني غامق — واضح على أي خلفية فاتحة */
const SAFE_FALLBACK = P['b45309'];

/** fallback تدرّجي للّون لما يبقى متغيّر CSS (بنفسه مش قابل للقراءة هنا) */
const FALLBACK_TONE = 'var(--sc, var(--badge-fallback))';

/**
 * أبيض على أبيض: لو لون الكارت فاتح جداً (أبيض/رمادي/بيج فاتح)
 * نرجع لكهرماني غامق، عشان الشارة تفضل مقروءة.
 */
function isTooLight(color: string): boolean {
  const v = String(color || '').trim();
  if (!v) return true;
  const m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  let r = 0;
  let g = 0;
  let b = 0;
  if (m) {
    r = parseFloat(m[1]);
    g = parseFloat(m[2]);
    b = parseFloat(m[3]);
  } else if (v.startsWith('#')) {
    let h = v.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (h.length < 6) return true;
    r = parseInt(h.slice(0, 2), 16);
    g = parseInt(h.slice(2, 4), 16);
    b = parseInt(h.slice(4, 6), 16);
  } else {
    /* متغيّر CSS أو لون مسمّى — مش بنعرف فاتح ولا غامق، فنRespectه */
    return false;
  }
  /* سطوع نسبي: تحت ≈ 0.62 = فاتح جداً */
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

/**
 * يدور على لون الكارت الحقيقي: أقرب سلف متحكم فيه بلون صريح.
 * الكروت بتحدّد ألوانها inline في الـstyle، فأقرب عنصر عليه
 * `--sc` inline هو لون الكارت. الـ[قسم] أبعد مستوى وبنخليه آخر حل.
 */
function resolveCardTone(el: HTMLElement | null): string | null {
  let node: HTMLElement | null = el;
  let guard = 0;
  while (node && guard < 40) {
    const inline = node.style && node.style.getPropertyValue('--sc');
    if (inline && inline.trim()) return inline.trim();
    node = node.parentElement;
    guard += 1;
  }
  return null;
}

/**
 * قاعدة لون الشارات الموحّدة (عملة + وحدة قياس) — ثابتة في البرنامج كله:
 *   1) accent الصريح            — أولوية قصوى
 *   2) لون الكارت نفسه         — المتغيّر الحقيقي
 *   3) var(--sc) لون القسم      — fallback متوافق
 *   4) كهرماني غامق             — لو بره أي قسم
 * الاستثناء الوحيد: الأبيض على الأبيض (لون كارت فاتح جداً).
 */
export function useBadgeTone(accent: string | undefined, ref: React.RefObject<HTMLElement | null>) {
  const [tone, setTone] = React.useState<string>(accent || FALLBACK_TONE);

  React.useEffect(() => {
    const apply = () => {
      if (accent) {
        setTone(accent);
        return;
      }
      const cardTone = resolveCardTone(ref.current);
      if (cardTone) {
        setTone(isTooLight(cardTone) ? SAFE_FALLBACK : cardTone);
        return;
      }
      setTone(FALLBACK_TONE);
    };
    /* تأجيل التحديث لرسمة الإطار التالي حتى لا نُحدّث الحالة داخل الـeffect مباشرة */
    const raf = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(raf);
  }, [accent, ref]);

  return tone;
}

/** تدرّج موحّد للشارتين — نفس معادلة rm-status-pill:
    طرف فاتح (70% لون + أبيض) ← اللون الأساسي ← طرف عميق (82% لون + أسود) */
export function badgeGradient(tone: string, angle = 135) {
  return `linear-gradient(${angle}deg, color-mix(in srgb, ${tone} 70%, var(--p-ffffff)) 0%, ${tone} 62%, color-mix(in srgb, ${tone} 82%, var(--p-000000)) 100%)`;
}

/* ═════════ src/design/primitives/Badge.tsx (مدمج) ═════════ */
/**
 * لغة عرض شارة العملة (currencyBadgeLanguage):
 * auto/ar = رمز العملة العربي الحالي، en/fr = كود العملة (EGP/USD).
 * القراءة من السياسة مرة واحدة + إبطال الكاش عند أي تغيير في التحكم المركزي
 * حتى لا تتكرر قراءة localStorage في كل شارة من آلاف الشارات.
 */
let cachedBadgeLang: string | null = null;
function getBadgeLang(): string {
  if (cachedBadgeLang === null) {
    const raw = readPolicy().currency_units?.currencyBadgeLanguage?.value;
    cachedBadgeLang = typeof raw === 'string' ? raw : 'auto';
  }
  return cachedBadgeLang;
}
if (typeof window !== 'undefined') {
  window.addEventListener(CONTROL_EVENT, () => {
    cachedBadgeLang = null;
  });
}
function subscribeBadgeLang(onChange: () => void): () => void {
  window.addEventListener(CONTROL_EVENT, onChange);
  return () => window.removeEventListener(CONTROL_EVENT, onChange);
}

/**
 * Canonical Badge primitive family — the single source for every badge variant
 * (status / currency / unit / vc-tag). Implementations are the originals moved
 * verbatim so public APIs and rendered markup stay identical. Legacy
 * `@/components/ui` paths are compatibility facades that re-export from here.
 */

/** شارة الحالة الأساسية الموحّدة — نفس StatusBadge في جدول الخامات */
export function RMStatusPill({
  bg,
  border,
  children,
}: {
  bg: string;
  border: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className="bravo-badge rm-status-pill"
      data-badge-kind="status"
      style={{
        ['--pill-bg' as string]: bg,
        ['--badge-tone' as string]: bg,
        ['--pill-border' as string]: border,
        /* على مقاس النص كاملًا بلا انكماش/قصّ — نفس عقد الجلد المركزي */
        whiteSpace: 'nowrap',
        overflowWrap: 'normal',
        wordBreak: 'normal',
        width: 'max-content',
        minWidth: 'max-content',
        maxWidth: 'none',
      }}
    >
      {children}
    </span>
  );
}
/** Checklist conditions use the same central skin as every program badge. */
export function RequirementBadge({ met, label, tone }: { met: boolean; label: string; tone?: string }) {
  const resolvedTone = tone ?? (met ? 'var(--ds-theme-badge-green-bg)' : 'var(--ds-flat-amber-action)');
  return (
    <RMStatusPill bg={resolvedTone} border={resolvedTone}>
      {met ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <X size={14} strokeWidth={3} aria-hidden="true" />}
      <span>{label}</span>
    </RMStatusPill>
  );
}

/* ألوان الحالات تُقرأ من المصادر المركزية (tokens.css) فقط — لا قيم محلية. */
const TONES = {
  neutral: { bg: 'var(--ds-theme-badge-neutral-bg)', border: 'var(--ds-theme-badge-neutral-border)' },
  blue: { bg: 'var(--ds-theme-badge-blue-bg)', border: 'var(--ds-theme-badge-blue-border)' },
  indigo: { bg: 'var(--ds-theme-badge-indigo-bg)', border: 'var(--ds-theme-badge-indigo-border)' },
  green: { bg: 'var(--ds-theme-badge-green-bg)', border: 'var(--ds-theme-badge-green-border)' },
  /* كهرمان التركيبات الداكن الثابت — للحالات: تحت الاختبار */
  testAmber: { bg: 'var(--ds-theme-badge-test-amber-bg)', border: 'var(--ds-theme-badge-test-amber-border)' },
  amber: { bg: 'var(--ds-theme-badge-amber-bg)', border: 'var(--ds-theme-badge-amber-border)' },
  orange: { bg: 'var(--ds-theme-badge-orange-bg)', border: 'var(--ds-theme-badge-orange-border)' },
  red: { bg: 'var(--ds-theme-badge-red-bg)', border: 'var(--ds-theme-badge-red-border)' },
} as const;

type Tone = keyof typeof TONES;

/**
 * خريطة كل الحالات المستخدمة في الشاشات — المصدر الوحيد الجدير بالتعديل.
 * لو جات حالة مش معروفة بترجع رمادية مع نص الحالة نفسه.
 */
const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  /* ==== فواتير / مبيعات ==== */
  draft: { label: 'مسودة', tone: 'neutral' },
  confirmed: { label: 'مؤكدة', tone: 'blue' },
  paid: { label: 'مدفوعة', tone: 'green' },
  partially_paid: { label: 'مدفوعة جزئياً', tone: 'amber' },
  cancelled: { label: 'ملغية', tone: 'red' },
  /* ==== حالات التصنيع ==== */
  awaiting_stock: { label: 'بانتظار المخزون', tone: 'amber' },
  ready: { label: 'جاهز', tone: 'green' },
  shortage: { label: 'ناقص مواد', tone: 'red' },
  paused: { label: 'متوقف', tone: 'amber' },
  /* ==== إنتاج ==== */
  planned: { label: 'مخطط', tone: 'indigo' },
  in_progress: { label: 'جاري التصنيع', tone: 'orange' },
  quality_check: { label: 'فحص الجودة', tone: 'blue' },
  completed: { label: 'مكتمل', tone: 'green' },
  /* ==== مخزون / مواد خام ==== */
  available: { label: 'متوفر', tone: 'green' },
  in_stock: { label: 'متوفر', tone: 'green' },
  low_stock: { label: 'مخزون منخفض', tone: 'amber' },
  out_of_stock: { label: 'نفذ المخزون', tone: 'red' },
  'مخزون منخفض': { label: 'مخزون منخفض', tone: 'amber' },
  'نفذ المخزون': { label: 'نفذ المخزون', tone: 'red' },
  Available: { label: 'متوفر', tone: 'green' },
  'Low Stock': { label: 'مخزون منخفض', tone: 'amber' },
  'Out of Stock': { label: 'نفذ المخزون', tone: 'red' },
  /* ==== ديون ==== */
  normal: { label: 'سداد منتظم', tone: 'green' },
  warning: { label: 'متأخر', tone: 'amber' },
  critical: { label: 'حرج', tone: 'red' },
  unpaid: { label: 'غير مسدد', tone: 'neutral' },
  partial: { label: 'جزئي', tone: 'amber' },
  overdue: { label: 'متأخر', tone: 'red' },
  /* ==== تركيبات (ألوان ثابتة موحدة: معتمدة خضراء / تحت الاختبار كهرمانية / مسودة رمادية / مؤرشفة زرقاء) ==== */
  testing: { label: 'تحت الاختبار', tone: 'testAmber' },
  approved: { label: 'معتمدة', tone: 'green' },
  archived: { label: 'مؤرشفة', tone: 'blue' },
  obsolete: { label: 'ملغاة', tone: 'red' },
  /* ==== عام / أشكال نصية ==== */
  active: { label: 'نشط', tone: 'green' },
  inactive: { label: 'غير نشط', tone: 'neutral' },
  /* ==== أشكال عربية تُستخدم مباشرة في الشاشات ==== */
  متوفر: { label: 'متوفر', tone: 'green' },
  متاح: { label: 'متاح', tone: 'green' },
  نشط: { label: 'نشط', tone: 'green' },
  'غير نشط': { label: 'غير نشط', tone: 'neutral' },
  مدفوع: { label: 'مدفوع', tone: 'green' },
  مدفوعة: { label: 'مدفوعة', tone: 'green' },
  'تم الدفع': { label: 'مدفوعة', tone: 'green' },
  'تم التحصيل': { label: 'مدفوعة', tone: 'green' },
  'مدفوع جزئياً': { label: 'مدفوعة جزئياً', tone: 'amber' },
  'مدفوعة جزئياً': { label: 'مدفوعة جزئياً', tone: 'amber' },
  مؤكد: { label: 'مؤكدة', tone: 'blue' },
  مؤكدة: { label: 'مؤكدة', tone: 'blue' },
  منخفض: { label: 'مخزون منخفض', tone: 'amber' },
  معتمدة: { label: 'معتمدة', tone: 'green' },
  'تحت الاختبار': { label: 'تحت الاختبار', tone: 'testAmber' },
  مؤرشفة: { label: 'مؤرشفة', tone: 'blue' },
  مكتمل: { label: 'مكتمل', tone: 'green' },
  مخطط: { label: 'مخطط', tone: 'indigo' },
  جاري: { label: 'جاري التصنيع', tone: 'orange' },
  'فحص الجودة': { label: 'فحص الجودة', tone: 'blue' },
  ملغية: { label: 'ملغية', tone: 'red' },
  ملغي: { label: 'ملغية', tone: 'red' },
  ملغاة: { label: 'ملغاة', tone: 'red' },
  متأخر: { label: 'متأخر', tone: 'amber' },
  حرج: { label: 'حرج', tone: 'red' },
  'سداد منتظم': { label: 'سداد منتظم', tone: 'green' },
  جزئي: { label: 'جزئي', tone: 'amber' },
  'غير مسدد': { label: 'غير مسدد', tone: 'neutral' },
  منتهي: { label: 'منتهي', tone: 'green' },
  متقدم: { label: 'متقدم', tone: 'green' },
  متوسط: { label: 'متوسط', tone: 'amber' },
  مبتدئ: { label: 'مبتدئ', tone: 'green' },
  'قيد التجربة': { label: 'قيد التجربة', tone: 'amber' },
  'قيد الانتظار': { label: 'قيد الانتظار', tone: 'amber' },
  'قيد المعالجة': { label: 'قيد المعالجة', tone: 'amber' },
  مستحق: { label: 'مستحق', tone: 'amber' },
  ضعيف: { label: 'ضعيف', tone: 'neutral' },
  جيد: { label: 'جيد', tone: 'green' },
};

export function StatusBadge({
  status,
  label,
  tone,
  className,
}: {
  status?: string | null;
  /** نص مخصص يتخطّى خريطة الحالات */
  label?: React.ReactNode;
  /** لون مخصص يتخطّى الخريطة */
  tone?: Tone | 'custom';
  className?: string;
}) {
  if (label !== undefined && tone && tone !== 'custom') {
    const t = TONES[tone];
    return (
      <RMStatusPill bg={t.bg} border={t.border}>
        {label}
      </RMStatusPill>
    );
  }
  if (label !== undefined) {
    return (
      <RMStatusPill bg="var(--ds-theme-badge-neutral-bg)" border="var(--ds-theme-badge-neutral-border)">
        {label}
      </RMStatusPill>
    );
  }
  const hit = STATUS_MAP[String(status ?? '')];
  if (!hit) {
    return (
      <RMStatusPill bg="var(--ds-theme-badge-neutral-bg)" border="var(--ds-theme-badge-neutral-border)">
        {status ?? '—'}
      </RMStatusPill>
    );
  }
  const t = TONES[hit.tone];
  return (
    <RMStatusPill bg={t.bg} border={t.border}>
      {hit.label}
    </RMStatusPill>
  );
}

/** Carrier alias for the unified `Badge` public name. */
export const Badge = StatusBadge;

/** يجلب رمز عملة البرنامج بأمان مع التصيير */
export function useCurrencySymbol(defaultSymbol = DEFAULT_CURRENCY_SYMBOL) {
  const [symbol, setSymbol] = React.useState(defaultSymbol);
  React.useEffect(() => {
    let t: number | undefined;
    const sync = () => {
      const list = refreshCurrencies();
      const code = getProgramCurrencyCode();
      const cur =
        list.find((c) => c.code.toUpperCase() === code.toUpperCase()) ||
        list.find((c) => c.isDefault) ||
        list[0];
      if (cur) {
        const sym = cur.symbol || cur.code;
        window.clearTimeout(t);
        t = window.setTimeout(() => setSymbol(sym), 0);
      }
    };
    sync();
    /* يتحدّث لما الإعدادات تتزامن من الخادم أو العملة تتغيّر */
    window.addEventListener('bravo:currency-changed', sync);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('bravo:currency-changed', sync);
    };
  }, []);
  return symbol;
}

/**
 * شارة عملة موحّدة — نفس قالب وحدة القياس بالحرف.
 */
export function CurrencyBadge({
  symbol,
  size = 'md',
  className,
  accent,
  variant,
}: {
  symbol?: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  accent?: string;
  /** badge = شارة لامعة بارزة؛ text = رمز عملة نصي صغير بجانب الرقم (.currency-badge--text).
    عند عدم التمرير: يأتي الشكل من إعداد «شكل عرض العملة» المركزي (currencyDisplay). */
  variant?: 'badge' | 'text';
}) {
  const autoSymbol = useCurrencySymbol(symbol || currencySymbol());
  const badgeLang = React.useSyncExternalStore(subscribeBadgeLang, getBadgeLang, () => 'auto');
  const showCode = badgeLang === 'en' || badgeLang === 'fr';
  const currencyStyle = useCurrencyStyle();
  const effVariant = variant ?? currencyStyle;
  const display = symbol || (showCode ? getProgramCurrencyCode() : autoSymbol) || currencySymbol();
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const tone = useBadgeTone(accent, ref);

  return (
    <span
      ref={ref}
      className={`bravo-badge currency-badge currency-badge-${size}${effVariant === 'text' ? ' currency-badge--text' : ''}${className ? ` ${className}` : ''}`}
      data-badge-kind="currency"
      style={
        {
          ...(accent ? { ['--sc' as string]: accent } : null),
          ['--badge-tone' as string]: tone,
        } as React.CSSProperties
      }
    >
      <span className="currency-badge-label">{display}</span>
    </span>
  );
}

export type UnitVisualCategory = 'weight' | 'volume' | 'count' | 'percentage' | 'unknown';

/** يحوّل رمز فئة الوحدة إلى فئة بصرية */
export function resolveUnitVisualCategory(type?: string | null): UnitVisualCategory {
  switch ((type || '').trim().toLowerCase()) {
    case 'weight':
      return 'weight';
    case 'volume':
      return 'volume';
    case 'piece':
    case 'count':
      return 'count';
    case 'percentage':
    case 'percent':
      return 'percentage';
    default:
      return 'unknown';
  }
}

export interface UnitCategoryVisualMeta {
  label: string;
  to?: string;
  from?: string;
  icon: React.ReactNode;
}

export const UNIT_VISUAL_META: Record<UnitVisualCategory, UnitCategoryVisualMeta> = {
  weight: { label: 'وزن', icon: <Weight size={15} /> },
  volume: { label: 'حجم', icon: <Droplets size={15} /> },
  count: { label: 'عدد', icon: <Hash size={15} /> },
  percentage: { label: 'نسبة مئوية', icon: <Percent size={15} /> },
  unknown: { label: 'وحدة', icon: <Ruler size={15} /> },
} as Record<UnitVisualCategory, UnitCategoryVisualMeta>;

export function unitCategoryVisual(type?: string | null): UnitCategoryVisualMeta {
  return UNIT_VISUAL_META[resolveUnitVisualCategory(type)];
}

/** أيقونة الفئة بنفس نسبة حجم الشارة */
function sizedIcon(icon: React.ReactNode, size: 'xs' | 'sm' | 'md') {
  const px = size === 'xs' ? 13 : size === 'md' ? 16 : 14;
  return React.isValidElement(icon)
    ? React.cloneElement(icon as React.ReactElement<{ size?: number | string }>, { size: px })
    : icon;
}

/** شارة وحدة القياس — بنفس هوية شاشة إدارة وحدات القياس */
export function UnitBadge({
  symbol,
  unitType,
  label,
  className,
  size = 'sm',
  accent,
}: {
  symbol?: string | null;
  unitType?: string | null;
  label?: string | null;
  className?: string;
  size?: 'xs' | 'sm' | 'md';
  accent?: string;
}) {
  const meta = unitCategoryVisual(unitType);
  const txt = label ? `${label} ` : '';
  const sizeCls = `unit-badge-${size}`;
  const gap = size === 'xs' ? 'var(--p-rem-0-4)' : size === 'md' ? 'var(--p-rem-0-6)' : 'var(--p-rem-0-5)';
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const tone = useBadgeTone(accent, ref);
  const icon = sizedIcon(meta.icon, size);
  return (
    <span
      ref={ref}
      className={`bravo-badge unit-badge ${sizeCls} ${className || ''}`}
      data-badge-kind="unit"
      style={{
        ...(accent ? { ['--sc' as string]: accent } : null),
        ['--badge-tone' as string]: tone,
      }}
    >
      <span className="unit-badge-content" style={{ gap }}>
        <span style={{ display: 'inline-flex', flexShrink: 0 }}>{icon}</span>
        <span dir="auto">{txt}{symbol || '—'}</span>
      </span>
    </span>
  );
}

/** VcTag — وسم معرّف مستقر لعنصر فردي (Instance-level override). */
export function VcTag({ id, children, className = '' }: { id: string; children: React.ReactNode; className?: string }) {
  return (
    <span data-vc-id={id} className={className} style={{ display: 'contents' }}>
      {children}
    </span>
  );
}

/* ═════════ src/design/primitives/Button.tsx (مدمج) ═════════ */
/**
 * Canonical Button primitive family — execution lives in one place only.
 *
 * `Button` / `ActionButton` / `HeaderActionButton` are thin typed wrappers around
 * the single `ButtonPrimitive` below. The `mode` prop selects the family branch;
 * every branch keeps the exact markup, inline styles and classNames of the
 * original implementation so no consumer's visuals change.
 *
 * Hover/idle لهذه الأزرار انتقل إلى src/design/motion.css — لا useState ولا أنماط
 * حركة مكتوبة هنا؛ كل مدة/منحنى/رفع يُقرأ من --ds-* (src/design/tokens.css).
 */

export type ActionTone = 'primary' | 'save' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/* قوالب الأزرار الخاصة: back = رجوع، row = إجراء صف جدول، save = حفظ، bar = شريط عرض، hero = زر البانر */
type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'outline' | 'ghost' | 'danger' | 'success' | 'back' | 'row' | 'save' | 'bar' | 'hero';
type ButtonSize = 'sm' | 'md' | 'lg';
type HeaderVariant = 'solid' | 'ghost' | 'danger';
type ButtonMode = 'standard' | 'action' | 'header';

/** المواصفات الموحّدة لعائلة الأزرار — كل خصائص الفروع في مكان واحد. */
interface ButtonPrimitiveProps {
  mode: ButtonMode;
  children?: React.ReactNode;
  onClick?: ((e: React.MouseEvent<HTMLButtonElement>) => void) | (() => void);
  href?: string;
  type?: 'button' | 'submit' | 'reset';
  variant?: ButtonVariant | HeaderVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  bare?: boolean;
  style?: React.CSSProperties;
  title?: string;
  ariaLabel?: string;
  role?: string;
  ariaSelected?: boolean;
  ariaExpanded?: boolean;
  ariaPressed?: boolean | 'mixed';
  ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false' | boolean;
  tabIndex?: number;
  buttonRef?: React.Ref<HTMLButtonElement>;
  ariaHasPopup?: 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog' | boolean;
  ariaControls?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
  onMouseDown?: React.MouseEventHandler<HTMLButtonElement>;
  onMouseUp?: React.MouseEventHandler<HTMLButtonElement>;
  onPointerDown?: React.PointerEventHandler<HTMLButtonElement>;
  dataAttrs?: Record<string, string | undefined>;
  /** فرع ActionButton */
  tone?: ActionTone;
  /** فرع HeaderActionButton */
  label?: string;
  color?: string;
  colorLight?: string;
  index?: number;
  active?: boolean;
  iconOnly?: boolean;
  gradient?: boolean;
  gradientIcon?: boolean;
}

/** الأزرار دي بتاخد الصنف الموحّد بتاعها (btn-save / btn-cancel)
    عشان تشترك في نفس الحجم والتأثيرات مع كل أزرار البرنامج. */
const TONE_CLASS: Partial<Record<ActionTone, string>> = {
  save: 'btn-save',
  danger: 'btn-cancel',
};

const TONE_COLORS: Record<ActionTone, string> = {
  /* حفظ = لون الوحدة (--sc) وإلا لون الموقع الموحّد */
  save: 'var(--sc, var(--btn-save-fallback, var(--btn-primary, var(--p-2563eb))))',
  primary: 'var(--btn-primary, var(--p-2563eb))',
  success: 'var(--btn-success, var(--p-16a34a))',
  warning: 'var(--btn-warning, var(--p-d97706))',
  danger: 'var(--btn-danger, var(--p-dc2626))',
  info: 'var(--btn-info, var(--p-0891b2))',
  neutral: 'var(--btn-neutral, var(--p-475569))',
};

/** Explicit amber actions share the reference header treatment everywhere. */
/**
 * لون النص فوق لون الزر نفسه (لا لون القسم): زر موف داخل قسم فاتح
 * كان ياخد --sc-on غامق من القسم فيبان أسود على موف. يُحسب من
 * لون الزر الفعلي ويُكتب --sc-on على الزر نفسه فيرثه قالب 38.
 */
function onColorFor(color: string): string {
  const m = /#([0-9a-f]{6})\b/i.exec(color) ?? /--p-([0-9a-f]{6})\b/i.exec(color);
  if (!m) return P['ffffff'];
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? P['0f172a'] ?? '#0f172a' : P['ffffff'];
}

function isAmberAction(color: string): boolean {
  return [P['d97706'], P['b45309'], P['f59e0b'], 'var(--ds-flat-amber)', 'var(--ds-flat-amber-action)'].includes(color);
}

/** التنفيذ الوحيد لكل أزرار العائلة — الفروع لا تُكرَّر في ملفات أخرى. */
function ButtonPrimitive({
  mode,
  children,
  onClick,
  href,
  type,
  variant,
  size,
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  bare = false,
  style,
  title,
  ariaLabel,
  role,
  ariaSelected,
  ariaExpanded,
  ariaPressed,
  ariaCurrent,
  tabIndex,
  buttonRef,
  ariaHasPopup,
  ariaControls,
  onKeyDown,
  onMouseDown,
  onMouseUp,
  onPointerDown,
  dataAttrs,
  tone = 'neutral',
  label = '',
  color = '',
  colorLight = '',
  index = 0,
  active = false,
  iconOnly = false,
  gradient = false,
  gradientIcon = false,
}: ButtonPrimitiveProps) {
  /* ── فرع الأزرار الإجرائية (ActionButton) ── */
  if (mode === 'action') {
    const actionColor = TONE_COLORS[tone];
    const toneClass = TONE_CLASS[tone];
    const cls = ['rm-action-btn', toneClass, className].filter(Boolean).join(' ');
    return (
      <button
        type={type ?? 'button'}
        title={title}
        onClick={onClick}
        disabled={disabled}
        className={cls}
        style={{ background: actionColor, ['--ui-action-tone' as string]: actionColor, ['--btn-c' as string]: actionColor } as React.CSSProperties}
      >
        {children}
      </button>
    );
  }

  /* ── فرع أزرار الترويسة (HeaderActionButton) ── */
  if (mode === 'header') {
    const shine = (
      <span
        className="hdr-shine"
        aria-hidden
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--ds-shine-gradient)', pointerEvents: 'none', zIndex: 1 }}
      />
    );

    const headerVariant = (variant ?? 'solid') as HeaderVariant;
    if (headerVariant === 'ghost' || headerVariant === 'danger') {
      const isDanger = headerVariant === 'danger';
      const accent = isDanger ? P['dc2626'] : color;
      const compactStyle: React.CSSProperties = {
        animationDelay: `${0.05 + Math.min(index, 6) * 0.06}s`,
        animationFillMode: 'backwards',
        padding: iconOnly ? 'var(--p-rem-0-5)' : 'var(--p-rem-0-5) var(--p-rem-0-95)',
        fontSize: 'var(--p-rem-0-88)',
        fontWeight: 700,
        lineHeight: 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        position: 'relative',
        ['--hdr-accent' as string]: accent,
        ['--ui-action-tone' as string]: accent,
        /* لون التأثير = لون الزر نفسه: ظل/هافر/تركيز أحمر لزر الخطر،
           ولا يورث لون القسم (كان زر إلغاء أحمر بظل أزرق). */
        ['--btn-c' as string]: accent,
        ['--btn-own' as string]: accent,
        ['--sc-on' as string]: onColorFor(accent),
      } as React.CSSProperties;
      const compactProps = {
        'data-amber-action': !isDanger && isAmberAction(color) ? 'true' : undefined,
        className: [
          'hdr-action-btn', 'hdr-action-btn--compact',
          isDanger ? 'hdr-action-btn--danger' : '',
          'group relative inline-flex items-center gap-1.5 dsr-pill overflow-hidden animate-slide-up shrink-0',
        ].filter(Boolean).join(' '),
        style: compactStyle,
        title: label,
        'aria-label': ariaLabel ?? label,
        'aria-expanded': ariaExpanded,
        'aria-controls': ariaControls,
        ['data-active' as string]: active ? 'true' : undefined,
      };
      const compactContent = (
        <>
          {shine}
          <span className="hdr-mini-icon" style={{ display: 'inline-flex', flexShrink: 0, position: 'relative', zIndex: 2 }}>{icon}</span>
          {!iconOnly && <span className="hdr-action-label" style={{ position: 'relative', zIndex: 2 }}>{label}</span>}
        </>
      );
      if (href) return <Link href={href} {...compactProps} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} onClick={disabled ? event=>event.preventDefault() : undefined}>{compactContent}</Link>;
      return <button type={type ?? 'button'} disabled={disabled} onClick={onClick} {...compactProps}>{compactContent}</button>;
    }

    const content = (
      <>
        {shine}
        <div className="hdr-solid-icon w-9 h-9 dsr-chip flex items-center justify-center shadow-lg shrink-0" style={{ background: gradientIcon ? `linear-gradient(145deg, ${colorLight}, ${color})` : 'var(--ds-color-white)', position: 'relative', zIndex: 2, flexShrink: 0, color: gradientIcon ? 'var(--ds-color-white)' : color }}>
          {icon}
        </div>
        <div style={{ position: 'relative', zIndex: 2 }}>
          <span className="hdr-action-label" style={{ fontWeight: 700, fontSize: 'var(--rem-0-95)' }}>{label}</span>
        </div>
      </>
    );

    const commonProps = {
      'data-amber-action': isAmberAction(color) ? 'true' : undefined,
      className: 'hdr-action-btn hdr-action-btn--solid group relative flex items-center gap-2 p-2 dsr-control overflow-hidden animate-slide-up shrink-0',
      style: {
        animationDelay: `${0.1 + Math.min(index, 5) * 0.07}s`,
        animationFillMode: 'backwards' as const,
        background: gradient ? `linear-gradient(145deg, ${colorLight}, ${color})` : color,
        border: 'var(--p-px-1-5) solid var(--p-rgba-255-255-255-0-45)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        color: P['ffffff'],
        ['--hdr-accent' as string]: color,
        ['--ui-action-tone' as string]: color,
        /* نفس القاعدة لأزرار الترويسة الملوّنة: التأثير من لون الزر،
           فزر الإلغاء الأحمر في أذيال النوافذ ياخد ظل وهافر أحمر. */
        ['--btn-c' as string]: color,
        ['--btn-own' as string]: color,
        ['--sc-on' as string]: onColorFor(color),
      } as React.CSSProperties,
      'aria-label': ariaLabel ?? label,
      'aria-expanded': ariaExpanded,
      'aria-controls': ariaControls,
    };

    if (href) return <Link href={href} {...commonProps} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} onClick={disabled ? event=>event.preventDefault() : undefined}>{content}</Link>;
    return <button type={type ?? 'button'} disabled={disabled} onClick={onClick} {...commonProps}>{content}</button>;
  }

  /* ── الفرع القياسي (Button) ── */
  if (bare) {
    /* قالب الزر: لو اتحدد variant في الوضع bare نفس الصنف الموحّد يتركّب هنا
       (btn + btn-variant + btn-size) بدل ما الصفحة تكتبه يدويًا في className. */
    const bareVariantCls: Record<string, string> = {
      primary: 'btn btn-primary', secondary: 'btn btn-secondary', tertiary: 'btn btn-secondary',
      outline: 'btn btn-outline', ghost: 'btn btn-ghost', danger: 'btn btn-danger', success: 'btn btn-success',
      back: 'btn-back', row: 'rm-action-btn', save: 'btn btn-primary btn-save', bar: 'pp-pres-bar-btn', hero: 'hw-btn',
    };
    const bareCls = variant && bareVariantCls[variant as string]
      ? [bareVariantCls[variant as string], size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '', className].filter(Boolean).join(' ')
      : className;
    return (
      <button
        ref={buttonRef}
        type={type}
        data-table-action={variant === 'row' || className.includes('rm-action-btn') ? tableActionKind(title || ariaLabel, children) : undefined}
        className={bareCls || undefined}
        style={style}
        title={title}
        aria-label={ariaLabel}
        role={role}
        aria-selected={ariaSelected}
        aria-expanded={ariaExpanded}
        aria-pressed={ariaPressed}
        aria-current={ariaCurrent}
        aria-haspopup={ariaHasPopup}
        aria-controls={ariaControls}
        tabIndex={tabIndex}
        disabled={disabled}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onMouseDown={onMouseDown}
        onMouseUp={onMouseUp}
        onPointerDown={onPointerDown}
        {...dataAttrs}
      >
        {children}
      </button>
    );
  }
  const variantCls: Record<string, string> = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    tertiary: 'btn-secondary',
    outline: 'btn-outline',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
    success: 'btn-success',
  };
  const sizeCls = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
  const base = `btn ${(variantCls[variant ?? 'primary'] ?? '')} ${sizeCls}${fullWidth ? ' w-full' : ''} ${className}`.trim();
  const off = disabled || loading;
  const cls = `${base}${off ? ' opacity-60 cursor-not-allowed' : ''}`;
  const content = (
    <>
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      <span className="inline-flex items-center gap-2">{children}</span>
      {loading && <span className="loading-spinner" aria-hidden />}
    </>
  );
  if (href && !off) return <a href={href} className={cls} aria-disabled={off}>{content}</a>;
  return (
    <button type={type ?? 'button'} className={cls} disabled={off} onClick={onClick} aria-busy={loading || undefined}>
      {content}
    </button>
  );
}

/** Button مركزي — يغطي Primary/Secondary/Tertiary/Outline/Ghost/Danger/Success + Icon/Loading/Disabled. */
export function Button({
  children,
  onClick,
  href,
  type,
  variant,
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  bare = false,
  style,
  title,
  ariaLabel,
  role,
  ariaSelected,
  ariaExpanded,
  ariaPressed,
  ariaCurrent,
  tabIndex,
  buttonRef,
  ariaHasPopup,
  ariaControls,
  onKeyDown,
  onMouseDown,
  onMouseUp,
  onPointerDown,
  dataAttrs,
}: {
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  href?: string;
  type?: 'button' | 'submit' | 'reset';
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  /**
   * وضع مطابق للزر الأصلي: يمرّر className/style/aria كما هي بلا أصناف btn.
   * للترحيل التدريجي للأزرار المكتوبة يدويًا مع الحفاظ على الشكل حرفيًا.
   */
  bare?: boolean;
  style?: React.CSSProperties;
  title?: string;
  ariaLabel?: string;
  role?: string;
  ariaSelected?: boolean;
  ariaExpanded?: boolean;
  ariaPressed?: boolean | 'mixed';
  ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false' | boolean;
  tabIndex?: number;
  /** مرجع للزر نفسه (عند الحاجة لقياس/تمركز قائمة) */
  buttonRef?: React.Ref<HTMLButtonElement>;
  /** نوع القائمة المنبثقة من الزر */
  ariaHasPopup?: 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog' | boolean;
  /** معرّف العنصر الذي يتحكم به الزر */
  ariaControls?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
  onMouseDown?: React.MouseEventHandler<HTMLButtonElement>;
  onMouseUp?: React.MouseEventHandler<HTMLButtonElement>;
  onPointerDown?: React.PointerEventHandler<HTMLButtonElement>;
  /** خصائص data-* إضافية تُمرّر كما هي في الوضع bare */
  dataAttrs?: Record<string, string | undefined>;
}) {
  return (
    <ButtonPrimitive
      mode="standard"
      onClick={onClick}
      href={href}
      type={type}
      variant={variant}
      size={size}
      icon={icon}
      loading={loading}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
      bare={bare}
      style={style}
      title={title}
      ariaLabel={ariaLabel}
      role={role}
      ariaSelected={ariaSelected}
      ariaExpanded={ariaExpanded}
      ariaPressed={ariaPressed}
      ariaCurrent={ariaCurrent}
      tabIndex={tabIndex}
      buttonRef={buttonRef}
      ariaHasPopup={ariaHasPopup}
      ariaControls={ariaControls}
      onKeyDown={onKeyDown}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onPointerDown={onPointerDown}
      dataAttrs={dataAttrs}
    >
      {children}
    </ButtonPrimitive>
  );
}

interface ActionButtonProps {
  children: React.ReactNode;
  tone?: ActionTone;
  title?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}

export function ActionButton({
  children,
  tone = 'neutral',
  title,
  onClick,
  type = 'button',
  disabled,
  className = '',
}: ActionButtonProps) {
  return (
    <ButtonPrimitive
      mode="action"
      tone={tone}
      title={title}
      onClick={onClick}
      type={type}
      disabled={disabled}
      className={className}
    >
      {children}
    </ButtonPrimitive>
  );
}

export function HeaderActionButton({
  label,
  icon,
  color,
  colorLight,
  index,
  onClick,
  href,
  variant = 'solid',
  active = false,
  iconOnly = false,
  disabled = false,
  gradient = false,
  gradientIcon = false,
  type,
  ariaExpanded,
  ariaControls,
  ariaLabel,
}: {
  label: string;
  icon: React.ReactNode;
  color: string;
  colorLight: string;
  index: number;
  onClick?: () => void;
  href?: string;
  variant?: 'solid' | 'ghost' | 'danger';
  active?: boolean;
  iconOnly?: boolean;
  disabled?: boolean;
  gradient?: boolean;
  /** أيقونة الزر بمربع متدرّج بدل الأبيض */
  gradientIcon?: boolean;
  type?: 'button' | 'submit' | 'reset';
  ariaExpanded?: boolean;
  ariaControls?: string;
  ariaLabel?: string;
}) {
  return (
    <ButtonPrimitive
      mode="header"
      label={label}
      icon={icon}
      color={color}
      colorLight={colorLight}
      index={index}
      onClick={onClick}
      href={href}
      variant={variant}
      active={active}
      iconOnly={iconOnly}
      disabled={disabled}
      gradient={gradient}
      gradientIcon={gradientIcon}
      type={type}
      ariaExpanded={ariaExpanded}
      ariaControls={ariaControls}
      ariaLabel={ariaLabel}
    />
  );
}

/** ButtonLink: نفس قالب الزر لكن رابط (next/link) — الصفحات ما تكتبش className="btn ..." يدويًا. */
export function ButtonLink({
  href,
  variant = 'primary',
  size,
  className = '',
  children,
  ...rest
}: Omit<React.ComponentProps<typeof Link>, 'href' | 'className'> & {
  href: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const v: Record<string, string> = {
    primary: 'btn btn-primary', secondary: 'btn btn-secondary', outline: 'btn btn-outline',
    ghost: 'btn btn-ghost', danger: 'btn btn-danger', success: 'btn btn-success',
    back: 'btn-back', row: 'rm-action-btn', save: 'btn btn-primary btn-save', bar: 'pp-pres-bar-btn', hero: 'hw-btn',
  };
  const cls = [v[variant], size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '', className].filter(Boolean).join(' ');
  return <Link href={href} className={cls} data-table-action={variant === 'row' ? tableActionKind(rest.title, children) : undefined} {...rest}>{children}</Link>;
}

/* ═════════ src/design/primitives/Card.tsx (مدمج) ═════════ */
/**
 * Canonical Card primitive family — the single source for every card variant
 * (form / stat / table card). Implementations are the originals moved verbatim
 * so public APIs and rendered markup stay identical. Legacy `@/components/ui`
 * paths are compatibility facades that re-export from here.
 */

/** كارت فورم موحّد — الشكل الوحيد لأي مجموعة حقول في البرنامج:
 * card + card-header form-card-head (أيقونة + عنوان) + card-body (الحقول) + card-footer.
 *
 * اللون بياخد من القسم عبر `--sc` (بتاع `moduleCssVars`)، وممكن يتOverride
 * لكل كارت بـ `accent` عشان البلوكات الفرعية (زي «المكونات والكميات»
 * اللي بنفسجي جوّه قسم التركيبات البنفسجي).
 *
 * كل المؤثرات (الشكل، الحواف، لمعة الوقوف، الرفع، التوهّج) في المصدر المركزي
 * الوحيد: src/design/form-surface.css — لا تضف أي قاعدة شكل هنا أو في globals.
 */
/* أيقونات ملوّنة معبّرة (إيموجي) بديلة لأيقونات الخط في الرؤوس والبطاقات —
   الحلّ بمرجع المكوّن نفسه فيعمل في نسخة الإنتاج المصغّرة. */
const ICON_3D_MAP = new Map<unknown, string>([
  [TrendingUp, '📈'], [TrendingDown, '📉'], [BarChart3, '📊'], [FileBarChart2, '📑'],
  [Banknote, '💵'], [DollarSign, '💵'], [Wallet, '👛'], [CreditCard, '💳'], [Coins, '🪙'],
  [Receipt, '🧾'], [ReceiptText, '🧾'], [Calculator, '🧮'],
  [Package, '📦'], [PackageCheck, '📬'], [Boxes, '🗄️'], [Warehouse, '🏬'], [Archive, '🗃️'],
  [Truck, '🚚'], [ShoppingCart, '🛒'], [ShoppingBag, '🛍️'], [Store, '🏪'],
  [Barcode, '📇'], [ScanBarcode, '📇'], [Tag, '🏷️'], [Tags, '🏷️'],
  [Users, '👥'], [User, '👤'], [UserRound, '👤'], [UserPlus, '🙋'],
  [Factory, '🏭'], [FlaskConical, '⚗️'], [Beaker, '🧪'], [Droplets, '💧'],
  [FileText, '📄'], [FileCheck2, '✅'], [FileEdit, '📝'], [FileSpreadsheet, '📗'], [Sheet, '📃'], [StickyNote, '🗒️'],
  [Scale, '⚖️'], [Ruler, '📐'], [Weight, '🏋️'],
  [Award, '🏆'], [Medal, '🏅'], [Crown, '👑'], [Star, '⭐'], [Sparkles, '✨'], [Zap, '⚡'], [Target, '🎯'],
  [Bell, '🔔'], [Mail, '📧'], [Phone, '📞'], [Smartphone, '📱'], [MonitorSmartphone, '💻'],
  [Settings, '⚙️'], [SlidersHorizontal, '🎛️'],
  [Shield, '🛡️'], [ShieldCheck, '🔒'], [ShieldAlert, '⚠️'], [LockKeyhole, '🔐'], [UnlockKeyhole, '🔓'], [Eye, '👁️'],
  [Calendar, '📅'], [CalendarDays, '📆'], [CalendarClock, '🗓️'], [Clock, '🕐'], [Hourglass, '⏳'], [History, '📜'],
  [Home, '🏠'], [Globe, '🌐'], [Globe2, '🌍'], [MapPin, '📍'],
  [Building2, '🏢'], [Building, '🏬'], [Landmark, '🏛️'],
  [BookOpen, '📖'], [BookText, '📘'], [GraduationCap, '🎓'],
  [ClipboardList, '📋'], [List, '📋'], [ListChecks, '☑️'], [ListOrdered, '🔢'], [ListTree, '🌲'],
  [Layers, '🗂️'], [LayoutGrid, '🧱'],
  [Search, '🔍'], [SearchX, '🔎'], [Printer, '🖨️'], [Save, '💾'], [RefreshCw, '🔄'], [Megaphone, '📣'], [Palette, '🎨'],
  [Edit, '✏️'], [Pencil, '🖊️'], [Trash2, '🗑️'],
  [CheckCircle, '✅'], [CircleCheck, '✅'], [CheckCircle2, '✅'], [CheckSquare, '☑️'], [Check, '✔️'],
  [XCircle, '❌'], [AlertTriangle, '⚠️'], [CircleAlert, '⚠️'], [Info, 'ℹ️'], [Smile, '😊'],
  [Plus, '➕'], [PlusCircle, '➕'], [Download, '⬇️'], [Upload, '⬆️'],
  [ArrowRight, '➡️'], [ArrowUpRight, '↗️'], [ArrowDownRight, '↘️'], [ArrowDownLeft, '↙️'], [ArrowLeftRight, '🔀'],
  [LogOut, '🚪'], [Hash, '🔢'], [Percent, '%'], [PercentCircle, '%'],
  [Play, '▶️'], [PlayCircle, '▶️'], [RotateCcw, '↩️'], [Filter, '🔽'],
]);
/* رموز Fluent Emoji ثلاثية الأبعاد (PNG في public/images/3d-emoji) — تُقدَّم على الإيموجي */
const ICON_3D_PNG_MAP = new Map<unknown, string>([
  [TrendingUp, 'chart-increasing'],
  [TrendingDown, 'chart-decreasing'],
  [BarChart3, 'bar-chart'],
  [FileBarChart2, 'bar-chart'],
  [Banknote, 'dollar-banknote'],
  [DollarSign, 'dollar-banknote'],
  [Wallet, 'purse'],
  [CreditCard, 'credit-card'],
  [Coins, 'coin'],
  [Receipt, 'receipt'],
  [ReceiptText, 'receipt'],
  [Calculator, 'abacus'],
  [Package, 'package'],
  [PackageCheck, 'package'],
  [Boxes, 'package'],
  [Warehouse, 'department-store'],
  [Archive, 'card-file-box'],
  [Truck, 'delivery-truck'],
  [ShoppingCart, 'shopping-cart'],
  [ShoppingBag, 'shopping-bags'],
  [Store, 'convenience-store'],
  [Tag, 'label'],
  [Tags, 'label'],
  [Users, 'busts-in-silhouette'],
  [User, 'bust-in-silhouette'],
  [UserRound, 'bust-in-silhouette'],
  [UserPlus, 'person-raising-hand'],
  [Factory, 'factory'],
  [FlaskConical, 'alembic'],
  [Beaker, 'test-tube'],
  [Droplets, 'droplet'],
  [FileText, 'page-facing-up'],
  [FileCheck2, 'check-mark-button'],
  [FileEdit, 'memo'],
  [FileSpreadsheet, 'green-book'],
  [Sheet, 'page-with-curl'],
  [StickyNote, 'spiral-notepad'],
  [Scale, 'balance-scale'],
  [Ruler, 'triangular-ruler'],
  [Weight, 'person-lifting-weights'],
  [Award, 'trophy'],
  [Medal, 'sports-medal'],
  [Crown, 'crown'],
  [Star, 'star'],
  [Sparkles, 'sparkles'],
  [Zap, 'high-voltage'],
  [Target, 'bullseye'],
  [Bell, 'bell'],
  [Mail, 'e-mail'],
  [Phone, 'telephone-receiver'],
  [Smartphone, 'mobile-phone'],
  [MonitorSmartphone, 'laptop'],
  [Settings, 'gear'],
  [SlidersHorizontal, 'control-knobs'],
  [Shield, 'shield'],
  [ShieldCheck, 'locked'],
  [ShieldAlert, 'warning'],
  [LockKeyhole, 'locked'],
  [UnlockKeyhole, 'unlocked'],
  [Eye, 'eye'],
  [Calendar, 'calendar'],
  [CalendarDays, 'tear-off-calendar'],
  [CalendarClock, 'spiral-calendar'],
  [Clock, 'one-oclock'],
  [Hourglass, 'hourglass-done'],
  [History, 'scroll'],
  [Home, 'house'],
  [Globe, 'globe-with-meridians'],
  [Globe2, 'globe-showing-europe-africa'],
  [MapPin, 'pushpin'],
  [Building2, 'office-building'],
  [Building, 'department-store'],
  [Landmark, 'classical-building'],
  [BookOpen, 'open-book'],
  [BookText, 'blue-book'],
  [GraduationCap, 'graduation-cap'],
  [ClipboardList, 'clipboard'],
  [List, 'clipboard'],
  [ListChecks, 'ballot-box-with-ballot'],
  [ListOrdered, 'input-numbers'],
  [ListTree, 'evergreen-tree'],
  [Layers, 'card-index'],
  [LayoutGrid, 'brick'],
  [Search, 'magnifying-glass-tilted-left'],
  [SearchX, 'magnifying-glass-tilted-right'],
  [Printer, 'printer'],
  [Save, 'floppy-disk'],
  [RefreshCw, 'clockwise-vertical-arrows'],
  [Megaphone, 'megaphone'],
  [Palette, 'artist-palette'],
  [Edit, 'pencil'],
  [Pencil, 'pencil'],
  [Trash2, 'wastebasket'],
  [CheckCircle, 'check-mark-button'],
  [CircleCheck, 'check-mark-button'],
  [CheckCircle2, 'check-mark-button'],
  [CheckSquare, 'ballot-box-with-ballot'],
  [Check, 'check-mark'],
  [XCircle, 'cross-mark'],
  [AlertTriangle, 'warning'],
  [CircleAlert, 'warning'],
  [Info, 'information'],
  [Smile, 'smiling-face-with-smiling-eyes'],
  [Plus, 'plus'],
  [PlusCircle, 'plus'],
  [Download, 'down-arrow'],
  [Upload, 'up-arrow'],
  [ArrowRight, 'right-arrow'],
  [ArrowUpRight, 'up-right-arrow'],
  [ArrowDownRight, 'down-right-arrow'],
  [ArrowDownLeft, 'down-left-arrow'],
  [ArrowLeftRight, 'shuffle-tracks-button'],
  [LogOut, 'door'],
  [Hash, 'input-numbers'],
  [Play, 'play-button'],
  [PlayCircle, 'play-button'],
  [RotateCcw, 'left-arrow-curving-right'],
]);
export type ResolvedIcon = { kind: 'img'; src: string; char: string } | { kind: 'emoji'; char: string };
export function resolve3DIcon(icon: unknown): ResolvedIcon | null {
  const fromComponent = (comp: unknown): ResolvedIcon | null => {
    const slug = ICON_3D_PNG_MAP.get(comp);
    const char = ICON_3D_MAP.get(comp) ?? '';
    if (slug) return { kind: 'img', src: `/images/3d-emoji/${slug}.png`, char };
    return char ? { kind: 'emoji', char } : null;
  };
  if (!icon) return null;
  if (React.isValidElement(icon)) {
    const el = icon as React.ReactElement<{ def?: { icon?: unknown }; icon?: unknown }>;
    const direct = fromComponent(el.type);
    if (direct) return direct;
    /* غلافات مثل <StatIcon def={...} /> و<... icon={Truck} />: نفكّكها للمكوّن الأصلي */
    const defIcon = el.props?.def?.icon;
    if (defIcon) {
      const mapped = fromComponent(defIcon);
      if (mapped) return mapped;
    }
    if (el.props?.icon) return resolve3DIcon(el.props.icon);
    return null;
  }
  return fromComponent(icon);
}

/** رسم الأيقونة المحلولة: صورة 3D أو إيموجي احتياطي — بحجم الحرف داخل أي سياق */
export function Icon3DGlyph({ icon }: { icon: unknown }) {
  const r = resolve3DIcon(icon);
  if (!r) return null;
  return (
    <span className="icon-emoji" aria-hidden="true">
      {r.kind === 'img' ? (
        <>
          <img className="icon-3d-img" src={r.src} alt="" loading="lazy" decoding="async" />
          {r.char ? <span className="icon-3d-char">{r.char}</span> : null}
        </>
      ) : r.char}
    </span>
  );
}

export function FormCard({
  title,
  subtitle,
  icon,
  accent,
  actions,
  children,
  footer,
  className,
  bodyClassName,
  maxWidth,
  style,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  /** لون الهيدر — لو فاضي بياخد لون القسم `--sc` */
  accent?: string;
  /** عناصر يمين الهيدر: شارات أو أزرار إجراء */
  actions?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  maxWidth?: number;
  /** أنماط إضافية على الكارت نفسه (زي تأخير الأنيميشن) */
  style?: React.CSSProperties;
}) {
  const hasHeader = !!(title || icon);

  return (
    <div
      className={`card bravo-form-surface${className ? ` ${className}` : ''}`}
      style={
        {
          ...style,
          ...(accent ? { '--sc': accent } : null),
          ...(maxWidth ? { maxWidth, marginInline: 'auto' } : null),
        } as React.CSSProperties
      }
    >
      {hasHeader && (
        <div className={`card-header form-card-head flex items-center justify-between gap-4`}>
          <div className="form-card-head-text flex items-center gap-3 min-w-0">
            {icon && (
              <div className="form-card-head-icon">
                {(() => {
                  if (resolve3DIcon(icon)) return <Icon3DGlyph icon={icon} />;
                  const Icon = icon;
                  return <Icon size={20} strokeWidth={2.3} className="text-[color:var(--sys-surface)]" />;
                })()}
              </div>
            )}
            <div className="min-w-0">
              {title && <h2 className="form-card-head-title truncate">{title}</h2>}
              {subtitle && <p className="form-card-head-sub truncate">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="form-card-head-actions">{actions}</div>}
        </div>
      )}
      <div className={`card-body${bodyClassName ? ` ${bodyClassName}` : ''}`}>{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
}

/** أزرار الفوتر في طرفين: الحفظ على اليمين (بداية RTL) والإلغاء على الشمال */
export function FormFooter({ children, align = 'center' }: { children: React.ReactNode; align?: 'start' | 'center' | 'end' }) {
  const justify = align === 'center' ? 'center' : 'space-between';
  return (
    <div className="form-actions flex items-center flex-wrap gap-3" style={{ justifyContent: justify }}>
      {children}
    </div>
  );
}

/** Carrier alias used by the unified `Card` public name. */
export const Card = FormCard;

interface StatCardProps {
  title?: string;
  label?: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  delay?: number;
  index?: number;
  className?: string;
  /** أيقونة الكارت بمربع متدرّج بدل الأبيض */
  gradientIcon?: boolean;
}

export function StatCard({
  title,
  label,
  value,
  subtitle,
  icon,
  trend,
  delay = 0,
  index = 0,
  className = '',
  gradientIcon = false,
}: StatCardProps) {
  const valueRef = useRef<HTMLParagraphElement>(null);
  const heading = label ?? title ?? '';
  /* ألوان كل كارت تُمرَّر كمتغيرات CSS مرة واحدة؛ حالات المرور/الوقوف
     كلها في src/design/motion.css — بلا useState ولا معالجات hover هنا.
   توهّج المرور مشتق من --sc نفسه عبر color-mix، فيصلح مع ألوان البالتة. */
  /* الأيقونة العادية تاخد شكلها ثلاثي الأبعاد من التوكنات المركزية؛
     gradientIcon فقط هو اللي يطلب تدرّجاً خاصاً فيبعت متغيراته هنا. */
  /* قرار صاحب المشروع: كل بطاقات الإحصاء بلون القسم الواحد — لا ألوان ثابتة
     لكل كارت (كانت بتطلع أحمر/برتقالي/أخضر/أزرق فالتباين بين الشاشات).
     بنسيب `--sc` يورّث من الصفحة (AppShell بيكتب لون القسم على <html>)،
     وأي لون بيتسلّم من المستهلك بيتجاهَل. */
  const statVars = {
    ...(gradientIcon
      ? {
          '--icon-bg': 'var(--sc)',
          '--icon-color': 'var(--ds-color-white)',
        }
      : {}),
  } as React.CSSProperties;

  useLayoutEffect(() => {
    const el = valueRef.current;
    if (!el) return;
    const fitToWidth = () => {
      /* نرجّع المقاس من CSS قبل القياس عشان الرقم ما يتقلّش تراكمياً مع كل resize */
      el.style.removeProperty('font-size');
      const base = parseFloat(getComputedStyle(el).fontSize) || 24;
      const cw = el.clientWidth;
      const sw = el.scrollWidth;
      if (sw > cw && cw > 0) {
        const fit = (base * cw) / sw;
        if (fit > 0) el.style.fontSize = `${fit}px`;
      }
    };
    fitToWidth();
    window.addEventListener('resize', fitToWidth);
    return () => window.removeEventListener('resize', fitToWidth);
  }, [value]);

  return (
    <div
      className={`bravo-stat-card group relative flex items-center overflow-hidden animate-slide-up ${className}`}
      style={{
        animationDelay: `${0.1 + Math.min(delay || index, 4) * 0.08}s`,
        animationFillMode: 'backwards' as const,
        cursor: 'pointer',
        ...statVars,
      } as React.CSSProperties}
    >
      <div className="bravo-stat-card-body">
        <p ref={valueRef} suppressHydrationWarning className="bravo-stat-card-value">{value}</p>
        {heading && (
          <p className="bravo-stat-card-heading">{heading}</p>
        )}
        {subtitle && (() => {
          const isText = typeof subtitle === 'string';
          return (
            <p suppressHydrationWarning className={`bravo-stat-card-subtitle${isText ? ' bravo-stat-card-subtitle--text' : ''}`}>{subtitle}</p>
          );
        })()}
        {trend && (
          <div className="bravo-stat-card-trend" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--rem-0-3)', padding: 'var(--rem-0-2) var(--rem-0-6)', borderRadius: 'var(--rem-2)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={trend.isPositive ? P['4ade80'] : P['f87171']} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              {trend.isPositive ? (
                <>
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </>
              ) : (
                <>
                  <line x1="7" y1="7" x2="17" y2="17" />
                  <polyline points="17 17 7 17 7 7" />
                </>
              )}
            </svg>
            <span suppressHydrationWarning className="num-text" style={{ fontSize: 'var(--rem-0-85)', color: 'var(--ds-color-white)', whiteSpace: 'nowrap' }}>{formatPercent(trend.value)}</span>
          </div>
        )}
      </div>
      <div className="bravo-stat-card-icon">{resolve3DIcon(icon) ? <Icon3DGlyph icon={icon} /> : icon}</div>
    </div>
  );
}

/** غلاف الجدول الموحد (الفواصل والحدود بلون الوحدة) */
export function RMTableCard({ children }: { children: React.ReactNode }) {
  return <CardShell className="rm-table-card">{children}</CardShell>;
}

/** غلاف كارت فارغ — نفس ماركب `.card` بالحرف (div + كلاس card) عشان أي شاشة
 * تقدر تستخدمه بدل ما تكرر الـdiv. (اسمه CardShell لأن Card محجوز لـFormCard.)
 */
export function CardShell({
  className = '',
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`card ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}

/* ═════════ src/design/primitives/Image.tsx (مدمج) ═════════ */
/**
 * Img — الذرّة الموحّدة لكل الصور في البرنامج.
 *
 * غلاف رفيع فوق `<img>` بلا أي تغيير في الـDOM: كل الخصائص (src/alt/className/
 * style/draggable/width/height/onError/...) تمر كما هي، والـref يُمرَّر للعنصر.
 * لذلك يبقى الشكل الناتج مطابقًا تمامًا للوسم المكتوب يدويًا (0 بكسل).
 *
 * لماذا `<img>` وليس `next/image`: أغلب الصور مخزّنة كـdata URL أو blob أو مسار
 * خارجي غير مسجّل في hostname، فتحويلها لـNext Image يغيّر السلوك والشكل.
 *
 * أي تحسين لاحق (lazy/decoding موحّد، fallback للصورة المكسورة، object-fit
 * افتراضي…) يُضاف **هنا مرة واحدة** فيعمّ على كل الصور في كل الأقسام.
 */
export type ImgProps = React.ImgHTMLAttributes<HTMLImageElement>;

/** بادئة البناء (basePath) — تتحدد وقت البناء من BASE_PATH في next.config */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** أي مسار محلي يبدأ بـ / لازم ياخد بادئة البناء، وإلا الصورة 404 على أي نشر تحت مسار */
function withBasePath(src?: string | Blob): string | Blob | undefined {
  if (typeof src !== 'string' || !src.startsWith('/') || src.startsWith('//')) return src;
  return `${BASE_PATH}${src}`;
}

export const Img = React.forwardRef<HTMLImageElement, ImgProps>(function Img(
  { src, alt = '', className, style, onError, decoding = 'async', ...props },
  ref,
) {
  const [failed, setFailed] = React.useState(false);
  const [retry, setRetry] = React.useState(0);
  React.useEffect(() => { setFailed(false); setRetry(0); }, [src]);
  const resolvedSrc = withBasePath(src);
  const displaySrc = retry > 0 && typeof resolvedSrc === 'string' && !resolvedSrc.startsWith('data:') && !resolvedSrc.startsWith('blob:')
    ? `${resolvedSrc}${resolvedSrc.includes('?') ? '&' : '?'}bravo_retry=${retry}`
    : resolvedSrc;
  /* alt افتراضي = '' (صورة زخرفية) — يمنع تحذير a11y ويسمح بالتمرير الصريح فوقه.
     صورة مكسورة/مفقودة: خلفية فاتحة وcontain بدل أيقونة مكسورة أو خلفية سوداء. */
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={failed ? undefined : displaySrc}
      decoding={decoding}
      alt={alt}
      className={`${className ?? ''}${failed ? ' bravo-img-fallback' : ''}`.trim() || undefined}
      style={failed ? { background: 'var(--surface-muted, #f1f5f9)', objectFit: 'contain', ...style } : style}
      onError={(event) => {
        /* خطأ تحميل عابر ما يخفيش الصورة نهائيًا: محاولة تانية واحدة من الشبكة/الكاش */
        if (!failed && retry === 0 && typeof src === 'string' && !src.startsWith('data:') && !src.startsWith('blob:')) {
          setRetry(1);
          return;
        }
        if (!failed) setFailed(true);
        onError?.(event);
      }}
      {...props}
    />
  );
});

/* ═════════ src/design/primitives/CategoryFilterStrip.tsx (مدمج) ═════════ */
export interface CategoryFilterOption { id: string; label: string; count: number; image?: string }

/** Shared RTL/LTR category filter: native touch scrolling, mouse dragging and keyboard buttons. */
export function CategoryFilterStrip({ options, value, onChange, title = 'تصفية حسب القسم' }: {
  options: CategoryFilterOption[];
  value: string;
  onChange: (id: string) => void;
  title?: string;
}) {
  const id = useId();
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, scroll: 0, active: false, moved: false });
  function scrollBy(amount: number) { rail.current?.scrollBy({ left: amount, behavior: 'smooth' }); }
  return (
    <section className="category-strip" aria-label={title} data-category-template="standard">
      <div className="category-strip-heading">
        <h2><Layers3 size={18} aria-hidden="true" />{title}</h2>
        <div className="category-strip-tools">
          <span>اسحب لعرض الأقسام</span>
          <button type="button" aria-label="تمرير الأقسام لليمين" aria-controls={id} onClick={() => scrollBy(260)}><ChevronRight size={18} /></button>
          <button type="button" aria-label="تمرير الأقسام لليسار" aria-controls={id} onClick={() => scrollBy(-260)}><ChevronLeft size={18} /></button>
        </div>
      </div>
      <div id={id} ref={rail} className="category-strip-rail" role="group" aria-label={title}
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse' || event.button !== 0) return;
          drag.current = { x: event.clientX, scroll: event.currentTarget.scrollLeft, active: true, moved: false };
        }}
        onPointerMove={(event) => {
          if (!drag.current.active) return;
          const delta = event.clientX - drag.current.x;
          if (Math.abs(delta) > 6) {
            drag.current.moved = true;
            event.currentTarget.scrollLeft = drag.current.scroll - delta;
          }
        }}
        onPointerUp={() => { drag.current.active = false; }}
        onPointerLeave={() => { drag.current.active = false; }}
        onPointerCancel={() => { drag.current.active = false; }}
        onClickCapture={(event) => { if (drag.current.moved) { event.preventDefault(); event.stopPropagation(); drag.current.moved = false; } }}
      >
        {options.map(option => (
          <button key={option.id} type="button" className="category-strip-option" aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            onFocus={event => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}>
            <span className="category-strip-image" aria-hidden="true">
              <Img src={option.image || '/images/category-filters/formula.svg'} alt="" width={64} height={64} draggable={false} />
            </span>
            <span className="category-strip-info">
              <span className="category-strip-label">{option.label}</span>
              <span className="category-strip-meta"><span className="category-strip-count">{formatNumber(option.count, 0)}</span><span>عنصر</span></span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ═════════ src/design/primitives/Chips.tsx (مدمج) ═════════ */
export interface ChipOption {
  value: string;
  label: React.ReactNode;
  /** رقم صغير داخل الشريحة (عدد النتائج مثلًا) */
  count?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface ChipProps {
  active?: boolean;
  count?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
  /** نمط سطري للزر نفسه — يُمرَّر كما هو (يستخدمه شريط الفلاتر ذو الهوية الخاصة) */
  style?: React.CSSProperties;
  /** وضع مطابق لـ Button bare: بلا أصناف bravo-chip ولا aria-pressed */
  bare?: boolean;
  /** العدّاد كلاحقة نصية «(3)» بدل شارة منفصلة */
  inlineCount?: boolean;
  /** المحتوى بلا غلاف <span> — للحفاظ على بنية الأزرار القديمة حرفيًا */
  bareChildren?: boolean;
}

/** شريحة واحدة — تُستخدم داخل Chips أو منفصلة. */
export function Chip({
  active = false,
  count,
  icon,
  disabled,
  onClick,
  className,
  children,
  style,
  bare = false,
  inlineCount = false,
  bareChildren = false,
}: ChipProps) {
  if (bare) {
    return (
      <button
        type="button"
        className={className || undefined}
        style={style}
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type="button"
      className={`bravo-chip${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      style={style}
    >
      {icon}
      {bareChildren ? children : <span>{children}</span>}
      {count !== undefined && (inlineCount ? ` (${count})` : <span className="bravo-chip-count">{count}</span>)}
    </button>
  );
}

interface ChipsBaseProps {
  items: ReadonlyArray<ChipOption>;
  className?: string;
  ariaLabel?: string;
}

/** اختيار واحد (افتراضي) — القيمة نص. */
export type ChipsSingleProps = ChipsBaseProps & {
  multiple?: false;
  value?: string;
  onChange?: (value: string) => void;
  /** الضغط على الشريحة النشطة يرجّع القيمة للفراغ */
  allowClear?: boolean;
};

/** اختيار متعدد — القيمة مصفوفة نصوص. */
export type ChipsMultipleProps = ChipsBaseProps & {
  multiple: true;
  value?: readonly string[];
  onChange?: (value: string[]) => void;
  allowClear?: boolean;
};

export type ChipsProps = ChipsSingleProps | ChipsMultipleProps;

/**
 * شرائح الفلترة المركزية — بديل أزرار الفلترة المكتوبة يدويًا.
 * اللون النشط من --sc تلقائيًا، بدون أي prop لون.
 */
export function Chips(props: ChipsProps) {
  const { items, className, ariaLabel = 'فلاتر' } = props;

  const isSelected = (optionValue: string) =>
    props.multiple ? (props.value ?? []).includes(optionValue) : props.value === optionValue;

  const toggle = (option: ChipOption) => {
    if (props.multiple) {
      const current = props.value ?? [];
      const next = current.includes(option.value)
        ? current.filter((v) => v !== option.value)
        : [...current, option.value];
      props.onChange?.(next);
      return;
    }
    const next = props.allowClear && props.value === option.value ? '' : option.value;
    props.onChange?.(next);
  };

  return (
    <div className={`bravo-chips${className ? ` ${className}` : ''}`} role="group" aria-label={ariaLabel}>
      {items.map((option) => (
        <Chip
          key={option.value}
          active={isSelected(option.value)}
          count={option.count}
          icon={option.icon}
          disabled={option.disabled}
          onClick={() => toggle(option)}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}

/* ═════════ src/design/primitives/CountryFlag.tsx (مدمج) ═════════ */
/**
 * علم البلد (SVG) لعملة ما.
 * يستخدم ملفات SVG محلية في /public/flags كي يظهر العلم على كل الأنظمة
 * (إيموجي الأعلام لا يُعرض على ويندوز/كروم فيعرض بدله حروفاً).
 */
export function CountryFlag({
  code,
  size = 20,
  rounded = true,
  title,
}: {
  code: string;
  size?: number;
  rounded?: boolean;
  title?: string;
}) {
  const cc = (currencyFlagCountry(code) || code?.slice(0, 2) || '').toLowerCase();
  // basePath: على معاينة GitHub Pages (/bravo-erp-preview) المسار المطلق /flags/.. يعطي 404
  const base = process.env.NEXT_PUBLIC_BASE_PATH || process.env.__NEXT_ROUTER_BASEPATH || '';
  const src = `${base}/flags/${cc}.svg`;
  return (
    <Img
      src={src}
      alt={title || `${code} flag`}
      title={title || (code ? `عملة ${code}` : undefined)}
      width={size}
      height={size * 0.75}
      loading="lazy"
      onError={(e) => {
        e.currentTarget.style.display = 'none';
      }}
      style={{
        borderRadius: rounded ? '20%' : 'var(--px-2)',
        objectFit: 'cover',
        display: 'inline-block',
        flexShrink: 0,
        boxShadow: '0 var(--px-1) var(--px-3) var(--flg-black-25)',
      }}
    />
  );
}


/* ═════════ src/design/primitives/Feedback.tsx (مدمج) ═════════ */
/**
 * Canonical feedback primitives. Implementations live in ./feedback/* (verbatim
 * originals); legacy `@/components/ui` paths are compatibility facades.
 */

/** Alert الوحيد للنظام — يُعاد تصديره من مصدره المركزي. */

export type { AlertTone } from '@/design/system';




/* ═════════ src/design/primitives/field/Field.tsx (مدمج) ═════════ */
/**
 * حقل إدخال موحّد — الشكل الوحيد لأي حقل في البرنامج، جوه صفحة فورم أو نافذة منبثقة:
 * label (+ أيقونة نوع الحقل) + عنصر التحكم + رسالة مساعدة أو خطأ.
 *
 * الأيقونة: لو الـ label نص عادي بتتحدد تلقائيًا من نوع الحقل عبر
 * src/design/system/field-icons.ts، ولو محتاج أيقونة معيّنة مرّر `icon`.
 * الصندوق نفسه (field-3d-icon) وشكل الـ label والمساعدة مصدرهم form-system.css.
 */
/**
 * عنوان الحقل — الشكل الوحيد لأي label في البرنامج.
 * Field بيستخدمه، وأي مكان عنده عنوان لسطر أزرار أو مجموعة اختيارات بيستخدمه كمان
 * (plain بيسيب المحتوى زي ما هو من غير غلاف truncate).
 */
export function FieldLabel({
  label,
  htmlFor,
  icon,
  required,
  className,
  plain,
  title,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  icon?: LucideIcon;
  required?: boolean;
  className?: string;
  plain?: boolean;
  title?: string;
}) {
  return (
    <label className={`input-label${className ? ` ${className}` : ''}`} htmlFor={htmlFor} title={title}>
      {icon && (
        <span className="field-3d-icon" aria-hidden>
          {React.createElement(icon, { size: 15 })}
        </span>
      )}
      {plain ? label : <span className="truncate">{label}</span>}
      {required && <span className="form-req" aria-hidden>*</span>}
    </label>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  required,
  hint,
  icon,
  children,
  className,
  labelClassName,
}: {
  /** نص الـ label — أو أي عنصر، ساعتها بتحط الأيقونة بنفسك بـ <FieldIcon> */
  label?: React.ReactNode;
  htmlFor?: string;
  /** نص الخطأ — يظهر أحمر ويلوّن الحقل */
  error?: React.ReactNode;
  required?: boolean;
  /** رسالة مساعدة تحت الحقل */
  hint?: React.ReactNode;
  /** أيقونة نوع الحقل — لو فاضية بتتحدد من نص الـ label */
  icon?: LucideIcon;
  /** عنصر التحكم (input / select / <FieldAddon> / مكوّن) */
  children: React.ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  /* الأيقونة: من الـ prop، أو نوع الحقل من نص الـ label، أو محايدة — نفس الصندوق دايمًا.
     لو الـ label جواه <FieldIcon> بنسيبها زي ما هي. */
  const fieldRef=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{const parent=fieldRef.current?.parentElement;if(parent)return registerFieldLayout(parent);},[]);
  const Icon = icon ?? (labelHasIcon(label) ? undefined : fieldIconFor(label));

  return (
    <div ref={fieldRef} className={`input-group${className ? ` ${className}` : ''}`}>
      {label && (
        <FieldLabel label={label} htmlFor={htmlFor} icon={Icon} required={required} className={labelClassName} />
      )}
      {children}
      {error && (
        <p className="input-error text-sm mt-1 flex items-center gap-1.5">
          <span aria-hidden>⚠</span>
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="field-hint text-sm mt-1 flex items-center gap-1.5">
          <span aria-hidden style={{ opacity: .7 }}>ⓘ</span>
          {hint}
        </p>
      )}
    </div>
  );
}

/* ═════════ src/design/primitives/field/SearchField.tsx (مدمج) ═════════ */
export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  hint?: string;
  error?: string;
  /** تأخير التنفيذ أثناء الكتابة (ms) — 0 = فوري */
  debounceMs?: number;
  className?: string;
}

/**
 * حقل البحث المركزي — نفس قالب .input + تأخير اختياري
 * حتى لا يُعاد ترشيح الجدول مع كل حرف.
 */
export function SearchField({
  value,
  onChange,
  placeholder = 'ابحث...',
  label,
  hint,
  error,
  debounceMs = 300,
  className,
}: SearchFieldProps) {
  const [inner, setInner] = React.useState(value);

  React.useEffect(() => {
    const timer = setTimeout(() => onChange(inner), debounceMs);
    return () => clearTimeout(timer);
  }, [inner, debounceMs, onChange]);

  return (
    <Field label={label} error={error} hint={hint}>
      <input
        className={`input${className ? ` ${className}` : ''}`}
        type="search"
        data-search-control="true"
        aria-label={label ?? placeholder}
        value={inner}
        placeholder={placeholder}
        onChange={(e) => setInner(e.target.value)}
      />
    </Field>
  );
}

/* ═════════ src/design/primitives/field/TextField.tsx (مدمج) ═════════ */
/** Props for the canonical text control. */
export interface TextFieldProps {
  label?: React.ReactNode;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  name?: string;
  id?: string;
  type?: string;
  required?: boolean;
  className?: string;
  /** عنصر التحكم فقط بدون Field — للاستخدام داخل Field موجود بالفعل */
  bare?: boolean;
  /** لا يضيف صنف .input — للحقول ذات التنسيق الخاص (جداول التكلفة) */
  plain?: boolean;
  /** قيمة ابتدائية لحقل غير مُتحكَّم به (شاشات المعاينة) */
  defaultValue?: string | number;
  dir?: 'rtl' | 'ltr' | 'auto';
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
  /** للأنواع الرقمية: أقل قيمة/خطوة الزيادة كما في <input> الأصلي */
  min?: number | string;
  max?: number | string;
  step?: number | string;
  maxLength?: number;
  pattern?: string;
  /** ربط عنصر <datalist> للاقتراحات */
  list?: string;
  /** لغة المحتوى — تُمرَّر للعنصر كما هي (en للكود/الأرقام) */
  lang?: string;
  /** تسمية للقارئ الصوتي عند غياب label مرئي */
  ariaLabel?: string;
  /** وصف إضافي للقارئ الصوتي (id لعنصر نصي) */
  ariaDescribedBy?: string;
  /** تجاوز aria-invalid يدويًا (عندما لا يكون الخطأ عبر error) */
  ariaInvalid?: boolean;
  /** حالة قراءة صريحة للقارئ الصوتي (مفيدة عند تعطيل التبويب على حقل للقراءة فقط) */
  ariaReadOnly?: boolean;
  /** ترتيب التنقل بالتبويب — -1 يمنع الوصول بالتبويب مع إبقاء الحقل مقروءًا */
  tabIndex?: number;
  /** معرّف اختبار (data-testid) — للاستخدام في اختبارات E2E فقط */
  testId?: string;
  onBlur?: () => void;
  onFocus?: () => void;
  /** مرجع للعنصر نفسه (للتحكم في التحديد/التمركز) */
  inputRef?: React.Ref<HTMLInputElement>;
  /** تلميح يظهر عند الوقوف على الحقل */
  title?: string;
  /** إعدادات التصحيح التلقائي في المتصفح */
  autoCorrect?: string;
  /** إعدادات الكتابة التلقائية للأحرف الكبيرة */
  autoCapitalize?: string;
  /** منع مديري كلمات المرور من تعبئة الحقل */
  dataLpIgnore?: boolean;
  /** وسم نوع النموذج لمنع التعبئة التلقائية */
  dataFormType?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  autoFocus?: boolean;
  spellCheck?: boolean;
  /** نمط سطري للعنصر نفسه فقط (عرض/محاذاة) — لا ألوان */
  style?: React.CSSProperties;
}

/** Text Field مركزي: label + hint + error + required عبر Field. */
export function TextField({
  label,
  value,
  onChange,
  placeholder,
  disabled,
  readOnly,
  hint,
  error,
  name,
  id,
  type = 'text',
  required,
  className,
  bare = false,
  plain = false,
  defaultValue,
  dir,
  inputMode,
  autoComplete,
  min,
  max,
  step,
  maxLength,
  pattern,
  list,
  lang,
  ariaLabel,
  ariaDescribedBy,
  ariaInvalid,
  ariaReadOnly,
  tabIndex,
  testId,
  onBlur,
  onFocus,
  inputRef,
  title,
  autoCorrect,
  autoCapitalize,
  dataLpIgnore,
  dataFormType,
  onKeyDown,
  autoFocus,
  spellCheck,
  style,
}: TextFieldProps) {
  const isSearch = type === 'search' || /ابحث|بحث|دوّر|دور في/.test(`${placeholder ?? ''} ${ariaLabel ?? ''}`) || /(?:search-input|header-search-input|matpick-search)/.test(className ?? '');
  const control = (
    <input
      data-search-control={isSearch ? 'true' : undefined}
      ref={inputRef}
      id={id}
      title={title}
      autoCorrect={autoCorrect}
      autoCapitalize={autoCapitalize}
      data-lpignore={dataLpIgnore ? 'true' : undefined}
      data-form-type={dataFormType}
      className={plain ? (className ?? '') : `input${className ? ` ${className}` : ''}`}
      type={type}
      value={value === undefined && defaultValue !== undefined ? undefined : value ?? ''}
      defaultValue={value === undefined && defaultValue !== undefined ? defaultValue : undefined}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      name={name}
      required={required}
      dir={dir}
      inputMode={inputMode}
      autoComplete={autoComplete}
      min={min}
      max={max}
      step={step}
      maxLength={maxLength}
      pattern={pattern}
      list={list}
      lang={lang}
      aria-label={ariaLabel ?? (isSearch && !label ? placeholder : undefined)}
      aria-invalid={ariaInvalid ?? (error ? true : undefined)}
      aria-describedby={ariaDescribedBy}
      aria-readonly={ariaReadOnly}
      tabIndex={tabIndex}
      data-testid={testId}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      autoFocus={autoFocus}
      spellCheck={spellCheck}
      style={style}
      onChange={(e) => onChange?.(e.target.value)}
    />
  );

  if (bare) return control;

  return (
    <Field label={label} htmlFor={id} error={error} hint={hint} required={required}>
      {control}
    </Field>
  );
}

/* ═════════ src/design/primitives/FilterBar.tsx (مدمج) ═════════ */
export interface FilterBarProps {
  /** حقول/قوائم/شرائح الفلترة */
  children?: React.ReactNode;
  search?: string;
  onSearch?: (value: string) => void;
  searchPlaceholder?: string;
  searchDebounceMs?: number;
  /** أزرار إضافية على الطرف الآخر (مثل «تطبيق» أو «تصدير») */
  actions?: React.ReactNode;
  onReset?: () => void;
  resetLabel?: string;
  /** عدد الفلاتر النشطة — يظهر بجانب زر الإفراغ */
  activeCount?: number;
  className?: string;
  /**
   * شكل شريط الفلاتر ذي الهوية الخاصة (كتلة filter-bar). البنية الوحيدة
   * تعيش هنا؛ الكتلة تمرّر الألوان والشرائح فقط ولا تُكرّر JSX.
   */
  palette?: FilterPaletteConfig;
}

/** هوية شريط الفلاتر — تُحقن من palette الكتلة، بلا قيم لونية داخل التنفيذ. */
export interface FilterPaletteConfig {
  searchIcon?: React.CSSProperties;
  searchInput?: React.CSSProperties;
  clearButton?: React.CSSProperties;
  chipStyle?: (active: boolean) => React.CSSProperties;
  label?: React.ReactNode;
  chips?: ReadonlyArray<ChipOption>;
  value?: string;
  onValueChange?: (value: string) => void;
}

/** الشكل القياسي: بحث + حقول + إفراغ، بنفس الشكل في كل الشاشات. */
function StandardFilterBar({
  children,
  search,
  onSearch,
  searchPlaceholder = 'ابحث...',
  searchDebounceMs = 0,
  actions,
  onReset,
  resetLabel = 'إفراغ الفلاتر',
  activeCount = 0,
  className,
}: FilterBarProps) {
  return (
    <div className={`bravo-filter-bar${className ? ` ${className}` : ''}`} role="search" aria-label="فلاتر">
      {onSearch && (
        <SearchField
          value={search ?? ''}
          onChange={onSearch}
          placeholder={searchPlaceholder}
          debounceMs={searchDebounceMs}
          className="bravo-filter-bar-search"
        />
      )}
      {children && <div className="bravo-filter-bar-fields">{children}</div>}
      <div className="bravo-filter-bar-actions">
        {onReset && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={onReset}
            disabled={activeCount === 0}
          >
            <RotateCcw size={15} />
            {resetLabel}
            {activeCount > 0 ? ` (${activeCount})` : ''}
          </button>
        )}
        {actions}
      </div>
    </div>
  );
}

/** شكل معمل التركيبات — نفس البنية السابقة للكتلة، حرفيًا، من مكان واحد. */
function PaletteFilterBar({
  search,
  onSearch,
  searchPlaceholder = 'ابحث...',
  palette,
}: Pick<FilterBarProps, 'search' | 'onSearch' | 'searchPlaceholder'> & { palette: FilterPaletteConfig }) {
  const showSearch = Boolean(onSearch);
  const chips = palette.chips ?? [];
  if (!showSearch && chips.length === 0) return null;

  const choose = (next: string) => {
    palette.onValueChange?.(next === palette.value && next !== '' ? '' : next);
  };

  return (
    <>
      {showSearch && (
        <div className="si-formula-lab-41 lab-search-wrap bravo-fl-search">
          <Search size={18} style={palette.searchIcon} />
          <TextField
            plain
            type="text"
            className="lab-search-input"
            placeholder={searchPlaceholder}
            style={palette.searchInput}
            value={search ?? ''}
            onChange={onSearch ?? (() => {})}
          />
          {search && (
            <Button
              bare
              type="button"
              onClick={() => onSearch?.('')}
              ariaLabel="مسح البحث"
              style={palette.clearButton}
            >
              <X size={15} strokeWidth={3} />
            </Button>
          )}
        </div>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {palette.label != null && (
            <span className="si-formula-lab-42 text-xs font-extrabold">{palette.label}</span>
          )}
          {chips.map((chip) => {
            const active = palette.value === chip.value;
            return (
              <Chip
                key={chip.value}
                bare
                onClick={() => choose(chip.value)}
                className="lab-pick-add"
                disabled={chip.disabled}
                style={palette.chipStyle?.(active)}
              >
                {chip.label}
                {chip.count !== undefined ? ` (${chip.count})` : null}
              </Chip>
            );
          })}
        </div>
      )}
    </>
  );
}

/**
 * صف حقول الفلترة — التعريف الوحيد لبنية صف الفلاتر الذي تكتبه الشاشات
 * داخل `filters={…}` في `ListPageTemplate` (نفس الصف في كل الشاشات).
 * لا يملك أي شكل خاص: الأصناف هي نفسها التي كانت تُكتب يدويًا في كل شاشة،
 * فتمرير `center` يعطي `justify-center` للشاشات التي كانت توسّط الحقول.
 */
export function FilterRow({
  children,
  center = false,
  className,
}: {
  children: React.ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center${center ? ' justify-center' : ''} gap-4${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
}

/** شريط الفلترة المركزي — بحث + حقول + إفراغ، بنفس الشكل في كل الشاشات. */
export function FilterBar(props: FilterBarProps) {
  if (props.palette) {
    return (
      <PaletteFilterBar
        search={props.search}
        onSearch={props.onSearch}
        searchPlaceholder={props.searchPlaceholder}
        palette={props.palette}
      />
    );
  }
  return <StandardFilterBar {...props} />;
}



/* ═════════ src/design/primitives/TabBar.tsx (مدمج) ═════════ */
/**
 * نواة شريط التبويبات — التعريف الوحيد لبنية `.form-tabs` / `.form-tab`
 * (الوسم، دور tablist، السمات، أيقونة، تسمية، وتبديل زر↔رابط).
 *
 * مستخدموها: PageTabs (تبويبات الصفحات) و FormTabs (تبويبات الفورم).
 * الشكل كله من CSS المركزي `.form-tabs` / `.form-tab*` — لا أنماط هنا.
 * أي اختلاف بين النوعين يبقى في مكوّنه: PageTabs يضيف href/dock،
 * وFormTabs يضيف شارة الحالة (form-tab-state) وصنف الاكتمال done.
 */




/** حاوية التبويبات: `.form-tabs` + أي أصناف إضافية من المستدعي. */
export function TabBar({
  children,
  className = '',
  ariaLabel,
}: {
  children: React.ReactNode;
  /** أصناف تُضاف بعد `form-tabs` (مثل tabs-purchases / mb-6 / form-tabs-wrap) */
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div data-tabs-template="standard" className={`form-tabs${className ? ` ${className}` : ''}`} role="tablist" aria-label={ariaLabel} onKeyDown={(event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const target = (event.target as HTMLElement).closest<HTMLElement>('[role="tab"]');
      if (!target) return;
      const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')).filter(item => !item.hasAttribute('disabled'));
      const current = items.indexOf(target);
      if (current < 0 || items.length === 0) return;
      event.preventDefault();
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
      const delta = event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : (rtl ? -1 : 1);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + delta + items.length) % items.length;
      items[next].focus({ preventScroll: true });
      if (items[next].tagName === 'BUTTON') {
        const label = items[next].getAttribute('aria-label');
        const group = event.currentTarget.getAttribute('aria-label');
        items[next].click();
        // Some workspaces render the tab strip inside the newly active panel.
        // Follow its replacement DOM so arrow navigation never drops focus.
        requestAnimationFrame(() => {
          const replacement = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"][aria-selected="true"]')).find(item =>
            item.getAttribute('aria-label') === label && item.getClientRects().length > 0 && item.closest('[role="tablist"]')?.getAttribute('aria-label') === group
          );
          replacement?.focus({ preventScroll: true });
        });
      }
    }}>
      {children}
    </div>
  );
}

/**
 * عنصر تبويب واحد. `icon` يُمرَّر جاهزًا (span.form-tab-icon أو أيقونة مباشرة)
 * عشان يفضل الـDOM لكل مستخدم زي ما هو بالحرف.
 */
export function TabItem({
  active,
  icon,
  label,
  trailing,
  description,
  href,
  onClick,
  className,
}: {
  active: boolean;
  icon?: React.ReactNode;
  label: string;
  /** محتوى يلي التسمية (شارة الحالة في تبويبات الفورم) */
  trailing?: React.ReactNode;
  description?: string;
  /** لو موجود التاب بيبقى رابط لصفحة تانية بدل تبديل داخلي */
  href?: string;
  onClick?: () => void;
  /** أصناف تُضاف بعد form-tab (مثل done) */
  className?: string;
}) {
  const cls = `form-tab${active ? ' active' : ''}${className ? ` ${className}` : ''}`;
  const inner = (
    <>
      {icon && <span className="form-tab-icon-shell" aria-hidden="true">{icon}</span>}
      <span className="form-tab-label">{label}</span>
      {trailing}
    </>
  );
  const title = [label, active ? 'التبويب الحالي' : '', description].filter(Boolean).join(' — ');
  return href ? (
    <Link href={href} title={title} role="tab" aria-label={label} aria-selected={active} tabIndex={active ? 0 : -1} className={cls}>
      {inner}
    </Link>
  ) : (
    <Button bare type="button" title={title} role="tab" ariaLabel={label} ariaSelected={active} tabIndex={active ? 0 : -1} className={cls} onClick={onClick}>
      {inner}
    </Button>
  );
}

/* ═════════ src/design/primitives/FormTabs.tsx (مدمج) ═════════ */
export interface FormTab {
  id: string;
  label: string;
  icon?: LucideIcon;
  /** حالة الحقول المطلوبة في التبويب — true يعني متعمّر */
  required?: boolean[];
}

/**
 * تبويبات الفورم: أيقونة + عدّاد الناقص + علامة اكتمال — بتأثير وقوف الشارة.
 * البنية من `TabBar` (نفس شريط كل الصفحات)، والزيادة الوحيدة هنا شارة الحالة.
 */
export function FormTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: FormTab[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <TabBar>
      {tabs.map((tab) => {
        const missing = (tab.required ?? []).filter((ok) => !ok).length;
        const total = (tab.required ?? []).length;
        const done = total > 0 && missing === 0;
        const Icon = tab.icon;
        const isActive = active === tab.id;

        return (
          <TabItem
            key={tab.id}
            active={isActive}
            className={done ? 'done' : undefined}
            icon={Icon ? <Icon className="form-tab-icon" size={18} strokeWidth={2.4} /> : null}
            label={tab.label}
            description={total > 0 ? (done ? 'كل الحقول المطلوبة مكتملة' : `متبقي ${missing} من ${total} حقول مطلوبة`) : undefined}
            onClick={() => onChange(tab.id)}
            trailing={
              total > 0 ? (
                <span className="form-tab-state" title={done ? 'مكتمل' : `متبقي ${missing} من ${total} حقول مطلوبة`} aria-hidden="true">
                  {done ? <Check size={15} strokeWidth={3.4} /> : missing}
                </span>
              ) : null
            }
          />
        );
      })}
    </TabBar>
  );
}

/* ═════════ src/design/primitives/overlay/usePortalPopup.ts (مدمج) ═════════ */
/** Shared margin between trigger and popup (matches all four originals). */
export const PORTAL_POPUP_MARGIN = 6;

export interface PortalPopupCoords {
  top: number;
  left: number;
  width: number;
  maxW: number;
}

export interface UsePortalPopupOptions {
  /** Fallback popup height when the popup is not rendered yet (280 / 240 / 220 per owner). */
  estimatedHeight?: number;
  margin?: number;
  align?: 'left' | 'right' | 'center';
  /** Keep a tall picker visible even when neither side of its trigger has enough room. */
  fitViewport?: boolean;
  edgePadding?: number;
  /** Minimum trigger-based width before content expansion. */
  getMinWidth?: (triggerRect: DOMRect) => number;
  expandToContent?: boolean;
  /** Viewport inset used when computing maxW (24 / 16). Ignored when hasMaxWidth is false. */
  inset?: number;
  /** false = no maxW at all (HeaderImportExport). */
  hasMaxWidth?: boolean;
  maxWidthSource?: 'trigger' | 'width';
  /** Select/UnitSelect: scroll trigger to center when flipped above. */
  centerOnFlip?: boolean;
  /** Select: false (Escape only inside the search input). Others: true. */
  globalEscape?: boolean;
}

/**
 * Shared popup shell extracted from Select / UnitSelect / ActionMenu / HeaderImportExport.
 * Only positioning + open/close lifecycle + listener cleanup is shared.
 * Each consumer keeps its own trigger, vars, rendering, search and selection behavior.
 */
export function usePortalPopup(options: UsePortalPopupOptions = {}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PortalPopupCoords>({ top: 0, left: 0, width: 0, maxW: 0 });
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const opts = useRef(options);
  useLayoutEffect(() => {
    opts.current = options;
  });

  /* القوائم المنبثقة تُكبَّر بـ CSS zoom (responsive-system.css). لذلك كل
     الحسابات هنا تتم في «مساحة القائمة» المحلية قبل التكبير: نقسم إحداثيات
     الزر والشاشة على المعامل، وبعد أن يضربه المتصفح يعود مطابقًا لمكان الزر
     وحجمه الحقيقي على الشاشة — بلا انزياح ولا خروج من حدود الشاشة.
     المعامل يُقرأ من مساحة العمل لأنه صار تعبير calc يُحسب من عرض الشاشة
     وحالة السايدبار، وقراءته كنص من --rs-zoom تُرجع NaN. */
  const zoomFactor = () => {
    if (typeof window === 'undefined') return 1;
    const host = document.querySelector('#bravo-workspace') ?? document.documentElement;
    const raw = parseFloat(getComputedStyle(host).zoom);
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  };

  /* scrollHeight هو الارتفاع الطبيعي للمحتوى حتى لو القائمة مقلّمة بـ max-height.
     القياس بـ offsetHeight كان بيعمل حلقة: نقصّ → القياس يصغر → نفك التقصيم
     → يكبر تاني → ResizeObserver يعيد الحساب → رعشة واضحة عند الفتح. */
  const naturalHeight = () => popupRef.current?.scrollHeight ?? (opts.current.estimatedHeight ?? 240);

  const reposition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const o = opts.current;
    const z = zoomFactor();
    const margin = (o.margin ?? PORTAL_POPUP_MARGIN) / z;
    /* حافة var(--p-px-10) محلية على الأقل: حركة الظهور translateY(-6px) ترفع القائمة
       بـ var(--p-px-6)، فلو كانت الحافة أصغر تطلع القائمة خارج أعلى الشاشة. */
    const edge = Math.max((o.edgePadding ?? 4) / z, 10);
    const gr = el.getBoundingClientRect();
    const r = {
      top: gr.top / z,
      bottom: gr.bottom / z,
      left: gr.left / z,
      right: gr.right / z,
      width: gr.width / z,
      height: gr.height / z,
    } as DOMRect;
    const viewport = o.fitViewport ? window.visualViewport : null;
    const viewportTop = (viewport?.offsetTop ?? 0) / z;
    const viewportLeft = (viewport?.offsetLeft ?? 0) / z;
    const vh = (viewport?.height ?? window.innerHeight) / z;
    const vw = (viewport?.width ?? window.innerWidth) / z;
    const ph = naturalHeight();
    const spaceBelow = viewportTop + vh - r.bottom;
    /* اقلب للأعلى لو المكان اللي تحت أضيق، واللي فوق أوسع — بدل ما تقتطع النافذة من الحافة */
    const flipAbove = spaceBelow < ph + margin * 2 && r.top > spaceBelow;
    const available = Math.max(
      120 / z,
      flipAbove ? r.top - margin * 2 : vh - r.bottom - margin * 2,
    );
    const usableHeight = o.fitViewport ? Math.max(1, vh - edge * 2) : available;
    const visibleH = Math.min(ph, usableHeight);
    if (popupRef.current) {
      const clamp = ph > usableHeight + 1;
      if (clamp) popupRef.current.style.setProperty('max-height', `${usableHeight}px`, 'important');
      else popupRef.current.style.removeProperty('max-height');
      popupRef.current.style.overflowY = clamp ? 'auto' : '';
    }
    /* التموضع النهائي يُحسب مرة واحدة على الارتفاع المرئي بعد القصّ،
       فما فيش قفزة بين أول رسم والـ rAF اللي بعده. */
    const wantedTop = flipAbove ? Math.max(edge, r.top - visibleH - margin) : r.bottom + margin;
    const top = Math.max(viewportTop + edge, Math.min(wantedTop, viewportTop + vh - visibleH - edge));
    let w: number;
    if (o.getMinWidth) w = o.getMinWidth(r);
    else w = r.width;
    if (o.expandToContent !== false && popupRef.current) {
      const contentW = popupRef.current.scrollWidth ?? 0;
      if (contentW > w) w = contentW;
    }
    let maxW = 0;
    if (o.hasMaxWidth !== false) {
      const inset = (o.inset ?? 24) / z;
      const src = o.maxWidthSource === 'trigger' ? r.width : w;
      maxW = Math.max(src, vw - inset);
      if (o.fitViewport) maxW = Math.max(1, vw - edge * 2);
      if (w > maxW) w = maxW;
    }
    const alignRight = o.align === 'right';
    const left = o.align === 'center'
      ? Math.max(viewportLeft + edge, Math.min(r.left + (r.width - w) / 2, viewportLeft + vw - w - edge))
      : alignRight
      ? Math.max(edge, Math.min(r.right - w, vw - w - edge))
      : Math.max(edge, Math.min(r.left, vw - w - edge));
    setCoords((prev) =>
      prev.top === top && prev.left === left && prev.width === w && prev.maxW === maxW
        ? prev
        : { top, left, width: w, maxW },
    );
  };

  useLayoutEffect(() => {
    if (!open) return;
    if (popupRef.current) popupRef.current.style.removeProperty('max-height');
    reposition();
    const el = triggerRef.current;
    const o = opts.current;
    const z = zoomFactor();
    const margin = (o.margin ?? PORTAL_POPUP_MARGIN) / z;
    const edge = Math.max((o.edgePadding ?? 4) / z, 10);
    if (o.centerOnFlip && el) {
      const gr = el.getBoundingClientRect();
      const rTop = gr.top / z;
      const spaceBelow = window.innerHeight / z - gr.bottom / z;
      if (spaceBelow < naturalHeight() + margin * 2 && rTop > spaceBelow) {
        el.scrollIntoView({ block: 'center' });
        reposition();
      }
    }
    /* الارتفاع النهائي يتحدد بعد أول رسم ثم قد يتغير مع تحميل الخيارات.
       نعيد الحساب بعد الرسم، ومع أي تغيير في الارتفاع، حتى يبقى التثبيت
       داخل حدود الشاشة في كل المقاسات. */
    const raf = window.requestAnimationFrame(() => reposition());
    let lastH = naturalHeight();
    const ro = typeof ResizeObserver !== 'undefined' && popupRef.current
      ? new ResizeObserver(() => {
          const h = naturalHeight();
          if (Math.abs(h - lastH) > 1) {
            lastH = h;
            reposition();
          }
        })
      : null;
    if (ro && popupRef.current) ro.observe(popupRef.current);
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
    // reposition/naturalHeight يقرآن refs فقط (هوية ثابتة سلوكيًا) — إضافتهما للتبعيات تعيد التشغيل كل رندر
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onScroll = (e: Event) => {
      if (popupRef.current && popupRef.current.contains(e.target as Node)) return;
      reposition();
    };
    const onResize = () => reposition();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('scroll', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('scroll', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const useEscape = opts.current.globalEscape !== false;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapRef.current && !wrapRef.current.contains(target) && !(popupRef.current && popupRef.current.contains(target))) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    if (useEscape) document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      if (useEscape) document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return { open, setOpen, coords, setCoords, wrapRef, triggerRef, popupRef, reposition };
}

/* ═════════ src/design/primitives/HeaderImportExport.tsx (مدمج) ═════════ */
const MARGIN = 6;

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : { r: 0, g: 0, b: 0 };
}

export interface HeaderExportItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * زر واحد يجمع استيراد + تصدير، وعند الضغط تظهر قائمة بنفس شكل
 * باقي قوائم البرنامج المنسدلة (select-popup tinted-popup).
 */
export function HeaderImportExport({
  color,
  colorLight,
  index = 1,
  onImport,
  onExport,
  exportItems,
  gradient = false,
  label = 'استيراد / تصدير',
  importLabel = 'استيراد',
  exportLabel = 'تصدير',
}: {
  color: string;
  colorLight: string;
  index?: number;
  onImport: () => void;
  /** تصدير بفعل واحد — بيتجاهله لو فيه exportItems */
  onExport?: () => void;
  /** خيارات تصدير متعددة (JSON / CSV / Excel …) */
  exportItems?: HeaderExportItem[];
  /** نفس تدرّج أزرار الهيدر */
  gradient?: boolean;
  label?: string;
  importLabel?: string;
  exportLabel?: string;
}) {
  const { open, setOpen, coords, wrapRef: ref, triggerRef: btnRef, popupRef: menuRef } = usePortalPopup({
    estimatedHeight: 220,
    margin: MARGIN,
    align: 'right',
    edgePadding: 8,
    hasMaxWidth: false,
    expandToContent: false,
    centerOnFlip: false,
    globalEscape: true,
    getMinWidth: (r) => Math.max(200, Math.round(r.width)),
  });
  const rgb = hexToRgb(color);
  const vars = {
    '--sc': color,
    '--sc-light': colorLight,
    '--io-rgb': `${rgb.r}, ${rgb.g}, ${rgb.b}`,
  } as React.CSSProperties;


  const exportList: HeaderExportItem[] = exportItems?.length
    ? exportItems
    : [{ key: 'export', label: exportLabel, icon: <Download size={16} />, onClick: () => onExport?.(), disabled: !onExport }];

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            className="select-popup action-menu-popup tinted-popup hdr-ie-popup"
            style={{ position: 'fixed', top: coords.top, left: coords.left, right: 'auto', width: coords.width, ...vars }}
          >
            <Button
              bare
              type="button"
              role="menuitem"
              className="select-option"
              onClick={() => {
                setOpen(false);
                onImport();
              }}
            >
              <span className="select-option-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--rem-0-55)' }}>
                <Upload size={16} />
                <span>{importLabel}</span>
              </span>
            </Button>
            {exportList.map((it) => (
              <Button
                bare
                key={it.key}
                type="button"
                role="menuitem"
                className="select-option"
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false);
                  it.onClick();
                }}
              >
                <span className="select-option-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--rem-0-55)' }}>
                  {it.icon ?? <Download size={16} />}
                  <span>{it.label}</span>
                </span>
              </Button>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <Button
        bare
        buttonRef={btnRef}
        type="button"
        className="bravo-hdr-io-btn hdr-io-btn group relative flex items-center gap-2 p-2 dsr-control overflow-hidden animate-slide-up shrink-0"
        ariaHasPopup="menu"
        ariaExpanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          animationDelay: `${0.1 + Math.min(index, 5) * 0.07}s`,
          animationFillMode: 'backwards',
          background: gradient ? headerGradient(colorLight, color) : color,
          border: 'var(--px-1-5) solid var(--hie-white-45)',
          cursor: 'pointer',
          color: 'var(--hie-white)',
          ...vars,
        }}
      >
        <div
          className="bravo-hdr-io-icon w-9 h-9 dsr-chip flex items-center justify-center shadow-lg transition-all duration-[var(--ds-t-0p3)]"
          style={{
            background: gradient ? headerGradient(colorLight, color) : 'var(--hie-white)',
            position: 'relative',
            zIndex: 2,
            flexShrink: 0,
            color: gradient ? 'var(--hie-white)' : color,
          }}
        >
          <ArrowUpDown size={20} />
        </div>
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 'var(--rem-0-35)' }}>
          <span style={{ fontWeight: 700, fontSize: 'var(--rem-0-95)', transition: 'color var(--ds-t-0p3) var(--ds-ease-default)', whiteSpace: 'nowrap' }}>{label}</span>
          <ChevronDown
            size={16}
            style={{ transition: 'transform var(--ds-t-0p2) var(--ds-ease-default)', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
          />
        </div>
      </Button>

      {popup}
    </div>
  );
}

/* ═════════ src/design/primitives/Overlay.tsx (مدمج) ═════════ */
/** Canonical overlay primitives. Implementations live in ./overlay/* (verbatim
 *  originals); legacy `@/components/ui` paths are compatibility facades. */




/* ═════════ src/design/primitives/PageTabs.tsx (مدمج) ═════════ */
export interface PageTab {
  key: string;
  label: string;
  icon?: React.ReactNode;
  /** لو موجود التاب بيبقى رابط لصفحة تانية بدل تبديل داخلي */
  href?: string;
}

/**
 * شريط تبويبات الصفحة — المصدر الوحيد لكل صفحات البرنامج.
 * بيتحط فوق الجدول مباشرة (TabsDock) والشكل كله من `.form-tabs` في CSS المركزي.
 * البنية (tablist/tab/أيقونة/تسمية) من `TabBar`، وأي تغيير في الشكل من CSS فقط.
 */
export function PageTabs({
  tabs,
  active,
  onChange,
  ariaLabel,
  dock = true,
  wrap = false,
}: {
  tabs: PageTab[];
  active: string;
  onChange?: (key: string) => void;
  ariaLabel?: string;
  dock?: boolean;
  /** للأشرطة اللي تابّاتها كتير: تنزل سطر بدل ما تتقص */
  wrap?: boolean;
}) {
  const bar = (
    <TabBar className={`page-tabs${wrap ? ' form-tabs-wrap' : ''}`} ariaLabel={ariaLabel}>
      {tabs.map((t) => (
        <TabItem
          key={t.key}
          active={active === t.key}
          icon={t.icon ? <span className="form-tab-icon">{t.icon}</span> : null}
          label={t.label}
          href={t.href}
          onClick={t.href ? undefined : () => onChange?.(t.key)}
        />
      ))}
    </TabBar>
  );
  return dock ? <TabsDock>{bar}</TabsDock> : bar;
}

/* ═════════ src/design/primitives/StableSpan.tsx (مدمج) ═════════ */
interface StableProps {
  as?: 'span' | 'td' | 'div' | 'label' | 'p';
  className?: string;
  children: React.ReactNode;
}

/** غلاف يعرض النصوص المتغيّرة بين السيرفر والعميل (مثل formatCurrency) بلا خطأ Hydration */
export function Stable({ as = 'span', className, children }: StableProps) {
  const Tag = as;
  return (
    <Tag suppressHydrationWarning className={className}>
      {children}
    </Tag>
  );
}

/* ═════════ src/design/primitives/Text.tsx (مدمج) ═════════ */
/**
 * Canonical text/value primitives — the single source for numeric/value display.
 * `Text` keeps its existing TextField alias/API. MoneyAmount and RMMoney are the
 * originals moved verbatim (different markup/ordering), so behavior is unchanged.
 */



export interface MoneyAmountProps {
  /** المبلغ — رقم أو نص */
  value: number | string | null | undefined;
  /** عدد الخانات العشرية (undefined = الافتراضي) */
  decimals?: number;
  /** كود عملة مختلف عن عملة البرنامج */
  code?: string;
  /** حجم الشارة */
  size?: 'xs' | 'sm' | 'md';
  /** لون صريح (يرث لون القسم لو اتسب) */
  accent?: string;
  className?: string;
  /** الافتراضي: شكل العملة المركزي من الإعدادات (شارة/نص) على كل البرنامج.
   *  `plain={false}` فقط = فرض الشارة اللامعة البارزة (للأرقام المميزة) */
  plain?: boolean;
}

/**
 * المبلغ الرسمي — الرقم + رمز العملة بشكل الإعداد المركزي الموحّد
 * في كل البرنامج؛ الشارة اللامعة تُفرض بـ `plain={false}` فقط.
 */
export function MoneyAmount({
  value,
  decimals,
  code,
  size = 'xs',
  accent,
  className,
  plain,
}: MoneyAmountProps) {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  /* الافتراضي مركزي: صحيح بلا كسر، والكسر بمنزلتين بالكتير — بدل `.000`
     اللي بيطلع من الإعداد العام. أي caller يقدر يفرض عدد الخانات صراحةً. */
  const shownDecimals = decimals ?? leanDecimals(safe);
  return (
    <span className={`money${className ? ` ${className}` : ''}`}>
      <CurrencyBadge size={size} symbol={code ? currencySymbol(code) : undefined} accent={accent} variant={plain === false ? 'badge' : undefined} />
      <span className="money-number">{formatNumber__Text(safe, shownDecimals)}</span>
    </span>
  );
}

/**
 * الرقم الظاهر الوحيد في كل الأقسام — نفس الشكل، وكل إعداداته (شكل الأرقام،
 * الفواصل، عدد الخانات) جاية من «شكل الأرقام» في الإعدادات. أي رقم نصي في
 * العرض يمرّ على هنا بدل ما يتكتب مباشرة في JSX.
 */
export function NumberText({
  value,
  decimals,
  suffix,
  className,
}: {
  value: number | string | null | undefined;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  /* زي المبلغ: صحيح بلا كسر، والكسر بمنزلتين بالكتير — ما يظهرش `.000`
     إلا لو caller فرض عدد الخانات صراحةً. */
  return (
    <Stable className={`num-text${className ? ` ${className}` : ''}`}>
      {formatNumber__Text(safe, decimals ?? leanDecimals(safe))}{suffix ?? ''}
    </Stable>
  );
}

/** عدّاد صحيح (عدد فواتير/أصناف/خطوات) — نفس شكل الأرقام بلا كسور */
export function CountText({
  value,
  className,
}: {
  value: number | string | null | undefined;
  className?: string;
}) {
  return <NumberText value={value} decimals={0} className={className} />;
}

/** نسبة مئوية بنفس شكل الأرقام، من غير أصفار زايدة (.000) */
export function PercentText({
  value,
  className,
}: {
  value: number | string | null | undefined;
  className?: string;
}) {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return <NumberText value={safe} decimals={leanDecimals(safe)} suffix="%" className={className} />;
}

/** خلية المبلغ الموحدة للجداول — رقم + شارة العملة (مرة واحدة فقط) */
export function RMMoney({
  value,
  className,
}: {
  value: string | number;
  className?: string;
}) {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value);
  const safe = Number.isFinite(n) ? n : 0;
  return (
    <span className={`rm-money ${className || ''}`}>
      <NumberText value={safe} decimals={leanDecimals(safe)} /> <CurrencyBadge size="xs" />
    </span>
  );
}

/* ═════════ src/design/primitives/Pagination.tsx (مدمج) ═════════ */
/** عدد الصفوف في صفحة الجداول الموحّدة — نفس رقم صفحة المواد الخام. */
export const TABLE_PAGE_SIZE = 25;

export interface TablePaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/**
 * الشريط الوحيد للتنقل بين صفحات الجداول: «السابق» + أرقام الصفحات + «التالي».
 * كل الجداول (بما فيها سجل التدقيق) تستخدم هذا المكوّن — الشكل والألوان
 * من الطبقة الموحّدة `.table-pagination` في `src/app/tables.css`.
 */
export function TablePagination({ currentPage, totalPages, onPageChange }: TablePaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav className="table-pagination" aria-label="التنقل بين الصفحات">
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Button
          bare
          className="btn btn-sm btn-outline justify-self-start"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
        >
          <ChevronRight size={16} />
          السابق
        </Button>
        <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="أرقام الصفحات">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => {
            const isCurrent = page === currentPage;
            return (
              <Button
                bare
                key={page}
                type="button"
                className={`grid h-9 min-w-9 place-items-center dsr-chip border px-2 text-sm font-bold transition-colors ${isCurrent ? 'border-[var(--sc,var(--p-3b82f6))] bg-[var(--sc,var(--p-3b82f6))] text-[color:var(--sys-surface)] shadow-sm' : 'border-[var(--border)] bg-[color:var(--sys-surface)] text-[var(--text-primary)] hover:border-[var(--sc,var(--p-3b82f6))] hover:text-[var(--sc,var(--p-3b82f6))]'}`}
                onClick={() => onPageChange(page)}
                ariaLabel={`الصفحة ${page}`}
                ariaCurrent={isCurrent ? 'page' : undefined}
              >
                <CountText value={page} />
              </Button>
            );
          })}
        </div>
        <Button
          bare
          className="btn btn-sm btn-outline justify-self-end"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
        >
          التالي
          <ChevronLeft size={16} />
        </Button>
      </div>
    </nav>
  );
}

/* ═════════ src/design/primitives/StatRow.tsx (مدمج) ═════════ */
/** صف كروت الإحصائيات — 4 في الصف على الديسكتوب، المصدر الوحيد لكل الصفحات (stat-row.css). */
export function StatRow({ children }: { children: React.ReactNode }) {
  return <div className="stat-row">{children}</div>;
}

/* ═════════ src/design/primitives/Table.tsx (مدمج) ═════════ */
/**
 * Canonical table primitives. `DataTable` is a protected implementation and
 * remains the single source at `src/components/ui/DataTable.tsx`; this module is
 * the official design-layer surface for it and for the shared cell helpers.
 */




/**
 * حزمة بنية الجداول المنخفضة المستوى — للمستندات والجداول المخصّصة التي لا
 * تناسبها `DataTable`. تُمرّر كل الخصائص كما هي (className/style/data-*)
 * حتى يبقى الشكل الناتج مطابقًا تمامًا للجدول المكتوب يدويًا.
 */
type TableElementProps<T extends keyof React.JSX.IntrinsicElements> =
  React.ComponentPropsWithoutRef<T>;

export const Table = React.forwardRef<HTMLTableElement, TableElementProps<'table'>>(
  function Table(props, ref) {
    return <table ref={ref} {...props} />;
  },
);

export const THead = React.forwardRef<HTMLTableSectionElement, TableElementProps<'thead'>>(
  function THead(props, ref) {
    return <thead ref={ref} {...props} />;
  },
);

export const TBody = React.forwardRef<HTMLTableSectionElement, TableElementProps<'tbody'>>(
  function TBody(props, ref) {
    return <tbody ref={ref} {...props} />;
  },
);

export const TR = React.forwardRef<HTMLTableRowElement, TableElementProps<'tr'>>(
  function TR(props, ref) {
    return <tr ref={ref} {...props} />;
  },
);

export const TH = React.forwardRef<HTMLTableCellElement, TableElementProps<'th'>>(
  function TH(props, ref) {
    return <th ref={ref} {...props} />;
  },
);

export const TD = React.forwardRef<HTMLTableCellElement, TableElementProps<'td'>>(
  function TD(props, ref) {
    return <td ref={ref} {...props} />;
  },
);

/** خلية الكود الموحدة — شارة تنقلب عند الوقوف مثل الخامات */
export function RMCode({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono rm-code">
      {children}
    </span>
  );
}

/* ═════════ src/design/primitives/ThemeCard.tsx (مدمج) ═════════ */
/**
 * بطاقة ثيم واحدة في صفحة التحكم بالشكل.
 * المعاينة مربع صغير بيحاكي شكل الشاشة بلون الثيم نفسه.
 * طبقة التصميم هي المسموح لها بالأنماط المضمّنة للألوان الديناميكية.
 */
export interface ThemeCardProps {
  name: string;
  note?: string;
  background: string;
  surface: string;
  primary: string;
  selected?: boolean;
  onSelect?: () => void;
}

export function ThemeCard({ name, note, background, surface, primary, selected, onSelect }: ThemeCardProps) {
  return (
    <button
      type="button"
      className={`ds-theme-card${selected ? ' is-selected' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
      title={name}
    >
      <span className="ds-theme-preview" style={{ background }}>
        <span className="ds-theme-bar" style={{ background: primary }} />
        <span className="ds-theme-mini" style={{ background: surface }}>
          <span className="ds-theme-line is-short" />
          <span className="ds-theme-line" />
          <span className="ds-theme-pill" style={{ background: primary }} />
        </span>
      </span>
      <span className="ds-theme-name">{name}</span>
      {note ? <span className="ds-theme-note">{note}</span> : null}
    </button>
  );
}

/* ═════════ src/design/primitives/UnitBadge.tsx (مدمج) ═════════ */
/** Compatibility facade — canonical implementation lives in src/design/primitives/Badge. */


/* ═════════ src/design/primitives/ViewModeToggle.tsx (مدمج) ═════════ */
/**
 * مبدّل شكل العرض (شبكة / جدول) — مصدر واحد لكل الصفحات اللي فيها صور.
 *
 * بيستخدمه:
 *   - PackagingView (المرجع)
 *   - SuppliersView / FormulasView / ProductsView / PricingDraftsView
 *
 * أي تعديل هنا أو في قاعدة .view-mode-toggle في packaging.css بينعكس في كل الصفحات.
 */




export type ViewMode = 'grid' | 'table';

export function ViewModeToggle({
  mode,
  onChange,
}: {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <div className="view-mode-toggle" role="group" aria-label="شكل العرض">
      <Button
        bare
        type="button"
        className={mode === 'grid' ? 'active' : ''}
        ariaPressed={mode === 'grid'}
        onClick={() => onChange('grid')}
      >
        <LayoutGrid />
        شبكة
      </Button>
      <Button
        bare
        type="button"
        className={mode === 'table' ? 'active' : ''}
        ariaPressed={mode === 'table'}
        onClick={() => onChange('table')}
      >
        <List />
        جدول
      </Button>
    </div>
  );
}

/* ═════════ src/design/primitives/card/SupplierCard.tsx (مدمج) ═════════ */
/**
 * كارت المورد — المصدر الواحد لشكل المورد في البرنامج.
 *
 * بيستهلكه:
 *   - صفحة الموردين الحقيقية (SuppliersView)
 *   - معرض القوالب /templates في قسم الموردين
 *
 * فأي تعديل هنا بينعكس في الاتنين في نفس الوقت.
 */









export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address: string;
  notes?: string;
  emoji: string;
  image: string;
  supplierType: 'raw_materials' | 'products';
  materialsCount: number;
  totalMaterialsValue: number;
  balance: number;
  isActive: boolean;
}

export const SUPPLIER_ICONS = ['🏭', '🧪', '🧴', '📦', '⚗️', '🔬', '🧫', '💊'];

/** اسم شبكة الكروت — واحد للصفحة الحقيقية وواحد للمعرض */
export const SUPPLIER_GRID = 'sup-grid';

function hexToRgb__SupplierCard(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : { r: 0, g: 0, b: 0 };
}

const fmtDigits = (v: string | number) => formatDigits(String(v));
const fmtNumber = (v: number, digits = 0) => formatNumber__Text(Number(v ?? 0), digits);

/** صندوق إحصائية صغير جوه الكارت */
export function CardStat({
  value,
  label,
  icon,
  tone,
}: {
  value: React.ReactNode;
  icon?: React.ReactNode;
  label: string;
  tone: string;
}) {
  const rgb = hexToRgb__SupplierCard(tone);
  /* لو اتمرّر React.ReactNode (زي MoneyAmount) نعرضه زي ما هو —
     القالب هو اللي بيتولى الرقم والشارة. ولو نص عادي نفصله. */
  const isNode = React.isValidElement(value);
  const parts = isNode ? ['', ''] : String(value).split(' ');
  const amount = isNode ? null : (parts[0] ?? String(value));
  const unit = isNode ? null : parts.slice(1).join(' ');
  return (
    <div
      className="sup-stat"
      style={
        {
          '--stat-t': tone,
          '--stat-rgb': `${rgb.r}, ${rgb.g}, ${rgb.b}`,
          /* شارة العملة تاخد لون الـstat نفسه — المستحقات أحمر،
             قيمة المواد لون القسم. عشان كده CurrencyBadge بيرث --sc. */
          '--sc': tone,
        } as React.CSSProperties
      }
    >
      <span className="sup-stat-head">
        {icon ? <span className="sup-stat-icon">{resolve3DIcon(icon) ? <Icon3DGlyph icon={icon} /> : icon}</span> : null}
        <span className="sup-stat-label">{label}</span>
      </span>
      <span suppressHydrationWarning className="sup-stat-amount">
        {isNode ? value : <>{amount}{unit && <span className="sup-stat-unit">{unit}</span>}</>}
      </span>
    </div>
  );
}

export function SupplierCard({
  supplier,
  index,
  base,
  onDelete,
  selected,
  onToggle,
  selectionMode,
  sectionColor,
  sectionColorLight,
  preview,
  onOpen,
}: {
  supplier: Supplier;
  index: number;
  /** مسار القسم — بيتجاهل في وضع المعاينة */
  base?: string;
  onDelete?: (s: Supplier) => void;
  selected?: boolean;
  onToggle?: (s: Supplier) => void;
  selectionMode?: boolean;
  sectionColor: string;
  sectionColorLight?: string;
  /** في معرض القوالب: معاينة بدون تنقّل */
  preview?: boolean;
  /** وجوده يعني «عرض» يفتح النافذة الموحّدة بدل صفحة جديدة */
  onOpen?: () => void;
}) {
  const icon = SUPPLIER_ICONS[index % SUPPLIER_ICONS.length];
  const sc = sectionColor;
  /* درجة أفتح من لون القسم نفسه — بن tint مش بلون الوحدة الفاتح.
     light للموردين (P['faf8f4']) قريب من الأبيض، واستخدامه مباشرة
     كـ stop في التدرّج كان بيطلع شريط أبيض ضخم في نص الهيدر. */
  const tint = (pct: number) => `color-mix(in srgb, ${sc} ${pct}%, var(--p-ffffff))`;
  const router = useRouter();
  const href = base ? `${base}/suppliers/${supplier.id}` : '#';
  const cardVars = {
    '--sup-idle-shadow': '0 var(--p-px-2) var(--p-px-8) -2px var(--p-rgba-0-0-0-1), inset 0 var(--p-px-1) 0 var(--p-rgba-255-255-255-6)',
    '--sup-hover-shadow': `0 var(--p-px-32) var(--p-px-64) -18px ${sc}44, 0 0 0 var(--p-px-1) ${sc}22`,
    '--sup-selected-shadow': `0 var(--p-px-24) var(--p-px-50) -16px ${sc}55, 0 0 0 var(--p-px-2) ${sc}33`,
    '--sup-idle-border': supplier.isActive
      ? `var(--p-px-2) solid color-mix(in srgb, ${sc} 38%, var(--p-ffffff))`
      : 'var(--p-px-2) solid var(--p-f8a5a5)',
    '--sup-hover-border': `var(--p-px-2-5) solid ${sc}88`,
    '--sup-selected-border': `var(--p-px-2-5) solid ${sc}`,
  } as React.CSSProperties;

  return (
    <div
      className="bravo-sup-card sup-card animate-slide-up"
      data-selected={selected ? 'true' : 'false'}
      style={{
        animationDelay: `${0.05 + Math.min(index, 6) * 0.06}s`,
        animationFillMode: 'backwards' as const,
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 24,
        cursor: 'pointer',
        background: `linear-gradient(180deg,
          color-mix(in srgb, ${sc} 16%, var(--suc-white)) 0%,
          color-mix(in srgb, ${sc} 6%, var(--suc-white)) 100%)`,
        ...cardVars,
      } as React.CSSProperties}
      {...(!preview ? detailSurface(() => { if (onOpen) onOpen(); else router.push(href); }) : {})}
    >

      {/* الهيدر — لونه ثابت، ما بيتغيّرش بالوقوف */}
      <div
        className="sup-card-header"
        style={{
          background: supplier.isActive
            ? `linear-gradient(135deg, ${sc} 0%, ${tint(64)} 100%)`
            : 'linear-gradient(135deg, var(--suc-red-600) 0%, var(--suc-red-700) 50%, var(--suc-red-800) 100%)',
          position: 'relative',
          overflow: 'hidden',
          padding: 'var(--rem-1-25)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          gap: 'var(--rem-0-85)',
        }}
      >
        <div
          className="si-supplier-card-1"
        />
        <div
          className="si-supplier-card-2"
        />

        <div
          onClick={(e) => {
            e.stopPropagation();
            if (selectionMode) onToggle?.(supplier);
          }}
          title="تحديد للحذف الجماعي"
          style={{
            position: 'absolute',
            top: 'var(--rem-0-6)',
            left: 'var(--rem-0-6)',
            zIndex: 3,
            width: 'var(--px-30)',
            height: 'var(--px-30)',
            borderRadius: 'var(--px-9)',
            background: selected ? 'var(--suc-white)' : 'var(--suc-white-22)',
            border: `var(--px-2) solid ${selected ? sc : 'var(--suc-white-45)'}`,
            display: selectionMode ? 'flex' : 'none',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            backdropFilter: 'blur(var(--px-4))',
            boxShadow: selected ? '0 var(--px-2) var(--px-8) var(--suc-black-25)' : 'none',
            color: selected ? sc : 'var(--suc-white)',
            fontWeight: 900,
            fontSize: 'var(--rem-1)',
            lineHeight: 1,
          }}
        >
          {selected ? '✓' : ''}
        </div>

        <div className="si-supplier-card-3">
          <div
            className="si-supplier-card-4 bravo-sup-card-visual"
          >
            {supplier.image ? (
              <Img
                src={supplier.image}
                alt=""
                className="si-supplier-card-5"
              />
            ) : supplier.emoji ? (
              <span>{supplier.emoji}</span>
            ) : (
              icon
            )}
          </div>

          <div className="si-supplier-card-6">
            <p
              className="si-supplier-card-7"
            >
              {supplier.name}
            </p>
            <p
              className="si-supplier-card-8"
            >
              {fmtDigits(supplier.code)}
            </p>
          </div>
        </div>

        <div className="sup-pills">
          <span
            className="sup-pill"
            data-tone="solid"
            style={{ ['--pill-c' as string]: supplier.isActive ? 'var(--suc-green-600)' : 'var(--suc-red-600)' }}
          >
            <CheckCircle size={12} />
            {supplier.isActive ? 'نشط' : 'غير نشط'}
          </span>
          <span
            className="sup-pill"
            data-tone="solid"
            style={{
              ['--pill-c' as string]: supplier.supplierType === 'products' ? 'var(--suc-purple-600)' : 'var(--suc-blue-600)',
            }}
          >
            {supplier.supplierType === 'products' ? 'منتجات' : 'مواد خام'}
          </span>
          <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: 'var(--suc-slate-700)' }}>
            <Package size={12} />
            {fmtNumber(supplier.materialsCount, 0)} مواد
          </span>
        </div>
      </div>

      {/* ── BODY: Stats Boxes ── */}
      <div className="si-supplier-card-9">
        <div className="sup-stat-list">
          <CardStat
            icon={<DollarSign size={18} />}
            label="قيمة المواد"
            value={<><MoneyAmount value={supplier.totalMaterialsValue} /></>}
            tone={sc}
          />
          <CardStat
            icon={<AlertTriangle size={18} />}
            label="المستحقات"
            value={<><MoneyAmount value={supplier.balance} /></>}
            tone={P['dc2626']}
          />
        </div>
      </div>

      {/* ── ACTIONS FOOTER ── */}
      <div
        className="si-supplier-card-10"
      >
        {preview ? (
          <>

            <span className="rm-action-btn" style={{ background: 'var(--suc-amber-600)', ['--btn-c' as string]: 'var(--suc-amber-600)' } as React.CSSProperties} title="تعديل">
              <Edit size={14} />
              <span>تعديل</span>
            </span>
            <span className="rm-action-btn" style={{ background: 'var(--suc-red-600)', ['--btn-c' as string]: 'var(--suc-red-600)' } as React.CSSProperties} title="حذف">
              <Trash2 size={14} />
              <span>حذف</span>
            </span>
          </>
        ) : (
          <>

            <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn" style={{ background: 'var(--suc-amber-600)', ['--btn-c' as string]: 'var(--suc-amber-600)' }} title="تعديل">
              <Edit size={14} />
              <span>تعديل</span>
            </Link>
            <Button
              bare
              className="rm-action-btn"
              style={{ background: 'var(--suc-red-600)', ['--btn-c' as string]: 'var(--suc-red-600)' }}
              title="حذف"
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.(supplier);
              }}
            >
              <Trash2 size={14} />
              <span>حذف</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/** بيانات معاينة للمعرض */
export const PREVIEW_SUPPLIERS: Supplier[] = [
  { id: '1', code: 'SUP-001', name: 'شركة الكيماويات المصرية', contactPerson: 'أحمد محمود', phone: '01012345678', email: 'info@egychem.com', address: 'القاهرة - المنطقة الصناعية', emoji: '🏭', image: '', supplierType: 'raw_materials', materialsCount: 45, totalMaterialsValue: 125000, balance: 25000, isActive: true },
  { id: '2', code: 'SUP-002', name: 'مصنع الزيوت النباتية', contactPerson: 'محمد علي', phone: '01123456789', email: 'sales@oils.com', address: 'الإسكندرية - برج العرب', emoji: '🛢️', image: '', supplierType: 'raw_materials', materialsCount: 18, totalMaterialsValue: 45000, balance: 0, isActive: true },
  { id: '3', code: 'SUP-003', name: 'شركة المستلزمات الشرقية', contactPerson: 'خالد سعيد', phone: '01234567890', email: 'info@oriental-supply.com', address: 'الجيزة - 6 أكتوبر', emoji: '🌸', image: '', supplierType: 'products', materialsCount: 32, totalMaterialsValue: 89000, balance: 15000, isActive: true },
];

/* ═════════ src/design/primitives/card/ProductCard.tsx (مدمج) ═════════ */
/**
 * كارت المنتج — بنفس هوية الموردين والتركيبات.
 *
 * بيجمع أحسن ما فيهم:
 *   - هيدر علوي بلون القسم مع بيل القسم + عدد أصنافه + شارة الحالة (زي التركيبات)
 *   - منطقة صورة بيضاء + منتج عائم 3D بظل واقعي (زي التركيبات)
 *   - صناديق إحصائية ملوّنة جوه الكارت (زي الموردين): سعر + مخزون
 *   - بلوك اسم ملوّن + أزرار عرض/تعديل كبيرة (زي التركيبات)
 *
 * وفوق كل ده: 14 تصميم مختلف تماماً تختار منها من صفحة المنتجات
 * (التصميم الحالي = 1، وكل رقم بيغيّر شكل الكارت بالكامل).
 */















export type { ProductData, ProductDesignId } from '@/design/primitives-utils';

export function ProductCard({
  product,
  index,
  base,
  selectionMode,
  selected,
  onToggle,
  catCount,
  design = 1,
  onOpen,
}: {
  product: ProductData;
  index: number;
  base: string;
  selectionMode?: boolean;
  selected?: boolean;
  onToggle?: (id: string) => void;
  catCount?: number;
  design?: number;
  /** وجوده يعني «عرض» يفتح النافذة الموحّدة بدل صفحة جديدة */
  onOpen?: () => void;
}) {
  const col = categoryColorFor(product.category);
  const sc = col.c;
  const scl = col.cl;
  const router = useRouter();
  const href = `${base}/products/${product.id}`;
  const open = () => { if (onOpen) onOpen(); else router.push(href); };

  const current = parseFloat(product.currentQuantity) || 0;
  const min = parseFloat(product.minStock) || 0;
  const stockStatus = current <= 0 ? 'out_of_stock' : current <= min ? 'low_stock' : 'available';
  const retailNum = parseFloat(product.retailPrice) || 0;

  const ctx: CardCtx = { product, current, min, stockStatus, retailNum, sc, scl, catCount: catCount ?? 0, href };

  const shell = (inner: React.ReactNode, extraStyle?: React.CSSProperties, extraClass?: string) => (
    <div
      className={`bravo-pc-card sup-card animate-slide-up ${extraClass ?? ''} pc-auto-1`}
      data-selected={selected ? 'true' : undefined}
      data-stock={stockStatus}
      
      {...detailSurface(open)}
     style={{ ['--pc-sc' as string]: sc, ['--pc-scl' as string]: scl, ['--pc-glow-color' as string]: `${sc}22`, ['--pc-dyn-1' as string]: `${0.05 + index * 0.06}s`, ...(extraStyle ?? {}) }}>
      <div aria-hidden="true"   className="pc-auto-2" />
      {selectionMode && (
        <div
          role="button"
          onClick={(e) => { e.stopPropagation(); onToggle?.(product.id); }}
          
         className="pc-auto-3" style={{ ['--pc-dyn-2' as string]: selected ? sc : 'var(--pc-slate-900-55)', ['--pc-dyn-3' as string]: `var(--px-2) solid ${selected ? 'var(--pc-white)' : 'var(--pc-white-70)'}`, ['--pc-dyn-4' as string]: selected ? `0 var(--px-4) var(--px-12) ${sc}66` : '0 var(--px-2) var(--px-8) var(--pc-black-30)' }}>
          {selected ? <CheckSquare size={18} /> : <Square size={18} />}
        </div>
      )}
      {inner}
    </div>
  );

  const emojiEl = (size = 'var(--p-rem-5)') => (
    product.image
      ? <Img src={product.image} alt={product.name} draggable={false}   className="pc-auto-4" />
      : <div  className="pc-auto-5" style={{ ['--pc-dyn-5' as string]: size }}>{product.emoji || '📦'}</div>
  );

  const cardStyle = {
    background: `linear-gradient(180deg, color-mix(in srgb, ${sc} 16%, var(--pc-white)) 0%, color-mix(in srgb, ${sc} 6%, var(--pc-white)) 100%)`,
    '--pc-idle-border': 'var(--p-px-1-5) solid var(--pc-line-soft)',
    '--pc-hover-border': `var(--p-px-2) solid ${sc}55`,
    '--pc-selected-border': `var(--p-px-2-5) solid ${sc}`,
    '--pc-idle-shadow': '0 var(--p-px-8) var(--p-px-24) -14px var(--pc-black-10), inset 0 var(--p-px-1) 0 var(--pc-white-60)',
    '--pc-hover-shadow': `0 var(--p-px-32) var(--p-px-64) -18px ${sc}44, 0 0 0 var(--p-px-1) ${sc}22, inset 0 var(--p-px-1) 0 var(--pc-white-80)`,
    '--pc-selected-shadow': `0 var(--p-px-24) var(--p-px-50) -16px ${sc}55, 0 0 0 var(--p-px-2) ${sc}33`,
  } as React.CSSProperties;

  const btn = (h: string, label: string, icon: React.ReactNode, bg: string, tone: string, onClick?: () => void) => {
    const cls = 'rm-action-btn pc-auto-6';
    const style = { ['--pc-dyn-6' as string]: bg, ['--btn-c' as string]: tone } as React.CSSProperties;
    if (onClick) {
      return (
        <Button bare type="button" className={cls} onClick={(e) => { e.stopPropagation(); onClick(); }} style={style}>
          {icon}
          <span className="pc-auto-7">{label}</span>
        </Button>
      );
    }
    return (
      <Link href={h} className={cls} onClick={(e) => e.stopPropagation()} style={style}>
        {icon}
        <span className="pc-auto-7">{label}</span>
      </Link>
    );
  };

  const btnRow = (
    <div  className="pc-auto-8">
      {btn(`${href}/edit`, 'تعديل', <Edit size={19} />, `linear-gradient(145deg, var(--pc-violet-500), var(--pc-violet-600))`, 'var(--pc-violet-600)')}
    </div>
  );

  const animFloat = 'animate-product-float';

  /* ═══════════════════ تصميم 1: التركيبات الفاخرة (التصميم الحالي) ═══════════════════ */
  const design1 = (
    <>
      {/* الهيدر العلوي */}
      <div  className="pc-auto-9">
        <div  className="pc-auto-10">
          <span className="bravo-badge pc-auto-11" >
            {product.category}
            <span className="dsr-pill px-2.5 py-0.5 font-black pc-auto-12" >
              <Stable>{formatNumber(catCount ?? 0)}</Stable>
            </span>
          </span>
          <StatusBadge status={stockStatus} />
        </div>
      </div>

      {/* منطقة الصورة */}
      <div  className="pc-auto-13">
        <div className="bravo-pc-ground pc-auto-14"   />
        <div className={`${animFloat} bravo-pc-product pc-auto-15`} >
          {emojiEl()}
        </div>
        <div className="bravo-pc-ground-glow pc-auto-16"   />
        <div className="bravo-pc-reflection pc-auto-17"   />
        <div className="bravo-pc-reflection-inner pc-auto-18"   />
      </div>

      {/* إحصائيات */}
      <div  className="pc-auto-19">
        <div className="sup-stat-list">
          <CardStat icon={<DollarSign size={18} />} label="سعر البيع" value={<><MoneyAmount value={retailNum} /></>} tone={sc} />
          <CardStat icon={<AlertTriangle size={18} />} label="المخزون" value={formatNumber(current)} tone="var(--pc-stock-c-strong)" />
        </div>
      </div>

      {/* الاسم + الأزرار */}
      <div  className="pc-auto-20">
        <div  className="pc-auto-21">
          <h4  className="pc-auto-22">{product.name}</h4>
          {(product.packageSize || product.packageUnit || product.formula) && (
            <p  className="pc-auto-23">
              {product.packageSize ? <Stable>{formatNumber(parseFloat(product.packageSize) || 0)}</Stable> : null}
              {product.packageUnit ? ` ${product.packageUnit}` : null}
              {product.formula ? ` — ${product.formula}` : null}
            </p>
          )}
          <div   className="pc-auto-24" />
          <div className="sup-pills pc-auto-25" >
            <span className="sup-pill pc-auto-26" data-tone="solid"  style={{ ['--pill-c' as string]: 'var(--pc-slate-700)', ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
          </div>
          {btnRow}
        </div>
      </div>

      {/* حافة سفلية */}
      <div  className="pc-auto-27">
        <div   className="pc-auto-28" /><div   className="pc-auto-28" />
      </div>
    </>
  );

  const STOCK_META: Record<string, { color: string; label: string }> = {
    available: { color: 'var(--pc-green-600)', label: 'متوفر' },
    low_stock: { color: 'var(--pc-amber-600)', label: 'مخزون منخفض' },
    out_of_stock: { color: 'var(--pc-red-600)', label: 'غير متوفر' },
  };
  const stockPill = STOCK_META[stockStatus] ?? STOCK_META.out_of_stock;
  const design2 = (
    <>
      {/* الهيدر: حامل دائري + الاسم والكود مُوسّطين عمودياً — شارات من غير مربع وراها،
          وشارتي «ن منتج» و«حجم العلبة» اتشالوا */}
      <div  className="pc-auto-29">
        <div   className="pc-auto-30" />
        <div   className="pc-auto-31" />
        {/* صف الأيقونة والاسم */}
        <div  className="pc-auto-32">
          {/* حامل دائري — مفيش مربع ورا الأيقونة */}
          <div className="bravo-pc-icon pc-auto-33" >
            {emojiEl('var(--p-rem-2-6)')}
          </div>
          <div  className="pc-auto-34">
            {/* أهم حاجة: اسم المنتج بيظهر بالكامل — مفيش قصّ */}
            <p  className="pc-auto-35">{product.name}</p>
            <p  className="pc-auto-36" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
            {product.barcode ? (
              <p  dir="ltr" className="pc-auto-37" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.barcode}</p>
            ) : null}
          </div>
        </div>
        {/* الشارات: كل شارة وحدها — مفيش مربع ورا شارة، ومفيش شارتي العدد والحجم */}
        <div className="sup-pills pc-auto-38" >
          <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: stockPill.color }}>
            {stockPill.label}
          </span>
          <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: 'var(--pc-slate-700)' }}>
            {product.category}
          </span>
          {product.productType ? (
            <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: product.productType === 'manufactured' ? 'var(--pc-violet-600)' : 'var(--pc-cyan-600)' }}>
              {product.productType === 'manufactured' ? 'منتجاتنا' : 'مشتري'}
            </span>
          ) : null}
        </div>
      </div>
      {/* الإحصائيات */}
      <div  className="pc-auto-39">
        <div className="sup-stat-list">
          <CardStat icon={<DollarSign size={18} />} label="سعر البيع" value={<><MoneyAmount value={retailNum} /></>} tone={sc} />
          <CardStat icon={<AlertTriangle size={18} />} label="المخزون" value={formatNumber(current)} tone="var(--pc-stock-c-strong)" />
        </div>
      </div>
      {/* الأزرار */}
      <div  className="pc-auto-40">
        
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-42"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </>
  );

  /* === Design 3: Simple Clean === */
  const design3 = (
    <div  className="pc-auto-43">
      <span className="sup-pill pc-auto-44" data-tone="solid"  style={{ ['--pill-c' as string]: stockPill.color }}>{product.category}</span>
      <div className="bravo-pc-emoji pc-auto-45" >{emojiEl('var(--p-rem-3-5)')}</div>
      <h4  className="pc-auto-46">{product.name}</h4>
      <p  className="pc-auto-47" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
      <div  className="pc-auto-48">
        <span  className="pc-auto-49"><MoneyAmount value={retailNum} /></span>
        <StatusBadge status={stockStatus} />
      </div>
      <p  className="pc-auto-50">
        المخزون: <span  className="pc-auto-51">{formatNumber(current)}</span>
        {(product.packageSize || product.packageUnit) && <> — {product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : ''} {product.packageUnit}</>}
      </p>
      <div  className="pc-auto-52">
        
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-54"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 4: الليلي الفاخر ═══════════════════ */
  const design4 = (
    <div  className="pc-auto-55">
      <div  className="pc-auto-56">
        <span  className="pc-auto-57" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <StatusBadge status={stockStatus} />
      </div>
      <div  className="pc-auto-58">
        <div   className="pc-auto-59" />
        <div className={`${animFloat} pc-auto-60`} >{emojiEl('var(--p-rem-4)')}</div>
      </div>
      <div  className="pc-auto-61">
        <span  className="pc-auto-62" style={{ ['--pc-dyn-8' as string]: 'inline-block' }}>{product.category}</span>
        <h4  className="pc-auto-63">{product.name}</h4>
        <div  className="pc-auto-64">
          <span  className="pc-auto-65"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-66">المخزون: <span  className="pc-auto-67">{formatNumber(current)}</span></span>
        </div>
        <div  className="pc-auto-68">
          
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-71"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={15} /><span>تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 5: المربّع المضغوط ═══════════════════ */
  const design5 = (
    <div  className="pc-auto-72">
      <div  className="pc-auto-73">
        <div  className="pc-auto-74">{emojiEl('var(--p-rem-2-2)')}</div>
        <div  className="pc-auto-75">
          <h4  className="pc-auto-76">{product.name}</h4>
          <p  className="pc-auto-77" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
        </div>
        <StatusBadge status={stockStatus} />
      </div>
      <div  className="pc-auto-78">
        <div  className="pc-auto-79">
          <p  className="pc-auto-80">سعر البيع</p>
          <p  className="pc-auto-81"><MoneyAmount value={retailNum} /></p>
        </div>
        <div  className="pc-auto-82">
          <p  className="pc-auto-80">المخزون</p>
          <p  className="pc-auto-83">{formatNumber(current)}</p>
        </div>
      </div>
      <p  className="pc-auto-84">{product.category}{(product.packageSize || product.packageUnit) && <> — {product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : ''} {product.packageUnit}</>}</p>
      <div  className="pc-auto-68">
        
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-86"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 6: الأفقي العريض ═══════════════════ */
  const design6 = (
    <div  className="pc-auto-87">
      <div  className="pc-auto-88">
        <div  className="pc-auto-89">
          <div className={`${animFloat} pc-auto-90`} >{emojiEl('var(--p-rem-3-4)')}</div>
        </div>
        <div  className="pc-auto-91">
          <span  className="pc-auto-92">{product.category} · <Stable>{formatNumber(catCount ?? 0)}</Stable></span>
          <h4  className="pc-auto-93">{product.name}</h4>
          <p  className="pc-auto-94" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
          {(product.packageSize || product.packageUnit) && <p  className="pc-auto-95">{product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : ''} {product.packageUnit}</p>}
          <StatusBadge status={stockStatus} />
        </div>
      </div>
      <div  className="pc-auto-96">
        <div  className="pc-auto-97">
          <span  className="pc-auto-98"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-99">{formatNumber(current)} وحدة</span>
        </div>
        <div  className="pc-auto-68">
          
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-42"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 7: الزجاجي الملوّن ═══════════════════ */
  const design7 = (
    <div  className="pc-auto-100">
      <div   className="pc-auto-101" />
      <div   className="pc-auto-102" />
      <div  className="pc-auto-103">
        <span  className="pc-auto-104" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <span  className="pc-auto-105">{product.category}</span>
      </div>
      <div  className="pc-auto-106">
        <div className={`${animFloat} pc-auto-107`} >{emojiEl('var(--p-rem-3-8)')}</div>
      </div>
      <div  className="pc-auto-108">
        <h4  className="pc-auto-109">{product.name}</h4>
        <div  className="pc-auto-110">
          <span  className="pc-auto-111"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-111">{formatNumber(current)} وحدة</span>
        </div>
        <div  className="pc-auto-112">
          
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-115"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 8: التذكرة ═══════════════════ */
  const design8 = (
    <div  className="pc-auto-116">
      <div  className="pc-auto-117">
        <div  className="pc-auto-118">{emojiEl('var(--p-rem-2-4)')}</div>
        <div  className="pc-auto-75">
          <h4  className="pc-auto-119">{product.name}</h4>
          <p  className="pc-auto-120">{product.category}</p>
          <StatusBadge status={stockStatus} />
        </div>
      </div>
      <div  className="pc-auto-121">
        <span   className="pc-auto-122" />
        <span   className="pc-auto-123" />
      </div>
      <div  className="pc-auto-124">
        <div>
          <p  className="pc-auto-125">السعر</p>
          <p  className="pc-auto-126"><MoneyAmount value={retailNum} /></p>
        </div>
        <div  className="pc-auto-127">
          <p  className="pc-auto-125">المخزون</p>
          <p  className="pc-auto-128">{formatNumber(current)}</p>
        </div>
        <div>
          <p  className="pc-auto-125">الحجم</p>
          <p  className="pc-auto-129">{product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : '—'} {product.packageUnit || ''}</p>
        </div>
      </div>
      <div   className="pc-auto-130" />
      <p  className="pc-auto-131" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
      <div  className="pc-auto-132">
        
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-134"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 9: البطاقة الجانبية ═══════════════════ */
  const design9 = (
    <div  className="pc-auto-135">
      <div   className="pc-auto-136" />
      <div  className="pc-auto-137">
        <div  className="pc-auto-138">
          <div  className="pc-auto-139">{emojiEl('var(--p-rem-2-4)')}</div>
          <div  className="pc-auto-75">
            <span  className="pc-auto-140" style={{ ['--pc-dyn-8' as string]: 'inline-block' }}>{product.category}</span>
            <h4  className="pc-auto-119">{product.name}</h4>
            <p  className="pc-auto-77" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
          </div>
        </div>
        <div  className="pc-auto-141">
          <div  className="pc-auto-142">
            <p  className="pc-auto-80">سعر البيع</p>
            <p  className="pc-auto-81"><MoneyAmount value={retailNum} /></p>
          </div>
          <div  className="pc-auto-143">
            <p  className="pc-auto-80">المخزون</p>
            <p  className="pc-auto-83">{formatNumber(current)}</p>
          </div>
        </div>
        <div  className="pc-auto-144">
          <StatusBadge status={stockStatus} />
          <div  className="pc-auto-145">
            
            <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-42"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
          </div>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 10: الكارت الدائري ═══════════════════ */
  const design10 = (
    <div  className="pc-auto-146">
      <div  className="pc-auto-147">
        <div  className="pc-auto-148">{emojiEl('var(--p-rem-4)')}</div>
      </div>
      <span  className="pc-auto-149" style={{ ['--pc-dyn-8' as string]: 'inline-block' }}>{product.category}</span>
      <h4  className="pc-auto-150">{product.name}</h4>
      <p  className="pc-auto-151" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
      <div  className="pc-auto-152">
        <span  className="pc-auto-153"><MoneyAmount value={retailNum} /></span>
        <StatusBadge status={stockStatus} />
      </div>
      <p  className="pc-auto-154">{formatNumber(current)} وحدة في المخزون</p>
      <div  className="pc-auto-52">
        
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-53"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 11: الأزرق العمودي ═══════════════════ */
  const design11 = (
    <div  className="pc-auto-155">
      <div  className="pc-auto-156">
        <span  className="pc-auto-157" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <span  className="pc-auto-158">{product.category}</span>
      </div>
      <div  className="pc-auto-159">
        <div className={`${animFloat} pc-auto-160`} >{emojiEl('var(--p-rem-3-4)')}</div>
        <h4  className="pc-auto-161">{product.name}</h4>
        <StatusBadge status={stockStatus} />
      </div>
      <div  className="pc-auto-162">
        <div>
          <p  className="pc-auto-163">سعر البيع</p>
          <p  className="pc-auto-164"><MoneyAmount value={retailNum} /></p>
        </div>
        <div  className="pc-auto-165">
          <p  className="pc-auto-80">المخزون</p>
          <p  className="pc-auto-166">{formatNumber(current)}</p>
        </div>
        <div  className="pc-auto-145">
          
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-167"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 12: الوردي الملكي ═══════════════════ */
  const design12 = (
    <div  className="pc-auto-168">
      <div  className="pc-auto-169">
        <span  className="pc-auto-170" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <span  className="pc-auto-171">{product.category}</span>
      </div>
      <div  className="pc-auto-172">
        <div   className="pc-auto-173" />
        <div className={`${animFloat} pc-auto-174`} >{emojiEl('var(--p-rem-3-8)')}</div>
      </div>
      <div  className="pc-auto-165">
        <h4  className="pc-auto-175">{product.name}</h4>
        <div  className="pc-auto-176">
          <span  className="pc-auto-177"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-178">{formatNumber(current)} وحدة</span>
          <StatusBadge status={stockStatus} />
        </div>
        <div  className="pc-auto-112">
          
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-180"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span  className="pc-auto-181">تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 13: الجدول المجذوب ═══════════════════ */
  const design13 = (
    <div  className="pc-auto-182">
      <div  className="pc-auto-183">
        <div  className="pc-auto-184">
          <span  className="pc-auto-185">{product.category}</span>
          <StatusBadge status={stockStatus} />
        </div>
        <div  className="pc-auto-186">
          <div  className="pc-auto-187">{emojiEl('var(--p-rem-2-1)')}</div>
          <div  className="pc-auto-75">
            <h4  className="pc-auto-188">{product.name}</h4>
            <p  className="pc-auto-189" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
          </div>
        </div>
        <Table  className="pc-auto-190">
          <TBody>
            <TR  className="pc-auto-113">
              <TD  className="pc-auto-191">سعر البيع</TD>
              <TD  className="pc-auto-192"><MoneyAmount value={retailNum} /></TD>
            </TR>
            <TR  className="pc-auto-193">
              <TD  className="pc-auto-191">المخزون</TD>
              <TD  className="pc-auto-194">{formatNumber(current)}</TD>
            </TR>
            <TR  className="pc-auto-113">
              <TD  className="pc-auto-191">الحجم</TD>
              <TD  className="pc-auto-195">{product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : '—'} {product.packageUnit || ''}</TD>
            </TR>
          </TBody>
        </Table>
      </div>
      <div  className="pc-auto-196">
        
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-86"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم 14: الأسود الذهبي ═══════════════════ */
  const design14 = (
    <div  className="pc-auto-197">
      <div   className="pc-auto-198" />
      <div  className="pc-auto-199">
        <span  className="pc-auto-200" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <span  className="pc-auto-201">{product.category}</span>
      </div>
      <div  className="pc-auto-106">
        <div className={`${animFloat} pc-auto-202`} >{emojiEl('var(--p-rem-3-8)')}</div>
      </div>
      <div  className="pc-auto-108">
        <h4  className="pc-auto-203">{product.name}</h4>
        <div   className="pc-auto-204" />
        <div  className="pc-auto-152">
          <span  className="pc-auto-205"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-206">{formatNumber(current)} وحدة</span>
        </div>
        <div  className="pc-auto-112">
          
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-209"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span  className="pc-auto-210">تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  switch (design) {
    case 2: return shell(design2, cardStyle);
    case 3: return shell(design3, { ...cardStyle, background: 'var(--pc-white)' });
    case 4: return shell(design4, {
      ...cardStyle,
      background: 'linear-gradient(180deg, var(--pc-slate-900), var(--pc-slate-800))',
      '--pc-idle-border': 'var(--p-px-1-5) solid var(--pc-white-12)',
      '--pc-hover-border': 'var(--p-px-2) solid var(--pc-amber-400-50)',
      '--pc-selected-border': 'var(--p-px-2-5) solid var(--pc-amber-400)',
    } as React.CSSProperties);
    case 5: return shell(design5, { ...cardStyle, background: 'var(--pc-white)' });
    case 6: return shell(design6, { ...cardStyle });
    case 7: return shell(design7, { ...cardStyle, background: `linear-gradient(150deg, ${sc}, ${scl})` });
    case 8: return shell(design8, { ...cardStyle, background: 'var(--pc-cream)' });
    case 9: return shell(design9, { ...cardStyle, background: 'var(--pc-white)' });
    case 10: return shell(design10, { ...cardStyle });
    case 11: return shell(design11, { ...cardStyle, background: 'var(--pc-blue-50)' });
    case 12: return shell(design12, { ...cardStyle, background: 'linear-gradient(160deg, var(--pc-pink-50), var(--pc-pink-200))' });
    case 13: return shell(design13, { ...cardStyle, background: 'var(--pc-white)' });
    case 14: return shell(design14, {
      ...cardStyle,
      background: 'linear-gradient(180deg, var(--pc-neutral-950), var(--pc-neutral-900))',
      '--pc-idle-border': 'var(--p-px-1-5) solid var(--pc-gold-25)',
      '--pc-hover-border': 'var(--p-px-2) solid var(--pc-gold-50)',
      '--pc-selected-border': 'var(--p-px-2-5) solid var(--pc-gold)',
    } as React.CSSProperties);
    default: return shell(design1, { ...cardStyle });
  }
}

/* ═════════ src/design/primitives/feedback/EmptyState.tsx (مدمج) ═════════ */
/**
 * حالة "لا توجد بيانات" الموحّدة — المصدر الوحيد لقالب الحالة الفارغة:
 * أيقونة عائمة + عنوان + وصف اختياري + إجراء اختياري.
 * الشكل كله في CSS المركزي (.empty-state / .empty-state-icon / .empty-state-title).
 *
 * `descriptionVariant` يحفظ الاختلاف الطباعي القائم فعلًا بين عائلتين:
 *   'compact' (افتراضي) → .empty-state-subtitle (وصف قصير تحت العنوان مباشرة)
 *   'spaced'            → .empty-state-description (وصف بمسافة أوسع فوق زر الإجراء)
 * `icon={null}` يُخفي كتلة الأيقونة (حالات «تعذّر التحميل» النصية في الإعدادات).
 */
export function EmptyState({
  title = 'لا توجد بيانات',
  description,
  icon,
  action,
  children,
  className,
  descriptionVariant = 'compact',
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** أيقونة مخصصة — `undefined` تعرض أيقونة صندوق البريد الافتراضية، و`null` تُخفي الكتلة */
  icon?: React.ReactNode;
  /** زر/رابط إجراء اختياري — يُعرض كما هو بهوامشه */
  action?: React.ReactNode;
  /** أي محتوى إضافي بعد الإجراء */
  children?: React.ReactNode;
  className?: string;
  descriptionVariant?: 'compact' | 'spaced';
}) {
  const descriptionClass = descriptionVariant === 'spaced' ? 'empty-state-description' : 'empty-state-subtitle';
  return (
    <div className={`empty-state${className ? ` ${className}` : ''}`}>
      {icon !== null &&
        (icon ? (
          <div className="empty-state-icon flex items-center justify-center mx-auto">{icon}</div>
        ) : (
          <div className="empty-state-icon flex items-center justify-center mx-auto">
            <svg className="empty-state-svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
          </div>
        ))}
      <p className="empty-state-title">{title}</p>
      {description && <p className={descriptionClass}>{description}</p>}
      {action}
      {children}
    </div>
  );
}

/* ═════════ src/design/primitives/feedback/Spinner.tsx (مدمج) ═════════ */
export function Spinner({ size = 20, label = 'جاري التحميل...' }: { size?: number; label?: string }) {
  return <span className="loading-spinner" style={{ width: size, height: size }} role="status" aria-label={label} />;
}

/* ═════════ src/design/primitives/feedback/Feedback.tsx (مدمج) ═════════ */
/** Feedback مركزي: ErrorState/LoadingState + PanelMessage — شكل واحد لكل الشاشات. */

/** أرقام إنجليزية دائمًا في الرسائل (0-9) مهما كان مصدر النص. */
export function toEnglishDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/٪/g, '%');
}

const INLINE_LOADING_LABEL = 'جاري التحميل…';

export function PanelMessage({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center text-sm text-[color:var(--sys-text-2)]${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
}

/**
 * حالة خطأ مركزية واحدة: أيقونة بلون القسم + عنوان + وصف + إعادة محاولة.
 * بديل أي خطأ عارٍ بملء الشاشة. variant='panel' نفس الشكل داخل لوحة.
 */
export function ErrorState({
  title = 'تعذّر تحميل البيانات',
  description,
  onRetry,
  retryLabel = 'إعادة المحاولة',
  variant = 'alert',
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  variant?: 'alert' | 'panel';
}) {
  const body = (
    <>
      <span className="bravo-error-state-icon" aria-hidden="true">
        <AlertTriangle size={30} />
      </span>
      <p className="bravo-error-state-title">{toEnglishDigits(title)}</p>
      <p className="bravo-error-state-desc">
        {toEnglishDigits(description ?? 'تعذر تحميل البيانات. تحقق من الاتصال ثم أعد المحاولة.')}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-primary" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" /> {retryLabel}
        </button>
      )}
    </>
  );
  if (variant === 'panel') {
    return (
      <PanelMessage>
        <div className="bravo-error-state bravo-error-state-plain" role="alert">{body}</div>
      </PanelMessage>
    );
  }
  return (
    <div className="bravo-error-state" role="alert">{body}</div>
  );
}

/**
 * حالة تحميل مركزية تتصاعد: بعد 8 ثوانٍ توضح أن التحميل طال،
 * وبعد 20 ثانية تعرض إعادة المحاولة بدل دوران بلا نهاية (لو onRetry موجود).
 */
export function LoadingState({
  label,
  variant = 'block',
  onRetry,
}: {
  label?: string;
  variant?: 'block' | 'inline';
  onRetry?: () => void;
}) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const slow = window.setTimeout(() => setPhase(1), 8000);
    const stuck = window.setTimeout(() => setPhase(2), 20000);
    return () => {
      window.clearTimeout(slow);
      window.clearTimeout(stuck);
    };
  }, []);
  if (phase === 2 && onRetry) {
    return (
      <ErrorState
        title="التحميل أخذ وقتًا أطول من المعتاد"
        description="قد تكون الشبكة بطيئة أو الخادم مشغولًا. أعد المحاولة، وإن تكرر الأمر راجع الاتصال."
        onRetry={onRetry}
      />
    );
  }
  if (variant === 'inline') {
    return (
      <div className="text-sm text-[color:var(--sys-text-3)]" role="status">
        {label ?? INLINE_LOADING_LABEL}
        {phase === 1 ? ' الشبكة بطيئة شوية…' : ''}
      </div>
    );
  }
  const text = label ?? 'جاري التحميل...';
  return (
    <div className="bravo-error-state" role="status" aria-label={text}>
      <Spinner />
      <p className="bravo-error-state-title">{text}</p>
      {phase === 1 && <p className="bravo-error-state-desc">لسه بنحمّل — الشبكة بطيئة شوية، استنى لحظات.</p>}
    </div>
  );
}

/* ═════════ src/design/primitives/feedback/Skeleton.tsx (مدمج) ═════════ */
export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
}

/** هيكل تحميل واحد — نفس وميض .skeleton الموحّد. */
export function Skeleton({ width = '100%', height = 'var(--p-rem-1)', radius, className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton bravo-skeleton${className ? ` ${className}` : ''}`}
      style={{ width, height, borderRadius: radius }}
    />
  );
}

export interface SkeletonTextProps {
  /** عدد الأسطر — الأخير أقصر تلقائيًا */
  lines?: number;
  lineHeight?: number | string;
  className?: string;
}

/** عدة أسطر تحميل — بديل النص أثناء الجلب. */
export function SkeletonText({ lines = 3, lineHeight = 'var(--p-rem-0-85)', className }: SkeletonTextProps) {
  return (
    <span className={`bravo-skeleton-lines${className ? ` ${className}` : ''}`} aria-hidden="true">
      {Array.from({ length: Math.max(1, lines) }).map((_, index) => (
        <span
          key={index}
          className="skeleton bravo-skeleton"
          style={{ height: lineHeight, width: index === lines - 1 ? '65%' : '100%' }}
        />
      ))}
    </span>
  );
}

/* ═════════ src/design/primitives/feedback/Toast.tsx (مدمج) ═════════ */
export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  message?: React.ReactNode;
  duration: number;
}

interface ToastOptions {
  type?: ToastType;
  title: string;
  message?: React.ReactNode;
  duration?: number;
}

interface ToastContextValue {
  toast: (options: ToastOptions) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const ICONS: Record<ToastType, React.ComponentType<{ size?: number | string }>> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
};

/**
 * ألوان الإشعارات:
 *  • `error`   — أحمر دايماً (الخطأ لازم يبان).
 *  • `warning` — كهرماني دايماً (تحذير/استرجاع).
 *  • `success` / `info` — **بلون القسم الحالي** (أزرق المنظفات، بنفسجي
 *    التجميل، كهرماني العطور) عن طريق متغيّرَي CSS اللي AppShell بيحطّهم.
 *    برّه الأقسام بيرجعوا للأزرق الافتراضي.
 */
const BG: Record<ToastType, string> = {
  success: 'linear-gradient(135deg, var(--section-color, var(--p-7c3aed)) 0%, var(--section-color-light, var(--p-8b5cf6)) 100%)',
  error: 'linear-gradient(135deg, var(--p-dc2626) 0%, var(--p-b91c1c) 100%)',
  info: 'linear-gradient(135deg, var(--section-color, var(--p-2563eb)) 0%, var(--section-color-light, var(--p-3b82f6)) 100%)',
  warning: 'linear-gradient(135deg, var(--p-d97706) 0%, var(--p-b45309) 100%)',
};

const ICON_BG: Record<ToastType, string> = {
  success: P['rgba-255-255-255-0-2'],
  error: P['rgba-255-255-255-0-2'],
  info: P['rgba-255-255-255-0-2'],
  warning: P['rgba-255-255-255-0-2'],
};

/** ظل كل إشعار بلون خلفيته */
const SHADOW: Record<ToastType, string> = {
  success: '0 var(--p-px-20) var(--p-px-50) -10px color-mix(in srgb, var(--section-color, var(--p-7c3aed)) 45%, transparent)',
  error: '0 var(--p-px-20) var(--p-px-50) -10px var(--p-rgba-220-38-38-0-45)',
  info: '0 var(--p-px-20) var(--p-px-50) -10px color-mix(in srgb, var(--section-color, var(--p-2563eb)) 45%, transparent)',
  warning: '0 var(--p-px-20) var(--p-px-50) -10px var(--p-rgba-217-119-6-0-45)',
};

let counter = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const colorMode = useNotificationColorMode();

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    ({ type = 'info', title, message, duration = 4000 }: ToastOptions) => {
      counter += 1;
      const id = counter;
      const capped = Math.min(duration, 4000);
      // إشعاران كحد أقصى على الشاشة، و4 ثوانٍ كحد أقصى، وأرقام إنجليزية.
      setItems((prev) => [...prev.slice(-1), {
        id, type,
        title: toEnglishDigits(title),
        message: typeof message === 'string' ? toEnglishDigits(message) : message,
        duration: capped,
      }]);
      window.setTimeout(() => dismiss(id), capped);
    },
    [dismiss]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast: push,
      success: (title, message) => push({ type: 'success', title, message }),
      error: (title, message) => push({ type: 'error', title, message }),
      info: (title, message) => push({ type: 'info', title, message }),
      warning: (title, message) => push({ type: 'warning', title, message }),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={`toast-container toast-mode-${colorMode}`} role="status" aria-live="polite" aria-atomic="true">
        {items.map((t, i) => {
          const Icon = ICONS[t.type];
          const isLast = i === items.length - 1;
          return (
            <div
              key={t.id}
              className={`toast-item ${isLast ? 'toast-latest' : ''}`}
              style={{
                background: BG[t.type],
                boxShadow: SHADOW[t.type],
                '--toast-accent': 'transparent',
              } as React.CSSProperties}
            >
              <span className="toast-icon" style={{ color: 'var(--tst-white)' }}>
                <Icon size={24} />
              </span>
              <div className="toast-content">
                <p className="toast-title" style={{ color: 'var(--tst-white)' }}>{t.title}</p>
                {t.message && <div className="toast-message" style={{ color: 'var(--tst-white)' }}>{t.message}</div>}
              </div>
              <Button bare onClick={() => dismiss(t.id)} className={`toast-close toast-close-${t.type}`} ariaLabel="إغلاق الإشعار">
                <X size={15} strokeWidth={3} />
              </Button>
              <span className="toast-progress" style={{ background: 'var(--tst-white-35)', animationDuration: `${t.duration}ms` }} />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/* ═════════ src/design/primitives/field/AutoGrowTextarea.tsx (مدمج) ═════════ */
/** حقل بياخد ارتفاعه أوتوماتيك حسب المحتوى */
export function AutoGrowTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  useEffect(fit, [props.value]);

  return <textarea ref={ref} onInput={fit} {...props} />;
}

/* ═════════ src/design/primitives/field/ChoiceFields.tsx (مدمج) ═════════ */
/** Checkbox / Radio / Switch / FileUpload — مركزي. */
export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
  indeterminate,
  bare = false,
  title,
  className,
  ariaLabel,
  onClick,
  defaultChecked,
}: {
  label?: string;
  checked?: boolean;
  onChange?: (v: boolean) => void;
  disabled?: boolean;
  indeterminate?: boolean;
  /** عنصر التحكم فقط بلا غلاف label — للجداول وأعمدة التحديد */
  bare?: boolean;
  title?: string;
  className?: string;
  ariaLabel?: string;
  onClick?: React.MouseEventHandler<HTMLInputElement>;
  /** حالة ابتدائية لحقل غير مُتحكَّم به */
  defaultChecked?: boolean;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => { if (ref.current) ref.current.indeterminate = !!indeterminate; }, [indeterminate]);
  const input = (
    <input
      ref={ref}
      type="checkbox"
      checked={checked === undefined && defaultChecked !== undefined ? undefined : !!checked}
      defaultChecked={checked === undefined && defaultChecked !== undefined ? defaultChecked : undefined}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      className={className}
      onClick={onClick}
      onChange={(e) => onChange?.(e.target.checked)}
      style={bare ? undefined : { accentColor: 'var(--sc, var(--p-6d28d9))' }}
    />
  );
  if (bare) return input;
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      {input}
      {label && <span className="text-sm">{label}</span>}
    </label>
  );
}
export function Radio({ label, value, checked, onChange, name, disabled }: { label?: string; value: string; checked?: boolean; onChange?: (v: string) => void; name: string; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <input type="radio" name={name} value={value} checked={!!checked} disabled={disabled} onChange={() => onChange?.(value)} style={{ accentColor: 'var(--sc, var(--ds-color-violet-700))' }} />
      {label && <span className="text-sm">{label}</span>}
    </label>
  );
}
export function Switch({ label, checked, onChange, disabled, ariaLabel }: { label?: string; checked?: boolean; onChange?: (v: boolean) => void; disabled?: boolean; ariaLabel?: string }) {
  return (
    <button type="button" role="switch" aria-checked={!!checked} aria-label={ariaLabel} disabled={disabled} onClick={() => onChange?.(!checked)} className="inline-flex items-center gap-2">
      <span className="relative inline-block w-11 h-6 dsr-pill" style={{ background: checked ? 'var(--sc, var(--ds-color-violet-700))' : 'var(--border, var(--ds-color-slate-300))' }}>
        <span className="absolute top-0.5 w-5 h-5 bg-[color:var(--sys-surface)] dsr-pill shadow" style={{ insetInlineStart: checked ? 'var(--rem-1-375)' : 'var(--rem-0-125)', transition: 'inset-inline-start var(--ds-t-0p2) var(--ds-ease-default)' }} />
      </span>
      {label && <span className="text-sm">{label}</span>}
    </button>
  );
}
export function ColorInput({
  value,
  onChange,
  className,
  ariaLabel,
  title,
}: {
  value?: string;
  onChange?: (v: string) => void;
  className?: string;
  ariaLabel?: string;
  title?: string;
}) {
  return (
    <input
      type="color"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      className={`bravo-color-input ${className ?? ''}`.trim()}
      aria-label={ariaLabel}
      title={title}
    />
  );
}
export function RangeInput({
  value,
  min,
  max,
  step,
  onChange,
  className,
  ariaLabel,
  style,
}: {
  value?: string | number;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  onChange?: (v: string) => void;
  className?: string;
  ariaLabel?: string;
  style?: React.CSSProperties;
}) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      className={`bravo-range-input ${className ?? ''}`.trim()}
      aria-label={ariaLabel}
      style={style}
    />
  );
}
export function FileInput({
  accept,
  onChange,
  inputRef,
  className = 'hidden',
  testId,
  ariaLabel,
  disabled,
}: {
  accept?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  inputRef?: React.Ref<HTMLInputElement>;
  className?: string;
  testId?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept={accept}
      className={className}
      data-testid={testId}
      aria-label={ariaLabel}
      disabled={disabled}
      onChange={onChange}
    />
  );
}
export function FileUpload({ label, accept, onChange, hint }: { label?: string; accept?: string; onChange?: (f: File | null) => void; hint?: string }) {
  const [name, setName] = React.useState('');
  return (
    <label className="block cursor-pointer">
      <FieldLabel plain label={label || 'رفع ملف'} />
      <span className="block border-2 border-dashed dsr-control p-4 text-center text-sm" style={{ borderColor: 'var(--sc, var(--ds-color-violet-700))' }}>
        {name || 'اضغط لاختيار ملف'}
        <input type="file" accept={accept} className="hidden" onChange={(e) => { const f = e.target.files?.[0] ?? null; setName(f?.name ?? ''); onChange?.(f); }} />
      </span>
      {hint && <span className="block text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{hint}</span>}
    </label>
  );
}

/* ═════════ src/design/primitives/field/ColorFamilies.tsx (مدمج) ═════════ */
export interface ColorFamily {
  /** اسم العائلة (فاتح، أساسي، داكن…) */
  name: string;
  /** درجات اللون داخل العائلة */
  shades: ReadonlyArray<string>;
}

export interface ColorFamiliesProps {
  families: ReadonlyArray<ColorFamily>;
  value?: string;
  onChange?: (value: string) => void;
  /** تسمية المجموعة للقارئ الصوتي */
  ariaLabel?: string;
  className?: string;
}

/**
 * مجموعات الألوان المركزية (اسم عائلة + درجاته) — بديل شبكة الألوان
 * المكتوبة يدويًا في نماذج المواد الخام. الشكل مطابق للقديم بكسل 1:1:
 * دوائر var(--p-px-32)، المختار إطار أسود + حلقة بيضاء + هالة بلون اللون.
 */
export function ColorFamilies({
  families,
  value,
  onChange,
  ariaLabel = 'اختيار لون',
  className,
}: ColorFamiliesProps) {
  const selectedValue = (value ?? '').toLowerCase();
  return (
    <div className={`bravo-color-families${className ? ` ${className}` : ''}`} role="group" aria-label={ariaLabel}>
      {families.map((family) => (
        <div key={family.name} className="bravo-color-family">
          <span className="bravo-color-family-name">{family.name}</span>
          <div className="bravo-color-family-shades">
            {family.shades.map((shade) => {
              const selected = selectedValue === shade.toLowerCase();
              return (
                <button
                  key={shade}
                  type="button"
                  onClick={() => onChange?.(shade)}
                  title={`${family.name} ${shade}`}
                  aria-label={`${family.name} ${shade}`}
                  aria-pressed={selected}
                  className={`bravo-color-family-tile${selected ? ' is-selected' : ''}`}
                  style={{ background: shade, ...(selected ? { ['--swatch-color' as string]: shade } : {}) }}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═════════ src/design/primitives/field/ColorSwatches.tsx (مدمج) ═════════ */
export interface ColorSwatchOption {
  value: string;
  label?: string;
}

/** يقبل ألوانًا كنصوص أو كائنات (قيمة + اسم للقارئ الصوتي). */
export type ColorSwatchInput = string | ColorSwatchOption;

export interface ColorSwatchesProps {
  colors: ReadonlyArray<ColorSwatchInput>;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  /** تسمية المجموعة للقارئ الصوتي */
  ariaLabel?: string;
  className?: string;
  /**
   * `default` = مربّعات صغيرة بإطار --sc للمختار.
   * `quality` = مربّعات var(--p-px-30) زوايا var(--p-px-10) بإطار داكن وهالة بلون اللون المختار
   * (نفس شكل منتقي لون الجودة في شاشات التركيبات — مطابقة بكسل 1:1).
   */
  variant?: 'default' | 'quality';
}

function toOption(item: ColorSwatchInput): ColorSwatchOption {
  return typeof item === 'string' ? { value: item } : item;
}

/**
 * شبكة الألوان المركزية — بديل CAT_PALETTE المكرر في الشاشات.
 * اللون المختار يأخذ إطار --sc، والباقي إطار --border.
 */
export function ColorSwatches({
  colors,
  value,
  onChange,
  disabled,
  ariaLabel = 'اختيار لون',
  className,
  variant = 'default',
}: ColorSwatchesProps) {
  return (
    <div
      className={`bravo-color-grid${variant === 'quality' ? ' is-quality' : ''}${className ? ` ${className}` : ''}`}
      role="group"
      aria-label={ariaLabel}
    >
      {colors.map(toOption).map((option) => {
        const selected = (value ?? '').toLowerCase() === option.value.toLowerCase();
        return (
          <button
            key={option.value}
            type="button"
            className={`bravo-color-tile${variant === 'quality' ? ' is-quality' : ''}${selected ? ' is-selected' : ''}`}
            style={{ background: option.value, ...(variant === 'quality' ? { ['--swatch-color' as string]: option.value } : {}) }}
            aria-label={option.label ?? option.value}
            aria-pressed={selected}
            title={option.label ?? option.value}
            disabled={disabled}
            onClick={() => onChange?.(option.value)}
          />
        );
      })}
    </div>
  );
}

/* ═════════ src/design/primitives/field/ColorField.tsx (مدمج) ═════════ */
export interface ColorFieldProps {
  label?: React.ReactNode;
  /** اللون بصيغة HEX (#rgb أو #rrggbb) */
  value?: string;
  onChange?: (value: string) => void;
  /** ألوان جاهزة تُعرض تحت الحقل */
  presets?: ReadonlyArray<ColorSwatchInput>;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
}

/** مواصفات منتقي الألوان — التنفيذ الوحيد في هذا الملف. */
export interface ColorPickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** تُستخدم لتسمية أدوات الوصول */
  ariaLabel?: string;
  id?: string;
  /** توافق مع الاسم القديم ColorField — كلها اختيارية ولا تغيّر الشكل الافتراضي */
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  name?: string;
  className?: string;
  presets?: ReadonlyArray<ColorSwatchInput>;
  wrapField?: boolean;
}

/** يحوّل أي قيمة إلى #rrggbb صالح لعنصر <input type="color">. */
export function normalizeHexColor(input?: string): string {
  const raw = (input ?? '').trim();
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(raw)) {
    const [, r, g, b] = raw;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return P['ffffff'];
}

/** هل النص HEX كامل وصالح؟ (يُستخدم لمنع تمرير قيم ناقصة للأعلى) */
export function isValidHexColor(input?: string): boolean {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test((input ?? '').trim());
}

/** يقبل #RGB أو #RRGGBB (بـ# أو بدونها) ويرجع #rrggbb دايمًا. */
function normalizeHex(raw: string): string | null {
  let v = raw.trim();
  if (!v) return null;
  if (!v.startsWith('#')) v = `#${v}`;
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return null;
  const hex = v.length === 4
    ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`
    : v;
  return hex.toLowerCase();
}

/**
 * منتقي لون كامل (لوحة الألوان للنظام) + خانة لكتابة/لصق كود اللون —
 * التنفيذ الوحيد الذي يستخدمه كل من `ColorPickerField` و`ColorField`.
 * لا توجد ألوان مفروضة — أي كود صالح يُطبَّق فورًا.
 */
export function ColorPickerField({
  value,
  onChange,
  ariaLabel = 'لون',
  id,
  label,
  hint,
  error,
  required,
  disabled,
  name,
  className,
  presets,
  wrapField = false,
}: ColorPickerFieldProps) {
  // يُعاد تركيب المكوّن بمفتاح العنصر عند تغييره (key في مواضع الاستخدام)،
  // فلا يحتاج مزامنة قيمة خارجية عبر effect أو ref.
  const [draft, setDraft] = useState(value);
  const valid = normalizeHex(draft);
  const pickerValue = valid || normalizeHex(value) || P['7c3aed'];

  const control = (
    <div className={`bravo-color-picker-field${className ? ` ${className}` : ''}`}>
      <ColorInput
        value={pickerValue}
        onChange={(v) => {
          setDraft(v);
          onChange(v);
        }}
        ariaLabel={`${ariaLabel} — لوحة الألوان`}
        title="لوحة الألوان"
        className="bravo-color-picker-input"
      />
      <span className="bravo-color-picker-label">كود اللون</span>
      <TextField
        plain
        id={id}
        name={name}
        value={draft}
        onChange={(v) => {
          setDraft(v);
          const hex = normalizeHex(v);
          if (hex) onChange(hex);
        }}
        disabled={disabled}
        required={required}
        ariaLabel={`${ariaLabel} — كود اللون`}
        placeholder={P['7c3aed']}
        dir="ltr"
        spellCheck={false}
        maxLength={7}
        className="input bravo-color-hex"
      />
      {!valid ? <span className="bravo-color-picker-error">كود غير صالح — استخدم #RRGGBB</span> : null}
      {presets && presets.length > 0 && (
        <ColorSwatches
          colors={presets}
          value={value}
          onChange={onChange}
          disabled={disabled}
          ariaLabel="ألوان جاهزة"
        />
      )}
    </div>
  );

  const needField =
    wrapField ||
    label !== undefined ||
    hint !== undefined ||
    error !== undefined ||
    Boolean(required) ||
    (presets?.length ?? 0) > 0;

  if (!needField) return control;
  return (
    <Field label={label} htmlFor={id} error={error} hint={hint} required={required}>
      {control}
    </Field>
  );
}

/**
 * الاسم القديم لحقل اللون — غلاف رفيع فوق المنتقي الموحّد يحافظ على واجهته
 * (label/presets/hint/error/required/disabled/id/name/className).
 */
export function ColorField({
  label,
  value,
  onChange,
  presets,
  hint,
  error,
  required,
  disabled,
  id,
  name,
  className,
}: ColorFieldProps) {
  return (
    <ColorPickerField
      wrapField
      value={value ?? ''}
      onChange={(v) => onChange?.(v)}
      ariaLabel={typeof label === 'string' ? label : 'اللون'}
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      disabled={disabled}
      name={name}
      className={className}
      presets={presets}
    />
  );
}

/* ═════════ src/design/primitives/field/ColorPickerField.tsx (مدمج) ═════════ */
/**
 * الاسم الحديث لمنتقي الألوان — واجهة رفيعة فقط.
 * التنفيذ الوحيد (منتقي النظام + كود اللون) يعيش في ColorField.tsx،
 * ويُصدَّر بالاسمين من Field.tsx دون تغيير أي مستهلك.
 */


/* ═════════ src/design/primitives/overlay/useFocusTrap.ts (مدمج) ═════════ */
/** العناصر القابلة للوصول بالـ Tab داخل الحاوية (لا تشمل tabindex="-1" ولا المعطّلة). */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export interface FocusTrapOptions {
  /**
   * القوائم غير النافذة (مثل ActionMenu) تُغلق عند Tab بدل تدوير التركيز.
   * الافتراضي true = حصر تام للتركيز كما في المودال.
   */
  trapTab?: boolean;
}

/**
 * مصدر واحد لسلوك التركيز في كل الطبقات المنبثقة:
 * حفظ التركيز الأصلي ← تركيز أول عنصر ← حصر Tab/Shift+Tab ← Escape ← استعادة التركيز.
 * المستمع يُثبَّت على document في مرحلة capture ليعمل مع العناصر المنقولة عبر portal.
 */
export function useFocusTrap(
  active: boolean,
  ref: RefObject<HTMLElement | null>,
  onEscape?: () => void,
  options?: FocusTrapOptions,
) {
  /* أحدث callback بلا إعادة تشغيل الeffect عند كل render (مثل onClose المضمّن). */
  const onEscapeRef = useRef(onEscape);
  const trapTab = options?.trapTab !== false;

  /* حدّث أحدث callback بعد الرسم (لا أثناء الرسم) حتى لا يتغير ref في مرحلة render. */
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const container = ref.current;
    if (!container) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.getAttribute('aria-hidden') !== 'true' && el.getClientRects().length > 0,
      );

    /* التركيز الأول — نفس ترتيب DOM (زر الإغلاق في المودال يأتي قبل الجسم). */
    const initiallyFocused = focusables()[0] ?? container;
    initiallyFocused.focus?.({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onEscapeRef.current) {
        e.preventDefault();
        onEscapeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !trapTab) return;

      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (e.shiftKey) {
        if (current === first || !container.contains(current)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (current === last || !container.contains(current)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus?.({ preventScroll: true });
      }
    };
  }, [active, ref, trapTab]);
}

/* ═════════ src/design/primitives/field/DateTimePicker.tsx (مدمج) ═════════ */
/**
 * منتقي التاريخ/الوقت الموحّد لكل الفورمات
 * ===========================================
 * نافذة منبثقة احترافية (بنفس أسلوب القوائم المنبثقة في التطبيق)
 * تتلقّن لونها من لون الفورم (‎--sc) تلقائيًا — أي الفورم اللي فتحها.
 *
 * الأوضاع:
 *   mode="date"     → تاريخ فقط         (القيمة: yyyy-mm-dd)
 *   mode="datetime" → تاريخ + وقت        (القيمة: yyyy-mm-ddTHH:MM)
 *   mode="time"     → وقت فقط            (القيمة: HH:MM)
 *
 * - نص dd/mm/yyyy بيتسند نوعي (يُقبل الكتابة اليدوية للأيام والأشهر).
 * - كل الأرقام tabular-nums عشان كل الأرقام تظهر كاملة ومتساوية.
 */

export type DateTimePickerMode = 'date' | 'datetime' | 'time';

const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
/* بداية الأسبوع السبت — المعتاد في التقويم العربي */
const AR_WEEKDAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const AR_WEEKDAYS_SHORT = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];

const pad2 = (n: number) => String(n).padStart(2, '0');

/** تحويل 24 ساعة → 12 ساعة + فترة (ص/م) */
const to12Hour = (hh: number) => {
  const h24 = ((hh % 24) + 24) % 24;
  const meridiem: 'ص' | 'م' = h24 < 12 ? 'ص' : 'م';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { h12, meridiem };
};
/** (12 ساعة + فترة) → 24 ساعة */
const to24Hour = (h12: number, meridiem: 'ص' | 'م') =>
  meridiem === 'ص' ? (h12 === 12 ? 0 : h12) : h12 === 12 ? 12 : h12 + 12;
/** mm:hh م — عرض الوقت بترتيب (دقيقة:ساعة) حسب واجهة الاختيار */
const format12 = (hh: number, mm: number) => {
  const { h12, meridiem } = to12Hour(hh);
  return `${pad2(mm)}:${pad2(h12)} ${meridiem}`;
};

interface ParsedValue {
  y: number;
  m: number; // 0-based
  d: number;
  hh: number;
  mm: number;
}

function parseIso(value?: string): ParsedValue | null {
  if (!value) return null;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const y = +m[1];
  const mo = +m[2] - 1;
  const d = +m[3];
  if (!Number.isFinite(y) || mo < 0 || mo > 11 || d < 1 || d > 31) return null;
  const hh = m[4] != null ? Math.min(23, Math.max(0, +m[4])) : 0;
  const mm = m[5] != null ? Math.min(59, Math.max(0, +m[5])) : 0;
  /* رفض التواريخ المستحيلة مثل 31/02 */
  const check = new Date(y, mo, d);
  if (check.getFullYear() !== y || check.getMonth() !== mo || check.getDate() !== d) return null;
  return { y, m: mo, d, hh, mm };
}

const toIsoDate = (p: ParsedValue) => `${p.y}-${pad2(p.m + 1)}-${pad2(p.d)}`;
const toIso = (p: ParsedValue, mode: DateTimePickerMode) =>
  mode === 'date' ? toIsoDate(p) : `${toIsoDate(p)}T${pad2(p.hh)}:${pad2(p.mm)}`;
const isoToTime = (v?: string) => {
  const p = parseIso(v);
  return p ? format12(p.hh, p.mm) : '';
};

/** dd/mm/yyyy → مكونات (مع التحقق) */
function parseDisplayDate(text: string): { y: number; m: number; d: number } | null {
  const m = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const d = +m[1];
  const mo = +m[2] - 1;
  const y = +m[3];
  if (!Number.isFinite(y) || mo < 0 || mo > 11 || d < 1 || d > 31 || y < 1900 || y > 2100) return null;
  const check = new Date(y, mo, d);
  if (check.getFullYear() !== y || check.getMonth() !== mo || check.getDate() !== d) return null;
  return { y, m: mo, d };
}

const displayFromParts = (p: ParsedValue | null) => (p ? `${pad2(p.d)}/${pad2(p.m + 1)}/${p.y}` : '');

export interface DateTimePickerProps {
  id?: string;
  name?: string;
  value?: string;
  onChange?: (v: string) => void;
  mode?: DateTimePickerMode;
  /** @deprecated استخدم mode="datetime" — مدعوم للتوافق مع withTime */
  withTime?: boolean;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  ariaLabel?: string;
  /** حدود دنيا/عليا بصيغة ISO (yyyy-mm-dd أو yyyy-mm-ddTHH:MM) */
  min?: string;
  max?: string;
  /** sm = نسخة مضغوطة للخلايا الضيقة (height ‎var(--p-rem-2-25)) */
  size?: 'md' | 'sm';
}

export function DateTimePicker({
  id,
  name,
  value,
  onChange,
  mode,
  withTime,
  placeholder,
  disabled,
  required,
  className,
  ariaLabel,
  min,
  max,
  size = 'md',
}: DateTimePickerProps) {
  const resolvedMode: DateTimePickerMode = mode ?? (withTime ? 'datetime' : 'date');
  const withTimeMode = resolvedMode !== 'date';
  const timeOnly = resolvedMode === 'time';

  const { open, setOpen, coords, wrapRef, triggerRef, popupRef } = usePortalPopup({
    estimatedHeight: resolvedMode === 'datetime' ? 500 : resolvedMode === 'date' ? 440 : 300,
    margin: 8,
    align: 'center',
    fitViewport: true,
    edgePadding: 8,
    inset: 16,
    hasMaxWidth: true,
    maxWidthSource: 'width',
    expandToContent: false,
    globalEscape: false,
    getMinWidth: () => (timeOnly ? 288 : 324),
  });
  /* التركيز داخل النافذة، Escape للإغلاق، واستعادة التركيز لزر/حقل المنتقي. */
  useFocusTrap(open, popupRef, () => setOpen(false));

  const selected = parseIso(value);
  const today = new Date();
  const [view, setView] = useState<{ y: number; m: number }>(
    () => (selected ? { y: selected.y, m: selected.m } : { y: today.getFullYear(), m: today.getMonth() }),
  );
  const [text, setText] = useState<string>(() => displayFromParts(parseIso(value)));
  const [invalid, setInvalid] = useState(false);
  /* مزامنة مع القيمة الخارجية — نمط "التعديل أثناء الرسمة" بدل effect */
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(displayFromParts(parseIso(value)));
    setInvalid(false);
  }
  const [vars, setVars] = useState<Record<string, string>>({});
  const hourColRef = useRef<HTMLDivElement>(null);
  const minuteColRef = useRef<HTMLDivElement>(null);

  /* عند فتح النافذة: مرّر للوقت المحدد (التموضع ولون الفورم في toggle) */
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      // Scroll only the time lists, never the form/page behind the portal.
      for (const column of [hourColRef.current, minuteColRef.current]) {
        const item = column?.querySelector<HTMLElement>('.dtp-time-item.selected');
        if (column && item) {
          column.scrollTop += item.getBoundingClientRect().top - column.getBoundingClientRect().top
            - (column.clientHeight - item.offsetHeight) / 2;
        }
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [open]);

  const inRange = (p: ParsedValue) => {
    const iso = toIso(p, resolvedMode);
    if (min && iso < (resolvedMode === 'date' ? min.slice(0, 10) : min)) return false;
    if (max && iso > (resolvedMode === 'date' ? max.slice(0, 10) : max)) return false;
    return true;
  };

  const commit = (p: ParsedValue | null, closePopup = false) => {
    onChange?.(p ? toIso(p, resolvedMode) : '');
    if (closePopup) setOpen(false);
  };

  const pickDay = (y: number, m: number, d: number) => {
    const base: ParsedValue = selected ? { ...selected, y, m, d } : { y, m, d, hh: 0, mm: 0 };
    if (!inRange(base)) return;
    if (resolvedMode === 'date') commit(base, true);
    else commit(base);
  };

  const pickTime = (hh: number, mm: number) => {
    const base: ParsedValue = selected
      ? { ...selected, hh, mm }
      : { y: today.getFullYear(), m: today.getMonth(), d: today.getDate(), hh, mm };
    if (!inRange(base)) return;
    commit(base);
  };

  const goToday = () => {
    const now = new Date();
    const base: ParsedValue = {
      y: now.getFullYear(),
      m: now.getMonth(),
      d: now.getDate(),
      hh: now.getHours(),
      mm: now.getMinutes(),
    };
    if (!inRange(base)) return;
    commit(base, resolvedMode === 'date');
  };

  const clear = () => {
    onChange?.('');
    setOpen(false);
  };

  /* ---- الكتابة اليدوية (تاريخ فقط): أرقام وفواصل تلقائية dd/mm/yyyy ---- */
  const onType = (rawInput: string) => {
    const raw = rawInput.replace(/[^\d]/g, '').slice(0, 8);
    let out = raw;
    if (raw.length >= 5) out = `${raw.slice(0, 2)}/${raw.slice(2, 4)}/${raw.slice(4)}`;
    else if (raw.length >= 3) out = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    setText(out);
    const parsed = parseDisplayDate(out);
    if (parsed) {
      setInvalid(false);
      const hh = selected?.hh ?? 0;
      const mm = selected?.mm ?? 0;
      commit({ ...parsed, hh, mm });
    } else {
      setInvalid(out.length === 10);
    }
  };

  const onTextBlur = () => {
    /* عند الخروج من الحقل: إرجاع النص لآخر قيمة صالحة */
    setText(displayFromParts(parseIso(value)));
    setInvalid(false);
  };

  /* ---- بناء شبكة الأيام (42 خلية) ---- */
  const cells: Array<{ day: number; outside: boolean; y: number; m: number }> = [];
  if (!timeOnly) {
    const firstWeekday = (new Date(view.y, view.m, 1).getDay() + 1) % 7; // السبت=0
    const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
    const prevDays = new Date(view.y, view.m, 0).getDate();
    for (let i = 0; i < 42; i += 1) {
      if (i < firstWeekday) {
        cells.push({ day: prevDays - firstWeekday + i + 1, outside: true, y: view.y, m: view.m - 1 });
      } else if (i < firstWeekday + daysInMonth) {
        cells.push({ day: i - firstWeekday + 1, outside: false, y: view.y, m: view.m });
      } else {
        cells.push({ day: i - firstWeekday - daysInMonth + 1, outside: true, y: view.y, m: view.m + 1 });
      }
    }
  }

  const isSelectedCell = (c: (typeof cells)[number]) => {
    if (!selected) return false;
    const cy = c.m < 0 ? c.y - 1 : c.m > 11 ? c.y + 1 : c.y;
    const cm = ((c.m % 12) + 12) % 12;
    return selected.y === cy && selected.m === cm && selected.d === c.day;
  };
  const isTodayCell = (c: (typeof cells)[number]) => {
    const cy = c.m < 0 ? c.y - 1 : c.m > 11 ? c.y + 1 : c.y;
    const cm = ((c.m % 12) + 12) % 12;
    return today.getFullYear() === cy && today.getMonth() === cm && today.getDate() === c.day;
  };
  const cellDisabled = (c: (typeof cells)[number]) => {
    const y = c.m < 0 ? c.y - 1 : c.m > 11 ? c.y + 1 : c.y;
    const m = ((c.m % 12) + 12) % 12;
    return !inRange({ y, m, d: c.day, hh: 0, mm: 0 });
  };

  const prevMonth = () => setView((v) => {
    const d = new Date(v.y, v.m - 1, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const nextMonth = () => setView((v) => {
    const d = new Date(v.y, v.m + 1, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  const selectedHh = selected?.hh ?? 0;
  const selectedMm = selected?.mm ?? 0;
  const hours12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const minutes = Array.from({ length: 60 }, (_, i) => i);
  const selectedH12 = selectedHh % 12 === 0 ? 12 : selectedHh % 12;
  const selectedMeridiem = to12Hour(selectedHh).meridiem;

  const displayText = (() => {
    if (timeOnly) return isoToTime(value);
    const d = displayFromParts(selected);
    if (resolvedMode === 'datetime') return selected ? `${d} · ${format12(selected.hh, selected.mm)}` : '';
    return d;
  })();

  const resolvedPlaceholder = placeholder ?? (timeOnly ? '00:05 م' : resolvedMode === 'datetime' ? 'dd/mm/yyyy · 00:05 ص' : 'dd/mm/yyyy');

  const toggle = () => {
    if (disabled) return;
    if (!open) {
      /* افتح: انقل العرض للشهر المحدد + انسخ لون الفورم إلى الـpopup (portal خارج التسلسل) */
      setText(displayFromParts(parseIso(value)));
      const p = parseIso(value);
      if (p) setView({ y: p.y, m: p.m });
      const el = triggerRef.current;
      if (el) {
        const cs = getComputedStyle(el);
        setVars({
          '--sc': cs.getPropertyValue('--sc').trim(),
          '--sc-light': cs.getPropertyValue('--sc-light').trim(),
          '--sc-soft': cs.getPropertyValue('--sc-soft').trim(),
        });
      }
    }
    setOpen((o) => !o);
  };

  const aria = ariaLabel ?? (timeOnly ? 'الوقت' : resolvedMode === 'datetime' ? 'التاريخ والوقت' : 'التاريخ');

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="dtp-popup"
            dir="rtl"
            ref={popupRef}
            role="dialog"
            aria-modal="true"
            aria-label={aria}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width || (timeOnly ? 288 : 324),
              maxWidth: coords.maxW || undefined,
              ...vars,
            }}
          >
            {!timeOnly && (
              <>
                <div className="dtp-head">
                  <button type="button" className="dtp-nav" onClick={nextMonth} aria-label="الشهر التالي">
                    <ChevronLeft size={18} strokeWidth={2.5} />
                  </button>
                  <div className="dtp-title">
                    <span>{AR_MONTHS[view.m]}</span>
                    <span className="dtp-title-year">{view.y}</span>
                  </div>
                  <button type="button" className="dtp-nav" onClick={prevMonth} aria-label="الشهر السابق">
                    <ChevronRight size={18} strokeWidth={2.5} />
                  </button>
                </div>
                <div className="dtp-week" aria-hidden="true">
                  {AR_WEEKDAYS.map((w, i) => (
                    <span key={w} title={w}>{AR_WEEKDAYS_SHORT[i]}</span>
                  ))}
                </div>
                <div className="dtp-grid" role="grid">
                  {cells.map((c, i) => {
                    const selectedCell = isSelectedCell(c);
                    const todayCell = isTodayCell(c);
                    const dis = cellDisabled(c);
                    const cls = [
                      'dtp-day',
                      c.outside ? 'outside' : '',
                      selectedCell ? 'selected' : '',
                      todayCell ? 'today' : '',
                    ].filter(Boolean).join(' ');
                    return (
                      <button
                        key={`${c.y}-${c.m}-${c.day}-${i}`}
                        type="button"
                        role="gridcell"
                        className={cls}
                        disabled={dis}
                        aria-selected={selectedCell}
                        onClick={() => {
                          const y = c.m < 0 ? c.y - 1 : c.m > 11 ? c.y + 1 : c.y;
                          const m = ((c.m % 12) + 12) % 12;
                          pickDay(y, m, c.day);
                        }}
                      >
                        {c.day}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

                {withTimeMode && (
              <div className="dtp-time">
                <div className="dtp-time-head">
                  <span className="dtp-time-label"><Clock size={13} strokeWidth={2.5} /> الوقت</span>
                  <span className="dtp-time-chip" dir="ltr">{format12(selectedHh, selectedMm)}</span>
                </div>
                <div className="dtp-time-col-labels" aria-hidden="true" dir="ltr">
                  <span>الدقيقة</span>
                  <span className="dtp-time-col-sep-spacer" />
                  <span>الساعة</span>
                  <span className="dtp-time-meridiem-spacer" />
                </div>
                <div className="dtp-time-cols" dir="ltr">
                  <div className="dtp-time-col" ref={minuteColRef} role="listbox" aria-label="الدقيقة">
                    {minutes.map((mi) => (
                      <button
                        key={mi}
                        type="button"
                        role="option"
                        aria-selected={mi === selectedMm}
                        className={`dtp-time-item${mi === selectedMm ? ' selected' : ''}`}
                        onClick={() => pickTime(selectedHh, mi)}
                      >
                        {pad2(mi)}
                      </button>
                    ))}
                  </div>
                  <div className="dtp-time-col-sep" aria-hidden="true">:</div>
                  <div className="dtp-time-col" ref={hourColRef} role="listbox" aria-label="الساعة (12 ساعة)">
                    {hours12.map((h) => (
                      <button
                        key={h}
                        type="button"
                        role="option"
                        aria-selected={h === selectedH12}
                        className={`dtp-time-item${h === selectedH12 ? ' selected' : ''}`}
                        onClick={() => pickTime(to24Hour(h, selectedMeridiem), selectedMm)}
                      >
                        {pad2(h)}
                      </button>
                    ))}
                  </div>
                  <div className="dtp-meridiem-col" role="listbox" aria-label="صباحًا أم مساءً">
                    {(['ص', 'م'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="option"
                        aria-selected={m === selectedMeridiem}
                        className={`dtp-meridiem-item${m === selectedMeridiem ? ' selected' : ''}`}
                        onClick={() => pickTime(to24Hour(selectedH12, m), selectedMm)}
                      >
                        {m === 'ص' ? 'صباحًا' : 'مساءً'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="dtp-foot">
              <button type="button" className="dtp-btn dtp-btn-ghost" onClick={clear}>
                <XCircle size={14} strokeWidth={2.5} /> مسح
              </button>
              <div className="dtp-foot-end">
                <button type="button" className="dtp-btn dtp-btn-outline" onClick={goToday}>
                  اليوم
                </button>
                <button type="button" className="dtp-btn dtp-btn-solid" onClick={() => setOpen(false)}>
                  <Check size={15} strokeWidth={3} /> تم
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={wrapRef} className={`dtp-wrap${disabled ? ' is-disabled' : ''}${className ? ` ${className}` : ''}`}>
      <div
        ref={(el) => {
          /* مرساة التموضع = الكبسولة كاملة (مش بس زر الأيقونة) */
          (triggerRef as unknown as React.MutableRefObject<HTMLElement | null>).current = el;
        }}
        className={`dtp-capsule${size === 'sm' ? ' dtp-capsule-sm' : ''}${open ? ' open' : ''}`}
      >
        {resolvedMode === 'date' ? (
          <input
            id={id}
            name={name}
            type="text"
            className={`dtp-input${invalid ? ' dtp-input-invalid' : ''}`}
            inputMode="numeric"
            dir="ltr"
            autoComplete="off"
            placeholder={resolvedPlaceholder}
            aria-label={aria}
            aria-invalid={invalid || undefined}
            disabled={disabled}
            required={required}
            value={text}
            onChange={(e) => onType(e.target.value)}
            onBlur={onTextBlur}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              if (e.key === 'Enter') {
                e.preventDefault();
                setOpen(false);
              }
            }}
          />
        ) : (
          <input
            id={id}
            name={name}
            type="text"
            className="dtp-input"
            dir="ltr"
            readOnly
            autoComplete="off"
            placeholder={resolvedPlaceholder}
            aria-label={aria}
            disabled={disabled}
            required={required}
            value={displayText}
            onClick={toggle}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
                e.preventDefault();
                toggle();
              }
            }}
          />
        )}
        <button
          type="button"
          className="dtp-iconbtn"
          onClick={toggle}
          disabled={disabled}
          aria-label={aria}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          {timeOnly ? <Clock size={18} strokeWidth={2.1} /> : <Calendar size={18} strokeWidth={2.1} />}
        </button>
      </div>
      {popup}
    </div>
  );
}

/* ═════════ src/design/primitives/field/FieldAddon.tsx (مدمج) ═════════ */
/**
 * حقل مع شارة جوه — نفس field-addon في المواد الخام/الموردين:
 *
 *   [  input  (رمز العملة/الوحدة) ]
 *
 * الشكل كله في globals.css (.field-addon / .fa-input / .fa-currency).
 * استخدم addon لشارة عملة (CurrencyBadge) أو نص رمز الوحدة،
 * وبنفس اللون — لو مفيش لون بياخد --sc من القسم تلقائيًا.
 */
export function FieldAddon({
  children,
  addon,
  onAddonClick,
  error,
  className,
}: {
  /** عنصر الإدخال (input) */
  children: React.ReactNode;
  /** الشارة/الرمز/النص الموضوع جوه يسار الحقل */
  addon: React.ReactNode;
  onAddonClick?: () => void;
  error?: boolean;
  className?: string;
}) {
  return (
    <div className={`field-addon${error ? ' input-error' : ''}${className ? ` ${className}` : ''}`}>
      {children}
      {addon && (
        <span
          className="fa-currency"
          onClick={onAddonClick}
          role={onAddonClick ? 'button' : undefined}
          tabIndex={onAddonClick ? 0 : undefined}
          onKeyDown={onAddonClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onAddonClick(); } } : undefined}
        >
          {addon}
        </span>
      )}
    </div>
  );
}

/* ═════════ src/design/primitives/field/FieldIcon.tsx (مدمج) ═════════ */
/**
 * أيقونة 3D مصغّرة جنب عنوان الحقل — بتتلوّن بلون القسم تلقائيًا عبر `--sc`.
 * الشكل والتأثير في globals.css تحت `.field-3d-icon`.
 */
export function FieldIcon({ children }: { children: React.ReactNode }) {
  return <span className="field-3d-icon">{children}</span>;
}

/* ═════════ src/design/primitives/field/ImagePicker.tsx (مدمج) ═════════ */
/**
 * ============================================================
 *  منتقي صورة موحّد (منتج / عبوة / مادة خام …)
 *  ------------------------------------------------------------
 *  - رفع من الجهاز عبر نفس خط معالجة الصور المستخدم في المشروع
 *    (processImageUpload) مع خيار إزالة الخلفية.
 *  - معاينة فورية + إمكانية الحذف.
 *  - اختياري: رابط صورة يدوي (للصور المنشأة مسبقًا).
 * ============================================================
 */

export interface ImagePickerProps {
  /** الصور الحالية (روابط أو data-URL) */
  value: string[];
  onChange: (next: string[]) => void;
  /** الحد الأقصى للصور */
  max?: number;
  label?: string;
  hint?: string;
  /** نسبة الأبعاد المعروضة في المعاينة */
  aspect?: 'square' | 'wide' | 'portrait';
  disabled?: boolean;
}

const ASPECT: Record<NonNullable<ImagePickerProps['aspect']>, string> = {
  square: '1 / 1',
  wide: '16 / 9',
  portrait: '4 / 5',
};

export function ImagePicker({
  value,
  onChange,
  max = 3,
  label = 'رفع صورة',
  hint = 'حتى 5 ميجابايت للصورة — تظهر في القوائم والتفاصيل والمستندات',
  aspect = 'square',
  disabled = false,
}: ImagePickerProps) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');

  const images = Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v.trim()) : [];

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (images.length >= max) {
      toast.warning('الحد الأقصى', `يمكن رفع ${max} صور فقط`);
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await processImageUpload(file, undefined, (msg) => toast.warning('صورة كبيرة', msg));
      if (dataUrl) onChange([...images, dataUrl]);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const addUrl = () => {
    const url = urlDraft.trim();
    if (!url) return;
    if (images.length >= max) {
      toast.warning('الحد الأقصى', `يمكن رفع ${max} صور فقط`);
      return;
    }
    onChange([...images, url]);
    setUrlDraft('');
    setShowUrl(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel plain label={label} icon={ImageIcon} />

      {/* المعاينات */}
      {images.length > 0 && (
        <div
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${Math.min(images.length, 4)}, minmax(0, 1fr))` }}
        >
          {images.map((src, i) => (
            <div
              key={`${src.slice(0, 40)}-${i}`}
              className="relative overflow-hidden dsr-control"
              style={{
                aspectRatio: ASPECT[aspect],
                border: 'var(--px-1-5) solid var(--border)',
                background: 'var(--sc-light, var(--imp-slate-100))',
              }}
            >
              <Img src={src} alt="" className="w-full h-full object-cover" />
              {!disabled && (
                <Button
                  bare
                  type="button"
                  onClick={() => removeAt(i)}
                  ariaLabel="حذف الصورة"
                  title="حذف الصورة"
                  className="absolute top-1 left-1 inline-flex items-center justify-center dsr-pill"
                  style={{
                    width: 'var(--rem-1-6)',
                    height: 'var(--rem-1-6)',
                    background: 'var(--imp-slate-900-72)',
                    color: 'var(--imp-white)',
                    cursor: 'pointer',
                  }}
                >
                  <X size={13} strokeWidth={2.6} />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* أزرار الإضافة */}
      <div className="flex flex-wrap gap-2">
        <label
          className="btn btn-outline cursor-pointer"
          style={{ opacity: disabled || busy || images.length >= max ? 0.55 : 1 }}
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          رفع صورة من الجهاز
          <FileInput
            inputRef={inputRef}
            ariaLabel="اختيار صورة"
            accept="image/*"
            disabled={disabled || busy}
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
        </label>

        <Button
          bare
          type="button"
          className="btn btn-outline"
          disabled={disabled || images.length >= max}
          onClick={() => setShowUrl((v) => !v)}
        >
          <ImageIcon size={16} />
          رابط صورة
        </Button>

        {images.length > 0 && !disabled && (
          <Button bare type="button" className="btn btn-cancel" onClick={() => onChange([])}>
            <X size={16} />
            مسح كل الصور
          </Button>
        )}
      </div>

      {showUrl && (
        <div className="flex gap-2">
          <TextField
            bare
            dir="ltr"
            placeholder="https://…/image.jpg"
            value={urlDraft}
            onChange={setUrlDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addUrl();
              }
            }}
          />
          <Button bare type="button" className="btn btn-primary" onClick={addUrl}>
            إضافة
          </Button>
        </div>
      )}

      <span className="text-xs" style={{ color: 'var(--text-muted, var(--imp-slate-500))' }}>
        {hint} · {images.length}/{max}
      </span>
    </div>
  );
}

/* ═════════ src/design/primitives/field/ImageUploadButton.tsx (مدمج) ═════════ */
const MAX_BYTES = 800 * 1024;

export interface ImageUploadButtonProps {
  value?: string;
  onChange: (dataUrl: string) => void;
  label?: string;
  ariaLabel?: string;
  previewAlt?: string;
}

/** زر رفع صورة من الجهاز — أيقونته بلون الفورم (--sc) زي أيقونة هيدر النافذة.
 *  الصورة تُقرأ كـ data URL عشان تُحفظ مع تعريف القسم/الجودة. */
export function ImageUploadButton({
  value,
  onChange,
  label = 'رفع صورة',
  ariaLabel = 'رفع صورة',
  previewAlt = '',
}: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('الملف مش صورة — اختار ملف صورة صالح');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('الصورة أكبر من 800 كيلوبايت — اختار صورة أصغر');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChange(reader.result);
    };
    reader.onerror = () => setError('ما اقرأناش الصورة — جرّب مرة تانية');
    reader.readAsDataURL(file);
  };

  return (
    <div className="bravo-image-upload">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" aria-label={ariaLabel} onChange={onFile} />
      <Button bare type="button" className="bravo-image-upload-btn" onClick={() => inputRef.current?.click()}>
        <span className="bravo-image-upload-icon"><Upload size={18} /></span>
        <span>{label}</span>
      </Button>
      {value ? <Img src={value} alt={previewAlt} className="bravo-image-upload-preview" /> : null}
      {error ? <span className="bravo-image-upload-error" role="alert">{error}</span> : null}
    </div>
  );
}

/* ═════════ src/design/primitives/field/Select.tsx (مدمج) ═════════ */
export interface SelectOption {
  value: string;
  label: string;
  color?: string;
  disabled?: boolean;
}

interface SelectProps {
  label?: string;
  placeholder?: string;
  options: SelectOption[];
  value?: string;
  valueLabel?: string;
  onChange?: (value: string) => void;
  className?: string;
  disabled?: boolean;
  minPopupWidth?: number;
  popupClassName?: string;
  styleVars?: Record<string, string>;
  /** افتراضيًا true — كل القوائم ليها حقل بحث. مرّر false لتعطيله في حالات خاصة. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /**
   * ارتفاع تقديري للقائمة (px) يُستخدم لحساب التموضع قبل القياس الفعلي.
   * الافتراضي 280 — متوافق مع كل المستهلكين الحاليين (لا تغيير في سلوكهم).
   * يُرفع فقط للقوائم الطويلة (مثل قائمة مقاسات الشاشة الـ22).
   */
  estimatedHeight?: number;
  /**
   * وضع متوافق مع `<select>` الأصلي — نفس الشكل لكن قائمة المتصفح.
   * للاستخدام عند الحاجة لسلوك أصلي (معاينات/نماذج بلا JS).
   */
  native?: boolean;
  /** تسمية للقارئ الصوتي في الوضع الأصلي */
  ariaLabel?: string;
  /** نمط سطري للعنصر نفسه (الوضع الأصلي فقط) */
  style?: React.CSSProperties;
}

const MARGIN__Select = 6;

// تطبيع عربي بسيط عشان البحث يشتغل بالهمزات والتاء المربوطة
export const normalizeAr = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim();

export function Select(props: SelectProps) {
  const { native, options, value, onChange, className, disabled, ariaLabel, style, placeholder } = props;
  if (native) {
    return (
      <select
        className={`input${className ? ` ${className}` : ''}`}
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        aria-label={ariaLabel}
        style={style}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
        ))}
      </select>
    );
  }
  return <CustomSelect {...props} />;
}

function CustomSelect({
  label,
  placeholder = 'اختر...',
  options,
  value,
  valueLabel,
  onChange,
  className,
  disabled,
  minPopupWidth,
  popupClassName,
  styleVars,
  searchable = true,
  searchPlaceholder = 'ابحث...',
  estimatedHeight = 280,
  ariaLabel,
}: SelectProps) {
  const { open, setOpen, coords, wrapRef, triggerRef, popupRef, reposition } = usePortalPopup({
    estimatedHeight,
    margin: MARGIN__Select,
    align: 'left',
    edgePadding: 4,
    inset: 24,
    hasMaxWidth: true,
    maxWidthSource: 'trigger',
    expandToContent: true,
    centerOnFlip: true,
    globalEscape: false,
    getMinWidth: (r) => Math.max(minPopupWidth ?? 0, r.width, 200),
  });
  const listId = useId();
  const [vars, setVars] = useState<Record<string, string>>({});
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => o.value === value);
  const shown = searchable && q.trim()
    ? options.filter((o) => normalizeAr(o.label).includes(normalizeAr(q)))
    : options;

  const updateVars = () => {
    const el = triggerRef.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    setVars({
      '--sc': cs.getPropertyValue('--sc').trim(),
      '--sc-light': cs.getPropertyValue('--sc-light').trim(),
      '--sc-soft': cs.getPropertyValue('--sc-soft').trim(),
      ...(styleVars ?? {}),
    });
  };

  useEffect(() => {
    if (!open) return;
    updateVars();
    if (searchable) {
      window.setTimeout(() => searchRef.current?.focus(), 30);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const closeAndRestoreFocus = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handlePopupKeys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeAndRestoreFocus();
      return;
    }
    if (event.key === 'Tab') {
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    if (event.target === searchRef.current && ['Home', 'End'].includes(event.key)) return;
    const enabled = Array.from(popupRef.current?.querySelectorAll<HTMLButtonElement>('.select-option:not(:disabled)') ?? []);
    if (!enabled.length) return;
    event.preventDefault();
    const index = enabled.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 : event.key === 'ArrowDown' ? (index + 1) % enabled.length : (index - 1 + enabled.length) % enabled.length;
    enabled[next].focus();
  };

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            /* بدون popupClassName مخصص: قالب tinted الموحد بلون القسم تلقائيًا */
            className={`select-popup${popupClassName ? ` ${popupClassName}` : ' tinted-popup'}`}
            ref={popupRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel ?? label ?? placeholder}
            onKeyDown={handlePopupKeys}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              right: 'auto',
              width: coords.width,
              maxWidth: coords.maxW || coords.width,
              ...vars,
            }}
          >
            {searchable && (
              <div className="select-search">
                <Search size={15} className="select-search-icon" />
                <input
                  ref={searchRef}
                  className="select-search-input"
                  type="text"
                  value={q}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  onChange={(e) => {
                    setQ(e.target.value);
                    window.setTimeout(reposition, 0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const firstEnabled = shown.find((option) => !option.disabled);
                      if (firstEnabled) {
                        onChange?.(firstEnabled.value);
                        closeAndRestoreFocus();
                      }
                    }
                  }}
                />
              </div>
            )}
            {shown.length === 0 && (
              <div className="select-empty">لا توجد نتائج</div>
            )}
            {shown.map((o) => (
              <button
                type="button"
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                disabled={o.disabled}
                className={`select-option${o.value === value ? ' selected' : ''}`}
                onClick={() => {
                  if (o.disabled) return;
                  onChange?.(o.value);
                  closeAndRestoreFocus();
                }}
              >
                <span className="select-option-label">{o.label}</span>
                {o.color && <span style={{ display: 'inline-block', width: 'var(--px-12)', height: 'var(--px-12)', borderRadius: '50%', background: o.color, border: 'var(--px-2) solid var(--ds-color-white)', boxShadow: '0 0 0 var(--px-1) var(--ds-color-white-45), 0 var(--px-1) var(--px-4) var(--ds-color-black-45)', flexShrink: 0, marginRight: 'var(--rem-0-4)' }} />}
                {o.value === value && <Check size={16} />}
              </button>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`select-wrapper${className ? ' ' + className : ''}`} ref={wrapRef}>
      {label && <FieldLabel plain label={label} />}
      <button
        ref={triggerRef}
        type="button"
        className="select-trigger"
        disabled={disabled}
        onClick={() => {
          if (!open) setQ('');
          setOpen((o) => !o);
        }}
        aria-label={ariaLabel ?? label ?? placeholder}
        aria-controls={open ? listId : undefined}
        aria-haspopup="listbox"
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            if (!searchable) window.setTimeout(() => popupRef.current?.querySelector<HTMLButtonElement>('.select-option:not(:disabled)')?.focus(), 0);
          }
        }}
        aria-expanded={open}
      >
        <span className={selected ? 'select-value' : 'select-placeholder'} title={selected ? (valueLabel ?? selected.label) : placeholder}>
          {selected ? (
            <>
              {valueLabel ?? selected.label}
              {selected.color && <span style={{ display: 'inline-block', width: 'var(--px-10)', height: 'var(--px-10)', borderRadius: '50%', background: selected.color, border: 'var(--px-2) solid var(--ds-color-white)', boxShadow: '0 0 0 var(--px-1) var(--ds-color-white-40), 0 var(--px-1) var(--px-3) var(--ds-color-black-35)', marginRight: 'var(--rem-0-3)' }} />}
            </>
          ) : placeholder}
        </span>
        <ChevronDown size={20} strokeWidth={3} aria-hidden="true" className={`select-chevron${open ? ' open' : ''}`} />
      </button>
      {popup}
    </div>
  );
}

/* ═════════ src/design/primitives/field/UnitSelect.tsx (مدمج) ═════════ */
export interface UnitSelectOption {
  value: string;
  label: string;
  /** نوع الوحدة: weight / volume / count — لأيقونة البادجة */
  unitType?: string | null;
}

interface UnitSelectProps {
  /** اتركها فاضية عشان تيجي من قسم الإعدادات ← وحدات القياس (المصدر الرسمي) */
  options?: UnitSelectOption[];
  value?: string;
  /** نوع الوحدة الحالية — لأيقونة البادجة */
  unitType?: string | null;
  onChange?: (value: string) => void;
  disabled?: boolean;
  size?: 'xs' | 'sm' | 'md';
  placeholder?: string;
  popupClassName?: string;
  title?: string;
  className?: string;
}

/**
 * وحدات القياس من قسم الإعدادات — نفس المصدر اللي بتتحرر منه
 * صفحة «وحدات القياس»، فالاسم والشكل والأيقونة واحد في كل البرنامج.
 */
export function unitOptionsFromSettings(): UnitSelectOption[] {
  /* ترتيب شاشة الإعدادات نفسه — مفيش إعادة تجميع حسب الفئة عشان السحب
     بين الفئات في الإعدادات ينعكس هنا كما هو. */
  return getUnits().map((u) => ({
    value: u.id,
    label: u.symbol || u.name,
    unitType: u.category,
  }));
}

/** وحدة واحدة من الإعدادات بالـid — للشارة جوه الحقول */
export function unitFromSettings(id?: string | null) {
  if (!id) return null;
  const u = getUnits().find((x) => x.id === id);
  if (!u) return null;
  return {
    value: u.id,
    label: u.symbol || u.name,
    name: u.name,
    unitType: u.category,
    categoryLabel: UNIT_CATEGORY_LABELS[u.category],
  };
}

const MARGIN__UnitSelect = 6;

const SIZES = {
  xs: { chev: 18 },
  sm: { chev: 19 },
  md: { chev: 20 },
} as const;

/**
 * وحدة القياس القابلة للتغيير — زر اختيار نصّي (مش بادجة):
 * رمز الوحدة + سهم، والضغط بيفتح قائمة الوحدات بنفس ألوان البرنامج.
 */
export function UnitSelect({
  options,
  value,
  unitType,
  onChange,
  disabled,
  size = 'xs',
  placeholder,
  popupClassName,
  title,
  className,
}: UnitSelectProps) {
  const { open, setOpen, coords, wrapRef, triggerRef, popupRef, reposition } = usePortalPopup({
    estimatedHeight: 240,
    margin: MARGIN__UnitSelect,
    align: 'left',
    edgePadding: 4,
    inset: 24,
    hasMaxWidth: true,
    maxWidthSource: 'width',
    expandToContent: true,
    centerOnFlip: true,
    globalEscape: true,
    getMinWidth: (r) => Math.max(r.width, 200),
  });
  const [vars, setVars] = useState<Record<string, string>>({});
  const [fromSettings, setFromSettings] = useState<UnitSelectOption[]>([]);
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  /* لو مفيش options جاية من برّه: نقرأها من الإعدادات ونحدّثها مع أي تغيير */
  useEffect(() => {
    if (options) return;
    const id = window.setTimeout(() => setFromSettings(unitOptionsFromSettings()), 0);
    const sync = () => setFromSettings(unitOptionsFromSettings());
    window.addEventListener('storage', sync);
    window.addEventListener('measurement-units-updated', sync);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('storage', sync);
      window.removeEventListener('measurement-units-updated', sync);
    };
  }, [options]);

  const list = options && options.length ? options : fromSettings;
  const shown = q.trim()
    ? list.filter((o) => normalizeAr(o.label).includes(normalizeAr(q)))
    : list;
  const selected = list.find((o) => o.value === value);
  /* الافتراضي المعروض = أول وحدة في ترتيب الإعدادات (أو أول خيار وارد)،
     فلو اتغيّر الترتيب من الإعدادات بيتغيّر النص هنا فورًا. */
  const defaultLabel = placeholder || list[0]?.label || getUnits()[0]?.symbol || UNIT_KG;
  const text = selected?.label ?? (value || defaultLabel);
  const sz = SIZES[size];

  useEffect(() => {
    if (!open) return;
    const el = triggerRef.current;
    if (el) {
      const cs = getComputedStyle(el);
      setVars({
        '--sc': cs.getPropertyValue('--sc').trim(),
        '--sc-light': cs.getPropertyValue('--sc-light').trim(),
        '--sc-soft': cs.getPropertyValue('--sc-soft').trim(),
      });
    }
    window.setTimeout(() => searchRef.current?.focus(), 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className={`select-popup unit-select-popup${popupClassName ? ' ' + popupClassName : ''}`}
            ref={popupRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              right: 'auto',
              width: coords.width,
              maxWidth: coords.maxW || coords.width,
              ...vars,
            }}
          >
            <div className="select-search">
              <Search size={15} className="select-search-icon" />
              <input
                ref={searchRef}
                className="select-search-input"
                type="text"
                value={q}
                placeholder="ابحث..."
                onChange={(e) => {
                  setQ(e.target.value);
                  window.setTimeout(reposition, 0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    setOpen(false);
                  } else if (e.key === 'Enter' && shown.length > 0) {
                    e.preventDefault();
                    onChange?.(shown[0].value);
                    setOpen(false);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    popupRef.current?.querySelector<HTMLButtonElement>('.select-option')?.focus();
                  }
                }}
              />
            </div>
            {shown.length === 0 && <div className="select-empty">لا توجد نتائج</div>}
            {shown.map((o) => {
              const on = o.value === value;
              return (
                <button
                  type="button"
                  key={o.value}
                  role="option"
                  aria-selected={on}
                  className={`select-option${on ? ' selected' : ''}`}
                  onClick={() => {
                    onChange?.(o.value);
                    setOpen(false);
                  }}
                >
                  {/* نص عادي — بدون أيقونة ولا شارة */}
                  <span dir="ltr" className="select-option-label">{o.label}</span>
                  {on && <Check size={16} />}
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`unit-select${className ? ' ' + className : ''}`} ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className="unit-select-trigger"
        disabled={disabled}
        title={title || 'اختر وحدة القياس'}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`وحدة القياس: ${text}`}
        onClick={() => {
          if (!open) setQ('');
          setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="unit-select-value" dir="ltr">{text}</span>
        <ChevronDown size={sz.chev} strokeWidth={3} aria-hidden="true" className={`unit-select-chevron${open ? ' open' : ''}`} />
      </button>
      {popup}
    </div>
  );
}

/* ═════════ src/design/primitives/field/MeasureField.tsx (مدمج) ═════════ */
/**
 * حقل رقم وشارة — الشكل الموحّد لكل الأرقام اللي معاها وحدة أو عملة.
 *
 *   [ شارة الوحدة/العملة على اليسار ]   [ الرقم متوسّط ]
 *
 * بيتغذّى منه حقل السعر وحقل الكمية في كل الفورمات، فالاتنين
 * بيطلعوا بنفس الشكل والتأثيرات بالظبط. الشكل كله في
 * globals.css (.measure-field ضمن قاعدة الحقل الموحّد).
 */
export function MeasureField({
  value,
  id,
  onChange,
  badge = 'unit',
  /** معرّف الوحدة — بيتقري من قسم الإعدادات ← وحدات القياس */
  unitId,
  unitSymbol,
  unitType = 'weight',
  currencySymbol,
  accent,
  placeholder,
  readOnly,
  className,
}: {
  value?: string | number;
  id?: string;
  onChange?: (v: string) => void;
  /** نوع الشارة على الشمال */
  badge?: 'unit' | 'currency';
  /** معرّف الوحدة — بيتقري من قسم الإعدادات ← وحدات القياس */
  unitId?: string;
  /** رمز وحدة القياس — أولوية له، وبعده الإعدادات */
  unitSymbol?: string;
  /** الاسم العربي للوحدة — بيظهر قبل الرمز في الشارة */
  unitLabel?: string;
  /** فئة وحدة القياس: weight / volume / count / percentage */
  unitType?: string;
  currencySymbol?: string;
  /** لون القسم — بياخده لون الشارة */
  accent?: string;
  placeholder?: string;
  readOnly?: boolean;
  className?: string;
}) {
  const [inner, setInner] = React.useState(value != null ? String(value) : '');
  /* الوحدة الحقيقية من الإعدادات: الاسم والرمز والأيقونة كلهم منها.
     بنبدأ بـnull ونقرا بعد المونت عشان الـSSR والعميل يطلعوا نفس الشكل. */
  const [fromSettings, setFromSettings] = React.useState<ReturnType<typeof unitFromSettings>>(null);

  React.useEffect(() => {
    /* لو الوحدة جاية من مصدر تاني (زي قائمة النموذج) بنحترمها زي ما هي */
    const read = () => setFromSettings(unitId ? unitFromSettings(unitId) : null);
    /* تأجيل القراءة لرسمة الإطار التالي حتى لا نُحدّث الحالة أثناء تنفيذ الـeffect */
    const raf = requestAnimationFrame(read);
    window.addEventListener('storage', read);
    window.addEventListener('measurement-units-updated', read);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('storage', read);
      window.removeEventListener('measurement-units-updated', read);
    };
  }, [unitId]);
  const isControlled = value !== undefined;
  const current = isControlled ? String(value) : inner;
  const display = formatNumberInput(current);

  const setValue = (v: string) => {
    if (!isControlled) setInner(v);
    onChange?.(v);
  };

  return (
    <div className={`measure-field${className ? ' ' + className : ''}`}>
      <input
        id={id}
        className="measure-field-input"
        value={display}
        onChange={(e) => setValue(normalizeNumberInput(e.target.value))}
        inputMode="decimal"
        dir="ltr"
        placeholder={placeholder}
        readOnly={readOnly}
      />
      {badge === 'currency' ? (
        <CurrencyBadge symbol={currencySymbol} size="xs" accent={accent} />
      ) : (
        <UnitBadge
          symbol={unitSymbol || fromSettings?.label || '—'}
          unitType={fromSettings?.unitType ?? unitType}
          size="xs"
          accent={accent}
        />
      )}
    </div>
  );
}

/* ═════════ src/design/primitives/field/NumberField.tsx (مدمج) ═════════ */
export function NumberField({
  value,
  onChange,
  placeholder,
  id,
  name,
  ariaLabel,
  disabled,
  readOnly,
  required,
  className,
}: {
  value?: string | number;
  onChange?: (v: string) => void;
  placeholder?: string;
  id?: string;
  name?: string;
  /** تسمية للقارئ الصوتي عندما لا يوجد label مرئي مرتبط */
  ariaLabel?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  className?: string;
}) {
  const raw = value == null ? '' : String(value);
  const display = formatNumberInput(raw);

  return (
    <input
      id={id}
      name={name}
      aria-label={ariaLabel}
      type="text"
      inputMode="decimal"
      dir="ltr"
      className={`input${className ? ` ${className}` : ''}`}
      value={display}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}
      onChange={(e) => onChange?.(normalizeNumberInput(e.target.value))}
    />
  );
}

/* ═════════ src/design/primitives/field/Textarea.tsx (مدمج) ═════════ */
/** Props for the canonical multiline control. */
export interface TextareaProps {
  label?: React.ReactNode;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  readOnly?: boolean;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  name?: string;
  id?: string;
  required?: boolean;
  maxLength?: number;
  /** يمدّد الارتفاع تلقائيًا مع المحتوى (بدل شريط التمرير) */
  autoGrow?: boolean;
  className?: string;
  /** عنصر التحكم فقط بدون Field — للاستخدام داخل Field موجود بالفعل */
  bare?: boolean;
  /** لا يضيف صنف .input — للحقول ذات التنسيق الخاص */
  plain?: boolean;
  /** قيمة ابتدائية لحقل غير مُتحكَّم به */
  defaultValue?: string | number;
  dir?: 'rtl' | 'ltr' | 'auto';
  /** نمط سطري للعنصر نفسه فقط (عرض/محاذاة) — لا ألوان */
  style?: React.CSSProperties;
}

/**
 * Textarea المركزي — نفس قالب .input ونفس Field (label + hint + error)،
 * فيختفي أي textarea مكتوب يدويًا في الشاشات.
 */
export function Textarea({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
  disabled,
  readOnly,
  hint,
  error,
  name,
  id,
  required,
  maxLength,
  autoGrow = false,
  className,
  bare = false,
  plain = false,
  defaultValue,
  dir,
  style,
}: TextareaProps) {
  const ref = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    if (!autoGrow) return;
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('height', 'auto', 'important');
    const border=el.offsetHeight-el.clientHeight;
    el.style.setProperty('height', `${el.scrollHeight+border}px`, 'important');
    el.style.setProperty('overflow-y','hidden','important');
  }, [autoGrow, value]);

  const control = (
    <textarea
      ref={ref}
      id={id}
      name={name}
      className={plain ? (className ?? '') : `input${className ? ` ${className}` : ''}`}
      rows={rows}
      value={value === undefined && defaultValue !== undefined ? undefined : value ?? ''}
      defaultValue={value === undefined && defaultValue !== undefined ? defaultValue : undefined}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      maxLength={maxLength}
      dir={dir}
      style={style}
      onChange={(e) => onChange?.(e.target.value)}
    />
  );

  if (bare) return control;

  return (
    <Field label={label} htmlFor={id} error={error} hint={hint} required={required}>
      {control}
    </Field>
  );
}

/* ═════════ src/design/primitives/overlay/ActionMenu.tsx (مدمج) ═════════ */
const MARGIN__ActionMenu = 6;

export interface ActionMenuItem {
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** لون الأيقونة والنص عند الوقوف */
  color?: string;
  /** لون danger — يحوّل النص/الأيقونة للأحمر */
  danger?: boolean;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  divider?: boolean;
}

/**
 * قائمة أزرار الصف الموحّدة — زر ثلاث نقاط يفتح قائمة منسدلة
 * بنفس ألوان وقلب قائمة Select (select-popup). تستخدم بوابة للـ body
 * وبتقلب لفوق أو تحت تلقائيًا.
 */
export function ActionMenu({
  items,
  trigger,
  title = 'إجراءات',
  color,
}: {
  items: ActionMenuItem[];
  /** زر بديل عن الثلاث نقاط (اختياري) */
  trigger?: React.ReactNode;
  title?: string;
  /** لون القائمة — لو فاضي بياخد --sc من القسم */
  color?: string;
}) {
  const menuId = React.useId();
  /* القائمة ليست نافذة حوار: التركيز يُفتح على أول عنصر ويُستعاد عند الإغلاق،
     أما Tab فيُغلقها (لا يُدارّ التركيز داخلها) — Escape/الاستعادة من useFocusTrap. */
  const { open, setOpen, coords, wrapRef, triggerRef, popupRef } = usePortalPopup({
    estimatedHeight: 220,
    margin: MARGIN__ActionMenu,
    align: 'right',
    edgePadding: 4,
    inset: 16,
    hasMaxWidth: true,
    maxWidthSource: 'width',
    expandToContent: true,
    centerOnFlip: false,
    globalEscape: false,
    getMinWidth: (r) => Math.max(170, r.width),
  });
  useFocusTrap(open, popupRef, () => setOpen(false), { trapTab: false });
  const [vars, setVars] = useState<Record<string, string>>({});

  /* تنقّل كيبورد داخل القائمة وفق نمط role="menu". */
  const onPopupKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const menuItems = Array.from(
      popupRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [],
    );
    const current = document.activeElement as HTMLElement | null;
    const index = current ? menuItems.indexOf(current) : -1;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!menuItems.length) return;
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        const next = index === -1
          ? (step === 1 ? 0 : menuItems.length - 1)
          : (index + step + menuItems.length) % menuItems.length;
        menuItems[next].focus({ preventScroll: true });
        return;
      }
      case 'Home':
      case 'End': {
        if (!menuItems.length) return;
        e.preventDefault();
        menuItems[e.key === 'Home' ? 0 : menuItems.length - 1].focus({ preventScroll: true });
        return;
      }
      case 'Tab':
        e.preventDefault();
        setOpen(false);
        return;
      case ' ':
        /* الأزرار تُفعّل بالمسافة أصلاً؛ الروابط تحتاج تفعيلًا صريحًا. */
        if (current?.tagName === 'A') {
          e.preventDefault();
          current.click();
        }
        return;
      default:
        return;
    }
  };

  useEffect(() => {
    if (!open) return;
    const el = triggerRef.current;
    if (el) {
      const cs = getComputedStyle(el);
      setVars({
        '--sc': color || cs.getPropertyValue('--sc').trim() || P['4f46e5'],
        '--sc-light': cs.getPropertyValue('--sc-light').trim() || P['6366f1'],
        '--sc-soft': cs.getPropertyValue('--sc-soft').trim() || P['rgba-79-70-229-0-15'],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popupRef}
            id={menuId}
            className="select-popup action-menu-popup tinted-popup"
            role="menu"
            aria-label={title}
            onKeyDown={onPopupKeyDown}
            style={{ position: 'fixed', top: coords.top, left: coords.left, right: 'auto', width: coords.width, maxWidth: coords.maxW || coords.width, ...vars }}
          >
            {items.map((item) =>
              item.divider ? (
                <div key={item.key} style={{ height: 1, background: 'var(--border, var(--amn-slate-200))', margin: 'var(--rem-0-25) 0' }} />
              ) : item.href ? (
                <a
                  key={item.key}
                  href={item.href}
                  role="menuitem"
                  className={`select-option${item.danger ? ' action-menu-danger' : ''}`}
                  style={item.danger ? { color: 'var(--amn-red-600)' } : undefined}
                  onClick={() => setOpen(false)}
                >
                  {item.icon && <span style={{ display: 'inline-flex', flexShrink: 0 }}>{item.icon}</span>}
                  <span>{item.label}</span>
                </a>
              ) : (
                <Button
                  bare
                  key={item.key}
                  type="button"
                  role="menuitem"
                  className={`select-option${item.danger ? ' action-menu-danger' : ''}`}
                  disabled={item.disabled}
                  style={item.danger ? { color: 'var(--amn-red-600)' } : undefined}
                  onClick={() => {
                    setOpen(false);
                    item.onClick?.();
                  }}
                >
                  {item.icon && <span style={{ display: 'inline-flex', flexShrink: 0 }}>{item.icon}</span>}
                  <span>{item.label}</span>
                </Button>
              )
            )}
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <Button
        bare
        buttonRef={triggerRef}
        type="button"
        className="action-menu-trigger"
        title={title}
        ariaHasPopup="menu"
        ariaExpanded={open}
        ariaControls={open ? menuId : undefined}
        ariaLabel={title}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if ((e.key === 'ArrowDown' || e.key === 'Enter') && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger ?? <MoreVertical size={18} />}
      </Button>
      {popup}
    </div>
  );
}

/* ═════════ src/design/primitives/overlay/useBodyScrollLock.ts (مدمج) ═════════ */
/**
 * قفل تمرير الصفحة أثناء فتح طبقة منبثقة — المصدر الوحيد لهذا السلوك.
 *
 * يحفظ قيمة `body.style.overflow` السابقة ويرجّعها عند الإغلاق، فلو فُتحت
 * طبقة فوق طبقة (مستند أمر شراء فوق مودال مثلًا) يرجع الوضع لحاله بالترتيب.
 * Escape والتركيز لمكانهم في `useFocusTrap` — الهوك ده مسؤول عن التمرير فقط.
 */
export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [active]);
}

/* ═════════ src/design/primitives/overlay/Modal.tsx (مدمج) ═════════ */
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** سطر وصفي صغير تحت العنوان */
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showClose?: boolean;
  footer?: React.ReactNode;
  danger?: boolean;
  /** نافذة غامقة بنص أبيض — بديل نظيف عن الخلفية الحمراء */
  tone?: 'default' | 'danger' | 'dark';
  /** كلاس إضافي على كارت النافذة (زي form-tinted لهوية الفورم) */
  className?: string;
  /** أيقونة في الهيدر جنب العنوان — بلمعة وقوف */
  icon?: LucideIcon;
  /** لون هوية صريح للنافذة بدل لون القسم الحالي */
  accent?: { main: string; light?: string; soft?: string };
  /** شكل الهيدر: الافتراضي للمودال أو بشكل هيدر كروت/فورم البرنامج */
  headerVariant?: 'default' | 'card';
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-4xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  showClose = true,
  footer,
  danger = false,
  tone,
  className,
  icon: Icon,
  accent,
  headerVariant = 'default',
}: ModalProps) {
  /* التركيز الأول، حصر Tab، Escape والاستعادة — كلها في المصدر المشترك. */
  const srcRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, modalRef, onClose);

  /* طمس خلفية الصفحة من المصدر المشترك (useBodyScrollLock) — نفس السلوك مع إرجاع القيمة السابقة. */
  useBodyScrollLock(isOpen);

  const [rawMaterialsSection, setSectionCtx] = useState<{ name: string; sc: string; light: string; soft: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const src = srcRef.current?.closest('[data-section]');
    if (!src) return;
    const name = src.getAttribute('data-section') || '';
    const cs = getComputedStyle(src);
    const ctx = {
      name,
      sc: cs.getPropertyValue('--sc').trim(),
      light: cs.getPropertyValue('--sc-light').trim(),
      soft: cs.getPropertyValue('--sc-soft').trim(),
    };
    const t = window.setTimeout(() => setSectionCtx(ctx), 0);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  /* الوضع الفعلي: danger قديم · dark الغامق الجديد · default العادي */
  const mode: 'default' | 'danger' | 'dark' = tone ?? (danger ? 'danger' : 'default');
  const isDark = mode === 'dark';
  const isDanger = mode === 'danger';

  const overlay = isOpen ? (
    <div
      ref={overlayRef}
      className="modal-overlay"
      data-section={rawMaterialsSection?.name || undefined}
      data-tone={isDark ? 'dark' : isDanger ? 'danger' : undefined}
      style={
        {
          ...(accent
            ? ({
                '--sc': accent.main,
                '--sc-light': accent.light || accent.main,
                '--sc-soft': accent.soft || P['f5f3ff'],
              } as React.CSSProperties)
            : rawMaterialsSection
              ? ({ '--sc': rawMaterialsSection.sc, '--sc-light': rawMaterialsSection.light, '--sc-soft': rawMaterialsSection.soft } as React.CSSProperties)
              : undefined),
          ...(isDanger
            ? {
                background: 'linear-gradient(180deg, var(--p-rgba-153-27-27-0-93), var(--p-rgba-127-29-29-0-96))',
                backdropFilter: 'blur(var(--p-px-10))',
                WebkitBackdropFilter: 'blur(var(--p-px-10))',
              }
            : undefined),
          /* وضع التنبيه: خلفية غامقة هادية — من غير ضباب أحمر */
          ...(isDark
            ? {
                background: P['rgba-2-6-23-0-68'],
              }
            : undefined),
        }
      }
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${sizeClasses[size]}${className ? ` ${className}` : ''}`}
        onClick={(e) => e.stopPropagation()}
        style={
          isDanger
            ? {
                borderTop: 'none',
                overflow: 'hidden',
                color: P['ffffff'],
                background:
                  'radial-gradient(circle at 50% 0%, var(--p-rgba-255-255-255-0-16), transparent 55%), linear-gradient(165deg, var(--p-ef4444), var(--p-dc2626) 55%, var(--p-b91c1c))',
                boxShadow: '0 var(--p-px-25) var(--p-px-60) -15px var(--p-rgba-153-27-27-0-65)',
              }
            : isDark
              ? {
                  borderTop: 'none',
                  overflow: 'hidden',
                  color: P['ffffff'],
                    background: 'linear-gradient(165deg, var(--p-ef4444) 0%, var(--p-dc2626) 45%, var(--p-991b1b) 100%)',
                  border: 'var(--p-px-1) solid var(--p-rgba-255-255-255-0-2)',
                  boxShadow: '0 var(--p-px-30) var(--p-px-70) -18px var(--p-rgba-153-27-27-0-8)',
                }
              : accent
                ? ({
                    '--sc': accent.main,
                    '--sc-light': accent.light || accent.main,
                    '--sc-soft': accent.soft || P['f5f3ff'],
                    borderTopColor: accent.main,
                  } as React.CSSProperties)
                : undefined
        }
      >
        {isDanger && (
          <div
            style={{
              height: 'var(--px-8)',
              background: 'linear-gradient(90deg, var(--ds-color-red-200), var(--ds-color-white), var(--ds-color-red-200))',
              backgroundSize: '200% 100%',
              animation: 'dangerShift var(--ds-t-2) var(--ds-ease-linear) infinite',
            }}
          />
        )}
        <div
          className={headerVariant === 'card' && !isDanger && !isDark ? 'modal-header form-card-head flex items-center justify-between gap-4' : 'modal-header'}
          style={
            isDanger
              ? { background: 'transparent', borderBottom: 'var(--p-px-2) solid var(--p-rgba-255-255-255-0-3)' }
              : isDark
                ? {
                    background: P['rgba-0-0-0-0-16'],
                    borderBottom: 'var(--p-px-2) solid var(--p-rgba-255-255-255-0-3)',
                  }
                : headerVariant === 'card'
                  ? {
                      margin: 0,
                      width: '100%',
                      borderRadius: 0,
                      borderTopLeftRadius: 'inherit',
                      borderTopRightRadius: 'inherit',
                      borderBottom: 'none',
                    }
                  : undefined
          }
        >
          {headerVariant === 'card' && !isDanger && !isDark ? (
            <>
              <div className="form-card-head-text flex items-center gap-3 min-w-0">
                {Icon && (
                  <div className="form-card-head-icon">
                    <Icon size={20} strokeWidth={2.3} />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="form-card-head-title" style={{ margin: 0 }}>{title}</h2>
                  {subtitle && <p className="form-card-head-sub" style={{ margin: 0 }}>{subtitle}</p>}
                </div>
              </div>
              {showClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="modal-close form-card-head-action"
                  aria-label="إغلاق"
                  style={{ flexShrink: 0 }}
                >
                  <X size={22} strokeWidth={2.6} />
                </button>
              )}
            </>
          ) : (
            <>
              <h2
                className="modal-title"
                style={
                  isDanger || isDark
                    ? {
                        color: P['ffffff'],
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--p-rem-0-55)',
                        fontSize: 'var(--p-rem-1-25)',
                      }
                    : undefined
                }
              >
                {(isDanger || isDark) && (
                  <span className="del-head-icon">
                    <AlertTriangle size={20} strokeWidth={2.6} />
                  </span>
                )}
                {Icon && (
                  <span className="modal-head-icon">
                    <Icon size={22} strokeWidth={2.4} />
                  </span>
                )}
                <span>
                  {title}
                  {subtitle && (
                    <span className="modal-subtitle">{subtitle}</span>
                  )}
                </span>
              </h2>
              {showClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className={`modal-close${isDanger ? ' modal-close-danger' : ''}`}
                  aria-label="إغلاق"
                >
                  <X size={22} strokeWidth={2.6} />
                </button>
              )}
            </>
          )}
        </div>
        <div className="modal-body">{children}</div>
        {footer && (
          <div
            className="modal-footer"
            style={
              isDanger
                ? {
                    background: 'transparent',
                    borderTop: 'var(--p-px-2) solid var(--p-rgba-255-255-255-0-25)',
                    paddingTop: 'var(--p-rem-1-15)',
                  }
                : isDark
                  ? {
                      background: P['rgba-0-0-0-0-16'],
                      borderTop: 'var(--p-px-2) solid var(--p-rgba-255-255-255-0-3)',
                      paddingTop: 'var(--p-rem-1-15)',
                    }
                  : undefined
            }
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  ) : null;

  return (
    <>
      <div ref={srcRef} style={{ display: 'none' }} aria-hidden="true" />
      {isOpen && typeof document !== 'undefined' && createPortal(overlay, document.body)}
    </>
  );
}

/* ═════════ src/design/primitives/overlay/Dialogs.tsx (مدمج) ═════════ */
/** Dialog presets مركزية فوق Modal — كل النوافذ تمرّر من هنا. */
function DialogShell({
  isOpen,
  onClose,
  title,
  tone,
  size,
  footer,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  tone?: 'default' | 'danger' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} tone={tone} size={size} footer={footer}>
      {children}
    </Modal>
  );
}

/** نص الرسالة الموحّد بين Confirm و Result — نفسClassName ونفس الدور. */
function DialogMessage({
  bold,
  role,
  children,
}: {
  bold?: boolean;
  role?: 'alert' | 'status';
  children: React.ReactNode;
}) {
  return <p role={role} className={bold ? 'py-2 font-bold' : 'py-2'}>{children}</p>;
}

export function ConfirmDialog({
  isOpen, onClose, onConfirm, title, headline, confirmLabel = 'تأكيد', cancelLabel = 'إلغاء', tone = 'danger', loading = false,
  variant = 'confirm', effect, warning, children,
}: {
  isOpen: boolean; onClose: () => void; onConfirm: () => void; title: string; headline: React.ReactNode;
  confirmLabel?: string; cancelLabel?: string; tone?: 'default' | 'danger' | 'warning'; loading?: boolean;
  /** `delete` هو شكل تأكيد الحذف الذي كان مكررًا في DeleteConfirm.tsx */
  variant?: 'confirm' | 'delete';
  effect?: React.ReactNode;
  warning?: string;
  children?: React.ReactNode;
}) {
  if (variant === 'delete') {
    return (
      <DialogShell
        isOpen={isOpen}
        onClose={() => !loading && onClose()}
        title={title}
        tone="dark"
        size="md"
        footer={
          <>
            <button type="button" className="btn btn-cancel" disabled={loading} onClick={onConfirm}>
              {loading ? <span className="loading-spinner w-4 h-4" /> : <Trash2 size={18} />}
              {confirmLabel}
            </button>
            <button
              type="button"
              className="btn btn-dark-ghost"
              disabled={loading}
              onClick={onClose}
            >
              <ArrowRight size={18} strokeWidth={2.6} />
              {cancelLabel}
            </button>
          </>
        }
      >
        <div className="del-warn-card">
          <span className="del-warn-icon">
            <Trash2 size={22} strokeWidth={2.4} />
          </span>
          <div className="del-warn-text">
            <p className="del-warn-name">{headline}</p>
            <p className="del-warn-desc">{effect}</p>
          </div>
        </div>

        {children}

        <p className="del-warn-alert">
          <AlertTriangle size={18} strokeWidth={2.4} />
          <span>
            <b>{warning}</b>
          </span>
        </p>
      </DialogShell>
    );
  }

  return (
    <DialogShell isOpen={isOpen} onClose={onClose} title={title} tone={tone === 'danger' ? 'dark' : 'default'} footer={
      <div className="flex gap-2 justify-end">
        <button type="button" className="btn btn-cancel" onClick={onClose} disabled={loading}>{cancelLabel}</button>
        <button type="button" className={tone === 'danger' ? 'btn btn-del-confirm' : 'btn btn-primary'} onClick={onConfirm} disabled={loading}>{loading ? 'جاري...' : confirmLabel}</button>
      </div>
    }>
      <DialogMessage bold>{headline}</DialogMessage>
    </DialogShell>
  );
}

export function ResultDialog({ isOpen, onClose, variant, title, message }: { isOpen: boolean; onClose: () => void; variant: 'success' | 'error' | 'info'; title: string; message: string }) {
  return (
    <DialogShell isOpen={isOpen} onClose={onClose} title={title} footer={<button type="button" className="btn btn-primary" onClick={onClose}>حسنًا</button>}>
      <DialogMessage role={variant === 'error' ? 'alert' : 'status'}>{message}</DialogMessage>
    </DialogShell>
  );
}

/** Drawer مركزي: يمين/يسار عبر usePortalPopup-like portal. */
export function Drawer({ isOpen, onClose, title, children, side = 'end' }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode; side?: 'start' | 'end' }) {
  const titleId = React.useId();
  /* Escape/التركيز موحّدون في useFocusTrap — لا نحتاج مستمع Escape ثانٍ هنا. */
  const { open, setOpen, coords, wrapRef, triggerRef, popupRef } = usePortalPopup({ estimatedHeight: 400, margin: 6, align: side === 'start' ? 'left' : 'right', edgePadding: 4, inset: 24, hasMaxWidth: true, maxWidthSource: 'width', expandToContent: false, globalEscape: false, getMinWidth: (r) => Math.max(340, r.width) });
  useFocusTrap(open, popupRef, () => { setOpen(false); onClose(); });
  React.useEffect(() => { setOpen(isOpen); }, [isOpen, setOpen]);
  React.useEffect(() => { if (open && !isOpen) onClose(); }, [open, isOpen, onClose]);
  if (!open) return null;
  return (
    <div ref={wrapRef}>
      <span ref={triggerRef} />
      {createPortal(
        <div ref={popupRef} className="select-popup tinted-popup" role="dialog" aria-modal="true" aria-labelledby={titleId} style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width, maxWidth: coords.maxW || coords.width, padding: 16 }}>
          <div className="flex items-center justify-between mb-3">
            <strong id={titleId}>{title}</strong>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setOpen(false); onClose(); }} aria-label="إغلاق">×</button>
          </div>
          {children}
        </div>,
        document.body,
      )}
    </div>
  );
}

/* ═════════ src/design/primitives/overlay/DeleteConfirm.tsx (مدمج) ═════════ */
interface DeleteConfirmProps {
  isOpen: boolean;
  /** عنوان النافذة */
  title: string;
  /** السطر الرئيسي — اسم العنصر بين «» أو عدد العناصر */
  headline: string;
  /** وصف الأثر: هيختفي منين وإيه هيحصل */
  effect: React.ReactNode;
  /** سطر التحذير الأحمر */
  warning?: string;
  /** نص زر التأكيد */
  confirmLabel?: string;
  cancelLabel?: string;
  deleting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** محتوى إضافي جوّه النافذة — عادةً قائمة العناصر اللي هتتحذف */
  children?: React.ReactNode;
}

/**
 * فورم تأكيد الحذف — الشكل نفسه في كل البرنامج: كارت أحمر، نصوص بيضاء،
 *  زر إغلاق أحمر، وزرار تأكيد ورجوع بتأثير وقوف واحد.
 *
 *  التنفيذ نفسه يعيش الآن داخل ConfirmDialog (الفرع `delete`)؛ هذه مجرد
 *  غلاف رفيع يحافظ على الاسم والواجهة الافتراضية لكل المستهلكين القدامى.
 */
export function DeleteConfirm({
  isOpen,
  title,
  headline,
  effect,
  warning = 'الإجراء ده ما بيتترجعش — العنصر هيختفي خلاص.',
  confirmLabel = 'تأكيد الحذف نهائيًا',
  cancelLabel = 'الرجوع',
  deleting = false,
  onConfirm,
  onCancel,
  children,
}: DeleteConfirmProps) {
  return (
    <ConfirmDialog
      variant="delete"
      isOpen={isOpen}
      onClose={onCancel}
      onConfirm={onConfirm}
      title={title}
      headline={headline}
      effect={effect}
      warning={warning}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      loading={deleting}
    >
      {children}
    </ConfirmDialog>
  );
}

/* ═════════ src/design/primitives/overlay/EntityDetailsModal.tsx (مدمج) ═════════ */
/**
 * نافذة تفاصيل موحّدة لكل الكيانات (مادة خام / منتج / مورد).
 *
 * الشكل هو نفسه نافذة تفاصيل العبوات حرفياً: pkg-detail + pkg-detail-media +
 * pkg-detail-info + pkg-detail-price + pkg-detail-stats + pkg-detail-list.
 * التخطيط من src/app/packaging.css، والألوان/الظلال/الانحناءات من design tokens،
 * والشارات من badge-unified.css — لا توجد هنا نسخة محلية لأي تأثير.
 *
 * تُعرض بيانات القائمة فوراً (initialData) ثم تُحدَّث من API التفاصيل.
 * كل الحقول غير المعروضة في الرأس تظهر في قائمة التفاصيل حتى لا يُفقد أي بيانات.
 */

















export type EntityKind = 'raw-material' | 'product' | 'supplier' | 'packaging';

/** يمرّر بيانات القائمة للمودال دون الاعتماد على توقيع واجهة الكيان. */
export function toDetailsData(value: object | null | undefined): Record<string, unknown> | undefined {
  return value ? { ...value } : undefined;
}

const META: Record<EntityKind, {
  title: string;
  short: string;
  route: string;
  module: string;
  icon: LucideIcon;
  emoji: string;
}> = {
  'raw-material': {
    title: 'تفاصيل المادة الخام', short: 'مادة خام', route: 'raw-materials', module: 'raw-materials', icon: FlaskConical, emoji: '🧪',
  },
  product: {
    title: 'تفاصيل المنتج', short: 'منتج', route: 'products', module: 'products', icon: Package, emoji: '📦',
  },
  supplier: {
    title: 'تفاصيل المورد', short: 'مورد', route: 'suppliers', module: 'suppliers', icon: Truck, emoji: '🏭',
  },
  packaging: {
    title: 'تفاصيل العبوة', short: 'عبوة', route: 'packaging', module: 'packaging', icon: Package, emoji: '📦',
  },
};

const LABELS: Record<string, string> = {
  id: 'الكود', code: 'الكود', sku: 'SKU', barcode: 'الباركود', name: 'الاسم',
  nameAr: 'الاسم (عربي)', nameEn: 'الاسم (إنجليزي)', scientificName: 'الاسم العلمي',
  inciName: 'اسم INCI', categoryName: 'التصنيف', category: 'التصنيف', categoryColor: 'لون التصنيف',
  productType: 'نوع المنتج', supplierType: 'نوع المورد', unitSymbol: 'الوحدة',
  unitName: 'اسم الوحدة', unitType: 'نوع الوحدة', function: 'الوظيفة', functionText: 'الوظيفة',
  contactPerson: 'جهة الاتصال', phone: 'الهاتف', email: 'البريد الإلكتروني', address: 'العنوان',
  currentPrice: 'السعر الحالي', purchasePrice: 'سعر الشراء', productionCost: 'تكلفة الإنتاج',
  wholesalePrice: 'سعر الجملة', retailPrice: 'سعر التجزئة', price: 'السعر',
  balance: 'المستحقات', totalMaterialsValue: 'قيمة المواد', materialsCount: 'عدد الأصناف',
  currentQuantity: 'الكمية الحالية', reservedQuantity: 'الكمية المحجوزة',
  minStock: 'الحد الأدنى', maxStock: 'الحد الأقصى', packageSize: 'حجم العبوة',
  packageUnit: 'وحدة العبوة', formulaName: 'التركيبة', formulaCode: 'كود التركيبة',
  section: 'القسم', isActive: 'الحالة', createdAt: 'تاريخ الإضافة', updatedAt: 'آخر تعديل',
  storageConditions: 'ظروف التخزين', safetyInstructions: 'تعليمات السلامة',
  warnings: 'تحذيرات', description: 'الوصف', usages: 'الاستخدامات', notes: 'ملاحظات',
  supplierName: 'المورد', emoji: 'الرمز', formula: 'التركيبة',
  type: 'النوع', capacity: 'السعة', capacityUnitSymbol: 'وحدة السعة', capacityUnitId: 'معرّف وحدة السعة', material: 'المادة',
  dimensions: 'الأبعاد', isPrintable: 'قابل للطباعة', printStatus: 'حالة الطباعة',
  isSterile: 'معقّم', artworkFile: 'ملف الفن',
  organizationId: 'معرّف المؤسسة',
  categoryId: 'معرّف التصنيف', supplierId: 'معرّف المورد', unitId: 'معرّف الوحدة',
  unitPackageId: 'معرّف وحدة العبوة', packageUnitId: 'معرّف وحدة العبوة',
  packagingId: 'معرّف العبوة', formulaId: 'معرّف التركيبة', value: 'القيمة',
  effectiveDate: 'التاريخ', quantity: 'الكمية', percentage: 'النسبة',
};

type Tone__EntityDetailsModal = 'ok' | 'low' | 'out';
type DetailRow = { key: string; label: string; value: React.ReactNode; raw: unknown };
type DetailStat = { key: string; label: string; value: React.ReactNode; tone?: Tone__EntityDetailsModal; feature?: boolean };

/** أيقونة ثابتة لكل حقل — الشكل لغة بصرية واحدة في كل النوافذ. */
const STAT_ICONS: Record<string, LucideIcon> = {
  balance: Wallet, materialsCount: Boxes, totalMaterialsValue: Wallet,
  currentQuantity: Package, reservedQuantity: Package, minStock: CircleAlert, maxStock: Package,
};
/** لما أكتر من حقل يتشاركوا نفس التسمية، نفضّل الحقل المقروء على الحقل التقني. */
const CANONICAL_KEYS = new Set(['categoryName', 'formulaName', 'supplierName', 'unitName']);

/** منع التكرار: مفتاح واحد لكل تسمية عربية في كل النوافذ. */
function dedupeByLabel(rows: DetailRow[]): DetailRow[] {
  const byLabel = new Map<string, DetailRow>();
  for (const row of rows) {
    const prev = byLabel.get(row.label);
    if (!prev || (CANONICAL_KEYS.has(row.key) && !CANONICAL_KEYS.has(prev.key))) byLabel.set(row.label, row);
  }
  return [...byLabel.values()];
}

const FIELD_ICONS: Record<string, LucideIcon> = {
  /* الهوية والرموز */
  id: Barcode, code: Barcode, sku: Barcode, barcode: Barcode, name: Tag, emoji: Smile,
  /* الحالة والنوع */
  isActive: CircleCheck, productType: Boxes, supplierType: Truck,
  /* التواصل */
  phone: Phone, mobile: Phone, contactPerson: UserRound, email: Mail, address: MapPin,
  notes: StickyNote, description: StickyNote, organizationId: Building2,
  /* التصنيف والتواريخ */
  section: Layers, category: Layers, categoryName: Layers, createdAt: CalendarDays, updatedAt: CalendarDays,
  /* المواصفات */
  packageSize: Ruler, packageUnitId: Scale, packageUnit: Scale, unitId: Scale, unitSymbol: Scale,
  formula: FlaskConical, formulaName: FlaskConical, formulaId: FlaskConical,
  supplierName: Building2, supplierId: Building2, packagingId: Package, categoryId: Layers,
  /* مواصفات العبوة */
  type: Tag, capacity: Scale, capacityUnitSymbol: Scale, material: Layers,
  dimensions: Ruler, isPrintable: Printer, printStatus: Printer,
  /* القيم والمؤشرات */
  balance: Wallet, totalMaterialsValue: Coins, materialsCount: Boxes,
};

function iconFor(key: string): LucideIcon {
  return FIELD_ICONS[key] || STAT_ICONS[key] || Info;
}

const MONEY = /price|cost|balance|value|amount/i;
const IMAGE_KEYS = /^(image|images)$/i;
/** ما يظهر في الرأس أو البطاقات لا يُكرَّر في قائمة التفاصيل. */
const HEADER_FIELDS = new Set(['name', 'nameAr', 'nameEn', 'code', 'sku', 'emoji', 'categoryName', 'category', 'productType', 'supplierType', 'unitType', 'function', 'functionText', 'isActive']);
const STAT_FIELDS = new Set(['currentQuantity', 'reservedQuantity', 'minStock', 'maxStock', 'materialsCount', 'totalMaterialsValue']);
const PRICE_FIELDS = ['purchasePrice', 'productionCost', 'wholesalePrice', 'retailPrice'] as const;
const NOTE_FIELDS = new Set(['description', 'notes']);
const ID_FIELDS = /^(id|[a-z]+Id)$/i;
/** نصوص رقمية يجب ألا تُعامل كأرقام (تحافظ على الأصفار البادئة والفواصل). */
const TEXT_ID_FIELDS = /^(phone|mobile|code|sku|barcode|accountNumber|taxNumber|nationalId)$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T|$)/;
const ENUM_LABELS: Record<string, string> = {
  manufactured: 'مصنّع', purchased: 'مشتري', raw_materials: 'مواد خام', products: 'منتجات',
  detergents: 'منظفات', active: 'نشط', inactive: 'غير نشط',
  weight: 'وزن', volume: 'حجم', unit: 'وحدة',
  bag: 'كيس (bag)', pouch: 'كيس (pouch)', bottle: 'زجاجة (bottle)', box: 'علبة (box)',
  pending: 'قيد الانتظار', printed: 'مطبوع',
};
const LIST_SECTIONS: { key: string; title: string }[] = [
  { key: 'priceHistory', title: 'سجل الأسعار' },
  { key: 'relatedFormulas', title: 'التركيبات المرتبطة' },
  { key: 'documents', title: 'المستندات' },
  { key: 'substitutes', title: 'البدائل' },
];

/** تقسيم البيانات إلى مجموعات — كل مجموعة بعنوانها وشكلها داخل «السجل». */
const DETAIL_GROUPS: { title: string; keys: string[] }[] = [
  { title: 'البيانات الأساسية', keys: ['id', 'code', 'name', 'emoji', 'type', 'supplierType', 'productType', 'organizationId', 'isActive'] },
  { title: 'البيانات المالية', keys: [...PRICE_FIELDS, 'price', 'currentPrice', 'purchasePrice'] },
  {
    title: 'مواصفات العبوة',
    keys: ['capacity', 'capacityUnitSymbol', 'material', 'dimensions', 'barcode', 'isPrintable', 'printStatus'],
  },
  { title: 'بيانات التواصل', keys: ['contactPerson', 'phone', 'mobile', 'email', 'address', 'notes', 'description'] },
  { title: 'التصنيف والتواريخ', keys: ['section', 'categoryName', 'category', 'createdAt', 'updatedAt'] },
  {
    title: 'القيم والمؤشرات',
    keys: ['balance', 'materialsCount', 'totalMaterialsValue', 'currentQuantity', 'reservedQuantity', 'minStock', 'maxStock'],
  },
];

/** نفس تقسيم المجموعات جوّه «عرض كل البيانات» بدل قائمة مسطّحة طويلة. */
const EXTRA_GROUPS: { title: string; keys: string[] }[] = DETAIL_GROUPS;

/** حقول كانت تُعرض في القائمة المخفية فقط — بقت ظاهرة داخل مجموعة مرتّبة زي باقي البيانات. */
const VISIBLE_EXTRA_KEYS = new Set([
  'id', 'code', 'name', 'emoji', 'supplierType', 'productType', 'organizationId', 'isActive',
  'contactPerson', 'phone', 'mobile', 'email', 'address', 'notes', 'description',
  'section', 'categoryName', 'category', 'createdAt', 'updatedAt',
  'type', 'capacity', 'material', 'dimensions', 'barcode', 'isPrintable', 'printStatus',
  'balance', 'materialsCount', 'totalMaterialsValue', 'currentQuantity', 'reservedQuantity', 'minStock', 'maxStock',
]);

function labelOf(key: string) {
  const normalized = key.replace(/\s+/g, '');
  return LABELS[key] || LABELS[normalized] || normalized.replace(/([a-z])([A-Z])/g, '$1 $2');
}

function textOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object' && !Array.isArray(value)) {
    const o = value as Record<string, unknown>;
    if ('ar' in o || 'en' in o) return String(o.ar ?? o.en ?? '');
    /* الأبعاد بتردّ من الـ API ككائن { text } — نعرض النص نفسه من غير بادئة المفتاح. */
    if ('text' in o) return String(o.text ?? '');
    return Object.entries(o).map(([k, v]) => `${labelOf(k)}: ${String(v ?? '')}`).join(' · ');
  }
  return String(value);
}

function pick(data: Record<string, unknown> | null, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = data?.[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
}

function asNumber(value: unknown): number {
  const n = parseLocalizedNumber(textOf(value) || 0);
  return Number.isFinite(n) ? n : 0;
}

function stockTone(qty: number, min: number): Tone__EntityDetailsModal {
  if (qty <= 0) return 'out';
  return min > 0 && qty < min ? 'low' : 'ok';
}

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'object') return Object.keys(value as object).length > 0;
  return true;
}

function formatEnum(text: string): string {
  return ENUM_LABELS[text.toLowerCase()] || text.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
}

function displayValue(key: string, value: unknown): React.ReactNode {
  const text = textOf(value);
  if (!text) return '—';
  if (typeof value === 'boolean') return key === 'isActive' ? (value ? 'نشط' : 'غير نشط') : (value ? 'نعم' : 'لا');
  if (ISO_DATE.test(text)) {
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? text : formatDate(parsed);
  }
  if (MONEY.test(key)) return <MoneyAmount value={asNumber(value)} />;
  if (/^-?\d+(?:[.,]\d+)?$/.test(text) && !ID_FIELDS.test(key) && !TEXT_ID_FIELDS.test(key)) {
    return formatNumber(asNumber(value), /Count|Quantity|Stock|Size|Capacity/i.test(key) ? 0 : 2);
  }
  return formatEnum(text);
}

function rowValue(row: Record<string, unknown>): string {
  return Object.entries(row)
    .slice(0, 4)
    .map(([key, value]) => `${labelOf(key)}: ${textOf(value)}`)
    .join(' · ');
}

/** يقرأ الصور من مصفوفة أو من نص JSON (شكل القائمة) أو من كائن URL. */
function imageSources(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(imageSources);
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    return imageSources(o.url ?? o.src ?? o.path ?? o.image ?? '');
  }
  if (typeof value !== 'string') return [];
  const src = value.trim();
  if (!src) return [];
  if ((src.startsWith('[') && src.endsWith(']')) || (src.startsWith('{') && src.endsWith('}'))) {
    try {
      return imageSources(JSON.parse(src));
    } catch {
      return [src];
    }
  }
  return [src];
}

export function EntityDetailsModal({
  open,
  onClose,
  kind,
  id,
  sectionId,
  initialData,
  editLabel,
  onEdit,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  kind: EntityKind;
  id: string | null;
  sectionId?: SectionId;
  /** بيانات العنصر من القائمة — تظهر فوراً وتُحدَّث من API عند توفره */
  initialData?: Record<string, unknown>;
  /** أقسام ما عندها صفحة تعديل مستقلة (زي العبوات) تمرّر دالة التعديل مكانها. */
  editLabel?: string;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const meta = META[kind];
  const color = MODULE_COLORS[meta.module];
  const router = useRouter();
  const [loaded, setLoaded] = useState<{ id: string; data: Record<string, unknown> } | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [imgIndex, setImgIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<string[]>([]);

  useEffect(() => {
    if (!open || !id) return;
    /* الأصناف المشتقة من التركيبات معرّفاتها زي `frm-003:0` (مش UUID) — بيانات القائمة تكفي،
       والطلب كان بيخلّي الـ API يرمي خطأ ويوقف السيرفر. */
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return;
    let cancelled = false;
    fetch(`/api/${meta.route}/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        const payload = json?.success && json?.data ? json.data : json?.data ?? json;
        if (payload && typeof payload === 'object') setLoaded({ id, data: payload as Record<string, unknown> });
        else setFailedId(id);
      })
      .catch(() => { if (!cancelled) setFailedId(id); });
    return () => { cancelled = true; };
  }, [open, id, meta.route]);

  const data = useMemo(() => {
    if (!open) return null;
    /* API التفاصيل يقدّم القيم المحدّثة، وبيانات القائمة تكمل الحقول اللي لا يُرجعها
       (مثل القسم وتاريخ الإضافة) بدل ما تضيع بعد التحميل. */
    const base = initialData ?? {};
    const apiData: Record<string, unknown> | null = loaded?.id === id ? loaded.data : null;
    /* الـ API بيرجع emoji: null للغالبية — ما يلغيش رمز الكارت اللي اتبعت في initialData. */
    const emoji = textOf(pick(apiData, 'emoji')) || textOf(pick(base, 'emoji'));
    const merged: Record<string, unknown> = { ...base, ...(apiData ?? {}), ...(emoji ? { emoji } : {}) };
    return Object.keys(merged).length ? merged : null;
  }, [open, id, loaded, initialData]);

  const loading = open && !!id && !data && failedId !== id;

  const images = useMemo(() => {
    const sources = [...imageSources(data?.images), ...imageSources(data?.image)];
    return sources.filter((src, i) => !!src && sources.indexOf(src) === i);
  }, [data]);

  /* أي صورة مكسورة تُستبعد عشان يظهر الرمز البديل بدل مكان فاضي أو أيقونة متكسّرة. */
  const visibleImages = images.filter((src) => !brokenImages.includes(src));
  const markBroken = (src: string) => setBrokenImages((prev) => prev.includes(src) ? prev : [...prev, src]);

  const heading = textOf(pick(data, 'name', 'nameAr', 'nameEn')) || meta.title;
  /* نفس رمز الكارت اللي برة: الإيموجي المحفوظ، ولو مش موجود رمز حقل مُخصّص لكل نوع. */
  const fallbackEmoji = textOf(pick(data, 'emoji')) || meta.emoji;
  const code = textOf(pick(data, 'code', 'sku'));
  const category = textOf(pick(data, 'categoryName', 'category'));
  const typeText = textOf(pick(data, 'productType', 'supplierType', 'unitType', 'functionText', 'function', 'type'));
  const isSupplier = kind === 'supplier';
  const qty = asNumber(pick(data, 'currentQuantity', 'quantity'));
  const min = asNumber(pick(data, 'minStock'));
  const reserved = asNumber(pick(data, 'reservedQuantity'));
  const max = asNumber(pick(data, 'maxStock'));
  const tone: Tone__EntityDetailsModal = isSupplier
    ? (pick(data, 'isActive') === false ? 'out' : 'ok')
    : stockTone(qty, min);
  const statusLabel = isSupplier
    ? (pick(data, 'isActive') === false ? 'غير نشط' : 'نشط')
    : tone === 'out' ? 'نفد' : tone === 'low' ? 'منخفض' : 'متوفر';
  const shortage = !isSupplier && min > qty ? min - qty : 0;

  const priceKey = isSupplier ? 'balance' : (pick(data, 'currentPrice') !== undefined
    ? 'currentPrice'
    : (pick(data, 'retailPrice') !== undefined ? 'retailPrice' : 'price'));
  const priceRaw = pick(data, priceKey);
  const price = asNumber(priceRaw);
  const hasPrice = priceRaw !== undefined && priceRaw !== null && priceRaw !== '';

  const stats: DetailStat[] = isSupplier
    ? [
        { key: 'materialsCount', label: 'الأصناف', value: formatNumber(asNumber(pick(data, 'materialsCount')), 0) },
        { key: 'isActive', label: 'الحالة', value: statusLabel, tone },
        { key: 'totalMaterialsValue', label: 'قيمة المواد', value: <MoneyAmount value={asNumber(pick(data, 'totalMaterialsValue'))} /> },
      ]
    : [
        { key: 'currentQuantity', label: 'المتوفر', value: formatNumber(qty, 0), tone },
        { key: 'reservedQuantity', label: 'المحجوز', value: formatNumber(reserved, 0) },
        { key: 'minStock', label: 'الحد الأدنى', value: min > 0 ? formatNumber(min, 0) : '—' },
        { key: 'maxStock', label: 'الحد الأقصى', value: max > 0 ? formatNumber(max, 0) : '—' },
      ];

  const allRows: DetailRow[] = useMemo(() => {
    if (!data) return [];
    /* المعرّف الداخلي (UUID أو `frm-003:0`) ما ينعرضش — بديله الكود/SKU مرة واحدة فقط. */
    const identity = textOf(pick(data, 'code', 'sku')) || textOf(pick(data, 'id'));
    /* وحدة السعة بتت concatenat مع السعة في صف واحد — ما تتكررش كصف مستقل. */
    const capacityUnit = textOf(pick(data, 'capacityUnitSymbol'));
    const base = Object.entries(data)
      .filter(([key]) => !IMAGE_KEYS.test(key) && !/^(id|code|sku)$/i.test(key.replace(/\s+/g, ''))
        && !(key === 'capacityUnitSymbol' && capacityUnit))
      .map(([rawKey, value]) => {
        /* بعض الـ API بيرجع مفاتيح فيها مسافات (مثل «organization Id») — نوحدها
           عشان التسمية والأيقونة والفلترة تشتغل زي باقي الحقول. */
        const key = rawKey.replace(/\s+/g, '');
        const shown = displayValue(key, value);
        const valueText = key === 'capacity' && capacityUnit && shown !== '—' ? `${shown} ${capacityUnit}` : shown;
        return { key, label: labelOf(key), value: valueText, raw: value };
      });
    if (identity) base.unshift({ key: 'id', label: 'الكود', value: identity, raw: identity });
    const nested = LIST_SECTIONS.flatMap((section) => {
      const list = data[section.key];
      if (!Array.isArray(list)) return [];
      return list.map((item, i) => ({
        key: `${section.key}-${i}`,
        label: `${section.title} ${i + 1}`,
        value: item && typeof item === 'object' ? rowValue(item as Record<string, unknown>) : textOf(item),
        raw: item,
      }));
    });
    return dedupeByLabel([...base, ...nested]);
  }, [data]);

  /* القائمة الرئيسية: حقائق فقط، بدون معرّفات فنية أو حقول فارغة أو مكرّرة. */
  const rows = useMemo(
    () => allRows.filter((row) =>
      !HEADER_FIELDS.has(row.key) &&
      !STAT_FIELDS.has(row.key) &&
      row.key !== priceKey &&
      !PRICE_FIELDS.includes(row.key as typeof PRICE_FIELDS[number]) &&
      !NOTE_FIELDS.has(row.key) &&
      !ID_FIELDS.test(row.key) &&
      hasValue(row.raw)),
    [allRows, priceKey],
  );
  /* تفصيل الأسعار في مربعات منفصلة بدل سطور نصية طويلة. */
  const priceStats = useMemo(
    () => PRICE_FIELDS
      .filter((key) => key !== priceKey && hasValue(data?.[key]))
      .map((key) => ({ key, label: labelOf(key), value: <MoneyAmount value={asNumber(data?.[key])} /> })),
    [data, priceKey],
  );

  const notes = textOf(pick(data, 'notes', 'description'));
  const activeImage = visibleImages[imgIndex] || visibleImages[0];
  const activeImgIndex = visibleImages[imgIndex] ? imgIndex : 0;

  const base = sectionId ? sectionHref(sectionId, '') : '';
  const editHref = id ? `${base}/${meta.route}/${encodeURIComponent(id)}/edit` : '#';
  const Icon = meta.icon;

  /* التصميم الجديد: مؤشرات كبيرة متساوية في الأعلى، ثم «سجل» مقسّم لأقسام. */
  const metrics: DetailStat[] = [
    ...(hasPrice ? [{
      key: priceKey,
      label: isSupplier ? 'المستحقات' : 'سعر الوحدة',
      value: <MoneyAmount value={price} />,
      tone,
      feature: true,
    }] : []),
    ...stats,
  ];

  const detailTiles: DetailStat[] = [
    ...priceStats,
    ...allRows
      /* مؤشرات الكمية والسعر الرئيسي ظاهرة في البطاقات فوق — ما تتكررش كصفوف. */
      .filter((row) => (rows.includes(row) || VISIBLE_EXTRA_KEYS.has(row.key))
        && !STAT_FIELDS.has(row.key) && row.key !== priceKey)
      .map((row) => ({ key: row.key, label: row.label, value: row.value })),
  ];
  /* «عرض كل البيانات» يعرض بس اللي ما اتعرضش فوق — من غير أي تكرار. */
  const visibleKeys = new Set(detailTiles.map((tile) => tile.key));
  const visibleLabels = new Set(detailTiles.map((tile) => tile.label));
  const extraRows = allRows.filter((row) =>
    !visibleKeys.has(row.key) && !visibleLabels.has(row.label)
    && row.key !== priceKey && !STAT_FIELDS.has(row.key));

  const groups = DETAIL_GROUPS
    .map((group) => ({
      title: group.title,
      tiles: detailTiles.filter((tile) => group.keys.includes(tile.key)),
    }))
    .concat([{
      title: 'بيانات أخرى',
      tiles: detailTiles.filter((tile) => !DETAIL_GROUPS.some((g) => g.keys.includes(tile.key))),
    }])
    .filter((group) => group.tiles.length > 0);

  const extraGroups = EXTRA_GROUPS
    .map((group) => ({ title: group.title, rows: extraRows.filter((row) => group.keys.includes(row.key)) }))
    .filter((group) => group.rows.length > 0);
  const leftoverExtra = extraRows.filter((row) => !EXTRA_GROUPS.some((group) => group.keys.includes(row.key)));
  if (leftoverExtra.length) extraGroups.push({ title: 'بيانات أخرى', rows: leftoverExtra });

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={meta.title}
      subtitle={code ? `${heading} · ${code}` : heading}
      icon={meta.icon}
      size="full"
      headerVariant="card"
      className="form-tinted"
      accent={{ main: color.main, light: color.light, soft: color.soft }}
      footer={
        <>
          {id && (
            <HeaderActionButton
              label={editLabel ?? 'تعديل'}
              icon={<Pencil size={20} />}
              color={color.main}
              colorLight={color.light}
              index={0}
              onClick={() => { onClose(); if (onEdit) onEdit(); else router.push(editHref); }}
            />
          )}
          {onDelete && (
            <HeaderActionButton
              label="حذف"
              icon={<Trash2 size={20} />}
              color="var(--ds-tone-out)"
              colorLight="var(--ds-surface-soft)"
              index={1}
              onClick={onDelete}
            />
          )}
          <HeaderActionButton
            label="إغلاق"
            icon={<X size={20} />}
            color="var(--ds-ink-muted)"
            colorLight="var(--ds-surface-soft)"
            index={onDelete ? 2 : 1}
            onClick={onClose}
          />
        </>
      }
    >
      <div data-section={meta.module} style={moduleCssVars(meta.module)}>
        {loading ? (
          <CardShell><div className="card-body">جاري تحميل البيانات...</div></CardShell>
        ) : !data ? (
          <CardShell><div className="card-body">تعذّر تحميل البيانات.</div></CardShell>
        ) : (
          <div className="pkg-detail pkg-detail--entity" data-kind={kind}>
            <div>
              <div className="pkg-detail-media">
                {activeImage ? (
                  <Img src={activeImage} alt={heading} onError={() => markBroken(activeImage)} />
                ) : (
                  <span className="pkg-media-ph" aria-hidden="true">
                    <span className="pkg-media-ph-emoji">{fallbackEmoji}</span>
                  </span>
                )}
              </div>
              {visibleImages.length > 1 && (
                <div className="flex gap-2 mt-2 justify-center flex-wrap">
                  {visibleImages.map((src, i) => (
                    <Button
                      bare
                      key={`${src}-${i}`}
                      type="button"
                      onClick={() => setImgIndex(i)}
                      className={`pkg-detail-thumb${i === activeImgIndex ? ' is-active' : ''}`}
                      ariaLabel={`صورة ${i + 1}`}
                    >
                      <Img src={src} alt="" className="si-pkgv-14" onError={() => markBroken(src)} />
                    </Button>
                  ))}
                </div>
              )}
            </div>

            <div className="pkg-detail-info">
              <div>
                <h3 className="pkg-detail-name">{heading}</h3>
                <div className="pkg-detail-chips mt-2">
                  <span className="pkg-status" data-tone={tone}>{statusLabel}</span>
                  <span className="pkg-type"><Icon size={12} />{typeText ? formatEnum(typeText) : meta.short}</span>
                  {code ? <span className="pkg-code">{code}</span> : null}
                  {category ? <span className="pkg-cat">{category}</span> : null}
                </div>
              </div>

              <div className="pkg-detail-kpis" aria-label="مؤشرات العنصر">
                {metrics.map((tile) => {
                  const MetricIcon = iconFor(tile.key);
                  return (
                    <div className={`pkg-detail-kpi${tile.feature ? ' is-featured' : ''}`} key={tile.key} data-tone={tile.tone}>
                      <span className="pkg-detail-kpi-icon" aria-hidden="true"><MetricIcon size={18} strokeWidth={2.2} /></span>
                      <span className="pkg-detail-kpi-text">
                        <span className="pkg-detail-kpi-label">{tile.label}</span>
                        <b className="pkg-detail-kpi-value">{tile.value || '—'}</b>
                      </span>
                      <span className="pkg-detail-kpi-edge" aria-hidden="true" />
                    </div>
                  );
                })}
              </div>

              {groups.map((group) => (
                <section className="pkg-detail-sheet" key={group.title}>
                  <h4 className="pkg-detail-sheet-title"><span>{group.title}</span><i aria-hidden="true" /></h4>
                  <div className="pkg-detail-sheet-body">
                    {group.tiles.map((tile) => {
                      const RowIcon = iconFor(tile.key);
                      return (
                        <div className="pkg-detail-sheet-row" key={tile.key}>
                          <span className="pkg-detail-sheet-icon"><RowIcon size={15} /></span>
                          <span className="pkg-detail-sheet-label">{tile.label}</span>
                          <b className="pkg-detail-sheet-value">
                            {tile.value}
                          </b>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}

              {shortage > 0 && (
                <div className="pkg-detail-shortage">
                  <AlertTriangle size={16} />
                  ينقص {formatNumber(shortage, 2)} وحدة للوصول للحد الأدنى
                </div>
              )}

              {extraRows.length > 0 && (
                <details className="pkg-detail-extra">
                  <summary>
                    <span className="pkg-type">
                      <ChevronDown size={14} className="pkg-detail-extra-arrow" />
                      عرض كل البيانات
                    </span>
                  </summary>
                  <div className="pkg-detail-list">
                    {extraGroups.map((group) => (
                      <div className="pkg-detail-extra-group" key={group.title}>
                        <h5 className="pkg-detail-sheet-title"><span>{group.title}</span><i aria-hidden="true" /></h5>
                        {group.rows.map((row) => {
                          const ExtraIcon = iconFor(row.key);
                          return (
                            <div className="pkg-detail-sheet-row" key={row.key}>
                              <span className="pkg-detail-sheet-icon"><ExtraIcon size={15} /></span>
                              <span className="pkg-detail-sheet-label">{row.label}</span>
                              <b className="pkg-detail-sheet-value">
                                {row.value}
                              </b>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {/* الملاحظات ليها صف في «بيانات التواصل» — ما تتكررش هنا كمان. */}
              {notes && !visibleKeys.has('notes') && !visibleKeys.has('description') && (
                <div className="pkg-detail-notes">{notes}</div>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ═════════ src/design/primitives/overlay/useConfirm.tsx (مدمج) ═════════ */
export interface ConfirmOptions {
  title: string;
  /** السطر الرئيسي داخل النافذة — الافتراضي: نفس العنوان */
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger' | 'warning';
}

interface ConfirmState {
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
}

/**
 * useConfirm — بديل window.confirm المركزي.
 *
 *   const { confirm, confirmDialog } = useConfirm();
 *   ...
 *   if (await confirm({ title: 'حذف الصنف', message: 'هيختفي خلاص', tone: 'danger' })) { ... }
 *   ...
 *   {confirmDialog}
 */
export function useConfirm() {
  const [state, setState] = React.useState<ConfirmState | null>(null);

  const confirm = React.useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setState({ options, resolve });
      }),
    [],
  );

  const close = React.useCallback((accepted: boolean) => {
    setState((current) => {
      current?.resolve(accepted);
      return null;
    });
  }, []);

  const confirmDialog = state ? (
    <ConfirmDialog
      isOpen
      onClose={() => close(false)}
      onConfirm={() => close(true)}
      title={state.options.title}
      headline={state.options.message ?? state.options.title}
      confirmLabel={state.options.confirmLabel}
      cancelLabel={state.options.cancelLabel}
      tone={state.options.tone}
    />
  ) : null;

  return { confirm, confirmDialog };
}

/* ═════════ src/design/primitives/table/DataTable.tsx (مدمج) ═════════ */
/* حجم الصفحة من التحكم المركزي بلا وميض ولا اختلاف بين السيرفر والمتصفح:
   getServerSnapshot = الثابت (25)، وبعد الترطيب نقرأ السياسة الفعلية.
   أي تغيير في المحرك ينشر CONTROL_EVENT فيُعاد الحساب فورًا. */
function subscribePageSize(onChange: () => void): () => void {
  window.addEventListener(CONTROL_EVENT, onChange);
  return () => window.removeEventListener(CONTROL_EVENT, onChange);
}

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  /** عنوان البطاقة على الهاتف عندما يكون رأس العمود عنصرًا وليس نصًا. */
  mobileLabel?: string;
  render?: (item: T, index: number) => React.ReactNode;
  className?: string;
  /** كلاس للرأس فقط (وضع plain) — يسمح بمحاذاة مختلفة عن الخلية. */
  headerClassName?: string;
  /** محاذاة قيم الخلايا لو مختلفة عن محاذاة الرأس (الأرقام: الرأس متوسّط والقيمة start) */
  cellAlign?: 'start' | 'center' | 'end';
  /**
   * محاذاة العمود — بتتطبّق على الرأس والخلية مع بعض عشان
   * العنوان يبقى فوق محتواه بالظبط (start = من اليمين في RTL).
   * الافتراضي: center (مناسب للأرقام والشارات).
   */
  align?: 'start' | 'center' | 'end' | (string & {});
}


/**
 * كلاس المحاذاة — بيتضاف للرأس والخلية مع بعض عشان العنوان
 * يبقى فوق محتواه بالظبط (start = من اليمين في RTL).
 * بنستخدم كلاس مش inline style عشان الطبقة الموحّدة للجداول
 * (src/app/tables.css) هي اللي تتحكم في المحاذاة.
 */
function alignClass(align?: Column<unknown>['align']): string {
  if (align === 'start') return ' rm-col-text';
  if (align === 'end') return ' rm-col-end';
  return '';
}

/** محاذاة قيمة الخلية لوحدها (الرأس يفضل متوسّط): الأرقام start + أرقام ثابتة العرض. الشكل في tables-standard.css */
function cellAlignClass(a: 'start' | 'center' | 'end'): string {
  return ` dt-cell-${a}`;
}


/* أعمدة الهاتف الأساسية: الاسم + الكمية + القيمة + الحالة فقط،
   وباقي الحقول في صف تفاصيل قابل للتوسيع — لا حشر ولا كسر كلمات. */
const IDENTITY_RE = /^(name|title|supplier|customer|product|material|item|employee|warehouse|account)$/i;
const QTY_RE = /available|quantity|qty|stock|count/i;
const VALUE_RE = /value|total|amount|price|cost|balance|debit|credit|paid|due/i;
const STATUS_RE = /status|state/i;
const ACTIONS_RE = /actions/i;

function isActions<T>(c: Column<T>) { return ACTIONS_RE.test(c.key) || !!c.className?.includes('rm-col-actions'); }
function headerText<T>(c: Column<T>) { return c.mobileLabel ?? (typeof c.header === 'string' ? c.header : ''); }

export function essentialColumns<T>(columns: Column<T>[]): Column<T>[] {
  /* الحالة مش من الأساسي: مكانها صف التفاصيل (باقي المعلومات) */
  const isStatus = (c: Column<T>) => STATUS_RE.test(c.key) || !!c.className?.includes('rm-col-status') || headerText(c) === 'الحالة';
  const usable = columns.filter((c) => !isActions(c) && !isStatus(c));
  if (usable.length <= 3) return usable;
  const picked = new Set<string>();
  const pick = (c?: Column<T>) => { if (c && picked.size < 3) picked.add(c.key); };
  pick(usable.find((c) => IDENTITY_RE.test(c.key) || c.className?.includes('rm-col-name'))
    ?? usable.find((c) => !/code/i.test(c.key)));
  pick(usable.find((c) => QTY_RE.test(c.key) || /الكمية|المتاح|الرصيد الكمي/.test(headerText(c))));
  pick(usable.find((c) => (VALUE_RE.test(c.key) && !QTY_RE.test(c.key)) || /القيمة|الإجمالي|السعر|المبلغ/.test(headerText(c))));
  for (const c of usable) { if (picked.size >= 3) break; if (!/code/i.test(c.key)) pick(c); }
  return usable.filter((c) => picked.has(c.key));
}

function essentialRole<T>(c: Column<T>): string {
  if (IDENTITY_RE.test(c.key) || c.className?.includes('rm-col-name')) return 'identity';
  if (STATUS_RE.test(c.key) || c.className?.includes('rm-col-status')) return 'status';
  if (QTY_RE.test(c.key)) return 'qty';
  if (VALUE_RE.test(c.key)) return 'value';
  return 'field';
}

const SHORT_HEADERS: Record<string, string> = {
  'اسم المادة': 'المادة', 'اسم المنتج': 'المنتج', 'إجمالي المشتريات': 'المشتريات',
  'إجمالي المدفوع': 'المدفوع', 'الرصيد المستحق': 'المستحق', 'التاريخ والوقت': 'التاريخ',
  'رقم الأمر': 'الأمر', 'عدد الأوامر': 'الأوامر', 'الكمية المتاحة': 'المتاح',
  'إجمالي المبيعات': 'المبيعات', 'سعر البيع': 'السعر', 'سعر الشراء': 'الشراء',
};
function shortHeader<T>(c: Column<T>): React.ReactNode {
  const t = headerText(c);
  return SHORT_HEADERS[t] ?? c.header;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T, index: number) => string;
  onRowClick?: (item: T) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  /** أيقونة معبرة للحالة الفارغة (افتراضي: صندوق بريد) — تُعرض بيضاء داخل شريحة 3D بلون القسم */
  emptyIcon?: React.ReactNode;
  pagination?: TablePaginationProps;
  /**
   * التقسيم التلقائي لصفوف الجدول على صفحات من 25 عند عدم تمرير `pagination`.
   * يُوقف في الجداول التي تدير ظهور صفوفها بنفسها (مثل «عرض المزيد»).
   */
  autoPaginate?: boolean;
  rowWrapper?: ({ children, item }: { children: React.ReactNode; item: T }) => React.ReactNode;
  /** أصناف إضافية على عنصر <table> — لضبط عرض الأعمدة وحجم الخط. */
  tableClassName?: string;
  /**
   * `card` (افتراضي) = بطاقة + رأس ملوّن + تأثير وقوف على الصفوف.
   * `plain` = نفس <table className="table"> الخام بلا أي غلاف أو تلوين إضافي،
   * للشاشات القديمة اللي لازم تفضل مطابقة بصريًا 100% أثناء الترحيل.
   */
  variant?: 'card' | 'plain';
  /** وضع `plain` فقط: صنف <table> الأساسي (افتراضي: table). */
  tableBaseClassName?: string;
  /**
   * وضع `plain` فقط: صف يُعرض عندما تكون البيانات فارغة (بدل بطاقة empty-state).
   */
  emptyRow?: React.ReactNode;
  /** وضع `plain` فقط: كلاسات الغلاف حول الجدول (افتراضي: overflow-x-auto). */
  wrapperClassName?: string;
}

function DefaultTableRow<T>({ children, onRowClick, className }: { children: React.ReactNode; onRowClick?: () => void, className?: string }) {
  return (
    <tr
      {...(onRowClick ? detailSurface(onRowClick) : {})}
      className={`bravo-dt-row transition-all duration-[var(--ds-t-0p2)] ease-out ${onRowClick ? 'cursor-pointer' : ''} ${className || ''}`}
      style={{ position: 'relative' }}
    >
      {children}
    </tr>
  );
}

/* وضع العرض من الإعدادات: شكل الهاتف = أعمدة أساسية + تفاصيل،
   شكل الكمبيوتر بمقاسات الهاتف = كل الأعمدة بنفس الترتيب. */
function useCompactTable() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia('(max-width: 767px)');
      mq.addEventListener('change', onChange);
      window.addEventListener('bravo:display-mode', onChange);
      return () => { mq.removeEventListener('change', onChange); window.removeEventListener('bravo:display-mode', onChange); };
    },
    () => window.matchMedia('(max-width: 767px)').matches
      && document.documentElement.dataset.bravoDisplayMode !== 'desktop-phone',
    () => false,
  );
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  onRowClick,
  isLoading,
  emptyMessage = 'لا توجد بيانات',
  emptyIcon,
  pagination,
  autoPaginate = true,
  rowWrapper: RowWrapper,
  tableClassName,
  tableBaseClassName = 'table',
  variant = 'card',
  emptyRow,
  wrapperClassName = 'overflow-x-auto',
}: DataTableProps<T>) {
  const [autoPage, setAutoPage] = useState(1);
  const compact = useCompactTable();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const toggleExpanded = (k: string) => setExpanded((prev) => { const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  /* اختيار الأعمدة الظاهرة/المخفية — يتحفظ لكل جدول على حدة */
  const tableSig = columns.map((c) => c.key).join('|');
  const storageKey = `bravo-table-cols:${typeof window !== 'undefined' ? window.location.pathname : ''}:${tableSig}`;
  const [hiddenKeys, setHiddenKeys] = useState<ReadonlySet<string>>(new Set());
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) setHiddenKeys(new Set(JSON.parse(raw) as string[]));
    } catch { /* تجاهل */ }
  }, [storageKey]);
  useEffect(() => {
    if (!pickerOpen) return;
    const onDoc = (e: MouseEvent) => { if (!pickerRef.current?.contains(e.target as Node)) setPickerOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPickerOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [pickerOpen]);
  const toggleColumn = (key: string) => setHiddenKeys((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key);
    else if (columns.length - next.size > 1) next.add(key);
    try { window.localStorage.setItem(storageKey, JSON.stringify([...next])); } catch { /* تجاهل */ }
    return next;
  });
  const visibleColumns = columns.filter((c) => !hiddenKeys.has(c.key));
  const columnsPicker = (
    <div className="dt-columns-picker" ref={pickerRef}>
      <button type="button" className="dt-columns-btn" aria-haspopup="true" aria-expanded={pickerOpen}
        onClick={() => setPickerOpen((v) => !v)}>
        <span aria-hidden="true">▦</span> الأعمدة
        {hiddenKeys.size ? <span className="dt-columns-count">{visibleColumns.length}/{columns.length}</span> : null}
      </button>
      {pickerOpen ? (
        <div className="dt-columns-menu" role="menu" aria-label="اختيار الأعمدة الظاهرة">
          {columns.map((col) => {
            const label = headerText(col) || col.key;
            const shown = !hiddenKeys.has(col.key);
            return (
              <button key={col.key} type="button" role="menuitemcheckbox" aria-checked={shown}
                className={`dt-columns-item${shown ? ' is-shown' : ''}`} onClick={() => toggleColumn(col.key)}>
                <span className="dt-columns-check" aria-hidden="true">{shown ? '✓' : ''}</span>
                <span>{label}</span>
              </button>
            );
          })}
          {hiddenKeys.size ? (
            <button type="button" className="dt-columns-reset" onClick={() => { setHiddenKeys(new Set()); try { window.localStorage.removeItem(storageKey); } catch { /* تجاهل */ } }}>
              إظهار الكل
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
  const essential = compact ? essentialColumns(visibleColumns) : visibleColumns;
  const detailCols = compact ? visibleColumns.filter((c) => !essential.includes(c)) : [];
  const hasDetails = detailCols.length > 0;
  const pageSize = useSyncExternalStore(
    subscribePageSize,
    () => policyPageSize(TABLE_PAGE_SIZE),
    () => TABLE_PAGE_SIZE,
  );
  const autoTotalPages = Math.max(1, Math.ceil(data.length / pageSize));
  const useAutoPagination = autoPaginate && !pagination && data.length > pageSize;
  const activePage = Math.min(autoPage, autoTotalPages);
  const resolvedPagination: TablePaginationProps | undefined = pagination ?? (
    useAutoPagination
      ? { currentPage: activePage, totalPages: autoTotalPages, onPageChange: setAutoPage }
      : undefined
  );
  const visibleData = useAutoPagination
    ? data.slice((activePage - 1) * pageSize, activePage * pageSize)
    : data;

  const cellValue = (col: Column<T>, item: T, idx: number) =>
    col.render ? col.render(item, idx) : (item as Record<string, unknown>)[col.key] as React.ReactNode;

  /* مؤشر بسيط داخل أول خلية — من غير عمود/خانة سهم.
     الضغط على الصف نفسه يفتح التفاصيل، والمؤشر يبدّلها كمان. */
  const expandIndicator = (rowKey: string) => hasDetails ? (
    <button type="button" className="dt-row-indicator" aria-expanded={expanded.has(rowKey)}
      aria-label={expanded.has(rowKey) ? 'إخفاء التفاصيل' : 'عرض كل التفاصيل'}
      onClick={(e) => { e.stopPropagation(); toggleExpanded(rowKey); }}>
      <span aria-hidden="true" className={`dt-expand-chevron${expanded.has(rowKey) ? ' is-open' : ''}`} />
    </button>
  ) : null;
  const rowOpen = (item: T, rowKey: string) => () => {
    if (onRowClick) onRowClick(item);
    else if (hasDetails) toggleExpanded(rowKey);
  };

  const detailRow = (item: T, idx: number, rowKey: string, colSpan: number) =>
    hasDetails && expanded.has(rowKey) ? (
      <tr key={`${rowKey}-details`} className="dt-detail-row">
        <td colSpan={colSpan}>
          <div className="dt-detail-grid">
            {detailCols.map((col) => (
              <div key={col.key} className={`dt-detail-item${isActions(col) ? ' dt-detail-actions' : ''}`}>
                {!isActions(col) && headerText(col) ? <span className="dt-detail-label">{headerText(col)}</span> : null}
                <div className="dt-detail-value">{cellValue(col, item, idx)}</div>
              </div>
            ))}
          </div>
        </td>
      </tr>
    ) : null;

  /* الوضع البسيط: نفس الجدول، وعلى الهاتف أعمدة أساسية + تفاصيل قابلة للتوسيع. */
  if (variant === 'plain') {
    const plainTable = (
      <table className={`${tableBaseClassName} bravo-smart-table${tableClassName ? ` ${tableClassName}` : ''}`}>
        <thead>
          <tr>
            {essential.map((col) => (
              <th scope="col" key={col.key} data-column-key={col.key} data-field-role={essentialRole(col) === 'identity' ? 'identity' : /(code|number|ref)/i.test(col.key) ? 'code' : essentialRole(col) === 'status' ? 'status' : /category/i.test(col.key) ? 'category' : undefined} data-cell-kind={isActions(col) ? 'actions' : undefined} data-essential-role={compact ? essentialRole(col) : undefined} className={col.headerClassName || col.className || undefined}>{compact ? shortHeader(col) : col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleData.map((item, idx) => {
            const rowKey = keyExtractor(item, idx);
            return (
              <React.Fragment key={rowKey}>
                <tr {...((onRowClick || hasDetails) ? detailSurface(rowOpen(item, rowKey)) : {})}
                  className={hasDetails ? `dt-expandable-row${expanded.has(rowKey) ? ' is-expanded' : ''}` : undefined}
                  aria-expanded={hasDetails ? expanded.has(rowKey) : undefined}>
                  {essential.map((col, colIdx) => (
                    <td key={col.key} data-essential-role={compact ? essentialRole(col) : undefined} className={col.className || undefined}>
                      {colIdx === 0 ? expandIndicator(rowKey) : null}
                      {cellValue(col, item, idx)}
                    </td>
                  ))}
                </tr>
                {detailRow(item, idx, rowKey, essential.length)}
              </React.Fragment>
            );
          })}
          {visibleData.length === 0 ? emptyRow ?? null : null}
        </tbody>
      </table>
    );
    return (
      <>
        <div className="dt-toolbar">{columnsPicker}</div>
        <div className={`dt-scroll-region ${wrapperClassName || ''}`} tabIndex={0} role="region" aria-label="جدول البيانات">{plainTable}</div>
        {resolvedPagination ? <TablePagination {...resolvedPagination} /> : null}
      </>
    );
  }
  if (isLoading) {
    return (
      <div className="table-container dt-scroll-region" aria-busy="true">
        <table className={`table bravo-smart-table${tableClassName ? ' ' + tableClassName : ''}`}>
          <thead>
            <tr>
              {essential.map(col => (
                <th scope="col" key={col.key} data-column-key={col.key} data-field-role={essentialRole(col) === 'identity' ? 'identity' : /(code|number|ref)/i.test(col.key) ? 'code' : essentialRole(col) === 'status' ? 'status' : /category/i.test(col.key) ? 'category' : undefined} data-cell-kind={isActions(col) ? 'actions' : undefined} data-essential-role={compact ? essentialRole(col) : undefined} className={`bravo-data-table-head px-4 py-3.5 ${col.className || ''}${alignClass(col.align)}`}>
                  {compact ? shortHeader(col) : col.header}
                </th>
              ))}
              </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {essential.map((col) => (
                  <td key={col.key} className={alignClass(col.align)}>
                    <div className="skeleton h-4 w-full max-w-[var(--p-px-200)]" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (data.length === 0) {
    return <EmptyState title={emptyMessage} icon={emptyIcon} />;
  }

  return (
    <div className="bravo-table-card">
      <div className="dt-toolbar">{columnsPicker}</div>
      <div className="table-container overflow-x-auto dt-scroll-region dt-fit-viewport" data-table-view={compact ? 'essential' : 'full'} role="region" aria-label="جدول البيانات" tabIndex={0}>
        <table className={`table bravo-data-table bravo-smart-table${tableClassName ? ' ' + tableClassName : ''}`}>
          <thead>
            <tr>
              {essential.map((col) => (
                <th scope="col" key={col.key} data-column-key={col.key} data-field-role={essentialRole(col) === 'identity' ? 'identity' : /(code|number|ref)/i.test(col.key) ? 'code' : essentialRole(col) === 'status' ? 'status' : /category/i.test(col.key) ? 'category' : undefined} data-cell-kind={isActions(col) ? 'actions' : undefined} data-essential-role={compact ? essentialRole(col) : undefined} className={`bravo-data-table-head px-4 py-3.5 ${col.className || ''}${alignClass(col.align)}`}>
                  {compact ? shortHeader(col) : col.header}
                </th>
              ))}
              </tr>
          </thead>
          <tbody>
            {visibleData.map((item, idx) => {
              const rowKey = keyExtractor(item, idx);
              const rowContent = [
                ...essential.map((col, colIdx) => {
                  const renderedCell = cellValue(col, item, idx);
                  const numericCell = typeof renderedCell === 'string' && /^\+?\d[\d\s-]{5,}\d$/.test(renderedCell.trim());
                  return (
                  <td
                    key={col.key}
                    data-column-key={col.key}
                    data-essential-role={compact ? essentialRole(col) : undefined}
                    data-field-role={essentialRole(col) === 'identity' ? 'identity' : /(code|number|ref)/i.test(col.key) ? 'code' : essentialRole(col) === 'status' ? 'status' : /category/i.test(col.key) ? 'category' : undefined}
                    data-label={headerText(col) || undefined}
                    data-cell-kind={isActions(col) ? 'actions' : undefined}
                    className={`px-4 py-3 border-b border-[var(--border)] ${col.className || ''}${col.cellAlign ? cellAlignClass(col.cellAlign) : alignClass(col.align)}`}
                  >
                    <div className={`dt-cell-value${numericCell ? ' phone-num' : ''}`} {...(numericCell ? { dir: 'ltr' as const } : {})}>{colIdx === 0 ? expandIndicator(rowKey) : null}{renderedCell}</div>
                  </td>
                  );
                }),
              ];
              const mainRow = RowWrapper
                ? <RowWrapper key={rowKey} item={item}>{rowContent}</RowWrapper>
                : <DefaultTableRow key={rowKey} onRowClick={(onRowClick || hasDetails) ? rowOpen(item, rowKey) : undefined} className={`group default-hover${hasDetails ? ` dt-expandable-row${expanded.has(rowKey) ? ' is-expanded' : ''}` : ''}`}>{rowContent}</DefaultTableRow>;
              return (
                <React.Fragment key={rowKey}>
                  {mainRow}
                  {detailRow(item, idx, rowKey, essential.length)}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {resolvedPagination ? <TablePagination {...resolvedPagination} /> : null}
    </div>
  );
}

/* ═════════ src/design/primitives/table/TableAction.tsx (مدمج) ═════════ */
/** Canonical compact table action. All geometry and semantic colors live in
 * 37-table-actions.css; this component owns accessible labels and activation. */
export function TableAction({ label, icon, href, onClick, kind, disabled = false }: {
  label: string;
  icon: React.ReactNode;
  href?: string;
  onClick?: () => void;
  kind?: TableActionKind;
  disabled?: boolean;
}) {
  const props = {
    className: 'rm-action-btn table-action',
    'data-table-action': kind || tableActionKind(label),
    title: label,
    'aria-label': label,
  };
  const content = <>{icon}<span>{label}</span></>;
  if (href && !disabled) return <Link {...props} href={href} onClick={event => event.stopPropagation()}>{content}</Link>;
  return <button {...props} type="button" disabled={disabled || (!onClick && !href)} onClick={event => { event.stopPropagation(); onClick?.(); }}>{content}</button>;
}

/* ═════════ src/design/primitives/table/TableDetailRow.tsx (مدمج) ═════════ */
/** صف تفاصيل ممتد تحت صف الجدول — المكان الوحيد المسموح فيه بـ <tr>/<td> خام لصفوف التفاصيل. */
export function TableDetailRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr className="bravo-dt-detail">
      <td colSpan={colSpan} className="px-4 py-3 border-b border-[var(--border)]">
        {children}
      </td>
    </tr>
  );
}

/* ═════════ src/design/primitives/table/viewColumns.tsx (مدمج) ═════════ */
/**
 * أعمدة الجدول المشتركة — مصدر واحد لكل الصفحات اللي فيها صور.
 *
 * كل الـ views اللي ليها وضع جدول بتستخدم نفس عمود الصورة ونفس عمود الإجراءات،
 * فأي تعديل في الشكل (حجم الصورة، أزرار الإجراءات، الألوان) بيحصل هنا مرة واحدة
 * عبر كلاسات .view-col-* في packaging.css.
 *
 * بيستخدمه: PackagingView / SuppliersView / FormulasView /
 *           ProductsView / PricingDraftsView
 */




export function imageColumn<T>(options: {
  src: (item: T) => string | undefined;
  alt: (item: T) => string;
  /** رمز العنوان اللي بيظهر في وضع الشبكة — بنستخدمه في الجدول لما مفيش صورة */
  emoji?: (item: T) => string | undefined;
  fallback: React.ReactNode;
}) {
  return {
    key: 'image',
    header: 'الصورة',
    render: (item: T) => {
      const image = options.src(item);
      if (image) {
        return <Img src={image} alt={options.alt(item)} className="si-pkgv-13 dsr-chip object-cover" />;
      }
      const emoji = options.emoji?.(item);
      return (
        <span className={emoji ? 'view-col-thumb view-col-emoji' : 'view-col-thumb'}>
          {emoji || options.fallback}
        </span>
      );
    },
  };
}

export type ViewActionKind = 'view' | 'edit' | 'open';

export interface ViewActionLink {
  /** يمكن تركه فارغاً عند استخدام onClick (نافذة تفاصيل بدل صفحة جديدة). */
  href?: string;
  label: string;
  icon: React.ReactNode;
  kind: ViewActionKind;
  /** إجراء موحّد بدل التنقّل — نفس زر الإجراء وشكله المركزي. */
  onClick?: () => void;
}

export function actionsColumn<T>(links: (item: T) => ViewActionLink[]) {
  return {
    key: 'actions',
    header: 'إجراءات',
    className: 'rm-col-actions',
    render: (item: T) => (
      <div className="table-actions">
        {links(item).filter(link => link.kind !== 'view').map(link => (
          <TableAction key={link.label} label={link.label} icon={link.icon} href={link.href} onClick={link.onClick} kind={link.kind === 'edit' ? 'edit' : 'info'} />
        ))}
      </div>
    ),
  };
}

/* ═════════ src/design/quality/quality-meta.tsx (مدمج) ═════════ */
/* ============================================================
 * درجات جودة التركيبات — هوية موحدة في كل الصفحات:
 * شارة متدرجة بلون الجودة + أيقونة 3D معبرة + لمعة وقوف.
 * ============================================================ */

const BUILTIN_ICONS: Record<string, LucideIcon> = {
  popular: Store,
  medium: Medal,
  vip: Crown,
};

/* إيموجي ملوّن حقيقي معبر لكل درجة */
const BUILTIN_EMOJI: Record<string, string> = {
  popular: '🏪',
  medium: '🥈',
  vip: '👑',
};

/* شرح افتراضي للدرجات المدمجة (حتى مع بيانات مخزنة قديمة بدون وصف) */
const BUILTIN_DESC: Record<string, string> = {
  popular: 'خامات اقتصادية بسعر منافس للسوق الشعبي',
  medium: 'توازن مثالي بين الجودة والسعر',
  vip: 'أفخر الخامات بأعلى تركيز للتميز في الإضافة والتعديل وكل مكان',
};

/* ترتيب المستويات: VIP أعلى درجة ثم متوسطة ثم شعبية (المخصصة = 0 فتأتي في الآخر) */
const BUILTIN_RANK: Record<string, number> = {
  popular: 1,
  medium: 2,
  vip: 3,
};

/* اسم شريط المستوى (يظهر في نموذج بطاقات المستوى) */
const BUILTIN_TIER: Record<string, string> = {
  popular: 'اقتصادي',
  medium: 'متوازن',
  vip: 'الأعلى',
};

/* نص معبّر قصير يظهر تحت عنوان الجودة */
const BUILTIN_TAGLINE: Record<string, string> = {
  popular: 'اقتصادي يناسب ميزانيتك',
  medium: 'توازن مثالي بين الجودة والسعر',
  vip: 'فخامة وأداء بلا منازع',
};

/* مميزات كل درجة (2-3 نقاط تظهر داخل الكارت) */
const BUILTIN_FEATURES: Record<string, string[]> = {
  popular: ['سعر منافس للسوق', 'خامات اقتصادية', 'مناسبة للإنتاج الكبير'],
  medium: ['توازن الجودة والسعر', 'خامات مختارة بعناية', 'الأكثر طلبًا في السوق'],
  vip: ['أعلى تركيز للخامات', 'أفخر المكوّنات', 'تميّز في الإضافة والتعديل'],
};

/* نسبة مستوى الجودة (تظهر كشريط تقدّم) */
const BUILTIN_PERCENT: Record<string, number> = {
  popular: 50,
  medium: 75,
  vip: 100,
};

/**
 * لوحة ألوان الجودات المخصّصة — أصل بصري مشترك،
 * تُستخدم في نافذة إدارة الجودة داخل كتلة `quality-family`.
 */
export const QUALITY_PALETTE = [
  QM_COLORS.violet600, QM_COLORS.violet400, QM_COLORS.violet700, QM_COLORS.violet800, QM_COLORS.violet500,
  QM_COLORS.amber600, QM_COLORS.amber500, QM_COLORS.amber400, QM_COLORS.orange600, QM_COLORS.orange400,
  QM_COLORS.blue600, QM_COLORS.blue500, QM_COLORS.blue400, QM_COLORS.blue700, QM_COLORS.blue300,
  QM_COLORS.emerald600, QM_COLORS.emerald500, QM_COLORS.emerald400, QM_COLORS.emerald700, QM_COLORS.emerald300,
  QM_COLORS.red600, QM_COLORS.red500, QM_COLORS.red400, QM_COLORS.red700, QM_COLORS.red200,
  QM_COLORS.pink600, QM_COLORS.pink500, QM_COLORS.pink400, QM_COLORS.pink700, QM_COLORS.pink300,
  QM_COLORS.cyan600, QM_COLORS.cyan500, QM_COLORS.cyan400, QM_COLORS.cyan700, QM_COLORS.cyan300,
  QM_COLORS.indigo600, QM_COLORS.indigo500, QM_COLORS.indigo400, QM_COLORS.indigo700, QM_COLORS.indigo300,
  QM_COLORS.yellow700, QM_COLORS.yellow600, QM_COLORS.yellow500, QM_COLORS.yellow800, QM_COLORS.yellow300,
  QM_COLORS.slate600, QM_COLORS.slate500, QM_COLORS.slate400, QM_COLORS.slate700, QM_COLORS.slate300,
] as const;

export interface QualityMeta {
  id: string;
  label: string;
  c: string;
  cl: string;
  desc?: string;
  emoji: string;
  Icon: LucideIcon;
  /** رتبة المستوى: 1 شعبية، 2 متوسطة، 3 VIP، 0 للمخصصة */
  rank?: number;
  /** اسم شريط المستوى (اقتصادي/متوازن/الأعلى) */
  tier?: string;
  /** نص معبّر قصير أسفل عنوان الجودة */
  tagline?: string;
  /** مميزات مختصرة تظهر داخل الكارت */
  features?: string[];
  /** نسبة مستوى الجودة 0-100 (شريط التقدم) */
  percent?: number;
  /** عدد النجوم = رتبة المستوى (0-3) */
  stars?: number;
}

/** بيانات الجودة (مدمجة + مخصصة من المخزن) — أيقونة افتراضية للمخصصة */
export function qualityMeta(id?: string | null): QualityMeta | null {
  if (!id) return null;
  const q = getQuality(id);
  if (!q) return null;
  return {
    id: q.id,
    label: q.name,
    c: q.c,
    cl: q.cl,
    desc: q.desc || BUILTIN_DESC[q.id],
    emoji: BUILTIN_EMOJI[q.id] ?? '⭐',
    Icon: BUILTIN_ICONS[q.id] ?? Award,
    rank: BUILTIN_RANK[q.id] ?? 0,
    tier: BUILTIN_TIER[q.id],
    tagline: BUILTIN_TAGLINE[q.id],
    features: BUILTIN_FEATURES[q.id] ?? [],
    percent: BUILTIN_PERCENT[q.id] ?? 0,
    stars: BUILTIN_RANK[q.id] ?? 0,
  };
}

/**
 * يحوّل تعريفات الجودات القادمة من الصفحة المستضيفة إلى بيانات عرض.
 * نقي تمامًا: لا يقرأ المخزن — وهذا ما تسمح به كتلة `quality-family`.
 */
export function qualitiesToMeta(list: QualityDef[]): QualityMeta[] {
  return list
    .map((q) => ({
      id: q.id,
      label: q.name,
      c: q.c,
      cl: q.cl,
      desc: q.desc || BUILTIN_DESC[q.id],
      emoji: BUILTIN_EMOJI[q.id] ?? '⭐',
      Icon: BUILTIN_ICONS[q.id] ?? Award,
      rank: BUILTIN_RANK[q.id] ?? 0,
      tier: BUILTIN_TIER[q.id],
      tagline: BUILTIN_TAGLINE[q.id],
      features: BUILTIN_FEATURES[q.id] ?? [],
      percent: BUILTIN_PERCENT[q.id] ?? 0,
      stars: BUILTIN_RANK[q.id] ?? 0,
    }))
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
}
/* نجمة ذهبية 3D — نفس النجمة في نموذج التركيبات وفي كل اختيارات الجودة */
export function QualityGoldStar({ on, size = 16 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`q-star${on ? ' on' : ''}`} aria-hidden="true">
      <path
        d="M12 2.6l2.95 5.98 6.6.96-4.78 4.66 1.13 6.57L12 17.66 6.1 20.77l1.13-6.57L2.45 9.54l6.6-.96z"
        fill="url(#qStarGold)"
        stroke={P['rgba-120-62-0-0-72']}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M12 5.4l1.9 3.86 4.26.62-3.08 3.01.73 4.24L12 15.9l-3.81 1.24.73-4.24-3.08-3.01 4.26-.62z"
        fill="url(#qStarGoldHi)"
        stroke="none"
      />
    </svg>
  );
}

/* تعريف تدرّجات الذهب — يُرسم مرة واحدة */
export function QualityGoldStarDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <linearGradient id="qStarGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={QM_COLORS.cfff7d1} />
          <stop offset="42%" stopColor={QM_COLORS.cffd24a} />
          <stop offset="100%" stopColor={QM_COLORS.cd98200} />
        </linearGradient>
        <linearGradient id="qStarGoldHi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={P['rgba-255-255-255-0-9']} />
          <stop offset="58%" stopColor={P['rgba-255-255-255-0']} />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** شارة الجودة — حبة متدرجة + أيقونة 3D + لمعة */
export function QualityBadge({ id, className }: { id?: string | null; className?: string }) {
  const m = qualityMeta(id);
  if (!m) return null;
  const { Icon } = m;
  return (
    <span
      className={`quality-badge${className ? ` ${className}` : ''}`}
      style={{ ['--qc' as string]: m.c } as React.CSSProperties}
      title={`الجودة: ${m.label}`}
    >
      <span className="quality-badge-icon">
        <Icon size={15} strokeWidth={2.6} />
      </span>
      {m.label}
    </span>
  );
}

/* ═════════ src/design/table/TablePresets.tsx (مدمج) ═════════ */
/** Table presets مركزية فوق DataTable — الأنواع المستخدمة فعليًا فقط:
 *  Transaction / Inventory / Financial (وسوم صنف بلا CSS خاص) + StaticReportTable (جداول تقارير ثابتة). */

export function TransactionTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`transaction-table ${props.tableClassName ?? ''}`} />;
}
export function InventoryTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`inventory-table ${props.tableClassName ?? ''}`} />;
}
export function FinancialTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`financial-table ${props.tableClassName ?? ''}`} />;
}

/* ── التقارير المطبوعة ──
   جدول عرض ثابت (لا فرز/ترقيم/اختيار صفوف). يوحّد جداول التقارير التي كانت
   تكتب <table> يدويًا في كل صفحة، دون إقحام DataTable التفاعلي عليها.
   الأعمدة تأتي بـ header/render فقط، والتنسيق (.data-table/.table) يُمرَّر صريحًا. */
export type ReportColumn<T> = {
  key: string;
  header: React.ReactNode;
  render?: (item: T, index: number) => React.ReactNode;
  className?: string;
  align?: 'start' | 'center' | 'end' | (string & {});
};

export function StaticReportTable<T>({
  columns,
  data,
  keyExtractor,
  tableClassName = 'data-table w-full',
  emptyTitle = 'لا توجد بيانات',
  footer,
  caption,
  emptyMode = 'placeholder',
  footerRows,
  emptyRowText,
}: {
  columns: ReportColumn<T>[];
  data: T[];
  keyExtractor: (item: T, index: number) => string;
  tableClassName?: string;
  emptyTitle?: string;
  footer?: React.ReactNode;
  /** صفوف تذييل جاهزة بدل footer، مع دعم colSpan لصفوف المجاميع. */
  footerRows?: Array<Array<{ content: React.ReactNode; colSpan?: number; className?: string }>>;
  caption?: React.ReactNode;
  /**
   * 'placeholder' (افتراضي): يعرض EmptyState عند غياب البيانات.
   * 'headers-only': يُبقي جدول التقارير بترويساته وقيم صفرية — يطابق شكل
   * جدول تقرير مطبوع فارغ، بدل استبداله بحالة فارغة (تغيير بصري غير مقصود).
   */
  emptyMode?: 'placeholder' | 'headers-only';
  /** نص صف «لا بيانات» داخل tbody يمتد على كل الأعمدة (شكل جداول التقارير). */
  emptyRowText?: string;
}) {
  if (data.length === 0 && emptyMode === 'placeholder') return <EmptyState title={emptyTitle} />;
  return (
    <div className="table-container dt-scroll-region" tabIndex={0} role="region" aria-label="جدول التقرير">
    <table className={tableClassName}>
      {caption ? <caption>{caption}</caption> : null}
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key} className={c.className} style={c.align ? { textAlign: (c.align === 'start' ? 'start' : c.align) as React.CSSProperties['textAlign'] } : undefined}>
              {c.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((item, index) => (
          <tr key={keyExtractor(item, index)}>
            {columns.map((c) => (
              <td key={c.key} className={c.className} style={c.align ? { textAlign: (c.align === 'start' ? 'start' : c.align) as React.CSSProperties['textAlign'] } : undefined}>
                {c.render ? c.render(item, index) : String((item as Record<string, unknown>)[c.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
        {data.length === 0 && emptyRowText ? (
          <tr>
            <td colSpan={columns.length} className="text-center text-[var(--text-muted)] py-6">
              {emptyRowText}
            </td>
          </tr>
        ) : null}
      </tbody>
      {footerRows?.length ? (
        <tfoot>
          {footerRows.map((cells, ri) => (
            <tr key={ri}>
              {cells.map((cell, ci) => (
                <td key={ci} colSpan={cell.colSpan} className={cell.className}>
                  {cell.content}
                </td>
              ))}
            </tr>
          ))}
        </tfoot>
      ) : footer ? (
        <tfoot>{footer}</tfoot>
      ) : null}
    </table>
    </div>
  );
}
