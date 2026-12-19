'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortalPopup } from '@/design/primitives/overlay/usePortalPopup';
import { ChevronDown, Check, Search } from 'lucide-react';
import { FieldLabel } from './Field';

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
  /**
   * اسم الحقل داخل النموذج — يجعل القائمة تتسلّل في `FormData` مثل `<select>` الأصلي.
   * في الوضع المخصّص يُعرض كـ hidden input بنفس القيمة المختارة.
   */
  name?: string;
  /**
   * قيمة ابتدائية لقائمة غير مُتحكَّم بها (مثل `defaultValue` في `<select>` الأصلي).
   * تُعرض في الوضع المخصّص حتى أول تغيير، وبعدها يدير المكوّن قيمته داخليًا.
   */
  defaultValue?: string;
  /** إلزامي — يُمرَّر لـ`<select>` الأصلي و`aria-required` في الوضع المخصّص */
  required?: boolean;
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

const MARGIN = 6;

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

export default function Select(props: SelectProps) {
  const { native, options, value, onChange, className, disabled, ariaLabel, style, placeholder, name, defaultValue, required } = props;
  if (native) {
    return (
      <select
        className={`input${className ? ` ${className}` : ''}`}
        value={value ?? ''}
        defaultValue={value === undefined ? defaultValue : undefined}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        aria-label={ariaLabel}
        style={style}
        name={name}
        required={required}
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
  name,
  defaultValue,
  required,
}: SelectProps) {
  /* الوضع غير المُتحكَّم به: القيمة الابتدائية تُمسكها حالة داخلية حتى أول تغيير */
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const handleChange = (next: string) => {
    setInner(next);
    onChange?.(next);
  };
  const { open, setOpen, coords, wrapRef, triggerRef, popupRef, reposition } = usePortalPopup({
    estimatedHeight,
    margin: MARGIN,
    align: 'left',
    edgePadding: 4,
    inset: 24,
    hasMaxWidth: true,
    maxWidthSource: 'trigger',
    expandToContent: true,
    centerOnFlip: true,
    globalEscape: false,
    getMinWidth: (r) => minPopupWidth ?? r.width,
  });
  const listId = useId();
  const [vars, setVars] = useState<Record<string, string>>({});
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => o.value === current);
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
                        handleChange(firstEnabled.value);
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
                aria-selected={o.value === current}
                disabled={o.disabled}
                className={`select-option${o.value === current ? ' selected' : ''}`}
                onClick={() => {
                  if (o.disabled) return;
                  handleChange(o.value);
                  closeAndRestoreFocus();
                }}
              >
                <span className="select-option-label">{o.label}</span>
                {o.color && <span style={{ display: 'inline-block', width: 'var(--px-12)', height: 'var(--px-12)', borderRadius: '50%', background: o.color, border: 'var(--px-2) solid var(--ds-color-white)', boxShadow: '0 0 0 var(--px-1) var(--ds-color-white-45), 0 var(--px-1) var(--px-4) var(--ds-color-black-45)', flexShrink: 0, marginRight: 'var(--rem-0-4)' }} />}
                {o.value === current && <Check size={16} />}
              </button>
            ))}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={`select-wrapper${className ? ' ' + className : ''}`} ref={wrapRef}>
      {label && <FieldLabel plain label={label} required={required} />}
      {/* نفس اسم الحقل في الوضع المخصّص — عشان الـFormData يلتقط القيمة المختارة */}
      {name && <input type="hidden" name={name} value={current ?? ''} readOnly />}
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
        <ChevronDown size={18} className={`select-chevron${open ? ' open' : ''}`} />
      </button>
      {popup}
    </div>
  );
}
