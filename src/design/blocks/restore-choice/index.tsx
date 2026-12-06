'use client';

import React from 'react';
import { Button } from '@/design/primitives/Button';
import type { RestoreChoiceProps } from './restore-choice.types';
import {
  choiceStyle,
  iconStyle,
  labelStyle,
  titleStyle,
  warningStyle,
} from './restore-choice.palette';

/**
 * كتلة «طريقة الاسترداد» — المرجع الوحيد لشكل الخيارين (merge / replace)
 * في نافذتي استيراد المواد الخام والموردين.
 *
 * الشكل مملوك للكتلة؛ البيانات والأيقونات والنصوص وهوية اللون من المستضيف.
 */
export default function RestoreChoice({
  options,
  value,
  onChange,
  label = 'طريقة الاسترداد:',
  warning,
  warningFor = 'replace',
  accent,
  className,
}: RestoreChoiceProps) {
  return (
    <div className={className || undefined}>
      <p className="text-sm font-black mb-2" style={labelStyle()}>{label}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((opt) => {
          const selected = value === opt.id;
          return (
            <Button
              bare
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className="rm-restore-choice"
              style={choiceStyle(selected, accent)}
            >
              <span className="rm-restore-icon" style={iconStyle(selected, accent)}>{opt.icon}</span>
              <span className="rm-restore-texts">
                <span className="rm-restore-title" style={titleStyle(selected, accent)}>{opt.title}</span>
                <span className="rm-restore-desc">{opt.desc}</span>
              </span>
            </Button>
          );
        })}
      </div>
      {warning && value === warningFor && (
        <p className="mt-2 text-xs font-bold" style={warningStyle(accent)}>{warning}</p>
      )}
    </div>
  );
}
