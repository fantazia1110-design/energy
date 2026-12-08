'use client';

import React from 'react';
import {
  Beaker, Thermometer, Timer, Wrench, Ruler, Scale, ListChecks, Sparkles, ListOrdered,
} from 'lucide-react';
import AutoGrowTextarea from '@/design/primitives/field/AutoGrowTextarea';
import { MSC_COLORS } from '@/design/palette/screens/formulas';

export function cleanMethodLine(line: string): string {
  return line
    .replace(/\r/g, '')
    .replace(/[\u2022\u25CF\u25AA\u2043]\s*/g, '')
    .replace(/^\s*\d+[.)]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* الخطوات الثمانية بلون كل واحدة — الشكل ثابت مش متغيّر */
export const METHOD_STEPS: { label: string; from: string; to: string; Icon: typeof Beaker; hover: string }[] = [
  { label: 'خلط',    from: 'var(--msc-emerald-600)', to: 'var(--msc-emerald-400)', Icon: Beaker,      hover: 'var(--msc-emerald-600-75)' },
  { label: 'حرارة',  from: 'var(--msc-blue-600)',    to: 'var(--msc-blue-400)',    Icon: Thermometer, hover: 'var(--msc-blue-600-75)' },
  { label: 'وقت',    from: 'var(--msc-violet-600)',  to: 'var(--msc-violet-400)',  Icon: Timer,       hover: 'var(--msc-violet-600-75)' },
  { label: 'ضبط',    from: 'var(--msc-amber-600)',   to: 'var(--msc-amber-400)',   Icon: Wrench,      hover: 'var(--msc-amber-600-75)' },
  { label: 'قياس',   from: 'var(--msc-pink-600)',    to: 'var(--msc-pink-400)',    Icon: Ruler,       hover: 'var(--msc-pink-600-75)' },
  { label: 'وزن',    from: 'var(--msc-indigo-600)',  to: 'var(--msc-indigo-400)',  Icon: Scale,       hover: 'var(--msc-indigo-600-75)' },
  { label: 'مراجعة', from: 'var(--msc-orange-400)',  to: 'var(--msc-orange-500)',  Icon: ListChecks,  hover: 'var(--msc-orange-500-75)' },
  { label: 'تحسين',  from: 'var(--msc-teal-500)',    to: 'var(--msc-teal-400)',    Icon: Sparkles,    hover: 'var(--msc-teal-500-75)' },
];

/** صف الشرائح الثمانية — نفس المكوّن في الإضافة والتعديل وصفحة العرض */
export function MethodChips() {
  return (
    <div className="wm-chips">
      {METHOD_STEPS.map((s, i) => (
        <React.Fragment key={s.label}>
          {i> 0 && <span className="wm-sep">›</span>}
          <div className="wm-chip"
 style={{
              ['--d']: `${i * 45}ms`,
              ['--from']: s.from,
              ['--to']: s.to,
              ['--sh']: s.hover,
              ['--c']: s.from,
              ['--r']: i % 2 ? '6deg' : '-6deg',
            } as React.CSSProperties}
>
            <span className="wm-chip-icon"><s.Icon size={28} strokeWidth={2.6} /></span>
            <span className="wm-chip-label">{s.label}</span>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

/** غلاف دفتر صغير — أيقونة الشكل في الهيدر */
function MethodCover() {
  return (
    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 4.5C4 3.12 5.12 2 6.5 2H20V16.5C20 17.88 18.88 19 17.5 19H6.5C5.12 19 4 17.88 4 16.5V4.5Z" fill="url(#mCover)" stroke="var(--msc-white)" strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M4 4.5C4 3.12 5.12 2 6.5 2H20V16.5C20 17.88 18.88 19 17.5 19H6.5C5.12 19 4 17.88 4 16.5V4.5Z" fill="url(#mCover2)" stroke="none" transform="translate(0 0.4)" opacity="0.9" />
      <path d="M4 4.5V19H7V4.5M7 4.5C7 3.12 5.88 2 4.5 2H4V4.5Z" fill="var(--msc-slate-200)" stroke="var(--msc-violet-400)" strokeWidth="0.6" />
      <rect x="7.5" y="3.5" width="11" height="14.5" rx="0.5" fill="var(--msc-white)" stroke="var(--msc-violet-400)" strokeWidth="0.4" />
      <line x1="9" y1="6" x2="17" y2="6" stroke="var(--msc-violet-300)" strokeWidth="0.7" strokeLinecap="round" />
      <line x1="9" y1="8" x2="17" y2="8" stroke="var(--msc-violet-300)" strokeWidth="0.7" strokeLinecap="round" />
      <line x1="9" y1="10" x2="15" y2="10" stroke="var(--msc-violet-300)" strokeWidth="0.7" strokeLinecap="round" />
      <path d="M19.2 2.6L20.6 1.2L21.4 2L20 3.4L19.2 2.6Z" fill="var(--msc-red-500)" />
      <path d="M18.6 4L19.6 3L20.4 3.8L19.4 4.8L18.6 4Z" fill="var(--msc-red-500)" />
      <defs>
        <linearGradient id="mCover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--msc-violet-500)" />
          <stop offset="1" stopColor="var(--msc-violet-700)" />
        </linearGradient>
        <linearGradient id="mCover2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--msc-white)" stopOpacity="0.18" />
          <stop offset="1" stopColor="var(--msc-black)" stopOpacity="0.25" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * كارت «طريقة العمل» — وحده لوحده مش جزء من كارت المكونات.
 * بيستخدم نفس المكوّن في صفحة التركيبة الحقيقية وفي تمبليت القسم.
 */
export default function MethodStepsCard({
  value,
  onChange,
  accent = MSC_COLORS.violet600,
  accentLight = MSC_COLORS.violet400,
}: {
  value: string;
  onChange: (v: string) => void;
  accent?: string;
  accentLight?: string;
}) {
  const stepsCount = value.split('\n').filter((l) => l.trim().length> 0).length;

  return (
    <CardShell className="steps-card overflow-hidden msc-auto-1" style={{ ['--msc-dyn-1' as string]: `var(--px-2) solid ${accent}50`, ['--msc-dyn-2' as string]: `0 var(--px-10) var(--px-30) -12px ${accent}55` }}>
      <div className="group/wm relative overflow-hidden flex flex-col items-center gap-2 text-center transition-all duration-[var(--ds-t-0p5)] msc-auto-2"

 style={{ ['--msc-dyn-3' as string]: `linear-gradient(135deg, ${accent}, ${accentLight})` }}>

        <span className="pointer-events-none absolute inset-0 opacity-60 msc-auto-3"   />
        <span className="pointer-events-none absolute top-0 left-0 right-0 h-[var(--p-px-3)] msc-auto-4"   />

        <span className="wm-product-icon grid place-items-center w-20 h-20 dsr-pill text-[color:var(--sys-surface)] shadow-2xl overflow-hidden msc-auto-5" style={{ ['--msc-dyn-4' as string]: `linear-gradient(135deg, var(--msc-violet-800), ${accent}, ${accentLight})` }}>
          <MethodCover />
        </span>

        <h3 className="font-black text-4xl text-[color:var(--sys-surface)] leading-tight msc-auto-6">طريقة العمل</h3>

        <MethodChips />

        {stepsCount> 0 && (
          <span className="bravo-badge py-1.5 text-[color:var(--sys-surface)] hover:scale-105 hover:brightness-110 msc-auto-7" style={{ ['--msc-dyn-5' as string]: `linear-gradient(135deg, var(--msc-violet-800), ${accent})` }}>
            {stepsCount} خطوة
          </span>
        )}
      </div>

      <div className="card-body space-y-4">
        <AutoGrowTextarea
 className="wm-ta input w-full resize-none min-h-72 leading-loose text-[color:var(--c-slate-900)] msc-auto-8"

          rows={12}
          placeholder="اكتب طريقة العمل كاملة في سطور (ضع كل خطوة في سطر مستقل مثل: تحضير الكحول — اترك الكحول العطري ليتعادل حرارته مع حرارة الغرفة)..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
         />
        <div>
          <p className="text-sm font-bold mb-2 flex items-center gap-1 msc-auto-9" style={{ ['--msc-dyn-6' as string]: accent }}>
            <ListOrdered size={16} /> معاينة الخطوات (كل سطر = خطوة)
          </p>
          <div className="px-4 py-5 max-h-[var(--p-rem-28)] overflow-y-auto msc-auto-10" style={{ ['--msc-dyn-7' as string]: `${accent}06` }}>
            <div className="flex flex-col gap-3">
              {value.split('\n').map((line, i) => {
                const t = cleanMethodLine(line);
                if (!t) return null;
                const sep = t.indexOf('—');
                const hasSep = sep> 0;
                const rawTitle = hasSep ? t.slice(0, sep).trim() : '';
                const rawDesc = hasSep ? t.slice(sep + 1).trim() : t;
                const strip = (s: string) => s.replace(/^\s*الخطوة\s*\d+\s*[.:،]?\s*/g, '').trim();
                const stepTitle = strip(rawTitle) || undefined;
                const stepText = strip(rawDesc) || undefined;
                const shownHead = stepTitle || stepText;
                const shownBody = stepText && stepTitle ? stepText : undefined;
                return (
                  <div key={i} className="group relative overflow-hidden dsr-control border-2 bg-[color:var(--sys-surface)] cursor-default transition-all duration-[var(--ds-t-0p3)] msc-step-hover-shadow msc-auto-11" style={{ ['--msc-dyn-9' as string]: `${accent}4d`, ['--msc-dyn-10' as string]: `0 var(--px-6) var(--px-18) -10px ${accent}55` }}>
                    <div className="absolute top-0 right-0 bottom-0 w-1.5 msc-auto-12" style={{ ['--msc-dyn-11' as string]: `linear-gradient(to bottom, var(--msc-violet-500), ${accent}, ${accentLight})` }} />
                    <div className="flex items-start gap-3 p-4">
                      <span
 className="wm-step-badge mt-0.5 shrink-0 grid place-items-center text-[color:var(--sys-surface)] msc-auto-13"

>
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-extrabold tracking-wide transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-700)] msc-auto-9" style={{ ['--msc-dyn-6' as string]: accent }}>الخطوة رقم {i + 1}</p>
                        {shownHead && <p className="mt-1 font-black text-xl leading-snug transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-800)] msc-auto-14">{shownHead}</p>}
                        {shownBody && stepTitle && <p className="mt-1 text-lg font-bold leading-relaxed text-[color:var(--c-slate-700)] transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-900)]">{shownBody}</p>}
                      </div>
                    </div>
                  </div>
                );
              })}
              {!value.trim() && (
                <p
 className="wm-empty-text flex items-center justify-center gap-2 text-base font-bold py-4 px-4 dsr-control border-2 border-dashed msc-auto-15"

 style={{ ['--msc-dyn-12' as string]: `${accent}44`, ['--msc-dyn-6' as string]: accent, ['--msc-dyn-13' as string]: `${accent}08` }}>
                  <ListOrdered size={18} /> سيظهر تقسيم الخطوات هنا أثناء الكتابة
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </CardShell>
  );
}
import { CardShell } from '@/design/primitives/Card';
