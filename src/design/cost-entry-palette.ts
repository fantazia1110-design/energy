import { P } from './system/palette';
/**
 * لوحة ألوان «تكاليف التشغيل» — مصدر واحد للقيم الخام المستخدمة في
 * الحساب البرمجي للدرجات (mixHex). القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */
import { CORE_COLORS } from './palette-core';

export const CE_COLORS = {
  black: P['000000'],
  white: P['ffffff'],

  cyan200: CORE_COLORS.cyan200,
  cyan400: CORE_COLORS.cyan400,
  cyan500: CORE_COLORS.cyan500,
  cyan700: CORE_COLORS.cyan700,
  sky500: CORE_COLORS.sky500,
  sky600: CORE_COLORS.sky600,
  blue100: CORE_COLORS.blue100,
  blue400: CORE_COLORS.blue400,
  blue500: CORE_COLORS.blue500,
  blue600: CORE_COLORS.blue600,
  blue700: CORE_COLORS.blue700,
  violet500: CORE_COLORS.violet500,
  violet600: CORE_COLORS.violet600,
  violet800: CORE_COLORS.violet800,
  fuchsia500: CORE_COLORS.fuchsia500,
  fuchsia600: CORE_COLORS.fuchsia600,
  fuchsia700: CORE_COLORS.fuchsia700,
  pink500: CORE_COLORS.pink500,
  pink600: CORE_COLORS.pink600,
  pink700: CORE_COLORS.pink700,
  rose500: CORE_COLORS.rose500,
  rose600: CORE_COLORS.rose600,
  red200: CORE_COLORS.red200,
  red500: CORE_COLORS.red500,
  red600: CORE_COLORS.red600,
  red700: CORE_COLORS.red700,
  red900: CORE_COLORS.red900,
  red950: P['450a0a'],
  orange200: CORE_COLORS.orange200,
  orange400: CORE_COLORS.orange400,
  orange500: CORE_COLORS.orange500,
  orange600: CORE_COLORS.orange600,
  orange700: CORE_COLORS.orange700,
  amber200: CORE_COLORS.amber200,
  amber400: CORE_COLORS.amber400,
  amber600: CORE_COLORS.amber600,
  amber700: CORE_COLORS.amber700,
  amber800: CORE_COLORS.amber800,
  amber900: CORE_COLORS.amber900,
  yellow400: CORE_COLORS.yellow400,
  yellow500: CORE_COLORS.yellow500,
  yellow600: CORE_COLORS.yellow600,
  green600: CORE_COLORS.green600,
  green700: CORE_COLORS.green700,
  green800: CORE_COLORS.green800,
  lime500: CORE_COLORS.lime500,
  lime600: CORE_COLORS.lime600,
  lime700: CORE_COLORS.lime700,
  stone600: CORE_COLORS.stone600,
  stone700: CORE_COLORS.stone700,
  zinc700: CORE_COLORS.zinc700,
} as const;

export type CePalette = {
  dot: string;
  c: string;
  deep: string;
  light: string;
  soft: string;
};

/** مزج لون مع أبيض/أسود لحساب درجات الفئة المخصصة. */
export function ceMixHex(hex: string, target: string, amount: number): string {
  const from = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const to = [1, 3, 5].map((i) => parseInt(target.slice(i, i + 2), 16));
  const ch = from.map((f, i) => Math.round(f + (to[i] - f) * amount));
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function makeCePalette(base: string): CePalette {
  return {
    dot: base,
    c: base,
    deep: ceMixHex(base, CE_COLORS.black, 0.22),
    light: ceMixHex(base, CE_COLORS.white, 0.5),
    soft: ceMixHex(base, CE_COLORS.white, 0.78),
  };
}

export const CE_PALETTE_HEXES: string[] = [
  CE_COLORS.blue700, CE_COLORS.blue600, CE_COLORS.blue500,
  CE_COLORS.sky600, CE_COLORS.sky500, CE_COLORS.cyan500,
  CE_COLORS.violet800, CE_COLORS.violet600, CE_COLORS.violet500,
  CE_COLORS.fuchsia500, CE_COLORS.fuchsia600, CE_COLORS.fuchsia700,
  CE_COLORS.pink700, CE_COLORS.pink600, CE_COLORS.pink500,
  CE_COLORS.rose500, CE_COLORS.rose600,
  CE_COLORS.red600, CE_COLORS.red500, CE_COLORS.orange600,
  CE_COLORS.orange500, CE_COLORS.orange400,
  CE_COLORS.amber700, CE_COLORS.amber600, CE_COLORS.yellow600,
  CE_COLORS.yellow500, CE_COLORS.yellow400,
  CE_COLORS.green800, CE_COLORS.green700, CE_COLORS.green600,
  CE_COLORS.lime700, CE_COLORS.lime600, CE_COLORS.lime500,
  CE_COLORS.red900, CE_COLORS.amber800, CE_COLORS.amber900,
  CE_COLORS.stone600, CE_COLORS.stone700, CE_COLORS.zinc700,
];
