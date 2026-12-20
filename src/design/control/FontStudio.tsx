'use client';

import React, { useEffect, useMemo } from 'react';
import { useControl } from '@/design/control/ControlProvider';
import { AR_FONTS, EN_FONTS, FR_FONTS, NUM_FONTS, UI_FONTS, studioFontsHref, toArabicIndic } from '@/design/system/control/fonts';
import { currencySymbol } from '@/lib/display-format';
import Select from '@/design/primitives/field/Select';

const SAMPLE = 'ماء منزوع الأيونات (RO) · RM-WTR-01 | 72.50% | 72,500.0 جم | 2,534.15';

/** استوديو الخطوط: 6 خطوط عربية + 7 خطوط أرقام + معاينة حية. */
export default function FontStudio() {
  const { fonts, setFont, policy, updateSetting } = useControl();
  const numerals = String(policy.localization?.numeralStyle?.value ?? 'western');

  /* تحميل كل الخطوط مرة واحدة عند فتح الاستوديو */
  useEffect(() => {
    const id = 'bravo-studio-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = studioFontsHref();
    document.head.appendChild(link);
  }, []);

  const ui = useMemo(() => UI_FONTS.find((f) => f.id === fonts.ui) ?? UI_FONTS[0], [fonts.ui]);
  const num = useMemo(() => NUM_FONTS.find((f) => f.id === fonts.num) ?? NUM_FONTS[0], [fonts.num]);
  const sample = numerals === 'arabic_indic' ? toArabicIndic(SAMPLE) : SAMPLE;

  return (
    <div>
<div className="cc-card cc-font-picker"><div className="cc-row"><div className="cc-row-label"><div className="cc-row-name">خط الواجهة العربية</div><div className="cc-row-hint cc-font-preview">التركيبات والمخازن 123</div></div><Select value={fonts.ar || fonts.ui} onChange={(v) => setFont('ar', v)} options={UI_FONTS.map((f) => ({ value: f.id, label: f.labelAr || f.labelEn }))} /></div></div>
<div className="cc-card cc-font-picker"><div className="cc-row"><div className="cc-row-label"><div className="cc-row-name">خط الواجهة الإنجليزية</div><div className="cc-row-hint cc-font-preview">Formulas & Inventory 123</div></div><Select value={fonts.en} onChange={(v) => setFont('en', v)} options={EN_FONTS.map((f) => ({ value: f.id, label: f.labelAr || f.labelEn }))} /></div></div>
<div className="cc-card cc-font-picker"><div className="cc-row"><div className="cc-row-label"><div className="cc-row-name">خط الواجهة الفرنسية</div><div className="cc-row-hint cc-font-preview">Formules et inventaire 123</div></div><Select value={fonts.fr} onChange={(v) => setFont('fr', v)} options={FR_FONTS.map((f) => ({ value: f.id, label: f.labelAr || f.labelEn }))} /></div></div>
<div className="cc-card cc-font-picker"><div className="cc-row"><div className="cc-row-label"><div className="cc-row-name">خط الأرقام والجداول</div><div className="cc-row-hint cc-font-preview">72,500.00 · 2,534.15</div></div><Select value={fonts.num} onChange={(v) => setFont('num', v)} options={NUM_FONTS.map((f) => ({ value: f.id, label: f.labelAr || f.labelEn }))} /></div></div>
      <div className="cc-section-head">
        <h3>شكل الأرقام</h3>
      </div>
      <div className="cc-card">
        <div className="cc-row">
          <div className="cc-row-label">
            <div className="cc-row-name">123 إنجليزي / ١٢٣ عربي</div>
            <div className="cc-row-hint">يُطبَّق على كل الأرقام في البرنامج عبر data-numerals.</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={numerals === 'arabic_indic'}
            aria-label="تبديل شكل الأرقام"
            className="cc-switch"
            onClick={() =>
              updateSetting('localization', 'numeralStyle', {
                value: numerals === 'arabic_indic' ? 'western' : 'arabic_indic',
              })
            }
          />
        </div>
      </div>

      <div className="cc-preview">
        <div className="cc-preview-line">
          <span>{sample.split('|')[0]}</span>
          <span className="cc-preview-nums">{numerals === 'arabic_indic' ? '٧٢٫٥٠٪' : '72.50%'}</span>
          <span className="cc-preview-nums">{numerals === 'arabic_indic' ? '٧٢٬٥٠٠٫٠ جم' : '72,500.0 جم'}</span>
          <span className="cc-preview-nums">
            {numerals === 'arabic_indic' ? '٢٬٥٣٤٫١٥' : '2,534.15'} {currencySymbol()}
          </span>
        </div>
      </div>
    </div>
  );
}
