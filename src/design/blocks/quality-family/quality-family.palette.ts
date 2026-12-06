import { P } from '../../system/palette';
import type { CSSProperties } from 'react';
import type { QualityMeta } from '@/design/quality/quality-meta';
import type { QualityFamilyProps } from './quality-family.types';

/**
 * ملف هوية معلن (ملحق §9.3 من العقد) — يُسمح هنا بالألوان كأصل وحيد.
 * الأنماط منقولة حرفيًا من التنفيذ الأصلي للحفاظ على تطابق 0 بكسل؛
 * لا يحتوي التنفيذ أي hex أو `style={{…}}` بعد الآن.
 */

type Accent = NonNullable<QualityFamilyProps['accent']>;
type Tone = NonNullable<QualityFamilyProps['tone']>;

export const DEFAULT_QUALITY_ACCENT: Accent = { main: P['7c3aed'], dark: P['6d28d9'] };
export const DEFAULT_QUALITY_COLOR = P['7c3aed'];
export const CANCEL_ACTION = { color: P['dc2626'], colorLight: P['fee2e2'] } as const;

export function sectionAccent(): Accent {
  return { main: 'var(--sc, var(--p-d97706))', dark: 'var(--sc, var(--p-d97706))' };
}

/** زر اختيار لون من لوحة الجودات. */
export function swatchStyle(color: string, selected: boolean): CSSProperties {
  return {
    width: 30,
    height: 30,
    borderRadius: 10,
    background: color,
    cursor: 'pointer',
    border: selected ? 'var(--p-px-3) solid var(--qp-slate-900)' : 'var(--p-px-2) solid var(--qp-white-80)',
    boxShadow: selected ? `0 0 0 var(--p-px-3) ${color}55` : '0 var(--p-px-2) var(--p-px-6) var(--qp-black-15)',
  };
}

/** شريحة جودة داخل نافذة الإدارة. */
export function qualityChipStyle(color: string, editing: boolean): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'var(--p-rem-0-4)',
    padding: 'var(--p-rem-0-4) var(--p-rem-0-85)',
    borderRadius: 9999,
    fontWeight: 800,
    fontSize: 'var(--p-rem-0-82)',
    background: color,
    color: 'var(--qp-white)',
    border: 'var(--p-px-1-5) solid var(--qp-white-55)',
    boxShadow: '0 var(--p-px-4) var(--p-px-10) -3px var(--qp-black-30)',
    cursor: 'pointer',
    outline: editing ? 'var(--p-px-3) solid var(--qp-slate-900)' : 'none',
  };
}

/** زر «إدارة درجات الجودة» بجانب العنوان. */
export function manageButtonStyle(
  palette: Accent,
  tone: Tone,
  accent: Accent,
): CSSProperties {
  const bordered = tone === 'accent' && Boolean(accent.border);
  return {
    width: 26,
    height: 26,
    borderRadius: accent.radius ?? 8,
    background: `linear-gradient(145deg, ${palette.main}, ${palette.dark})`,
    border: bordered ? `var(--p-px-1-5) solid ${accent.border}` : 'none',
    color: 'var(--qp-white)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: bordered
      ? `inset 0 var(--p-px-1) 0 var(--qp-white-45), 0 var(--p-px-2) var(--p-px-8) -2px ${palette.dark}80`
      : `0 var(--p-px-2) var(--p-px-8) ${palette.main}4D`,
  };
}

/** لون البطاقة/القرص يُمرَّر كمتغير CSS؛ الكتلة نفسها لا تحمل hex. */
export function pillStyle(color: string): CSSProperties {
  return { ['--qc' as string]: color } as CSSProperties;
}

export function cardStyle(quality: QualityMeta): CSSProperties {
  return {
    ['--qc' as string]: quality.c,
    ['--qcl' as string]: quality.cl,
  } as CSSProperties;
}

export function progressStyle(percent: number): CSSProperties {
  return { width: `${percent}%` };
}
