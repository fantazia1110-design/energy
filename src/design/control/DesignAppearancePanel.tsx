'use client';

import React, { useEffect, useState } from 'react';
import { Palette, PaintBucket, SlidersHorizontal } from 'lucide-react';
import { useDesign } from '@/components/providers/DesignProvider';
import {
  DEFAULT_BUTTON_SCALE, applyButtonScale, clampScale, loadButtonScale, saveButtonScale, type ButtonScale,
} from '@/lib/button-scale';
import {
  DEFAULT_SHADOW_LEVEL, applyShadowLevel, clampShadowLevel, loadShadowLevel, saveShadowLevel, type ShadowLevel,
} from '@/lib/shadow-scale';
import {
  DEFAULT_DENSITY, applyDensity, clampDensity, loadDensity, saveDensity,
} from '@/lib/density';
import {
  DEFAULT_FONT_SCALE, applyFontScale, clampFontScale, loadFontScale, saveFontScale,
} from '@/lib/font-scale';
import {
  DEFAULT_STYLE_CONTROLS, applyStyleControls, clampStyleControls, loadStyleControls, saveStyleControls, type StyleControls,
} from '@/lib/style-controls';
import { RangeInput } from '@/design/primitives/field/ChoiceFields';
import ColorPickerField from '@/design/primitives/field/ColorPickerField';
import { ThemeCard } from '@/design/primitives/ThemeCard';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';
import { ColorsSection } from '@/components/settings/ColorsSection';
import { ColorSourceSection } from '@/components/settings/ColorSourceSection';
import { HoverSection } from '@/components/settings/HoverSection';
import { PopupSection } from '@/components/settings/PopupSection';
import { TableSection } from '@/components/settings/TableSection';
import { GlowSection } from '@/components/settings/GlowSection';
import { NavSection } from '@/components/settings/NavSection';
import { BadgeSection } from '@/components/settings/BadgeSection';
import { ShapesSection } from '@/components/settings/ShapesSection';
import { StyleControlsSection } from '@/components/settings/StyleControlsSection';

const BUTTON_FIELDS: { key: keyof ButtonScale; label: string; min: number; max: number }[] = [
  { key: 'sm', label: 'زر صغير (الجداول والهيدر)', min: 28, max: 48 },
  { key: 'md', label: 'زر متوسط (الافتراضي)', min: 36, max: 64 },
  { key: 'lg', label: 'زر كبير (حفظ / إضافة)', min: 44, max: 72 },
  { key: 'radius', label: 'استدارة الأزرار', min: 0, max: 28 },
];

/**
 * لوحة التصميم الكاملة — اتنقلت من `components/settings/DesignSection.tsx` في المرحلة ٥.
 * ---------------------------------------------------------------------------
 * كانت الصفحة **مش مستوردة في أي مكان** (وظائفها ماكانتش متاحة للمستخدم)، ومعاها
 * 10 أقسام فرعية (أزرار/جداول/شارات/نوافذ/هوفر/توهج/قوائم/أشكال/تحكم كامل/مصدر اللون).
 * اتنقلت زي ما هي لمركز التحكم المركزي: نفس التوكنات، نفس دوال الحفظ، صفر تغيير سلوك.
 */
export function DesignAppearancePanel() {
  const { themes, activeId, active, setActive, updateActive } = useDesign();
  const [scale, setScale] = useState<ButtonScale>(DEFAULT_BUTTON_SCALE);
  const [saved, setSaved] = useState<ButtonScale>(DEFAULT_BUTTON_SCALE);
  const [shadow, setShadow] = useState<ShadowLevel>(DEFAULT_SHADOW_LEVEL);
  const [shadowSaved, setShadowSaved] = useState<ShadowLevel>(DEFAULT_SHADOW_LEVEL);
  const [density, setDensity] = useState<number>(DEFAULT_DENSITY);
  const [densitySaved, setDensitySaved] = useState<number>(DEFAULT_DENSITY);
  const [fontScale, setFontScale] = useState<number>(DEFAULT_FONT_SCALE);
  const [fontSaved, setFontSaved] = useState<number>(DEFAULT_FONT_SCALE);
  const [styleControls, setStyleControls] = useState<StyleControls>(DEFAULT_STYLE_CONTROLS);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let alive = true;
    void loadButtonScale().then((s) => { if (alive) { setScale(s); setSaved(s); } });
    void loadShadowLevel().then((l) => { if (alive) { setShadow(l); setShadowSaved(l); } });
    void loadDensity().then((d) => { if (alive) { setDensity(d); setDensitySaved(d); } });
    void loadFontScale().then((v) => { if (alive) { setFontScale(v); setFontSaved(v); } });
    void loadStyleControls().then((c) => { if (alive) setStyleControls(c); });
    return () => { alive = false; };
  }, []);

  const radiusPct = Math.round(Number((active.effects as unknown as { radiusScale?: string }).radiusScale ?? '1') * 100);
  const motionPct = Math.round(clampStyleControls(styleControls).motionScale * 100);

  const changeFont = (value: number) => {
    const next = clampFontScale(value);
    setFontScale(next);
    applyFontScale(next);
    setMsg('');
  };

  const changeDensity = (value: number) => {
    const next = clampDensity(value);
    setDensity(next);
    applyDensity(next);
    setMsg('');
  };

  const changeRadius = (pct: number) => {
    const next = String(pct / 100);
    updateActive({ effects: { ...active.effects, radiusScale: next } as typeof active.effects });
    setMsg('');
  };

  const changeMotion = (pct: number) => {
    const next = { ...styleControls, motionScale: pct / 100 };
    setStyleControls(next);
    applyStyleControls(next);
    setMsg('');
  };

  const change = (key: keyof ButtonScale, value: number) => {
    const next = clampScale({ ...scale, [key]: value });
    setScale(next);
    applyButtonScale(next);
    setMsg('');
  };

  const changeShadow = (value: number) => {
    const next = clampShadowLevel(value);
    setShadow(next);
    applyShadowLevel(next);
    setMsg('');
  };

  const save = async () => {
    const ok = await saveButtonScale(scale);
    if (ok) setSaved(scale);
    if (await saveShadowLevel(shadow)) setShadowSaved(shadow);
    if (await saveDensity(density)) setDensitySaved(density);
    if (await saveFontScale(fontScale)) setFontSaved(fontScale);
    await saveStyleControls(styleControls);
    setMsg(ok ? 'اتحفظ' : 'اتحفظ على الجهاز ده بس (تعذّر الحفظ في القاعدة)');
  };

  const resetAll = () => {
    setScale(DEFAULT_BUTTON_SCALE); applyButtonScale(DEFAULT_BUTTON_SCALE);
    setShadow(DEFAULT_SHADOW_LEVEL); applyShadowLevel(DEFAULT_SHADOW_LEVEL);
    setDensity(DEFAULT_DENSITY); applyDensity(DEFAULT_DENSITY);
    setFontScale(DEFAULT_FONT_SCALE); applyFontScale(DEFAULT_FONT_SCALE);
    setStyleControls(DEFAULT_STYLE_CONTROLS); applyStyleControls(DEFAULT_STYLE_CONTROLS);
    updateActive({ effects: { ...active.effects, radiusScale: '1' } as typeof active.effects });
    setMsg('رجعت للافتراضي');
  };

  const advanced = [
    {
      id: 'buttons',
      title: 'الأزرار والظل',
      hint: 'مقاسات، استدارة، ومستوى الظل',
      node: (
        <div className="space-y-3">
          {BUTTON_FIELDS.map((f) => (
            <label key={f.key} className="ds-slider-row">
              <span>{f.label}</span>
              <RangeInput min={f.min} max={f.max} value={scale[f.key]} onChange={(v) => change(f.key, Number(v))} ariaLabel={f.label} />
              <span className="ds-slider-value">{scale[f.key]}</span>
            </label>
          ))}
          <label className="ds-slider-row">
            <span>مستوى الظل</span>
            <RangeInput min={1} max={5} value={shadow} onChange={(v) => changeShadow(Number(v))} ariaLabel="مستوى الظل" />
            <span className="ds-slider-value">{shadow}</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm">زر صغير</Button>
            <Button variant="outline">زر متوسط</Button>
            <Button variant="primary" size="lg">زر كبير</Button>
          </div>
        </div>
      ),
    },
    { id: 'colors', title: 'ألوان الثيم التفصيلية', hint: 'اثنا عشر لونًا للثيم النشط', node: <ColorsSection /> },
    { id: 'tables', title: 'الجداول', hint: 'كثافة وحدود', node: <TableSection /> },
    { id: 'badges', title: 'الشارات', hint: 'شكل الحالة', node: <BadgeSection /> },
    { id: 'popups', title: 'النوافذ', hint: 'خلفية وشفافية', node: <PopupSection /> },
    { id: 'hover', title: 'الهوفر', hint: 'رفع وظل', node: <HoverSection /> },
    { id: 'glow', title: 'التوهج', hint: 'قوة الإضاءة', node: <GlowSection /> },
    { id: 'nav', title: 'القوائم الجانبية', hint: 'عرض ولون', node: <NavSection /> },
    { id: 'shapes', title: 'الأشكال', hint: 'استدارة المكوّنات', node: <ShapesSection /> },
    { id: 'style', title: 'خط ووزن وحدود وحركة', hint: 'التحكم الكامل', node: <StyleControlsSection /> },
    { id: 'source', title: 'مصدر اللون الواحد', hint: 'ألوان اللوحة كاملة', node: <ColorSourceSection /> },
  ];

  return (
    <div className="ds-stack" data-testid="design-section">
      <CardShell className="ds-card">
        <div className="ds-card-head">
          <span className="ds-card-icon"><Palette size={18} strokeWidth={2.3} /></span>
          <div className="ds-card-text">
            <h2 className="ds-card-title">الثيم</h2>
            <p className="ds-card-sub">شكل جاهز بيتغيّر كله مرة واحدة</p>
          </div>
        </div>
        <div className="card-body">
          <div className="ds-theme-grid">
            {themes.map((t) => (
              <ThemeCard
                key={t.id}
                name={t.name}
                note={t.id === activeId ? 'المختار' : undefined}
                background={t.colors.background}
                surface={t.colors.surface}
                primary={t.colors.primary}
                selected={t.id === activeId}
                onSelect={() => setActive(t.id)}
              />
            ))}
          </div>
        </div>
      </CardShell>

      <CardShell className="ds-card">
        <div className="ds-card-head">
          <span className="ds-card-icon"><PaintBucket size={18} strokeWidth={2.3} /></span>
          <div className="ds-card-text">
            <h2 className="ds-card-title">اللون الأساسي</h2>
            <p className="ds-card-sub">بيتغيّر معاه الأزرار والروابط والعناصر النشطة في كل الأقسام</p>
          </div>
        </div>
        <div className="card-body">
          <ColorPickerField
            value={active.colors.primary}
            onChange={(v) => updateActive({ colors: { ...active.colors, primary: v } })}
            ariaLabel="اللون الأساسي"
          />
        </div>
      </CardShell>

      <CardShell className="ds-card">
        <div className="ds-card-head">
          <span className="ds-card-icon"><SlidersHorizontal size={18} strokeWidth={2.3} /></span>
          <div className="ds-card-text">
            <h2 className="ds-card-title">الحجم والشكل</h2>
            <p className="ds-card-sub">أربع تحكمات بس</p>
          </div>
        </div>
        <div className="card-body">
          <label className="ds-slider-row">
            <span>حجم الخط</span>
            <RangeInput min={85} max={125} value={Math.round(fontScale * 100)} onChange={(v) => changeFont(Number(v) / 100)} ariaLabel="حجم الخط" />
            <span className="ds-slider-value">{Math.round(fontScale * 100)}%</span>
          </label>
          <label className="ds-slider-row">
            <span>التباعد</span>
            <RangeInput min={70} max={140} value={Math.round(density * 100)} onChange={(v) => changeDensity(Number(v) / 100)} ariaLabel="التباعد" />
            <span className="ds-slider-value">{Math.round(density * 100)}%</span>
          </label>
          <label className="ds-slider-row">
            <span>استدارة الشكل</span>
            <RangeInput min={0} max={200} step={5} value={radiusPct} onChange={(v) => changeRadius(Number(v))} ariaLabel="استدارة الشكل" />
            <span className="ds-slider-value">{radiusPct}%</span>
          </label>
          <label className="ds-slider-row">
            <span>قوة الحركة</span>
            <RangeInput min={0} max={100} step={5} value={motionPct} onChange={(v) => changeMotion(Number(v))} ariaLabel="قوة الحركة" />
            <span className="ds-slider-value">{motionPct}%</span>
          </label>
        </div>
      </CardShell>

      <details className="ds-adv">
        <summary>
          <div>
            <span>خيارات متقدمة <b className="ds-adv-count">{advanced.length} أقسام</b></span>
            <small>الأزرار والجداول والشارات والنوافذ والهوفر والتوهج والقوائم ومصدر اللون</small>
          </div>
          <span className="ds-adv-open">افتح</span>
        </summary>
        <div className="ds-adv-grid">
          {advanced.map((item) => (
            <details className="ds-adv-card" key={item.id}>
              <summary>
                <span>{item.title}</span>
                <span className="ds-adv-hint">{item.hint}</span>
              </summary>
              <div className="ds-adv-card-body">{item.node}</div>
            </details>
          ))}
        </div>
      </details>

      <div className="ds-actions">
        <Button variant="primary" onClick={save}>حفظ التغييرات</Button>
        <Button variant="outline" onClick={resetAll}>إرجاع للافتراضي</Button>
        {msg ? <span className="ds-actions-msg">{msg}</span> : null}
        <span className="ds-actions-note">التغييرات بتتطبق على طول وبتتحفظ على جهازك.</span>
      </div>
    </div>
  );
}

export default DesignAppearancePanel;
