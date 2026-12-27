/* ═══ accounting المركزي — ملفات مدموجة في accounting.ts (بانر باسم كل ملف أصلي). ═══ */

import { sql } from 'drizzle-orm';
import type { DbExecutor } from '@/lib/core';

/* ═════════ src/lib/accounting-aging.ts (مدمج) ═════════ */
/**
 * أعمار ديون الموردين — تقديري.
 * مفيش dueDate ولا ربط دفعة بإيصال، فبنوزّع رصيد كل مورد على إيصالات الاستلام
 * الآجلة من الأحدث للأقدم، وأي باقي مش مغطّى بيتحط في الشريحة الأولى بوسم تقديري.
 */



export interface AgingRow {
  id: string;
  name: string;
  b0_30: string;
  b31_60: string;
  b61_90: string;
  b90p: string;
  total: string;
}

export async function getSupplierAging(tx: DbExecutor): Promise<AgingRow[]> {
  const res = await tx.execute(sql`
    with rec as (
      select g.supplier_id, g.receipt_date::date as d, g.total::numeric as amt,
             sum(g.total::numeric) over (partition by g.supplier_id order by g.receipt_date desc, g.id) as cum
      from goods_receipts g
      where g.is_credit and g.status <> 'cancelled'
    ),
    bal as (select id, name, balance::numeric as b from suppliers where balance > 0),
    alloc as (
      select bal.id, bal.name, bal.b, rec.d,
             greatest(0, least(rec.amt, bal.b - (rec.cum - rec.amt))) as allocated
      from bal join rec on rec.supplier_id = bal.id
    )
    select id, name,
           coalesce(sum(allocated) filter (where current_date - d <= 30), 0) as b0_30,
           coalesce(sum(allocated) filter (where current_date - d between 31 and 60), 0) as b31_60,
           coalesce(sum(allocated) filter (where current_date - d between 61 and 90), 0) as b61_90,
           coalesce(sum(allocated) filter (where current_date - d > 90), 0) as b90p,
           coalesce(sum(allocated), 0) as allocated,
           max(b) as balance
    from alloc group by id, name
    union all
    select s.id, s.name, 0, 0, 0, 0, 0, s.balance::numeric
    from suppliers s
    where s.balance > 0
      and not exists (select 1 from goods_receipts g where g.supplier_id = s.id and g.is_credit and g.status <> 'cancelled')
  `);
  const rows = (res as unknown as { rows: Record<string, string>[] }).rows || [];
  const nameOf = (n: unknown): string => {
    if (!n) return '';
    if (typeof n === 'string') return n;
    const o = n as { ar?: string; en?: string };
    return o.ar || o.en || '';
  };
  return rows.map((r) => {
    const balance = Number(r.balance || 0);
    const allocated = Number(r.allocated || 0);
    const rest = Math.max(0, balance - allocated);
    return {
      id: String(r.id),
      name: nameOf(r.name),
      b0_30: (Number(r.b0_30 || 0) + rest).toFixed(2),
      b31_60: Number(r.b31_60 || 0).toFixed(2),
      b61_90: Number(r.b61_90 || 0).toFixed(2),
      b90p: Number(r.b90p || 0).toFixed(2),
      total: balance.toFixed(2),
    };
  });
}

/* ═════════ src/lib/accounting-chart-seed.ts (مدمج) ═════════ */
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

/* ═════════ src/lib/accounting-report-excel.ts (مدمج) ═════════ */
/**
 * تصدير تقارير المحاسبة إلى Excel حقيقي (xlsx) — ورقة RTL، هيدر ملوّن،
 * أرقام بصيغة مالية، وعناوين أعمدة عربية. بيستخدم exceljs زي تصدير التسعير.
 */
export interface ReportColumn {
  key: string;
  label: string;
  width?: number;
  numeric?: boolean;
}

export interface ReportSheet {
  title: string;
  subtitle?: string;
  columns: ReportColumn[];
  rows: Record<string, string | number | null | undefined>[];
  totalsRow?: Record<string, string | number | null | undefined>;
}

export async function buildReportWorkbook(sheets: ReportSheet[], creator = 'BRAVO — المحاسبة'): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = creator;
  wb.created = new Date();

  for (const sheet of sheets) {
    const ws = wb.addWorksheet(sheet.title.slice(0, 28) || 'تقرير');
    ws.views = [{ rightToLeft: true, state: 'frozen', ySplit: sheet.subtitle ? 3 : 2 }];
    ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

    ws.columns = sheet.columns.map((c) => ({ width: c.width ?? (c.numeric ? 16 : 26) }));

    const titleCell = ws.getCell('A1');
    titleCell.value = sheet.title;
    titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FF0F172A' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.mergeCells(1, 1, 1, sheet.columns.length);
    ws.getRow(1).height = 28;

    if (sheet.subtitle) {
      const sub = ws.getCell('A2');
      sub.value = sheet.subtitle;
      sub.font = { name: 'Arial', size: 10, color: { argb: 'FF64748B' } };
      sub.alignment = { horizontal: 'center' };
      ws.mergeCells(2, 1, 2, sheet.columns.length);
    }

    const headerRowIdx = sheet.subtitle ? 3 : 2;
    const header = ws.getRow(headerRowIdx);
    sheet.columns.forEach((c, i) => {
      const cell = header.getCell(i + 1);
      cell.value = c.label;
      cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FF1E3A8A' } } };
    });
    header.height = 22;
    header.commit();

    sheet.rows.forEach((r, ri) => {
      const row = ws.getRow(headerRowIdx + 1 + ri);
      sheet.columns.forEach((c, ci) => {
        const cell = row.getCell(ci + 1);
        const v = r[c.key];
        if (c.numeric) {
          const n = Number(v ?? 0);
          cell.value = Number.isFinite(n) ? n : 0;
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'left' };
        } else {
          cell.value = v === null || v === undefined ? '' : String(v);
          cell.alignment = { horizontal: 'right' };
        }
        cell.font = { name: 'Arial', size: 10 };
        if (ri % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      });
    });

    if (sheet.totalsRow) {
      const row = ws.getRow(headerRowIdx + 1 + sheet.rows.length);
      sheet.columns.forEach((c, ci) => {
        const cell = row.getCell(ci + 1);
        const v = sheet.totalsRow?.[c.key];
        if (c.numeric) {
          const n = Number(v ?? 0);
          cell.value = Number.isFinite(n) ? n : 0;
          cell.numFmt = '#,##0.00';
        } else {
          cell.value = v === null || v === undefined ? '' : String(v);
        }
        cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      });
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
