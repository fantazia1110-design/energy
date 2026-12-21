'use client';

import { UNIT_KG } from '@/lib/unit-defaults';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortalPopup } from '@/design/primitives/overlay/usePortalPopup';
import { Check, ChevronDown, Search } from 'lucide-react';
import { getUnits, UNIT_CATEGORY_LABELS } from '@/lib/measurement-units';
import { normalizeAr } from './Select';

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

const MARGIN = 6;

const SIZES = {
  xs: { chev: 18 },
  sm: { chev: 19 },
  md: { chev: 20 },
} as const;

/**
 * وحدة القياس القابلة للتغيير — زر اختيار نصّي (مش بادجة):
 * رمز الوحدة + سهم، والضغط بيفتح قائمة الوحدات بنفس ألوان البرنامج.
 */
export default function UnitSelect({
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
    margin: MARGIN,
    align: 'left',
    edgePadding: 4,
    inset: 24,
    hasMaxWidth: true,
    maxWidthSource: 'width',
    expandToContent: true,
    centerOnFlip: true,
    globalEscape: true,
    getMinWidth: (r) => Math.max(r.width, 120),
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
