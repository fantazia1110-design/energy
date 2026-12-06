'use client';
import { P } from '../../system/palette';

import React, { useState } from 'react';
import Field from './Field';
import ColorSwatches, { type ColorSwatchInput } from './ColorSwatches';
import { ColorInput } from './ChoiceFields';
import TextField from './TextField';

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
export default function ColorField({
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
