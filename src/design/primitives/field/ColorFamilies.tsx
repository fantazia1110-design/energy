'use client';

import React from 'react';

export interface ColorFamily {
  /** اسم العائلة (فاتح، أساسي، داكن…) */
  name: string;
  /** درجات اللون داخل العائلة */
  shades: ReadonlyArray<string>;
}

export interface ColorFamiliesProps {
  families: ReadonlyArray<ColorFamily>;
  value?: string;
  onChange?: (value: string) => void;
  /** تسمية المجموعة للقارئ الصوتي */
  ariaLabel?: string;
  className?: string;
}

/**
 * مجموعات الألوان المركزية (اسم عائلة + درجاته) — بديل شبكة الألوان
 * المكتوبة يدويًا في نماذج المواد الخام. الشكل مطابق للقديم بكسل 1:1:
 * دوائر var(--p-px-32)، المختار إطار أسود + حلقة بيضاء + هالة بلون اللون.
 */
export default function ColorFamilies({
  families,
  value,
  onChange,
  ariaLabel = 'اختيار لون',
  className,
}: ColorFamiliesProps) {
  const selectedValue = (value ?? '').toLowerCase();
  return (
    <div className={`bravo-color-families${className ? ` ${className}` : ''}`} role="group" aria-label={ariaLabel}>
      {families.map((family) => (
        <div key={family.name} className="bravo-color-family">
          <span className="bravo-color-family-name">{family.name}</span>
          <div className="bravo-color-family-shades">
            {family.shades.map((shade) => {
              const selected = selectedValue === shade.toLowerCase();
              return (
                <button
                  key={shade}
                  type="button"
                  onClick={() => onChange?.(shade)}
                  title={`${family.name} ${shade}`}
                  aria-label={`${family.name} ${shade}`}
                  aria-pressed={selected}
                  className={`bravo-color-family-tile${selected ? ' is-selected' : ''}`}
                  style={{ background: shade, ...(selected ? { ['--swatch-color' as string]: shade } : {}) }}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
