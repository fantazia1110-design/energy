'use client';

import React from 'react';
import { AlertTriangle, Lightbulb, type LucideIcon } from 'lucide-react';
import AutoGrowTextarea from '@/design/primitives/field/AutoGrowTextarea';

export type NoteVariant = 'warning' | 'tip';

/** هوية كل نوع — اللون والأيقونة والحركة */
const THEMES: Record<NoteVariant, {
  title: string;
  Icon: LucideIcon;
  fill: string;
  stroke: string;
  strokeWidth: number;
  panel: string;
  border: string;
  borderTop: string;
  shadow: string;
  hoverShadow: string;
  iconBg: string;
  iconBorder: string;
  iconShadow: string;
  fieldBg: string;
  focusRing: string;
  anim: string;
}> = {
  warning: {
    title: 'التحذيرات',
    Icon: AlertTriangle,
    fill: 'var(--lnc-yellow-300)',
    stroke: 'var(--lnc-red-800)',
    strokeWidth: 2,
    panel: 'linear-gradient(145deg, var(--lnc-red-500), var(--lnc-red-700))',
    border: 'var(--p-px-2) solid var(--lnc-red-200)',
    borderTop: 'var(--p-px-5) solid var(--lnc-coral-300)',
    shadow: '0 var(--p-px-18) var(--p-px-40) -16px var(--lnc-red-600-65)',
    hoverShadow: '0 var(--p-px-28) var(--p-px-55) -16px var(--lnc-red-600-90)',
    iconBg: 'var(--lnc-red-200-28)',
    iconBorder: 'var(--p-px-2) solid var(--lnc-coral-300)',
    iconShadow: '0 var(--p-px-8) var(--p-px-24) -6px var(--lnc-red-800-70), inset 0 var(--p-px-1) var(--p-px-4) var(--lnc-white-35)',
    fieldBg: 'var(--lnc-red-900-25)',
    focusRing: 'var(--lnc-red-500)',
    anim: 'animate-warn',
  },
  tip: {
    title: 'النصائح',
    Icon: Lightbulb,
    fill: 'var(--lnc-yellow-300)',
    stroke: 'var(--lnc-amber-900)',
    strokeWidth: 1.8,
    panel: 'linear-gradient(145deg, var(--lnc-emerald-500), var(--lnc-emerald-700))',
    border: 'var(--p-px-2) solid var(--lnc-emerald-200)',
    borderTop: 'var(--p-px-5) solid var(--lnc-emerald-300)',
    shadow: '0 var(--p-px-18) var(--p-px-40) -16px var(--lnc-emerald-600-65)',
    hoverShadow: '0 var(--p-px-28) var(--p-px-55) -16px var(--lnc-emerald-600-90)',
    iconBg: 'var(--lnc-emerald-200-28)',
    iconBorder: 'var(--p-px-2) solid var(--lnc-emerald-300)',
    iconShadow: '0 var(--p-px-8) var(--p-px-24) -6px var(--lnc-emerald-800-70), inset 0 var(--p-px-1) var(--p-px-4) var(--lnc-white-35)',
    fieldBg: 'var(--lnc-emerald-900-25)',
    focusRing: 'var(--lnc-emerald-500)',
    anim: 'animate-tip',
  },
};

/**
 * كارت سطور (تحذيرات أو نصائح) — كل سطر = سطر مستقل بيتحرر لحاله.
 * نفس المكوّن بيرسم النوعين: التحذيرات والنصائح.
 */
export default function LinesNoteCard({
  variant,
  lines,
  onChangeLine,
  placeholder,
}: {
  variant: NoteVariant;
  lines: string[];
  onChangeLine: (index: number, value: string) => void;
  placeholder: string;
}) {
  const t = THEMES[variant];
  const { Icon } = t;
  const fieldClass = variant === 'warning' ? 'warn-textarea' : 'tip-textarea';

  return (
    <div className="group bravo-lines-note relative overflow-hidden dsr-control p-5 sm:p-6 text-[color:var(--sys-surface)] cursor-default transition-all duration-[var(--ds-t-0p3)] lnc-auto-1"

 style={{ ['--lnc-dyn-1' as string]: t.panel, ['--lnc-dyn-2' as string]: t.border, ['--lnc-dyn-3' as string]: t.borderTop, ['--bravo-note-shadow-idle' as string]: t.shadow, ['--bravo-note-shadow-hover' as string]: t.hoverShadow, ['--lnc-ring' as string]: t.focusRing }}>

      <div className="lnc-auto-2" />

      <div className="relative z-10 flex flex-col items-center gap-2.5 text-center">
        <span
 className="grid place-items-center w-16 h-16 dsr-control transition-all duration-[var(--ds-t-0p3)] group-hover:rotate-[-10deg] group-hover:scale-125 group-hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_25%,transparent)] lnc-auto-3"

 style={{ ['--lnc-dyn-4' as string]: t.iconBg, ['--lnc-dyn-5' as string]: t.iconBorder, ['--lnc-dyn-6' as string]: t.iconShadow }}>
          <Icon size={40} className={t.anim} fill={t.fill} stroke={t.stroke} strokeWidth={t.strokeWidth} strokeLinejoin="round" />
        </span>

        <h3 className="text-[color:var(--sys-surface)] font-black text-2xl transition-all duration-[var(--ds-t-0p3)] group-hover:scale-110 group-hover:tracking-widest group-hover:text-[color:var(--c-yellow-100)] lnc-auto-4">
          {t.title}
        </h3>

        <div className="w-full space-y-2.5">
          {lines.map((v, i) => (
            <div key={i}
 className={`${fieldClass}-row lnc-row-hover-shadow flex items-start gap-3 dsr-control p-3 text-right text-lg font-bold leading-relaxed text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p3)] hover:-translate-x-1 hover:scale-[1.02] hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_20%,transparent)] lnc-auto-5`}

>
              <Icon size={22} className="flex-shrink-0 mt-1 transition-transform duration-[var(--ds-t-0p3)] group-hover:rotate-12 group-hover:scale-125" fill={t.fill} stroke={t.stroke} strokeWidth={2.2} />
              <AutoGrowTextarea
                rows={1}
 className={`${fieldClass} flex-1 min-w-0 resize-none overflow-hidden bg-transparent focus:outline-none lnc-auto-6`}

                value={v}
                onChange={(e) => onChangeLine(i, e.target.value)}
                placeholder={lines.length <= 1 && !v ? placeholder : ''} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}