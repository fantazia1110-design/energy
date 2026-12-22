'use client';

import React, { useMemo } from 'react';
import { CheckCircle2, Coins, Globe2, Star, TrendingUp } from 'lucide-react';
import CountryFlag from '@/design/primitives/CountryFlag';
import { formatFactor } from '@/lib/currencies';
import { parseLocalizedNumber } from '@/lib/number-format';
import type { CurrencyOption } from '@/lib/currencies';

/* هوية القسم — ذهبي (مطابق لعملة البرنامج) */
const SC = {
  main: 'var(--fcc-amber-600)',
  deep: 'var(--fcc-amber-800)',
  bright: 'var(--fcc-amber-500)',
  light: 'var(--fcc-amber-50)',
  soft: 'var(--fcc-amber-200)',
  softer: 'var(--fcc-amber-100)',
  pale: 'var(--fcc-amber-400)',
};

/* منطقة العملة — تستخدم في حبة «القسم» كأنها قسم التركيبات */
const REGION: Record<string, string> = {
  EGP: 'مصر',
  SAR: 'الخليج',
  AED: 'الخليج',
  KWD: 'الخليج',
  BHD: 'الخليج',
  OMR: 'الخليج',
  QAR: 'الخليج',
  JOD: 'الأردن',
  TND: 'تونس',
  LYD: 'ليبيا',
  DZD: 'الجزائر',
  MAD: 'المغرب',
  LBP: 'لبنان',
  USD: 'أمريكا',
  EUR: 'أوروبا',
  GBP: 'بريطانيا',
  TRY: 'تركيا',
  CNY: 'الصين',
  JPY: 'اليابان',
  INR: 'الهند',
};

/* ألوان أساسية لكل عملة مستوحاة من علم البلد — تُستخدم في حبة «الكود» أعلى البطاقة */
const FLAG_COLORS: Record<string, { main: string; deep: string }> = {
  EGP: { main: 'var(--fcc-egp-main)', deep: 'var(--fcc-egp-deep)' },
  SAR: { main: 'var(--fcc-sar-main)', deep: 'var(--fcc-sar-deep)' },
  AED: { main: 'var(--fcc-aed-main)', deep: 'var(--fcc-aed-deep)' },
  KWD: { main: 'var(--fcc-kwd-main)', deep: 'var(--fcc-kwd-deep)' },
  BHD: { main: 'var(--fcc-egp-main)', deep: 'var(--fcc-egp-deep)' },
  OMR: { main: 'var(--fcc-omr-main)', deep: 'var(--fcc-omr-deep)' },
  QAR: { main: 'var(--fcc-qar-main)', deep: 'var(--fcc-qar-deep)' },
  JOD: { main: 'var(--fcc-jod-main)', deep: 'var(--fcc-jod-deep)' },
  TND: { main: 'var(--fcc-tnd-main)', deep: 'var(--fcc-tnd-deep)' },
  LYD: { main: 'var(--fcc-lyd-main)', deep: 'var(--fcc-lyd-deep)' },
  DZD: { main: 'var(--fcc-dzd-main)', deep: 'var(--fcc-dzd-deep)' },
  MAD: { main: 'var(--fcc-mad-main)', deep: 'var(--fcc-mad-deep)' },
  LBP: { main: 'var(--fcc-lbp-main)', deep: 'var(--fcc-lbp-deep)' },
  TRY: { main: 'var(--fcc-try-main)', deep: 'var(--fcc-try-deep)' },
  USD: { main: 'var(--fcc-usd-main)', deep: 'var(--fcc-usd-deep)' },
  EUR: { main: 'var(--fcc-eur-main)', deep: 'var(--fcc-eur-deep)' },
  GBP: { main: 'var(--fcc-gbp-main)', deep: 'var(--fcc-gbp-deep)' },
  CNY: { main: 'var(--fcc-cny-main)', deep: 'var(--fcc-cny-deep)' },
  JPY: { main: 'var(--fcc-jpy-main)', deep: 'var(--fcc-jpy-deep)' },
  INR: { main: 'var(--fcc-inr-main)', deep: 'var(--fcc-inr-deep)' },
};

export default function FeaturedCurrenciesCard({
  currencies,
  baseCode,
  onSelectCode,
  onReorder,
}: {
  currencies: CurrencyOption[];
  baseCode: string;
  onSelectCode?: (code: string) => void;
  onReorder?: (next: CurrencyOption[]) => void;
}) {
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, code: string) => {
    e.dataTransfer.setData('text/plain', code);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetCode: string) => {
    e.preventDefault();
    const draggedCode = e.dataTransfer.getData('text/plain');
    if (!draggedCode || draggedCode === targetCode || !onReorder) return;
    const oldIdx = currencies.findIndex(c => c.code.toUpperCase() === draggedCode.toUpperCase());
    const newIdx = currencies.findIndex(c => c.code.toUpperCase() === targetCode.toUpperCase());
    if (oldIdx < 0 || newIdx < 0) return;
    const next = [...currencies];
    const [removed] = next.splice(oldIdx, 1);
    next.splice(newIdx, 0, removed);
    onReorder(next);
  };
  const secondary = useMemo(
    () => currencies.filter((c) => !c.isDefault && c.isActive !== false),
    [currencies],
  );
  const usd = useMemo(
    () => currencies.find((c) => c.code.toUpperCase() === 'USD'),
    [currencies],
  );
  const base = useMemo(
    () => currencies.find((c) => c.isDefault) || currencies[0],
    [currencies],
  );
  const top = useMemo(() => {
    return secondary.reduce<CurrencyOption | null>((best, c) => {
      const r = parseLocalizedNumber(c.rate || '1');
      if (!Number.isFinite(r) || r <= 0) return best;
      if (!best) return c;
      return r> parseLocalizedNumber(best.rate || '1') ? c : best;
    }, null);
  }, [secondary]);

  /* العملة المميزة = عملة البرنامج المختارة من الجدول (prop مباشر → يتحدث فورًا)،
     ومتوافقة مع أول رندر على السيرفر والعميل */
  const featured = useMemo(() => {
    const pc = (baseCode || '').toUpperCase();
    return (
      currencies.find((c) => c.code.toUpperCase() === pc) ||
      base ||
      top ||
      secondary[0] ||
      currencies[0]
    );
  }, [currencies, baseCode, base, top, secondary]);

  if (!featured) return null;

  const code = featured.code.toUpperCase();
  const activeBaseCode = (base?.code || baseCode).toUpperCase();
  const rate = parseLocalizedNumber(featured.rate || '1');
  const usdRate = usd ? parseLocalizedNumber(usd.rate || '1') : 0;
  const isUsd = code === 'USD';
  const isEgp = code === 'EGP';
  const isBase = activeBaseCode === code;

  /* حساب القيم ديناميكياً مع مراعاة ما إذا كانت عملة البرنامج الحالية هي EGP أو غيرها */
  const displayRate = activeBaseCode === 'EGP' ? rate : (isBase ? 1 : (isEgp ? (1 / rate) : (usdRate> 0 && isUsd ? usdRate : rate)));

  /* سعر الدولار أمام العملة المختارة */
  const dollarVsCurrency = isUsd || rate <= 0 || usdRate <= 0 ? null : usdRate / rate;

  return (
    <div className="mb-5 cursor-text select-text fcc-auto-1">
      {/* بطاقة العملة المميزة — بنفس تصميم بطاقة التركيبات (FRM-002) */}
      <div className="group relative dsr-control overflow-hidden flex flex-col transition-all duration-[var(--ds-t-0p3)] fcc-card-hover-shadow fcc-auto-2"

 style={{ ['--fcc-dyn-3' as string]: `linear-gradient(135deg, ${FLAG_COLORS[code]?.main || SC.main}, ${FLAG_COLORS[code]?.deep || SC.deep})` }}>
        <div className="fcc-auto-3" />
        <div className="fcc-auto-4" />

        <div className="relative z-10 w-full flex flex-wrap items-center gap-5 text-[color:var(--sys-surface)] hover:brightness-110 transition-all duration-[var(--ds-t-0p2)] [*]:cursor-text [*]:transition-all [*]:duration-[var(--ds-t-0p2)] [*]:hover:brightness-[1.08] fcc-auto-1">
          {/* العلم الكبير */}
          <div className="relative flex-shrink-0 transition-transform duration-[var(--ds-t-0p5)] group-hover:scale-110">
            <div className="flex items-center justify-center fcc-auto-5">
              <CountryFlag code={code} size={92} rounded={false} title={code} />
            </div>
            {!isUsd && (
              <span
 className="absolute -bottom-2.5 -start-2 inline-flex items-center px-4 py-2 dsr-pill text-sm font-black cursor-text fcc-auto-6"

 style={{ ['--fcc-dyn-4' as string]: SC.main, ['--fcc-dyn-5' as string]: `var(--px-2) solid ${SC.main}` }}>
                <span lang="en" dir="ltr" className="font-black">
                  {dollarVsCurrency !== null ? `${formatFactor(dollarVsCurrency)} ${code}` : '—'}
                </span>
              </span>
            )}
          </div>

          <div className="flex-1 min-w-[var(--p-px-220)]">
            {/* حبوب علوية: الكود + القسم + الحالة */}
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span
 className="bravo-badge inline-block cursor-text text-[color:var(--sys-surface)] py-1.5 hover:scale-110 hover:brightness-110 fcc-auto-7"

 style={{ ['--fcc-dyn-6' as string]: `linear-gradient(135deg, ${FLAG_COLORS[code]?.main || SC.deep}, ${FLAG_COLORS[code]?.deep || 'var(--fcc-c-78350f)'})` }}>
                <span lang="en" dir="ltr">{code}</span>
              </span>
              <span
 className="bravo-badge inline-block cursor-text text-[color:var(--sys-surface)] py-1.5 hover:scale-110 hover:brightness-110 fcc-auto-8"

 style={{ ['--fcc-dyn-7' as string]: `linear-gradient(135deg, var(--fcc-amber-500), ${SC.main})` }}>
                القسم: {REGION[code] || 'دولية'}
              </span>
              <span
 className="bravo-badge inline-flex items-center gap-1.5 cursor-text py-1.5 text-[color:var(--sys-surface)] hover:scale-110 hover:brightness-110 fcc-auto-9">
                ✓ نشطة
              </span>
            </div>

            {/* الاسم */}
            <h1
 className="inline-block text-2xl md:text-4xl font-extrabold drop-shadow transition-all duration-[var(--ds-t-0p3)] origin-right hover:-translate-y-1 hover:scale-[1.04] fcc-title-hover-shadow fcc-auto-10">
              {featured.name?.ar || code}
            </h1>
            {featured.name?.en ? (
              <div lang="en" dir="ltr" className="text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-sm md:text-base font-bold mt-0.5 drop-shadow">
                {featured.name.en} — {featured.symbol}
              </div>
            ) : null}

            {/* الوصف: سعر العملة + سعرها أمام الدولار */}
            <p className="text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-base md:text-lg font-semibold mt-2 leading-relaxed drop-shadow space-y-1 transition-all duration-[var(--ds-t-0p3)] hover:brightness-125 group [&>span]:transition-all [&>span]:duration-[var(--ds-t-0p2)] [&>span:hover]:brightness-110">
              <span className="block">
                1&nbsp;
                <span lang="en" dir="ltr" className="font-black">{code}</span>
                {isBase ? (
                  ` — عملة البرنامج الأساسية (ثابتة = 1.00)`
                ) : (
                  <>
                    {' '}= {formatFactor(displayRate)}&nbsp;
                    <span lang="en" dir="ltr" className="font-black">{activeBaseCode}</span>
                  </>
                )}
              </span>
              {activeBaseCode === 'EGP' && isUsd ? (
                <span className="block">
                  العملة الأساسية EGP: كل الحسابات تُعرض بالجنيه المصري.
                </span>
              ) : activeBaseCode === 'EGP' ? (
                <span className="block">
                  1 دولار&nbsp;
                  <span lang="en" dir="ltr" className="font-black">(USD)</span>
                  {' '}= {formatFactor(usdRate)}&nbsp;
                  <span lang="en" dir="ltr" className="font-black">EGP</span>
                </span>
              ) : (
                <span className="block">
                  1 دولار&nbsp;
                  <span lang="en" dir="ltr" className="font-black">(USD)</span>
                  {' '}= {formatFactor(code === 'USD' ? 1 : (usdRate> 0 ? usdRate / rate : 0))}&nbsp;
                  <span lang="en" dir="ltr" className="font-black">{code}</span>
                </span>
              )}
            </p>

            {/* شارات التفاصيل */}
            <div className="flex flex-wrap gap-2 mt-3">
              {[
                { icon: <Coins size={14} />, label: 'الرمز', value: featured.symbol || '—', ltr: true },
                { icon: <Globe2 size={14} />, label: 'دولة العلم', value: REGION[code] || code, ltr: false },
                { icon: <Star size={14} />, label: 'النوع', value: isBase ? 'عملة البرنامج' : 'عملة ثانوية', ltr: false },
                {
                  icon: <TrendingUp size={14} />,
                  label: activeBaseCode === 'EGP' ? 'السعر (ج.م)' : `السعر (${activeBaseCode})`,
                  value: formatFactor(displayRate),
                  ltr: true,
                },
                {
                  icon: <CheckCircle2 size={14} />,
                  label: 'قيمة الدولار الواحد',
                  value: activeBaseCode === 'EGP' ? `${formatFactor(usdRate)} EGP` : `${code === 'USD' ? '1.00' : formatFactor(rate)} ${code}`,
                  ltr: true,
                },
              ].map((chip) => (
                <span
                  key={chip.label}
 className="bravo-badge inline-flex items-center gap-1.5 py-1.5 hover:scale-105 cursor-text fcc-auto-11">
                  <span className="text-[color:var(--c-amber-200)]">{chip.icon}</span>
                  <span className="text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)]">{chip.label}:</span>
                  <span lang="en" dir={chip.ltr ? 'ltr' : 'rtl'} className="font-extrabold text-[color:var(--sys-surface)]">{chip.value}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
