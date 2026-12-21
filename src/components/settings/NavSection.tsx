'use client';
import { P } from '../../design/system/palette';
import { RangeInput, ColorInput } from '@/design/primitives/field/ChoiceFields';

import React from 'react';
import { useDesign } from '@/components/providers/DesignProvider';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';

import SettingsCardHead from './SettingsCardHead';
/**
 * قسم «القوائم»: لون العنصر النشط، خلفية الهوفر، واستدارة عناصر القائمة الجانبية.
 * الاستدارة والهوفر مقيّدان بـ data-ds-nav-* فلا يتغير شيء قبل أن يختار المستخدم.
 * لون العنصر النشط مقيّد بـ data-ds-nav-active، لأن القاعدة الغالبة اليوم
 * (.sidebar .nav-item في 13-pricing-result-sidebar.css) تفرض أبيض بـ!important.
 */
export function NavSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;

  const setActiveColor = (v: string) => updateActive({ colors: { ...active.colors, navActive: v }, effects: { ...effects, navActiveCustom: true } });
  const setHoverColor = (v: string) => updateActive({ effects: { ...effects, navHoverColor: v, navHoverCustom: true } });
  const setRadius = (v: number) => updateActive({ effects: { ...effects, navRadius: v > 0 ? `${v}px` : '' } });
  const radiusValue = parseInt(String(effects.navRadius || '0'), 10) || 0;

  return (
    <CardShell data-testid="nav-section">
      <SettingsCardHead title="التصميم — القوائم" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">لون العنصر النشط</span>
          <ColorInput value={toHex(active.colors.navActive ?? P['6d28d9'])}
            onChange={(v) => setActiveColor(v)} ariaLabel="لون العنصر النشط" />
          <code className="text-xs opacity-70">{effects.navActiveCustom ? 'مخصص' : 'الأصل'}</code>
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">خلفية عنصر القائمة عند الهوفر</span>
          <ColorInput value={toHex(effects.navHoverColor || P['f1f5f9'])}
            onChange={(v) => setHoverColor(v)} ariaLabel="خلفية الهوفر في القائمة" />
          <code className="text-xs opacity-70">{effects.navHoverCustom ? 'مخصص' : 'الأصل'}</code>
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">استدارة عناصر القائمة</span>
          <RangeInput min={0} max={24} step={2} value={radiusValue}
            onChange={(v) => setRadius(Number(v))} ariaLabel="استدارة عناصر القائمة" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{radiusValue ? `${radiusValue}px` : 'الأصل'}</code>
        </label>
        <p className="text-xs opacity-70">0 = استدارة كل عنصر كما هي اليوم.</p>
      </div>
      <div className="card-footer flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, navRadius: '', navHoverColor: '', navHoverCustom: false, navActiveCustom: false } })}>
          إرجاع القوائم للأصل
        </Button>
      </div>
    </CardShell>
  );
}

function toHex(value: string): string {
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return value.startsWith('#') ? value : P['6d28d9'];
  const [r, g, b] = m[1].split(',').map((n) => Math.round(Number(n.trim())));
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export default NavSection;
