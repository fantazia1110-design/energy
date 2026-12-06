'use client';

import React from 'react';

export interface ColorSwatchOption {
  value: string;
  label?: string;
}

/** يقبل ألوانًا كنصوص أو كائنات (قيمة + اسم للقارئ الصوتي). */
export type ColorSwatchInput = string | ColorSwatchOption;

export interface ColorSwatchesProps {
  colors: ReadonlyArray<ColorSwatchInput>;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  /** تسمية المجموعة للقارئ الصوتي */
  ariaLabel?: string;
  className?: string;
  /**
   * `default` = مربّعات صغيرة بإطار --sc للمختار.
   * `quality` = مربّعات var(--p-px-30) زوايا var(--p-px-10) بإطار داكن وهالة بلون اللون المختار
   * (نفس شكل منتقي لون الجودة في شاشات التركيبات — مطابقة بكسل 1:1).
   */
  variant?: 'default' | 'quality';
}

function toOption(item: ColorSwatchInput): ColorSwatchOption {
  return typeof item === 'string' ? { value: item } : item;
}

/**
 * شبكة الألوان المركزية — بديل CAT_PALETTE المكرر في الشاشات.
 * اللون المختار يأخذ إطار --sc، والباقي إطار --border.
 */
export default function ColorSwatches({
  colors,
  value,
  onChange,
  disabled,
  ariaLabel = 'اختيار لون',
  className,
  variant = 'default',
}: ColorSwatchesProps) {
  return (
    <div
      className={`bravo-color-grid${variant === 'quality' ? ' is-quality' : ''}${className ? ` ${className}` : ''}`}
      role="group"
      aria-label={ariaLabel}
    >
      {colors.map(toOption).map((option) => {
        const selected = (value ?? '').toLowerCase() === option.value.toLowerCase();
        return (
          <button
            key={option.value}
            type="button"
            className={`bravo-color-tile${variant === 'quality' ? ' is-quality' : ''}${selected ? ' is-selected' : ''}`}
            style={{ background: option.value, ...(variant === 'quality' ? { ['--swatch-color' as string]: option.value } : {}) }}
            aria-label={option.label ?? option.value}
            aria-pressed={selected}
            title={option.label ?? option.value}
            disabled={disabled}
            onClick={() => onChange?.(option.value)}
          />
        );
      })}
    </div>
  );
}
