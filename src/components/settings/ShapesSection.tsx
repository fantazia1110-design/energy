'use client';

import React from 'react';
import { RangeInput, ColorInput } from '@/design/primitives/field/ChoiceFields';
import { useDesign } from '@/components/providers/DesignProvider';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';

import SettingsCardHead from './SettingsCardHead';
/**
 * قسم «الأشكال»: معامل استدارة المكوّنات (بطاقات، حقول، قوائم) عبر --ds-radius-scale.
 * الافتراضي 1 = المظهر الحالي بالحرف. أزرار لها تحكمها، والنوافذ كذلك.
 */
export function ShapesSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const pct = Math.round(Number((effects as unknown as { radiusScale?: string }).radiusScale ?? '1') * 100);
  const set = (v: number) => updateActive({ effects: { ...effects, radiusScale: String(v / 100) } as typeof effects });

  return (
    <CardShell data-testid="shapes-section">
      <SettingsCardHead title="التصميم — الأشكال" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">استدارة المكوّنات</span>
          <RangeInput min={0} max={200} step={5} value={pct} onChange={(v) => set(Number(v))} ariaLabel="استدارة المكوّنات" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">تسري على البطاقات والحقول والقوائم. الأزرار لها تحكم مستقل، والنوافذ أيضًا. 100% = المظهر الحالي.</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <CardShell style={{ padding: 'var(--px-12) var(--px-18)' }}>بطاقة</CardShell>
          <input className="input" style={{ width: 160 }} defaultValue="حقل" />
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => set(100)}>إرجاع الأشكال للأصل</Button>
      </div>
    </CardShell>
  );
}

export default ShapesSection;
