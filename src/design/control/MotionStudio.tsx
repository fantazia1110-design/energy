'use client';
import React from 'react';
import { useControl } from './ControlProvider';

const TOGGLES: [string, string, string][] = [
  ['hoverEffects', 'تأثيرات المرور والوقوف', 'رفع وظل عند المرور على الأزرار والكروت'],
  ['shineEffects', 'اللمعان', 'لمعة الفورم وهيدره والأزرار والكروت والشارات'],
  ['glowEffects', 'التوهج', 'توهج البطاقات والأقسام'],
  ['pressRipple', 'تأثير الضغط واللمس', 'استجابة فورية عند اللمس'],
  ['pageTransitions', 'انتقالات الصفحات', 'حركة التنقل بين الشاشات'],
  ['skeletonShimmer', 'مؤثرات التحميل', 'لمعان هياكل التحميل'],
  ['zoomPreview', 'التكبير السلس', 'تكبير الصور والمعاينات'],
];
const SLIDERS: [string, string, number, number, string][] = [
  ['durationMs', 'سرعة الحركة', 0, 600, 'ms'],
  ['shineIntensity', 'شدة اللمعان', 0, 100, '%'],
  ['hoverLift', 'شدة رفع المرور', 0, 150, '%'],
];

export default function MotionStudio() {
  const { policy, updateSetting } = useControl();
  const val = (k: string, d: unknown) => policy.animation?.[k]?.value ?? d;
  return (
    <div>
      <div className="cc-section-head"><h3>الحركة والمرور واللمعان — تحكم مركزي</h3><span className="cc-chip">يطبق فوراً ويحفظ</span></div>
      <div className="cc-card">
        {TOGGLES.map(([key, label, hint]) => (
          <div className="cc-row" key={key}>
            <div className="cc-row-label"><div className="cc-row-name">{label}</div><div className="cc-row-hint">{hint}</div></div>
            <button type="button" role="switch" aria-checked={val(key, true) === true} aria-label={label} className="cc-switch"
              onClick={() => updateSetting('animation', key, { value: val(key, true) !== true })} />
          </div>
        ))}
        {SLIDERS.map(([key, label, min, max, unit]) => (
          <div className="cc-row" key={key}>
            <div className="cc-row-label"><div className="cc-row-name">{label}</div><span className="cc-chip">{String(val(key, key === 'durationMs' ? 220 : key === 'shineIntensity' ? 70 : 100))} {unit}</span></div>
            <input type="range" min={min} max={max} step={key === 'durationMs' ? 10 : 5} aria-label={label}
              value={Number(val(key, key === 'durationMs' ? 220 : key === 'shineIntensity' ? 70 : 100))}
              onChange={(e) => updateSetting('animation', key, { value: Number(e.target.value) })} />
          </div>
        ))}
      </div>
      <div className="cc-section-head"><h3>شكل العملات ووحدات القياس والشارات</h3></div>
      <div className="cc-card">
        {([['currencyDisplay', 'شكل العملة'], ['unitDisplay', 'شكل وحدة القياس']] as const).map(([key, label]) => {
          const cur = String(policy.currency_units?.[key]?.value ?? 'badge');
          return (
            <div className="cc-row" key={key}>
              <div className="cc-row-label"><div className="cc-row-name">{label}</div><div className="cc-row-hint">شارة ملونة أو نص عادي — على كل البرنامج</div></div>
              <div style={{ display: 'flex', gap: 8 }}>
                {([['badge', 'شارة'], ['plain', 'نص عادي']] as const).map(([v, l]) => (
                  <button key={v} type="button" className="cc-chip" aria-pressed={cur === v}
                    onClick={() => updateSetting('currency_units', key, { value: v })}>{l}</button>
                ))}
              </div>
            </div>
          );
        })}
        <div className="cc-row"><span className="currency-badge">ج.م</span><span className="unit-badge">كجم</span><span>معاينة الشارة / النص</span></div>
      </div>
    </div>
  );
}
