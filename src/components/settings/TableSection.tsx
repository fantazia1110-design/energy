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
 * قسم «الجداول»: ارتفاع الصف، وزن خط رأس الجدول، وحدود الصفوف.
 * ارتفاع الصف يمر عبر --sizing-table-cell-py الموجود أصلًا (12 قاعدة تقرأه).
 * وزن الرأس والحدود مقيّدة بـ data-ds-thead / data-ds-table، فلا أثر قبل التغيير.
 */
export function TableSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const pct = Math.round(Number(effects.tableRowScale ?? '1') * 100);

  const setRowScale = (value: number) => updateActive({ effects: { ...effects, tableRowScale: String(value / 100) } });
  const setHeadWeight = (value: string) => updateActive({ effects: { ...effects, tableHeadWeight: value } });
  const setBorder = (value: 'default' | 'unified' | 'none') => updateActive({ effects: { ...effects, tableBorder: value } });
  const setBorderColor = (value: string) => updateActive({ effects: { ...effects, tableBorderColor: value, tableBorder: effects.tableBorder === 'none' ? 'unified' : effects.tableBorder } });

  return (
    <CardShell data-testid="table-section">
      <SettingsCardHead title="التصميم — الجداول" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">ارتفاع الصف</span>
          <RangeInput min={70} max={150} step={5} value={pct}
            onChange={(v) => setRowScale(Number(v))}
            ariaLabel="ارتفاع الصف" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">100% = المظهر الحالي (حشو رأسي var(--p-rem-0-75)).</p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">نمط رأس الجدول</span>
          <Select
            value={effects.tableHeadWeight ?? '900'}
            onChange={setHeadWeight}
            ariaLabel="نمط رأس الجدول"
            options={[
              { value: '900', label: 'عريض جدًا (الحالي)' },
              { value: '700', label: 'عريض' },
              { value: '600', label: 'شبه عريض' },
              { value: '500', label: 'عادي' },
            ]}
          />
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">حدود الصفوف</span>
          <Select
            value={effects.tableBorder ?? 'default'}
            onChange={(v) => setBorder(v as 'default' | 'unified' | 'none')}
            ariaLabel="حدود الصفوف"
            options={[
              { value: 'default', label: 'افتراضي (لكل جدول حدوده)' },
              { value: 'unified', label: 'لون موحّد لكل الجداول' },
              { value: 'none', label: 'بلا حدود' },
            ]}
          />
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">لون الحدود الموحّد</span>
          <ColorInput value={effects.tableBorderColor ?? P['d6deea']}
            onChange={(v) => setBorderColor(v)} ariaLabel="لون الحدود الموحّد" />
          <code className="text-xs opacity-70">{effects.tableBorderColor ?? ''}</code>
        </label>

        <div className="overflow-x-auto dsr-control border" style={{ borderColor: 'var(--border)' }}>
          <table className="table w-full">
            <thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th></tr></thead>
            <tbody>
              <tr><td>معاينة 1</td><td>12</td><td>150</td></tr>
              <tr><td>معاينة 2</td><td>8</td><td>90</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, tableRowScale: '1', tableHeadWeight: '900', tableBorder: 'default', tableBorderColor: P['d6deea'] } })}>
          إرجاع الجداول للأصل
        </Button>
      </div>
    </CardShell>
  );
}

export default TableSection;
