'use client';

import React from 'react';

export interface ChipOption {
  value: string;
  label: React.ReactNode;
  /** رقم صغير داخل الشريحة (عدد النتائج مثلًا) */
  count?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface ChipProps {
  active?: boolean;
  count?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
  /** نمط سطري للزر نفسه — يُمرَّر كما هو (يستخدمه شريط الفلاتر ذو الهوية الخاصة) */
  style?: React.CSSProperties;
  /** وضع مطابق لـ Button bare: بلا أصناف bravo-chip ولا aria-pressed */
  bare?: boolean;
  /** العدّاد كلاحقة نصية «(3)» بدل شارة منفصلة */
  inlineCount?: boolean;
  /** المحتوى بلا غلاف <span> — للحفاظ على بنية الأزرار القديمة حرفيًا */
  bareChildren?: boolean;
}

/** شريحة واحدة — تُستخدم داخل Chips أو منفصلة. */
export function Chip({
  active = false,
  count,
  icon,
  disabled,
  onClick,
  className,
  children,
  style,
  bare = false,
  inlineCount = false,
  bareChildren = false,
}: ChipProps) {
  if (bare) {
    return (
      <button
        type="button"
        className={className || undefined}
        style={style}
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type="button"
      className={`bravo-chip${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      style={style}
    >
      {icon}
      {bareChildren ? children : <span>{children}</span>}
      {count !== undefined && (inlineCount ? ` (${count})` : <span className="bravo-chip-count">{count}</span>)}
    </button>
  );
}

interface ChipsBaseProps {
  items: ReadonlyArray<ChipOption>;
  className?: string;
  ariaLabel?: string;
}

/** اختيار واحد (افتراضي) — القيمة نص. */
export type ChipsSingleProps = ChipsBaseProps & {
  multiple?: false;
  value?: string;
  onChange?: (value: string) => void;
  /** الضغط على الشريحة النشطة يرجّع القيمة للفراغ */
  allowClear?: boolean;
};

/** اختيار متعدد — القيمة مصفوفة نصوص. */
export type ChipsMultipleProps = ChipsBaseProps & {
  multiple: true;
  value?: readonly string[];
  onChange?: (value: string[]) => void;
  allowClear?: boolean;
};

export type ChipsProps = ChipsSingleProps | ChipsMultipleProps;

/**
 * شرائح الفلترة المركزية — بديل أزرار الفلترة المكتوبة يدويًا.
 * اللون النشط من --sc تلقائيًا، بدون أي prop لون.
 */
export default function Chips(props: ChipsProps) {
  const { items, className, ariaLabel = 'فلاتر' } = props;

  const isSelected = (optionValue: string) =>
    props.multiple ? (props.value ?? []).includes(optionValue) : props.value === optionValue;

  const toggle = (option: ChipOption) => {
    if (props.multiple) {
      const current = props.value ?? [];
      const next = current.includes(option.value)
        ? current.filter((v) => v !== option.value)
        : [...current, option.value];
      props.onChange?.(next);
      return;
    }
    const next = props.allowClear && props.value === option.value ? '' : option.value;
    props.onChange?.(next);
  };

  return (
    <div className={`bravo-chips${className ? ` ${className}` : ''}`} role="group" aria-label={ariaLabel}>
      {items.map((option) => (
        <Chip
          key={option.value}
          active={isSelected(option.value)}
          count={option.count}
          icon={option.icon}
          disabled={option.disabled}
          onClick={() => toggle(option)}
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}
