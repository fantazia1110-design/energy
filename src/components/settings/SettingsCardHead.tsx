'use client';

import React from 'react';
import { Palette, type LucideIcon } from 'lucide-react';

/**
 * رأس بطاقات الإعدادات الموحّد: نفس رأس FormCard (مربع أيقونة بلون القسم + عنوان + وصف + أزرار).
 * يُستخدم داخل <CardShell> بدل رؤوس card-header المكتوبة يدويًا.
 */
export default function SettingsCardHead({
  icon,
  title,
  subtitle,
  actions,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const Icon = icon ?? Palette;
  return (
    <div className="card-header form-card-head flex items-center justify-between gap-4">
      <div className="form-card-head-text flex items-center gap-3 min-w-0">
        <div className="form-card-head-icon">
          <Icon size={20} strokeWidth={2.3} className="text-[color:var(--sys-surface)]" />
        </div>
        <div className="min-w-0">
          <h2 className="form-card-head-title break-words leading-snug">{title}</h2>
          {subtitle && <p className="form-card-head-sub break-words leading-relaxed">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="form-card-head-actions">{actions}</div>}
    </div>
  );
}
