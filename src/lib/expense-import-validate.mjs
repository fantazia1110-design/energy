// Strict checks used before any import row is sent. Never invent a payment method.
export function validExpenseDate(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.exec(value);
  if (!match) return false;
  const day = `${match[1]}-${match[2]}-${match[3]}`;
  const normalized = new Date(`${day}T00:00:00.000Z`);
  return Number.isFinite(normalized.getTime()) && normalized.toISOString().slice(0,10) === day && Number.isFinite(Date.parse(value));
}
export function validExpenseAmount(value) {
  return (typeof value === 'string' || typeof value === 'number') && /^\d{1,12}(?:\.\d{1,2})?$/.test(String(value)) && Number(value) >= 0.01;
}
export function prepareExpenseImport(data, section, categories, labels, createKey) {
  const rows = Array.isArray(data) ? data : [data];
  if (!rows.length || rows.length > 200) throw new Error('يجب أن يحتوي الملف على 1 إلى 200 مصروف صالح');
  if (!['detergents','cosmetics','perfumes'].includes(section)) throw new Error('القسم غير صالح');
  // Validation completes before generating any request or mutating the database.
  const payloads = rows.map((row, index) => {
    const fail = (reason) => { throw new Error(`المصروف ${index + 1}: ${reason}`); };
    if (!row || typeof row !== 'object' || Array.isArray(row)) fail('بيانات غير صالحة');
    if (typeof row.description !== 'string' || !row.description.trim()) fail('الوصف مطلوب');
    if (!validExpenseAmount(row.amount)) fail('المبلغ غير صالح أو أكثر من منزلتين عشريتين');
    if (!validExpenseDate(row.date)) fail('التاريخ غير صالح أو مفقود');
    if (row.reference != null && (typeof row.reference !== 'string' || row.reference.length > 100)) fail('المرجع غير صالح');
    if (row.category != null && typeof row.category !== 'string') fail('التصنيف غير صالح');
    if (row.paymentMethod != null && typeof row.paymentMethod !== 'string') fail('طريقة الدفع غير صالحة');
    const raw = row.paymentMethod || '';
    const paymentMethod = !raw || raw === 'غير محدد' ? null : Object.hasOwn(labels, raw) ? raw : Object.keys(labels).find(key => labels[key] === raw);
    if (!paymentMethod || paymentMethod === 'other') fail('اختر طريقة دفع محددة وليست غير محددة أو أخرى');
    const cat = categories.find(c => c.name === row.category || c.id === row.category);
    const category = cat?.name || (!row.category || row.category === 'غير مصنف' ? '' : row.category);
    return { section, category, amount: row.amount, expenseDate: row.date, description: row.description,
      referenceNumber: row.reference || undefined, paymentMethod };
  });
  return payloads.map(body => ({ key: createKey(), body: JSON.stringify(body) }));
}
