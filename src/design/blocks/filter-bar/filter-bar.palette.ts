import { P } from '../../system/palette';
import type { CSSProperties } from 'react';
import type { FilterAccent } from './filter-bar.types';

/**
 * ملف هوية معلن (ملحق §9.3 من العقد) — يُسمح هنا بالألوان كأصل وحيد.
 * كل كود اللون والتنسيق السطري لشريط الفلاتر يعيش هنا، لا في التنفيذ.
 * الاستثناء مؤقت للحفاظ على تطابق 0 بكسل؛ يُوحَّد لاحقًا مع `--fb-*`.
 */

/** الهوية البرتقالية الأصلية لمعمل التركيبات — مُختارة في موضع التركيب. */
export const AMBER_FILTER_ACCENT: FilterAccent = {
  main: 'var(--fl-amber-600)',
  light: 'var(--fl-amber-400)',
  text: 'var(--fl-amber-700)',
  white: 'var(--fl-white)',
  red: 'var(--fl-red-600)',
  strongShadow: 'var(--fl-amber-600-60)',
  softShadow: 'var(--fl-amber-600-35)',
  inkShadow: 'var(--fl-black-25)',
};

/** هوية القسم — كل الألوان من `--sc`. */
const SECTION_FILTER_ACCENT: FilterAccent = {
  main: 'var(--sc, var(--p-d97706))',
  light: 'var(--sc, var(--p-d97706))',
  text: 'var(--sc, var(--p-d97706))',
  white: P['ffffff'],
  red: P['dc2626'],
  strongShadow: 'var(--sc, var(--p-d97706))',
  softShadow: 'var(--sc, var(--p-d97706))',
  inkShadow: P['rgba-15-23-42-0-25'],
};

export function resolveFilterAccent(tone: 'section' | 'accent', accent?: FilterAccent): FilterAccent {
  return tone === 'section' ? SECTION_FILTER_ACCENT : accent ?? AMBER_FILTER_ACCENT;
}

/** أنماط الكتلة — تُبنى من الهوية فقط، بلا قيم لونية داخل التنفيذ. */
export function filterStyles(a: FilterAccent) {
  return {
    searchIcon: { color: a.white, flexShrink: 0 } as CSSProperties,
    searchInput: {
      flex: 1,
      height: 'var(--p-rem-3)',
      background: 'transparent',
      border: 'none',
      outline: 'none',
      boxShadow: 'none',
      color: a.white,
      fontWeight: 700,
      fontSize: 'var(--p-rem-1)',
      minWidth: 0,
    } as CSSProperties,
    clearButton: {
      display: 'grid',
      placeItems: 'center',
      width: 26,
      height: 26,
      borderRadius: '50%',
      background: a.white,
      color: a.red,
      border: 'none',
      cursor: 'pointer',
      flexShrink: 0,
      boxShadow: `0 var(--p-px-2) var(--p-px-6) ${a.inkShadow}`,
    } as CSSProperties,
    chip: (active: boolean) =>
      ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--p-rem-0-35)',
        padding: 'var(--p-rem-0-35) var(--p-rem-0-85)',
        borderRadius: 9999,
        border: `var(--p-px-2) solid ${a.main}`,
        fontWeight: 900,
        fontSize: 'var(--p-rem-0-78)',
        cursor: 'pointer',
        background: active ? `linear-gradient(135deg, ${a.light}, ${a.main})` : a.white,
        color: active ? a.white : a.text,
        boxShadow: active ? `0 var(--p-px-6) var(--p-px-14) -5px ${a.strongShadow}` : `0 var(--p-px-3) var(--p-px-8) -4px ${a.softShadow}`,
      }) as CSSProperties,
  };
}
