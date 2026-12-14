'use client';

import React from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { TabBar, TabItem } from '@/design/primitives/TabBar';

export interface FormTab {
  id: string;
  label: string;
  icon?: LucideIcon;
  /** حالة الحقول المطلوبة في التبويب — true يعني متعمّر */
  required?: boolean[];
}

/**
 * تبويبات الفورم: أيقونة + عدّاد الناقص + علامة اكتمال — بتأثير وقوف الشارة.
 * البنية من `TabBar` (نفس شريط كل الصفحات)، والزيادة الوحيدة هنا شارة الحالة.
 */
export default function FormTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: FormTab[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <TabBar>
      {tabs.map((tab) => {
        const missing = (tab.required ?? []).filter((ok) => !ok).length;
        const total = (tab.required ?? []).length;
        const done = total > 0 && missing === 0;
        const Icon = tab.icon;
        const isActive = active === tab.id;

        return (
          <TabItem
            key={tab.id}
            active={isActive}
            className={done ? 'done' : undefined}
            icon={Icon ? <Icon className="form-tab-icon" size={18} strokeWidth={2.4} /> : null}
            label={tab.label}
            description={total > 0 ? (done ? 'كل الحقول المطلوبة مكتملة' : `متبقي ${missing} من ${total} حقول مطلوبة`) : undefined}
            onClick={() => onChange(tab.id)}
            trailing={
              total > 0 ? (
                <span className="form-tab-state" title={done ? 'مكتمل' : `متبقي ${missing} من ${total} حقول مطلوبة`} aria-hidden="true">
                  {done ? <Check size={15} strokeWidth={3.4} /> : missing}
                </span>
              ) : null
            }
          />
        );
      })}
    </TabBar>
  );
}
