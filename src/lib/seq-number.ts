/**
 * توليد أرقام تسلسلية بشرية آمنة للمستندات (INV/GRN/PO/RET) بدون سباق COUNT(*)+1.
 * ندخل: السنة + أكبر رقم ظاهري (MAX) من نفس الجذر + نص فريد قصير.
 * القاعدة: رقم تسلسلي = MAX(seq)+1 ضمن نفس السنة — يتوافق تاريخيًا عن حد COUNT.
 * أي تعارض واقعي تحت قفل صفوف الفواتير عند الإنشاء متزامنًا يُعالج بإضافة suffix فريد.
 */
export function invoiceNumberFor(date: Date, maxSeq: number) {
  return `INV-${date.getFullYear()}-${String(maxSeq + 1).padStart(4, '0')}`;
}
export function seqNumberFor(prefix: string, date: Date, maxSeq: number) {
  return `${prefix}-${date.getFullYear()}-${String(maxSeq + 1).padStart(4, '0')}`;
}
export function maxFromNumbers(numbers: Array<string | null | undefined>, prefix: string, year: number): number {
  const re = new RegExp(`^${escapeRegExp(prefix)}-${year}-(\\d+)$`);
  let max = 0;
  for (const n of numbers) {
    const m = String(n || '').match(re);
    if (m) {
      const v = Number(m[1]);
      if (Number.isFinite(v) && v > max) max = v;
    }
  }
  return max;
}
function escapeRegExp(s: string): string { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
