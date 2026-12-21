'use client';
import { P } from '../../design/system/palette';
import { RangeInput, ColorInput } from '@/design/primitives/field/ChoiceFields';

import React from 'react';
import { useDesign } from '@/components/providers/DesignProvider';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';

import SettingsCardHead from './SettingsCardHead';
/**
 * قسم «النوافذ والقوائم»: زوايا النوافذ والقوائم المنسدلة، ولون تعتيم الخلفية.
 * القيم تذهب إلى نظام الثيمات المركزي (DesignProvider → applyThemeTokens).
 * الافتراضي = المظهر الحالي بالحرف: معامل الزوايا 1، والتعتيم لا يعمل حتى يُغيّر.
 * ملاحظة: ظل النوافذ يتبع سلّم الظلال الموجود أصلًا (--ds-shadow)، فلا له تحكم منفصل.
 */
export function PopupSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const scale = Number(effects.popupRadiusScale ?? '1');
  const pct = Math.round(scale * 100);

  const setScale = (value: number) => updateActive({ effects: { ...effects, popupRadiusScale: String(value / 100) } });
  const setOverlay = (value: string) => updateActive({
    colors: { ...active.colors, modalOverlay: value },
    effects: { ...effects, overlayCustom: true },
  });
  const resetOverlay = () => updateActive({ effects: { ...effects, overlayCustom: false } });

  return (
    <CardShell data-testid="popup-section">
      <SettingsCardHead title="التصميم — النوافذ والقوائم" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">زوايا النوافذ والقوائم</span>
          <RangeInput min={0} max={200} step={5} value={pct}
            onChange={(v) => setScale(Number(v))}
            ariaLabel="زوايا النوافذ والقوائم" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">0% = زوايا حادة، 100% = المظهر الحالي، 200% = ضعف الاستدارة. تسري على النوافذ المنبثقة والقوائم المنسدلة والتلميحات فقط.</p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">تعتيم خلفية النافذة</span>
          <ColorInput value={toHex(active.colors.modalOverlay ?? P['rgba-2-6-23-0-5'])}
            onChange={(v) => setOverlay(v)} ariaLabel="تعتيم خلفية النافذة" />
          <code className="text-xs opacity-70">{effects.overlayCustom ? 'مخصص' : 'الأصل'}</code>
        </label>

        <div className="flex items-center gap-3 dsr-control border p-3" style={{ borderColor: 'var(--border)' }}>
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <div className="select-menu" style={{ padding: 'var(--px-8) var(--px-14)' }}>قائمة منسدلة</div>
          <div className="tooltip" style={{ padding: 'var(--px-6) var(--px-12)' }}>تلميح</div>
        </div>
      </div>
      <div className="card-footer flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, popupRadiusScale: '1', overlayCustom: false } })}>
          إرجاع النوافذ للأصل
        </Button>
        <Button variant="outline" onClick={resetOverlay}>إلغاء تعتيم مخصص</Button>
      </div>
    </CardShell>
  );
}

/** input[type=color] يحتاج #rrggbb — نحوّل أي rgba إلى أقرب لون صلب للمعاينة فقط. */
function toHex(value: string): string {
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return value.startsWith('#') ? value : P['020617'];
  const [r, g, b] = m[1].split(',').map((n) => Math.round(Number(n.trim())));
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export default PopupSection;
