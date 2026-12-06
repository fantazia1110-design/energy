'use client';

import React from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { Button } from '@/design/primitives/Button';

export interface FormTab {
  id: string;
  label: string;
  icon?: LucideIcon;
  /** حالة الحقول المطلوبة في التبويب — true يعني متعمّر */
  required?: boolean[];
}

/** تبويبات الفورم: أيقونة + عدّاد الناقص + علامة اكتمال — بتأثير وقوف الشارة */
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
    <div className="form-tabs" role="tablist">
      {tabs.map((tab) => {
        const missing = (tab.required ?? []).filter((ok) => !ok).length;
        const total = (tab.required ?? []).length;
        const done = total > 0 && missing === 0;
        const Icon = tab.icon;
        const isActive = active === tab.id;

        return (
          <Button
            bare
            key={tab.id}
            type="button"
            role="tab"
            ariaSelected={isActive}
            className={`form-tab${isActive ? ' active' : ''}${done ? ' done' : ''}`}
            onClick={() => onChange(tab.id)}
          >
            {Icon && <Icon className="form-tab-icon" size={18} strokeWidth={2.4} />}
            <span className="form-tab-label">{tab.label}</span>
            {total > 0 && (
              <span className="form-tab-state" aria-hidden="true">
                {done ? <Check size={15} strokeWidth={3.4} /> : missing}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );
}