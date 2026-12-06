'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink } from 'lucide-react';
import { useControl } from '@/design/control/ControlProvider';
import { THEME_PRESETS } from '@/design/system/control/themes';
import { ALL_SECTION_THEMES, SECTION_THEMES, isSectionNavigable } from '@/design/system/control/sections';
import { SectionIcon } from '@/design/control/icons';
import { ColorField } from '@/design/control/controls';
import { DEFAULT_SETTINGS_SPECS } from '@/design/system/control/specs';

const DEPT_COLORS: { key: string; labelAr: string; engineKey: string }[] = [
  { key: 'detergents', labelAr: 'المنظفات', engineKey: 'deptColorDetergents' },
  { key: 'cosmetics', labelAr: 'مستحضرات التجميل', engineKey: 'deptColorCosmetics' },
  { key: 'perfumes', labelAr: 'العطور', engineKey: 'deptColorPerfumes' },
  { key: 'inventory', labelAr: 'المخازن', engineKey: 'deptColorInventory' },
  { key: 'manufacturing', labelAr: 'التصنيع', engineKey: 'deptColorManufacturing' },
  { key: 'accounting', labelAr: 'الحسابات', engineKey: 'deptColorAccounting' },
];

/** القيمة الافتراضية للّون مأخوذة من المواصفة — لا لون مكتوب في الشاشة. */
function defaultColor(engineKey: string): string {
  const spec = DEFAULT_SETTINGS_SPECS.find((s) => s.engine === 'theme' && s.key === engineKey);
  return String(spec?.defaultValue ?? '');
}

/** استوديو الثيمات: الثيمات الستة + ألوان الأقسام + شبكة الأقسام الـ 17. */
export default function ThemeStudio() {
  const router = useRouter();
  const { policy, updateSetting, sectionTheming, toggleSectionTheming } = useControl();
  const activePreset = String(policy.theme?.preset?.value ?? 'dark_luxury');

  return (
    <div>
      <div className="cc-section-head">
        <h3>الثيمات الفاخرة الستة</h3>
        <span className="cc-chip">{THEME_PRESETS.length} ثيمًا</span>
      </div>
      <div className="cc-themes">
        {THEME_PRESETS.map((t) => {
          const active = activePreset === t.id;
          return (
            <button
              key={t.id}
              type="button"
              className="cc-theme"
              aria-pressed={active}
              onClick={() => updateSetting('theme', 'preset', { value: t.id })}
            >
              <div className="cc-theme-strips">
                <span className="cc-theme-strip" style={{ background: t.bgSurface }} />
                <span className="cc-theme-strip" style={{ background: t.accent }} />
                <span className="cc-theme-strip" style={{ background: t.accentSecondary }} />
              </div>
              <div className="cc-theme-name">
                {active ? <Check size={14} aria-hidden /> : null} {t.nameAr}
              </div>
              <div className="cc-theme-meta">
                <span className="cc-chip">{t.mode === 'dark' ? 'داكن' : 'فاتح'}</span>
                <span className="cc-color-code" dir="ltr">
                  {t.accent}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="cc-section-head">
        <h3>ألوان الأقسام الرئيسية (ستة ألوان)</h3>
      </div>
      <div className="cc-card">
        <div className="cc-settings">
          {DEPT_COLORS.map((d) => {
            const cell = policy.theme?.[d.engineKey];
            return (
              <div className="cc-row" key={d.key}>
                <div className="cc-row-label">
                  <div className="cc-row-name">{d.labelAr}</div>
                  <div className="cc-row-code">theme.{d.engineKey}</div>
                </div>
                <ColorField
                  label={d.labelAr}
                  value={String(cell?.value ?? defaultColor(d.engineKey))}
                  onChange={(next) => updateSetting('theme', d.engineKey, { value: next })}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="cc-section-head">
        <h3>الهوية اللونية الكاملة — 17 قسمًا</h3>
        <span className="cc-chip">اضغط أي بطاقة للانتقال إلى القسم</span>
      </div>

      <div className="cc-card cc-mb">
        <div className="cc-row">
          <div className="cc-row-label">
            <div className="cc-row-name">تفعيل ألوان الأقسام على الصفحات</div>
            <div className="cc-row-hint">
              عند التفعيل تأخذ كل صفحة خلفيتها المتدرجة وهالتها وشبكتها النقطية وشريط هويتها من لون قسمها.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={sectionTheming}
            aria-label="تفعيل ألوان الأقسام"
            className="cc-switch"
            onClick={() => toggleSectionTheming(!sectionTheming)}
          />
        </div>
      </div>

      <div className="cc-sections">
        {ALL_SECTION_THEMES.map((s) => (
          <button
            key={s.id}
            type="button"
            className="cc-section"
            style={
              {
                '--sec-accent': s.accent,
                '--sec-bright': s.accentBright,
                '--sec-deep': s.accentDeep,
                '--sec-alt': s.accentAlt,
                '--sec-bg': s.bgBase,
              } as React.CSSProperties
            }
            onClick={() => {
              if (isSectionNavigable(s.id)) router.push(s.route);
            }}
            title={isSectionNavigable(s.id) ? `الانتقال إلى ${s.nameAr}` : `${s.nameAr} — شاشة قادمة`}
            aria-disabled={!isSectionNavigable(s.id)}
          >
            <span className="cc-section-icon">
              <SectionIcon name={s.icon} size={15} />
            </span>
            <div className="cc-section-name">{s.nameAr}</div>
            <div className="cc-section-route">{s.route}</div>
            <div className="cc-section-dots">
              <span className="cc-section-dot" style={{ background: s.accent }} />
              <span className="cc-section-dot" style={{ background: s.accentBright }} />
              <span className="cc-section-dot" style={{ background: s.accentDeep }} />
              <span className="cc-section-dot" style={{ background: s.accentAlt }} />
            </div>
          </button>
        ))}
      </div>

      <div className="cc-section-head">
        <h3>جدول الألوان المرجعي</h3>
        <span className="cc-chip">{SECTION_THEMES.length} قسمًا أساسيًا</span>
      </div>
      <div className="cc-card">
        <div className="cc-settings">
          {SECTION_THEMES.map((s) => (
            <div className="cc-row" key={s.id}>
              <div className="cc-row-label">
                <div className="cc-row-name">
                  <SectionIcon name={s.icon} size={14} /> {s.nameAr}
                </div>
                <div className="cc-row-code">{s.route}</div>
              </div>
              <div className="cc-section-dots" aria-hidden>
                <span className="cc-section-dot" style={{ background: s.accent }} />
                <span className="cc-section-dot" style={{ background: s.accentBright }} />
                <span className="cc-section-dot" style={{ background: s.accentDeep }} />
                <span className="cc-section-dot" style={{ background: s.accentAlt }} />
                <span className="cc-section-dot" style={{ background: s.bgBase }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="cc-note cc-mt">
        <ExternalLink size={13} aria-hidden /> القيم أعلاه هي المصدر الوحيد لألوان الأقسام
        (<span className="cc-color-code">src/design/system/control/sections.ts</span>) — لا يكتب أي مكوّن لونه بنفسه.
      </div>
    </div>
  );
}
