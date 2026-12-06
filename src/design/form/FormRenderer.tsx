'use client';

import React from 'react';
import {
  Checkbox,
  DateTimePicker,
  Field,
  MeasureField,
  NumberField,
  Select,
  Switch,
  TextField,
  type SelectOption,
} from '@/design/primitives/Field';
import { refresh as refreshCurrencies } from '@/lib/currencies';
import { currencySymbol } from '@/lib/display-format';
import type { FieldSchema, FieldValue } from './schema';

export interface FormRendererProps {
  fields: readonly FieldSchema[];
  /** Controlled values keyed by FieldSchema.name. */
  values?: Readonly<Record<string, FieldValue>>;
  onChange?: (name: string, value: FieldValue) => void;
  className?: string;
  /** Render fields without an extra wrapper when the caller owns the layout. */
  rootless?: boolean;
}

function hasOwnValue(
  values: Readonly<Record<string, FieldValue>> | undefined,
  key: string,
): boolean {
  return !!values && Object.prototype.hasOwnProperty.call(values, key);
}

function numericValue(value: FieldValue): string | number {
  return typeof value === 'number' || typeof value === 'string' ? value : '';
}

function stringValue(value: FieldValue): string {
  return value == null ? '' : String(value);
}

function resolveCurrencySymbol(currencyId: string | undefined): string | undefined {
  if (!currencyId) return undefined;
  const normalized = currencyId.toUpperCase();
  const currency = refreshCurrencies().find(
    (item) => item.id === currencyId || item.code.toUpperCase() === normalized,
  );
  return currency?.symbol ?? currencySymbol(currencyId);
}

function ControlStateBoundary({
  disabled,
  readOnly,
  children,
}: {
  disabled?: boolean;
  readOnly?: boolean;
  children: React.ReactNode;
}) {
  if (!disabled && !readOnly) return <>{children}</>;
  return (
    <fieldset disabled className="contents">
      {children}
    </fieldset>
  );
}

function supportsControlId(control: FieldSchema['control']): boolean {
  return control === 'text' || control === 'number' || control === 'date' || control === 'datetime';
}

/** Data-driven form renderer that delegates every control to canonical UI components. */
export function FormRenderer({ fields, values, onChange, className, rootless = false }: FormRendererProps) {
  const [uncontrolledValues, setUncontrolledValues] = React.useState<Record<string, FieldValue>>(() => {
    const initial: Record<string, FieldValue> = {};
    fields.forEach((field) => {
      if (field.value !== undefined) initial[field.name] = field.value;
    });
    return initial;
  });

  const emitChange = (field: FieldSchema, value: FieldValue) => {
    if (!hasOwnValue(values, field.name)) {
      setUncontrolledValues((current) => ({ ...current, [field.name]: value }));
    }
    field.onChange?.(value);
    onChange?.(field.name, value);
  };

  const renderedFields = fields.map((field) => {
        const controlled = hasOwnValue(values, field.name);
        const value = controlled
          ? values?.[field.name]
          : hasOwnValue(uncontrolledValues, field.name)
            ? uncontrolledValues[field.name]
            : field.value;
        const controlId = field.id ?? field.name;
        const selectOptions: SelectOption[] = (field.options ?? []).map((option) => ({
          value: option.value,
          label: option.label,
          color: option.color,
          disabled: option.disabled,
        }));

        let control: React.ReactNode = null;
        switch (field.control) {
          case 'text':
            control = (
              <TextField
                id={controlId}
                name={field.name}
                label={field.label}
                hint={field.hint}
                error={field.error}
                required={field.required}
                type={field.inputType ?? 'text'}
                value={stringValue(value)}
                placeholder={field.placeholder}
                disabled={field.disabled}
                readOnly={field.readOnly}
                className={field.controlClassName}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'number':
            control = (
              <NumberField
                id={controlId}
                name={field.name}
                value={numericValue(value)}
                placeholder={field.placeholder}
                required={field.required}
                disabled={field.disabled}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'money':
            control = (
              <MeasureField
                value={numericValue(value)}
                onChange={(nextValue) => emitChange(field, nextValue)}
                badge="currency"
                currencySymbol={field.currencySymbol ?? resolveCurrencySymbol(field.currencyId)}
                accent={field.accent}
                placeholder={field.placeholder}
                readOnly={field.readOnly}
              />
            );
            break;
          case 'measure':
            control = (
              <MeasureField
                value={numericValue(value)}
                onChange={(nextValue) => emitChange(field, nextValue)}
                badge="unit"
                unitId={field.unitId}
                unitSymbol={field.unitSymbol}
                unitType={field.unitType}
                accent={field.accent}
                placeholder={field.placeholder}
                readOnly={field.readOnly}
              />
            );
            break;
          case 'select':
            control = (
              <Select
                options={selectOptions}
                value={stringValue(value)}
                placeholder={field.placeholder}
                disabled={field.disabled}
                searchable={field.searchable}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'date':
          case 'datetime':
            control = (
              <DateTimePicker
                id={controlId}
                name={field.name}
                mode={field.control === 'date' ? 'date' : 'datetime'}
                value={stringValue(value)}
                placeholder={field.placeholder}
                required={field.required}
                disabled={field.disabled}
                ariaLabel={field.ariaLabel ?? (typeof field.label === 'string' ? field.label : undefined)}
                min={field.min}
                max={field.max}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'toggle':
            control = (
              <Switch
                label={typeof field.label === 'string' ? field.label : undefined}
                checked={value === true}
                disabled={field.disabled}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
          case 'checkbox':
            control = (
              <Checkbox
                label={typeof field.label === 'string' ? field.label : undefined}
                checked={value === true}
                disabled={field.disabled}
                onChange={(nextValue) => emitChange(field, nextValue)}
              />
            );
            break;
        }

        if (field.control === 'text') {
          return (
            <React.Fragment key={field.name}>
              {control}
            </React.Fragment>
          );
        }

        return (
          <Field
            key={field.name}
            label={field.control === 'toggle' || field.control === 'checkbox' ? undefined : field.label}
            htmlFor={supportsControlId(field.control) ? controlId : undefined}
            error={field.error}
            hint={field.hint}
            required={field.required}
            className={field.className}
          >
            <ControlStateBoundary disabled={field.disabled} readOnly={field.readOnly}>
              {control}
            </ControlStateBoundary>
          </Field>
        );
  });

  if (rootless) return <React.Fragment>{renderedFields}</React.Fragment>;

  return <div className={className}>{renderedFields}</div>;
}
