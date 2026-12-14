'use client';

import React from 'react';
import type { SettingSpec, SettingState } from '@/design/system/control/types';
import { Switch } from '@/design/primitives/Field';
import Select from '@/design/primitives/field/Select';

/** مفتاح تبديل موحّد (يعمل بالكيبورد). */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  /* نفس مفتاح التبديل المركزي المستخدم في كل البرنامج (Switch) */
  return <Switch checked={checked} onChange={(next) => onChange(next)} disabled={disabled} label={undefined} />;
}

/** قائمة اختيار موحّدة. */
export function SelectField({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: { value: string; labelAr: string }[];
  onChange: (next: string) => void;
  label: string;
}) {
  /* نفس قائمة الاختيار المركزية (Select) في وضعها الأصلي:
     بتلبس شكل `.input` المركزي بدل ما الصفحة يكون عندها select خاص بيها. */
  return (
    <Select
      native
      ariaLabel={label}
      value={value}
      onChange={(next) => onChange(next)}
      options={options.map((o) => ({ value: o.value, label: o.labelAr }))}
    />
  );
}

/** حقل رقمي مع شريط تمرير عند وجود حدّين. */
export function NumberField({
  value,
  min,
  max,
  unitAr,
  onChange,
  label,
}: {
  value: number;
  min?: number;
  max?: number;
  unitAr?: string;
  onChange: (next: number) => void;
  label: string;
}) {
  const clamp = (n: number) => {
    if (typeof min === 'number' && n < min) return min;
    if (typeof max === 'number' && n > max) return max;
    return n;
  };
  const hasRange = typeof min === 'number' && typeof max === 'number';
  return (
    <span className="cc-number-wrap">
      {hasRange ? (
        <input
          type="range"
          className="cc-range"
          min={min}
          max={max}
          value={Number.isFinite(value) ? value : (min as number)}
          aria-label={label}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
        />
      ) : null}
      <input
        type="number"
        className="cc-number"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : 0}
        aria-label={label}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
      />
      {unitAr ? <span className="cc-color-code">{unitAr}</span> : null}
    </span>
  );
}

/** حقل لون + كود اللون. */
export function ColorField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (next: string) => void;
  label: string;
}) {
  return (
    <span className="cc-number-wrap">
      <input type="color" className="cc-color" value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} />
      <span className="cc-color-code">{value.toUpperCase()}</span>
    </span>
  );
}

/** صف إعداد واحد: الاسم + الوصف + أداة التحكم. */
export function SettingRow({
  spec,
  state,
  onChange,
}: {
  spec: SettingSpec;
  state: SettingState;
  onChange: (patch: Partial<SettingState>) => void;
}) {
  const value = state.value;
  const disabled = state.enabled === false;

  const control = (() => {
    switch (spec.type) {
      case 'boolean':
        return (
          <Toggle
            checked={value === true}
            label={spec.labelAr}
            disabled={disabled}
            onChange={(next) => onChange({ value: next })}
          />
        );
      case 'select':
        return (
          <SelectField
            label={spec.labelAr}
            value={String(value)}
            options={spec.options ?? []}
            onChange={(next) => onChange({ value: next })}
          />
        );
      case 'number':
        return (
          <NumberField
            label={spec.labelAr}
            value={Number(value)}
            min={spec.min}
            max={spec.max}
            unitAr={spec.unitAr}
            onChange={(next) => onChange({ value: next })}
          />
        );
      case 'color':
        return (
          <ColorField
            label={spec.labelAr}
            value={String(value)}
            onChange={(next) => onChange({ value: next })}
          />
        );
      default:
        return (
          <input
            type="text"
            className="cc-number"
            value={String(value)}
            aria-label={spec.labelAr}
            onChange={(e) => onChange({ value: e.target.value })}
          />
        );
    }
  })();

  return (
    <div className="cc-row">
      <div className="cc-row-label">
        <div className="cc-row-name">
          <span>{spec.labelAr}</span>
          <span className="cc-chip">{spec.type}</span>
        </div>
        {spec.hintAr ? <div className="cc-row-hint">{spec.hintAr}</div> : null}
        <div className="cc-row-code">
          {spec.engine}.{spec.key}
        </div>
      </div>
      {control}
    </div>
  );
}
