'use client';
import { P } from '../../design/system/palette';

import React, { useEffect, useState } from 'react';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';
import Select from '@/design/primitives/field/Select';
import { RangeInput } from '@/design/primitives/field/ChoiceFields';
import { applyButtonScale, saveButtonScale, type ButtonScale } from '@/lib/button-scale';
import { applyShadowLevel, saveShadowLevel, type ShadowLevel } from '@/lib/shadow-scale';
import { applyDensity, saveDensity } from '@/lib/density';
import { applyFontScale, saveFontScale } from '@/lib/font-scale';
import { useDesign } from '@/components/providers/DesignProvider';
import { DEFAULT_THEME } from '@/lib/design-tokens';
import { loadShadowLevel, SHADOW_LEVELS } from '@/lib/shadow-scale';
import { loadDensity } from '@/lib/density';
import { loadFontScale } from '@/lib/font-scale';
import { setCurrencyStyle, useCurrencyStyle } from '@/lib/currency-style';
import SettingsCardHead from './SettingsCardHead';
import {
  DEFAULT_STYLE_CONTROLS, applyStyleControls, clampStyleControls, loadStyleControls, saveStyleControls, type StyleControls,
} from '@/lib/style-controls';

interface Preset { id: string; label: string; btn: ButtonScale; shadow: ShadowLevel; density: number; font: number; style: StyleControls }
const PRESETS: Preset[] = [
  { id: 'default', label: 'افتراضي (الشكل الحالي)', btn: { sm: 36, md: 48, lg: 56, radius: 10 }, shadow: 3, density: 1, font: 1, style: DEFAULT_STYLE_CONTROLS },
  { id: 'pro', label: 'احترافي', btn: { sm: 34, md: 44, lg: 52, radius: 8 }, shadow: 2, density: 1, font: 1, style: { ...DEFAULT_STYLE_CONTROLS, borderWidth: 1 } },
  { id: 'compact', label: 'مدمج', btn: { sm: 30, md: 38, lg: 46, radius: 8 }, shadow: 2, density: 0.85, font: 0.95, style: { ...DEFAULT_STYLE_CONTROLS, iconScale: 0.9, motionScale: 0.7 } },
  { id: 'luxury', label: 'فاخر', btn: { sm: 38, md: 52, lg: 60, radius: 16 }, shadow: 4, density: 1.1, font: 1.05, style: { ...DEFAULT_STYLE_CONTROLS, fontWeight: 'bold', iconScale: 1.1, motionScale: 1.3 } },
];

/** لوحة التحكم الشاملة: خط/وزن/حدود/أيقونات/حركة + شكل العملة + presets + إعادة ضبط. معاينة فورية وحفظ في الإعدادات. */
export function StyleControlsSection() {
  const [c, setC] = useState<StyleControls>(DEFAULT_STYLE_CONTROLS);
  const [saved, setSaved] = useState<StyleControls>(DEFAULT_STYLE_CONTROLS);
  const [msg, setMsg] = useState('');
  const currency = useCurrencyStyle();
  const { active, updateActive } = useDesign();
  const [shadow, setShadow] = useState<ShadowLevel>(3);
  const [density, setDensity] = useState(1);
  const [font, setFont] = useState(1);
  useEffect(() => { let a = true; void Promise.all([loadShadowLevel(), loadDensity(), loadFontScale()]).then(([sh, de, fo]) => { if (a) { setShadow(sh); setDensity(de); setFont(fo); } }); return () => { a = false; }; }, []);
  const effects = active.effects as unknown as { radiusScale?: string; hoverScale?: string };
  const radiusPct = Math.round(Number(effects.radiusScale ?? '1') * 100);
  const hoverPct = Math.round(Number(effects.hoverScale ?? '1') * 100);
  const setEffect = (patch: Record<string, string>) => updateActive({ effects: { ...active.effects, ...patch } as typeof active.effects });
  const setColor = (key: 'primary' | 'accent', value: string) => updateActive({ colors: { ...active.colors, [key]: value } });

  useEffect(() => { let a = true; void loadStyleControls().then((v) => { if (a) { setC(v); setSaved(v); } }); return () => { a = false; }; }, []);

  const set = (patch: Partial<StyleControls>) => { const n = clampStyleControls({ ...c, ...patch }); setC(n); applyStyleControls(n); setMsg(''); };
  const dirty = JSON.stringify(c) !== JSON.stringify(saved);

  const applyPreset = async (p: Preset) => {
    applyButtonScale(p.btn); applyShadowLevel(p.shadow); applyDensity(p.density); applyFontScale(p.font);
    setC(p.style); applyStyleControls(p.style); setShadow(p.shadow); setDensity(p.density); setFont(p.font);
    updateActive({ effects: { ...active.effects, radiusScale: '1', hoverScale: '1' } as typeof active.effects, colors: { ...active.colors, primary: DEFAULT_THEME.colors.primary, accent: DEFAULT_THEME.colors.accent } });
    const ok = (await Promise.all([saveButtonScale(p.btn), saveShadowLevel(p.shadow), saveDensity(p.density), saveFontScale(p.font), saveStyleControls(p.style)])).every(Boolean);
    setSaved(p.style);
    setMsg(`${ok ? 'تم تطبيق وحفظ' : 'تم التطبيق (حفظ محلي فقط)'}: ${p.label}`);
  };
  const save = async () => { const ok = (await Promise.all([saveStyleControls(c), saveShadowLevel(shadow), saveDensity(density), saveFontScale(font)])).every(Boolean); if (ok) setSaved(c); setMsg(ok ? 'تم الحفظ' : 'تم الحفظ على هذا الجهاز فقط'); };

  return (
    <CardShell data-testid="style-controls-section">
      <SettingsCardHead title="لوحة التحكم الشاملة في الشكل" />
      <div className="card-body space-y-4">
        <div className="flex flex-wrap items-center gap-2" data-testid="style-presets">
          <span className="text-sm font-bold">قوالب جاهزة:</span>
          {PRESETS.map((p) => <Button key={p.id} variant="outline" size="sm" onClick={() => void applyPreset(p)}>{p.label}</Button>)}
        </div>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>عائلة الخط</span>
          <Select
            native
            className="w-full"
            value={c.fontFamily}
            onChange={(v) => set({ fontFamily: v as StyleControls['fontFamily'] })}
            ariaLabel="عائلة الخط"
            options={[
              { value: 'default', label: 'Tajawal (الافتراضي)' },
              { value: 'system', label: 'خط النظام' },
              { value: 'tahoma', label: 'Tahoma' },
            ]}
          />
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>وزن الخط</span>
          <Select
            native
            className="w-full"
            value={c.fontWeight}
            onChange={(v) => set({ fontWeight: v as StyleControls['fontWeight'] })}
            ariaLabel="وزن الخط"
            options={[
              { value: 'default', label: 'افتراضي' },
              { value: 'light', label: 'أخف' },
              { value: 'bold', label: 'أثقل' },
            ]}
          />
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>سُمك الحدود</span>
          <RangeInput min={0} max={3} step={0.5} value={c.borderWidth} onChange={(v) => set({ borderWidth: Number(v) })} ariaLabel="سُمك الحدود" />
          <span className="text-center">{c.borderWidth ? `${c.borderWidth}px` : 'افتراضي'}</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>حجم الأيقونات</span>
          <RangeInput min={70} max={140} value={Math.round(c.iconScale * 100)} onChange={(v) => set({ iconScale: Number(v) / 100 })} ariaLabel="حجم الأيقونات" />
          <span className="text-center">{Math.round(c.iconScale * 100)}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>سرعة الحركات</span>
          <RangeInput min={0} max={200} value={Math.round(c.motionScale * 100)} onChange={(v) => set({ motionScale: Number(v) / 100 })} ariaLabel="سرعة الحركات" />
          <span className="text-center">{c.motionScale === 0 ? 'بدون' : `${Math.round(c.motionScale * 100)}%`}</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>استدارة المكوّنات</span>
          <RangeInput min={0} max={200} step={5} value={radiusPct} onChange={(v) => setEffect({ radiusScale: String(Number(v) / 100) })} ariaLabel="استدارة المكوّنات" />
          <span className="text-center">{radiusPct}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>مستوى الظل</span>
          <RangeInput min={1} max={SHADOW_LEVELS.length} value={shadow} onChange={(v) => { const l = Number(v) as ShadowLevel; setShadow(l); applyShadowLevel(l); }} ariaLabel="مستوى الظل" />
          <span className="text-center">{shadow}</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>التباعد</span>
          <RangeInput min={70} max={140} value={Math.round(density * 100)} onChange={(v) => { setDensity(Number(v) / 100); applyDensity(Number(v) / 100); }} ariaLabel="التباعد" />
          <span className="text-center">{Math.round(density * 100)}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>حجم الخط</span>
          <RangeInput min={80} max={130} value={Math.round(font * 100)} onChange={(v) => { setFont(Number(v) / 100); applyFontScale(Number(v) / 100); }} ariaLabel="حجم الخط" />
          <span className="text-center">{Math.round(font * 100)}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>قوة حركة الهوفر</span>
          <RangeInput min={0} max={200} step={10} value={hoverPct} onChange={(v) => setEffect({ hoverScale: String(Number(v) / 100) })} ariaLabel="قوة حركة الهوفر" />
          <span className="text-center">{hoverPct}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>شفافية العنصر المعطّل</span>
          <RangeInput min={0} max={90} step={5} value={Math.round(c.disabledOpacity * 100)} onChange={(v) => set({ disabledOpacity: Number(v) / 100 })} ariaLabel="شفافية العنصر المعطّل" />
          <span className="text-center">{c.disabledOpacity ? `${Math.round(c.disabledOpacity * 100)}%` : 'افتراضي'}</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr] items-center gap-3 text-sm font-bold">
          <span>الألوان</span>
          <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">الأساسي <input type="color" value={active.colors.primary} onChange={(e) => setColor('primary', e.target.value)} aria-label="اللون الأساسي" /></label>
          <label className="flex items-center gap-2">المميّز <input type="color" value={active.colors.accent} onChange={(e) => setColor('accent', e.target.value)} aria-label="اللون المميّز" /></label>
          <label className="flex items-center gap-2">الخطأ <input type="color" value={c.errorColor || P['dc2626']} onChange={(e) => set({ errorColor: e.target.value })} aria-label="لون الخطأ" /></label>
          <Button variant="outline" size="sm" onClick={() => set({ errorColor: '' })}>الخطأ للأصل</Button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr] items-center gap-3 text-sm font-bold">
          <span>شكل رمز العملة</span>
          <div className="flex items-center gap-3">
          <Button variant={currency === 'text' ? 'primary' : 'outline'} size="sm" onClick={() => setCurrencyStyle('text')}>نص صغير</Button>
          <Button variant={currency === 'badge' ? 'primary' : 'outline'} size="sm" onClick={() => setCurrencyStyle('badge')}>شارة</Button>
          </div>
        </div>
        <p className="text-xs opacity-70">الألوان لكل قسم وحالة، الزوايا، الظلال، حجم الخط، التباعد، شكل الأزرار والشارات والجداول في الأقسام تحت.</p>
      </div>
      <div className="card-footer flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={!dirty} onClick={() => void save()}>حفظ</Button>
        <Button variant="outline" onClick={() => void applyPreset(PRESETS[0])}>إعادة ضبط الكل</Button>
        {msg ? <span className="text-sm font-bold">{msg}</span> : null}
      </div>
    </CardShell>
  );
}
export default StyleControlsSection;
