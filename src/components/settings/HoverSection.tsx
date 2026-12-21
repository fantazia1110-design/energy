'use client';
import { P } from '../../design/system/palette';
import { RangeInput, ColorInput } from '@/design/primitives/field/ChoiceFields';

import React from 'react';
import { useDesign } from '@/components/providers/DesignProvider';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';
import Select from '@/design/primitives/field/Select';

import SettingsCardHead from './SettingsCardHead';
/**
 * قسم «الهوفر» في الإعدادات: قوة حركة الهوفر، سرعة الاستجابة، ولون خلفية الهوفر.
 * كل القيم تذهب إلى نظام الثيمات المركزي (DesignProvider → applyThemeTokens).
 * الافتراضي = المظهر الحالي بالحرف: معامل الحركة 1، والسرعات 0.18s / 0.28s.
 */
const SPEEDS: { id: string; label: string; fast: string; normal: string }[] = [
  { id: 'fast', label: 'سريع', fast: '0.10s cubic-bezier(0.4, 0, 0.2, 1)', normal: '0.16s cubic-bezier(0.4, 0, 0.2, 1)' },
  { id: 'normal', label: 'عادي (افتراضي)', fast: '0.18s cubic-bezier(0.4, 0, 0.2, 1)', normal: '0.28s cubic-bezier(0.4, 0, 0.2, 1)' },
  { id: 'slow', label: 'بطيء', fast: '0.30s cubic-bezier(0.4, 0, 0.2, 1)', normal: '0.45s cubic-bezier(0.4, 0, 0.2, 1)' },
];

export function HoverSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const scale = Number(effects.hoverScale ?? '1');
  const pct = Math.round(scale * 100);
  const currentSpeed = SPEEDS.find((s) => s.fast === effects.transitionFast)?.id ?? 'custom';

  const setScale = (value: number) => {
    updateActive({ effects: { ...effects, hoverScale: String(value / 100) } });
  };
  const setSpeed = (id: string) => {
    const s = SPEEDS.find((x) => x.id === id);
    if (!s) return;
    updateActive({ effects: { ...effects, transitionFast: s.fast, transitionNormal: s.normal } });
  };
  const setHoverBg = (value: string) => {
    updateActive({ colors: { ...active.colors, surfaceHover: value } });
  };

  return (
    <CardShell data-testid="hover-section">
      <SettingsCardHead title="التصميم — الهوفر" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">قوة حركة الهوفر</span>
          <RangeInput min={0} max={200} step={5} value={pct}
            onChange={(v) => setScale(Number(v))}
            ariaLabel="قوة حركة الهوفر"
            className="flex-1"
          />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">0% = بدون ارتفاع، 100% = المظهر الحالي، 200% = ضعف الحركة.</p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">سرعة الاستجابة</span>
          <Select
            value={currentSpeed}
            onChange={setSpeed}
            ariaLabel="سرعة الاستجابة"
            options={[
              ...(currentSpeed === 'custom'
                ? [{ value: 'custom', label: `مخصص (${(effects.transitionFast || '').split(' ')[0]})` }]
                : []),
              ...SPEEDS.map((s) => ({ value: s.id, label: s.label })),
            ]}
          />
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">لون خلفية الهوفر</span>
          <ColorInput
            value={String(active.colors.surfaceHover ?? P['f8fafc'])}
            onChange={(v) => setHoverBg(v)}
            ariaLabel="لون خلفية الهوفر"
          />
          <code className="text-xs opacity-70">{String(active.colors.surfaceHover ?? '')}</code>
        </label>

        <div className="flex items-center gap-3 dsr-control border p-3" style={{ borderColor: 'var(--border)' }}>
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <Button type="button" variant="primary" size="sm" style={{ background: 'var(--btn-primary)' }}>زر</Button>
          <CardShell style={{ padding: 'var(--px-10) var(--px-16)' }}>بطاقة</CardShell>
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, hoverScale: '1', transitionFast: SPEEDS[1].fast, transitionNormal: SPEEDS[1].normal } })}>
          إرجاع الهوفر للأصل
        </Button>
      </div>
    </CardShell>
  );
}

export default HoverSection;
