'use client';

import React from 'react';
import Field from './Field';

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
export default function Textarea({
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
