'use client';

import React from 'react';
import { RangeInput, ColorInput } from '@/design/primitives/field/ChoiceFields';
import { useDesign } from '@/components/providers/DesignProvider';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';

import SettingsCardHead from './SettingsCardHead';
/**
 * قسم «التوهج»: حجم توهج الشارات والأزرار والحدود المضيئة.
 * يمر عبر --ds-glow-scale (افتراضي 1 = المظهر الحالي بالحرف).
 * لا يغيّر سلّم الظلال (له تحكمه الخاص)، فقط أطوال ظلال الشارات والتوهجات.
 */
export function GlowSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const pct = Math.round(Number(effects.glowScale ?? '1') * 100);
  const setGlow = (value: number) => updateActive({ effects: { ...effects, glowScale: String(value / 100) } });

  return (
    <CardShell data-testid="glow-section">
      <SettingsCardHead title="التصميم — التوهج" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">حجم التوهج</span>
          <RangeInput min={0} max={200} step={5} value={pct}
            onChange={(v) => setGlow(Number(v))}
            ariaLabel="حجم التوهج" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">0% = بلا توهج، 100% = المظهر الحالي، 200% = توهج أوسع.</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <span className="badge badge-green">شارة خضراء</span>
          <span className="badge badge-blue">شارة زرقاء</span>
          <span className="badge badge-amber">شارة صفراء</span>
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, glowScale: '1' } })}>إرجاع التوهج للأصل</Button>
      </div>
    </CardShell>
  );
}

export default GlowSection;
