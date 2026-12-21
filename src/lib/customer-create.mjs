import { parseLabNumber } from './section-lab-estimate.mjs';
const sections = new Set(['detergents', 'cosmetics', 'perfumes']);
export function customerCreatePayload(form, section) {
  if (!sections.has(section)) throw new Error('اختر القسم');
  const name = typeof form.nameAr === 'string' ? form.nameAr.trim() : '';
  if (!name) throw new Error('اسم العميل مطلوب');
  const creditLimit = parseLabNumber(form.creditLimit);
  if (!Number.isFinite(creditLimit) || creditLimit < 0 || creditLimit > 9999999999.99 || Math.abs(creditLimit * 100 - Math.round(creditLimit * 100)) > 1e-6) throw new Error('حد الائتمان يجب أن يكون رقمًا غير سالب وبحد أقصى منزلتين عشريتين');
  const optional = key => typeof form[key] === 'string' ? form[key].trim() || undefined : undefined;
  return {section, name:{ar:name}, code:optional('code'), phone:optional('phone'), email:optional('email'), address:optional('address'), creditLimit:String(creditLimit), notes:optional('notes'), priceListId:optional('priceListId')};
}
