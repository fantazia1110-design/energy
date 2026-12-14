'use client';

/**
 * ============================================================
 *  قالب جداول التكلفة والتسعير والربحية — نسخة طبق الأصل من
 *  شكل جدول 🏭 تكلفة التصنيع (نفس الهيدر/الصفوف/الأزرار/
 *  المدخلات/القوائم/الحواف/التوهج/الوقوف/الملخص).
 *  الفارق الوحيد المسموح: البيانات + الأعمدة + لون الـAccent.
 * ============================================================
 */
import React from 'react';
import { Plus, X, Copy, Calculator } from 'lucide-react';
import Select from '@/design/primitives/field/Select';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { formatCurrency, formatNumber, getNumberLocale } from '@/lib/utils';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { CE_COLORS } from '@/design/palette/screens/formulas';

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
