'use client';

import React from 'react';
import { formatNumberInput, normalizeNumberInput } from '@/lib/number-format';

export default function NumberField({
  value,
  onChange,
  placeholder,
  id,
  name,
  ariaLabel,
  disabled,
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
      required={required}
      style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}
      onChange={(e) => onChange?.(normalizeNumberInput(e.target.value))}
    />
  );
}
