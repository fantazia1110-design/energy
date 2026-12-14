'use client';

import React, {useLayoutEffect, useRef} from 'react';
import {registerFieldLayout} from './field-layout';
import type { LucideIcon } from 'lucide-react';
import { fieldIconFor, labelHasIcon } from '@/design/system/field-icons';

/**
 * حقل إدخال موحّد — الشكل الوحيد لأي حقل في البرنامج، جوه صفحة فورم أو نافذة منبثقة:
 * label (+ أيقونة نوع الحقل) + عنصر التحكم + رسالة مساعدة أو خطأ.
 *
 * الأيقونة: لو الـ label نص عادي بتتحدد تلقائيًا من نوع الحقل عبر
 * src/design/system/field-icons.ts، ولو محتاج أيقونة معيّنة مرّر `icon`.
 * الصندوق نفسه (field-3d-icon) وشكل الـ label والمساعدة مصدرهم form-system.css.
 */
/**
 * عنوان الحقل — الشكل الوحيد لأي label في البرنامج.
 * Field بيستخدمه، وأي مكان عنده عنوان لسطر أزرار أو مجموعة اختيارات بيستخدمه كمان
 * (plain بيسيب المحتوى زي ما هو من غير غلاف truncate).
 */
export function FieldLabel({
  label,
  htmlFor,
  icon,
  required,
  className,
  plain,
  title,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  icon?: LucideIcon;
  required?: boolean;
  className?: string;
  plain?: boolean;
  title?: string;
}) {
  return (
    <label className={`input-label${className ? ` ${className}` : ''}`} htmlFor={htmlFor} title={title}>
      {icon && (
        <span className="field-3d-icon" aria-hidden>
          {React.createElement(icon, { size: 15 })}
        </span>
      )}
      {plain ? label : <span className="truncate">{label}</span>}
      {required && <span className="form-req" aria-hidden>*</span>}
    </label>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  required,
  hint,
  icon,
  children,
  className,
  labelClassName,
}: {
  /** نص الـ label — أو أي عنصر، ساعتها بتحط الأيقونة بنفسك بـ <FieldIcon> */
  label?: React.ReactNode;
  htmlFor?: string;
  /** نص الخطأ — يظهر أحمر ويلوّن الحقل */
  error?: React.ReactNode;
  required?: boolean;
  /** رسالة مساعدة تحت الحقل */
  hint?: React.ReactNode;
  /** أيقونة نوع الحقل — لو فاضية بتتحدد من نص الـ label */
  icon?: LucideIcon;
  /** عنصر التحكم (input / select / <FieldAddon> / مكوّن) */
  children: React.ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  /* الأيقونة: من الـ prop، أو نوع الحقل من نص الـ label، أو محايدة — نفس الصندوق دايمًا.
     لو الـ label جواه <FieldIcon> بنسيبها زي ما هي. */
  const fieldRef=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{const parent=fieldRef.current?.parentElement;if(parent)return registerFieldLayout(parent);},[]);
  const Icon = icon ?? (labelHasIcon(label) ? undefined : fieldIconFor(label));

  return (
    <div ref={fieldRef} className={`input-group${className ? ` ${className}` : ''}`}>
      {label && (
        <FieldLabel label={label} htmlFor={htmlFor} icon={Icon} required={required} className={labelClassName} />
      )}
      {children}
      {error && (
        <p className="input-error text-sm mt-1 flex items-center gap-1.5">
          <span aria-hidden>⚠</span>
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="field-hint text-sm mt-1 flex items-center gap-1.5">
          <span aria-hidden style={{ opacity: .7 }}>ⓘ</span>
          {hint}
        </p>
      )}
    </div>
  );
}

export default Field;
