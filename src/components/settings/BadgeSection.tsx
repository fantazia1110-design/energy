'use client';

import React from 'react';
import { RangeInput, ColorInput } from '@/design/primitives/field/ChoiceFields';
import { useDesign } from '@/components/providers/DesignProvider';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';
import Select from '@/design/primitives/field/Select';

import SettingsCardHead from './SettingsCardHead';
/**
 * قسم «الشارات»: حجم الشارة (حشو + خط + ارتفاع معًا) واستدارتها.
 * الحجم يمر عبر --ds-badge-size-scale على مقاسات الشارة الموحّدة في tokens.css.
 * الاستدارة تكتب --ds-badge-radius مباشرة (توكن غير متنازع عليه)، والافتراضي يرجّعه لـ--ds-shape-radius.
 */
const SHAPES: { id: string; label: string; value: string }[] = [
  { id: 'default', label: 'افتراضي (يتبع استدارة العناصر)', value: '' },
  { id: 'soft', label: 'ناعم var(--p-px-10)', value: 'var(--p-px-10)' },
  { id: 'square', label: 'مربع', value: 'var(--p-px-4)' },
  { id: 'pill', label: 'بيضاوي كامل', value: 'var(--p-px-999)' },
];

export function BadgeSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const pct = Math.round(Number(effects.badgeSizeScale ?? '1') * 100);
  const currentShape = SHAPES.find((s) => s.value === (effects.badgeRadius ?? ''))?.id ?? 'default';

  const setSize = (v: number) => updateActive({ effects: { ...effects, badgeSizeScale: String(v / 100) } });
  const setShape = (id: string) => {
    const s = SHAPES.find((x) => x.id === id);
    updateActive({ effects: { ...effects, badgeRadius: s ? s.value : '' } });
  };

  return (
    <CardShell data-testid="badge-section">
      <SettingsCardHead title="التصميم — الشارات" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">حجم الشارة</span>
          <RangeInput min={70} max={150} step={5} value={pct}
            onChange={(v) => setSize(Number(v))} ariaLabel="حجم الشارة" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">100% = المظهر الحالي. يغيّر الحشو وحجم الخط والارتفاع معًا على كل الشارات.</p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">استدارة الشارة</span>
          <Select
            value={currentShape}
            onChange={setShape}
            ariaLabel="استدارة الشارة"
            options={SHAPES.map((s) => ({ value: s.id, label: s.label }))}
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <span className="badge badge-success">مدفوع</span>
          <span className="badge badge-warning">معلّق</span>
          <span className="badge badge-error">متأخر</span>
          <span className="badge badge-info">جديد</span>
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, badgeSizeScale: '1', badgeRadius: '' } })}>إرجاع الشارات للأصل</Button>
      </div>
    </CardShell>
  );
}

export default BadgeSection;
