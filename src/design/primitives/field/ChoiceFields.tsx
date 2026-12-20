'use client';
import React from 'react';
import { FieldLabel } from './Field';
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
