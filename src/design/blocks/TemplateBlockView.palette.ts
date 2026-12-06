import type { CSSProperties } from 'react';

/**
 * هوية «عارض قوالب الكتل» — ملف الألوان/المقاسات المعلن لـ`TemplateBlockView`.
 * الحراس (blocks-guards) بيسمحوا بـ`style={{…}}` داخل ملفات `*.palette.ts` فقط،
 * فأي لون أو مقاس بيخص العارض بيتعرّف هنا مرة واحدة وبيتستهلك من المكوّن.
 */

/** خلفية وحدود كارت إحصاء بلون دلالي (شفافية 20% للحدود و5% للخلفية) */
export const statCardStyle = (tone: string): CSSProperties => ({
  border: `var(--px-1-5) solid ${tone}33`,
  background: `${tone}0d`,
});

/** لون رقم الإحصاء نفسه */
export const statValueStyle = (tone: string): CSSProperties => ({ color: tone });

export const TABLE_STYLE: CSSProperties = { fontSize: 'var(--rem-0-85)', borderCollapse: 'collapse' };
export const HEAD_ROW_STYLE: CSSProperties = { background: 'var(--sc, var(--tbv-blue-600))', color: 'var(--tbv-white)' };
export const CELL_STYLE: CSSProperties = { padding: 'var(--rem-0-5) var(--rem-0-75)' };
export const FILE_CELL_STYLE: CSSProperties = { ...CELL_STYLE, direction: 'ltr', textAlign: 'left' };
export const BODY_ROW_STYLE: CSSProperties = { borderBottom: 'var(--px-1) solid var(--border)' };

/** شارة «مشترك / له قالب» — ألوان الحالة تُمرَّر كمتغيرات الشارة */
export const statusPillStyle = (ok: boolean): CSSProperties => ({
  ['--pill-bg' as string]: ok ? 'var(--tbv-green-600)' : 'var(--tbv-red-600)',
  ['--pill-border' as string]: ok ? 'var(--tbv-green-900)' : 'var(--tbv-red-900)',
});
