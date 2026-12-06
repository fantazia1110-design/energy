/**
 * صياغة المبالغ في كل شاشات المحاسبة.
 * قرار المنتج: أرقام لاتينية (0-9) بفاصل آلاف «,» ومنزلتين عشريتين، والصفر «0.00».
 * الفاصل اللاتيني بيترسم واضح في خط الجداول، عكس «٬» العربي اللي كان بيطلع شعرة باهتة.
 */
const nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatMoney = (v: string | number | null | undefined): string => {
  const n = Number(v ?? 0);
  return nf.format(Number.isFinite(n) ? n : 0);
};

/** كلاس خلية المبلغ: أرقام بعرض ثابت (tabular) عشان الأعمدة والفاصلة العشرية يتطابقوا. */
export const MONEY_CELL = 'font-mono tabular-nums whitespace-nowrap';

export default formatMoney;
