import { SHELL_COLORS } from '@/design/palette/screens/core';

/** نقل حرفي لـ pickOnColor من AppShell — مصدر واحد لاختيار لون النص فوق لون القسم. */

/** أقرب لون مقروء (أبيض/أسود) فوق لون القسم — تباين ≥4.5 دون حاجة لخبرة لونية */
export function pickOnColor(hex: string | undefined): string {
  if (!hex) return SHELL_COLORS.white;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return SHELL_COLORS.white;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.45 ? SHELL_COLORS.slate900 : SHELL_COLORS.white;
}
