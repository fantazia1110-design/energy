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
 * قسم «الألوان» في الإعدادات: يعرض الثيمات الجاهزة ويسمح بتعديل ألوان الثيم النشط.
 * كل القيم تذهب إلى نظام الثيمات المركزي (DesignProvider → applyThemeTokens)
 * فتسري على كل الصفحات، والافتراضي هو الشكل الحالي بالحرف.
 */
const FIELDS: { key: keyof ReturnType<typeof useDesign>['active']['colors']; label: string }[] = [
  { key: 'primary', label: 'اللون الأساسي' },
  { key: 'primaryLight', label: 'الأساسي الفاتح' },
  { key: 'primaryDark', label: 'الأساسي الغامق' },
  { key: 'secondary', label: 'اللون الثانوي' },
  { key: 'accent', label: 'لون التمييز' },
  { key: 'background', label: 'خلفية الصفحة' },
  { key: 'surface', label: 'خلفية الأسطح (البطاقات)' },
  { key: 'border', label: 'لون الحدود' },
  { key: 'textPrimary', label: 'لون النص الأساسي' },
  { key: 'tableHeadBg', label: 'خلفية رأس الجدول' },
  { key: 'modalBg', label: 'خلفية النوافذ' },
  { key: 'navBg', label: 'خلفية الشريط الجانبي' },
];

export function ColorsSection() {
  const { themes, activeId, active, setActive, updateActive, usingServerCopy, addTheme, resetActive } = useDesign();

  const setColor = (key: string, value: string) => {
    updateActive({ colors: { ...active.colors, [key]: value } });
  };

  return (
    <CardShell data-testid="colors-section">
      <SettingsCardHead title="التصميم — الألوان" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">الثيم</span>
          <Select
            value={activeId}
            onChange={setActive}
            ariaLabel="الثيم"
            options={themes.map((t) => ({ value: t.id, label: t.name }))}
          />
          <span className="text-xs font-normal">{usingServerCopy ? 'محفوظ في القاعدة' : 'محفوظ محليًا'}</span>
        </label>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map((f) => (
            <label key={f.key} className="flex items-center gap-3 text-sm font-bold">
              <ColorInput
                value={String(active.colors[f.key] ?? P['000000'])}
                onChange={(v) => setColor(String(f.key), v)}
                ariaLabel={f.label}
              />
              <span className="flex-1">{f.label}</span>
              <code className="text-xs opacity-70">{String(active.colors[f.key] ?? '')}</code>
            </label>
          ))}
        </div>
      </div>
      <div className="card-footer flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => addTheme('تصميم مخصص')}>نسخة مخصصة</Button>
        <Button variant="outline" onClick={resetActive}>إرجاع الثيم للأصل</Button>
      </div>
    </CardShell>
  );
}

export default ColorsSection;
