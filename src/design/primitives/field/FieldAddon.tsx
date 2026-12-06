'use client';

import React from 'react';

/**
 * حقل مع شارة جوه — نفس field-addon في المواد الخام/الموردين:
 *
 *   [  input  (رمز العملة/الوحدة) ]
 *
 * الشكل كله في globals.css (.field-addon / .fa-input / .fa-currency).
 * استخدم addon لشارة عملة (CurrencyBadge) أو نص رمز الوحدة،
 * وبنفس اللون — لو مفيش لون بياخد --sc من القسم تلقائيًا.
 */
export function FieldAddon({
  children,
  addon,
  onAddonClick,
  error,
  className,
}: {
  /** عنصر الإدخال (input) */
  children: React.ReactNode;
  /** الشارة/الرمز/النص الموضوع جوه يسار الحقل */
  addon: React.ReactNode;
  onAddonClick?: () => void;
  error?: boolean;
  className?: string;
}) {
  return (
    <div className={`field-addon${error ? ' input-error' : ''}${className ? ` ${className}` : ''}`}>
      {children}
      {addon && (
        <span
          className="fa-currency"
          onClick={onAddonClick}
          role={onAddonClick ? 'button' : undefined}
          tabIndex={onAddonClick ? 0 : undefined}
          onKeyDown={onAddonClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onAddonClick(); } } : undefined}
        >
          {addon}
        </span>
      )}
    </div>
  );
}

export default FieldAddon;