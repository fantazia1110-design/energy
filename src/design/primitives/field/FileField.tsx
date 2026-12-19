'use client';

import React from 'react';
import Field, { FieldLabel } from './Field';

/**
 * حقل رفع ملف — نفس بنية Field/TextField (label + عنصر تحكم) لكن لنوع file.
 * لا يوجد قالب مركزي له لأن المتصفحات تعرض زر اختيار الملف بنفسها؛
 * هنا فقط نوحّد الـlabel والرسالة والغلاف.
 */
export default function FileField({
  label,
  id,
  name,
  accept,
  required,
  disabled,
  className,
  onChange,
}: {
  label?: React.ReactNode;
  id?: string;
  name?: string;
  accept?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  onChange?: (file: File | null) => void;
}) {
  return (
    <div className={`input-group${className ? ` ${className}` : ''}`}>
      {label && <FieldLabel label={label} htmlFor={id} required={required} />}
      <input
        id={id}
        name={name}
        type="file"
        className="input"
        accept={accept}
        required={required}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.files?.[0] ?? null)}
      />
    </div>
  );
}
