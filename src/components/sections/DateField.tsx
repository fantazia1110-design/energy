'use client';

/**
 * حقل تاريخ بيظهر بالعربي: «٠٤ ديسمبر ٢٠٢٦».
 * القيمة اللي بتتبعت للـAPI تفضل yyyy-mm-dd، والاختيار نفسه من منتقي النظام
 * (input شفاف فوق الزر) عشان يشتغل على كل الأجهزة من غير مكتبة تقويم.
 */
import React, { useRef } from 'react';
import { Calendar } from 'lucide-react';

const pad = (n: number) => String(n).padStart(2, '0');

export const isoToLocal = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${y}-${pad(m)}-${pad(d)}`;
};

export const arabicDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('ar-EG-u-nu-latn', { day: '2-digit', month: 'long', year: 'numeric' });
};

export default function DateField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);

  const open = () => {
    const el = ref.current;
    if (!el) return;
    const anyEl = el as HTMLInputElement & { showPicker?: () => void };
    if (typeof anyEl.showPicker === 'function') {
      try {
        anyEl.showPicker();
        return;
      } catch {
        /* بعض المتصفحات بترفض showPicker بدون تفاعل مباشر — بنكمل بالضغط العادي */
      }
    }
    el.focus();
  };

  return (
    <div className="relative inline-flex items-center gap-1.5 rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-3 py-2 text-xs text-[color:var(--sys-text)]">
      <Calendar size={14} className="text-[color:var(--sys-text-3)]" />
      <span className="whitespace-nowrap tabular-nums">{arabicDate(value)}</span>
      <button type="button" onClick={open} className="absolute inset-0 h-full w-full cursor-pointer" aria-label={label || 'اختيار التاريخ'} />
      <input
        ref={ref}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        tabIndex={-1}
        aria-hidden
      />
    </div>
  );
}
