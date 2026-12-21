/**
 * الشجرة الافتراضية للحسابات — مصدر واحد يستخدمه السيرفر (ensureChart) والواجهة
 * (عرض احتياطي في نسخة المعاينة الثابتة اللي مفيش فيها API).
 * [code, nameAr, type, normalBalance, parentCode, systemKey, isPostable]
 */
export type AccountSeedRow = [string, string, string, string, string | null, string | null, boolean];

export const ACCOUNT_SEED: AccountSeedRow[] = [
  ['1000', 'الأصول', 'asset', 'debit', null, null, false],
  ['1100', 'النقدية والبنوك', 'asset', 'debit', '1000', null, false],
  ['1110', 'الصندوق', 'asset', 'debit', '1100', 'cash', true],
  ['1120', 'البنك', 'asset', 'debit', '1100', 'bank', true],
  ['1130', 'المحافظ الإلكترونية', 'asset', 'debit', '1100', 'wallet', true],
  ['1140', 'أوراق قبض (شيكات تحت التحصيل)', 'asset', 'debit', '1100', 'cheques_receivable', true],
  ['1200', 'العملاء', 'asset', 'debit', '1000', 'ar_customers', true],
  ['1300', 'المخزون', 'asset', 'debit', '1000', null, false],
  ['1310', 'مخزون منتجات تامة', 'asset', 'debit', '1300', 'inv_product', true],
  ['1320', 'مخزون خامات', 'asset', 'debit', '1300', 'inv_raw', true],
  ['1330', 'مخزون عبوات', 'asset', 'debit', '1300', 'inv_packaging', true],
  ['2000', 'الخصوم', 'liability', 'credit', null, null, false],
  ['2100', 'الموردون', 'liability', 'credit', '2000', 'ap_suppliers', true],
  ['2150', 'أوراق دفع (شيكات صادرة)', 'liability', 'credit', '2000', 'cheques_payable', true],
  ['2200', 'ضريبة مبيعات مستحقة', 'liability', 'credit', '2000', 'tax_payable', true],
  ['3000', 'حقوق الملكية', 'equity', 'credit', null, null, false],
  ['3100', 'رأس المال', 'equity', 'credit', '3000', 'capital', true],
  ['3900', 'أرصدة افتتاحية', 'equity', 'credit', '3000', 'opening_equity', true],
  ['4000', 'الإيرادات', 'revenue', 'credit', null, null, false],
  ['4100', 'المبيعات', 'revenue', 'credit', '4000', 'sales', true],
  ['4200', 'مردودات المبيعات', 'revenue', 'debit', '4000', 'sales_returns', true],
  ['5000', 'التكاليف والمصروفات', 'expense', 'debit', null, null, false],
  ['5100', 'تكلفة البضاعة المباعة', 'expense', 'debit', '5000', 'cogs', true],
  ['5200', 'مصروفات التشغيل', 'expense', 'debit', '5000', null, false],
  ['5290', 'مصروفات متنوعة', 'expense', 'debit', '5200', 'expense_misc', true],
];
