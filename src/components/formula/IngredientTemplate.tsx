'use client';

import React, { memo, useEffect, useState } from 'react';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { ING_COLORS } from '@/design/palette/screens/formulas';

/* ============================================================
   القالب الواحد لجدول «المكوّنات والكميات» (تفصيل الخامات والنسب
   والكميات وتكلفتها). يُستخدم في: تعديل/إضافة التركيبة، المعمل
   (تكلفة وتسعير الطلبية)، وعرض التركيبة — بنفس الصناديق والتأثيرات
   والبنفسجي. نسخة التعديل 6 أعمدة (+ وحدة القياس + أزرار)، ونسخة
   العرض 5 أعمدة (بلا حذف/تكرار/قائمة منسدلة).
   ============================================================ */

export function hexToRgb(hex: string) {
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
  const rgb = hexToRgb(toneC);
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
