'use client';

import React from 'react';
import Field from './Field';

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
export default function SearchField({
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
