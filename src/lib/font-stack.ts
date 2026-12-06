/**
 * مصادر الخطوط: src/design/fonts/{arabic,english,french}.css
 * وخط الأرقام: src/design/numbers.css.
 * المستندات المستقرة (PDF / PNG / Excel) ما ترثش متغيرات الواجهة، فبنقرأ
 * القيمة من :root وقت التصدير بدل ما نكتب نسخة تانية من الـ stack.
 */
export type FontToken = '--font-ar' | '--font-en' | '--font-fr' | '--font-number';

export function cssFontStack(token: FontToken): string {
  if (typeof window === 'undefined') return 'sans-serif';
  const stack = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return stack || 'sans-serif';
}

/** أول عائلة في الـ stack — الاسم الصالح لحقول الخط في Excel/Canvas. */
export function cssFontName(token: FontToken): string {
  const first = cssFontStack(token).split(',')[0].trim().replace(/^['"]|['"]$/g, '');
  return first || 'sans-serif';
}
