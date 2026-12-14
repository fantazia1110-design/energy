'use client';

/**
 * مكوّن مشترك: قائمة اختيار المستودع — تُستخدم في فورمات إضافة الأصناف
 * (خامة/منتج/تعبئة) واستلام المشتريات وأوامر التصنيع وحركات المخزون اليدوية.
 */
import React, { useEffect, useState } from 'react';
import Select from '@/design/primitives/field/Select';
import { Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { Warehouse } from 'lucide-react';
import { getLocalizedName } from '@/lib/localization';

export interface WarehouseOption {
  value: string;
  label: string;
}

const cache = new Map<string, WarehouseOption[]>();

export function useWarehouseOptions(sectionId?: string): WarehouseOption[] {
  const [options, setOptions] = useState<WarehouseOption[]>(cache.get(sectionId || '') || []);
  useEffect(() => {
    const key = sectionId || '';
    let cancelled = false;
    const qs = sectionId ? `?section=${sectionId}` : '';
    fetch(`/api/warehouses${qs}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        const rows = ((json?.data || []) as Array<{ id: string; name: unknown; isActive?: boolean }>).filter(
          (w) => w.isActive !== false
        );
        const opts = rows.map((w) => ({ value: w.id, label: getLocalizedName(w.name as { ar: string }) || w.id }));
        cache.set(key, opts);
        setOptions(opts);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sectionId]);
  return options;
}

export function WarehouseSelect({
  value,
  onChange,
  options,
  label = 'المستودع',
  placeholder = 'الافتراضي (المستودع الرئيسي)',
  hint,
  plainLabel = false,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  options: WarehouseOption[];
  label?: string;
  placeholder?: string;
  hint?: string;
  /** فورم بدون أيقونات على العناوين (مثل فورم العبوات): العنوان نص عادي ليتسق مع باقي الحقول */
  plainLabel?: boolean;
  error?: string;
}) {
  return (
    <Field
      label={
        plainLabel ? (
          label
        ) : (
          <>
            <FieldIcon><Warehouse size={15} /></FieldIcon>
            {label}
          </>
        )
      }
      hint={hint}
      error={error}
    >
      <Select
        placeholder={placeholder}
        className="w-full"
        popupClassName="tinted-popup"
        options={options}
        value={value}
        onChange={onChange}
      />
    </Field>
  );
}

export default WarehouseSelect;
