'use client';

import React from 'react';
import { CurrencyBadge, UnitBadge } from '@/design/primitives/Badge';
import { unitFromSettings } from './UnitSelect';
import { formatNumberInput, normalizeNumberInput } from '@/lib/number-format';

/**
 * حقل رقم وشارة — الشكل الموحّد لكل الأرقام اللي معاها وحدة أو عملة.
 *
 *   [ شارة الوحدة/العملة على اليسار ]   [ الرقم متوسّط ]
 *
 * بيتغذّى منه حقل السعر وحقل الكمية في كل الفورمات، فالاتنين
 * بيطلعوا بنفس الشكل والتأثيرات بالظبط. الشكل كله في
 * globals.css (.measure-field ضمن قاعدة الحقل الموحّد).
 */
export default function MeasureField({
  value,
  id,
  onChange,
  badge = 'unit',
  /** معرّف الوحدة — بيتقري من قسم الإعدادات ← وحدات القياس */
  unitId,
  unitSymbol,
  unitType = 'weight',
  currencySymbol,
  accent,
  placeholder,
  readOnly,
  className,
}: {
  value?: string | number;
  id?: string;
  onChange?: (v: string) => void;
  /** نوع الشارة على الشمال */
  badge?: 'unit' | 'currency';
  /** معرّف الوحدة — بيتقري من قسم الإعدادات ← وحدات القياس */
  unitId?: string;
  /** رمز وحدة القياس — أولوية له، وبعده الإعدادات */
  unitSymbol?: string;
  /** الاسم العربي للوحدة — بيظهر قبل الرمز في الشارة */
  unitLabel?: string;
  /** فئة وحدة القياس: weight / volume / count / percentage */
  unitType?: string;
  currencySymbol?: string;
  /** لون القسم — بياخده لون الشارة */
  accent?: string;
  placeholder?: string;
  readOnly?: boolean;
  className?: string;
}) {
  const [inner, setInner] = React.useState(value != null ? String(value) : '');
  /* الوحدة الحقيقية من الإعدادات: الاسم والرمز والأيقونة كلهم منها.
     بنبدأ بـnull ونقرا بعد المونت عشان الـSSR والعميل يطلعوا نفس الشكل. */
  const [fromSettings, setFromSettings] = React.useState<ReturnType<typeof unitFromSettings>>(null);

  React.useEffect(() => {
    /* لو الوحدة جاية من مصدر تاني (زي قائمة النموذج) بنحترمها زي ما هي */
    const read = () => setFromSettings(unitId ? unitFromSettings(unitId) : null);
    /* تأجيل القراءة لرسمة الإطار التالي حتى لا نُحدّث الحالة أثناء تنفيذ الـeffect */
    const raf = requestAnimationFrame(read);
    window.addEventListener('storage', read);
    window.addEventListener('measurement-units-updated', read);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('storage', read);
      window.removeEventListener('measurement-units-updated', read);
    };
  }, [unitId]);
  const isControlled = value !== undefined;
  const current = isControlled ? String(value) : inner;
  const display = formatNumberInput(current);

  const setValue = (v: string) => {
    if (!isControlled) setInner(v);
    onChange?.(v);
  };

  return (
    <div className={`measure-field${className ? ' ' + className : ''}`}>
      <input
        id={id}
        className="measure-field-input"
        value={display}
        onChange={(e) => setValue(normalizeNumberInput(e.target.value))}
        inputMode="decimal"
        dir="ltr"
        placeholder={placeholder}
        readOnly={readOnly}
      />
      {badge === 'currency' ? (
        <CurrencyBadge symbol={currencySymbol} size="xs" accent={accent} />
      ) : (
        <UnitBadge
          symbol={unitSymbol || fromSettings?.label || '—'}
          unitType={fromSettings?.unitType ?? unitType}
          size="xs"
          accent={accent}
        />
      )}
    </div>
  );
}
