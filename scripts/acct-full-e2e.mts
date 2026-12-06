/**
 * اختبار المحاسبة الكامل على قاعدة نضيفة:
 * أرصدة افتتاحية → فاتورة بيع بعربون → دفعة جزئية → استلام آجل + دفعة مورد
 * → مصروف → مرتجع مبيعات، وبعدها مطابقة الميزان وقائمة الدخل والميزانية والأعمار
 * وربط كل قيد بمصدره.
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { sql } from 'drizzle-orm';
import { createSale, createReturn } from '../src/lib/sales-service';
import { receiveGoods, createSupplierPayment } from '../src/lib/purchasing-service';
import { postEntry, getExpenseAccountRef, methodAccountKey } from '../src/lib/accounting-service';
import { postOpeningBalances } from '../src/lib/accounting-opening';

const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@127.0.0.1:55432/app_db' });
const db = drizzle(pool);

const orgId = '22222222-2222-4222-8222-222222222222';
const whId = '33333333-3333-4333-8333-333333333333';
const prodId = '44444444-4444-4444-8444-444444444444';
const custId = '55555555-5555-4555-8555-555555555555';
const supId = '66666666-6666-4666-8666-666666666666';

await db.execute(sql`insert into organizations (id, name) values (${orgId}, ${JSON.stringify({ ar: 'شركة اختبار' })}::jsonb) on conflict (id) do nothing`);
await db.execute(sql`insert into warehouses (id, name) values (${whId}, ${JSON.stringify({ ar: 'مخزن رئيسي' })}::jsonb) on conflict (id) do nothing`);
await db.execute(sql`insert into products (id, name, avg_cost, current_quantity, section, retail_price, production_cost, purchase_price)
  values (${prodId}, ${JSON.stringify({ ar: 'منتج اختبار' })}::jsonb, 600, 100, 'detergents', 1000, 600, 600) on conflict (id) do nothing`);
await db.execute(sql`insert into warehouse_stocks (warehouse_id, item_type, item_id, quantity) values (${whId}, 'product', ${prodId}, 100) on conflict do nothing`);
await db.execute(sql`insert into customers (id, name, phone, balance) values (${custId}, ${JSON.stringify({ ar: 'عميل الاختبار' })}::jsonb, '01000000000', 0) on conflict (id) do nothing`);
await db.execute(sql`insert into suppliers (id, name, balance) values (${supId}, ${JSON.stringify({ ar: 'مورد الاختبار' })}::jsonb, 0) on conflict (id) do nothing`);

// 1) الأرصدة الافتتاحية (مخزون 100 × 600 + نقدية 5,000 + بنك 5,000)
const opening = await db.transaction(async (tx) => postOpeningBalances(tx, { cash: '5000', bank: '5000' }));
console.log('OPENING', opening.entry?.entryNumber, opening.entry?.totalDebit);

// 2) فاتورة بيع بعربون 2,000
const sale = await db.transaction(async (tx) =>
  createSale(tx, {
    customerId: custId,
    section: 'detergents',
    items: [{ productId: prodId, quantity: '10', unitPrice: '1000' } as never],
    taxPercentage: '14',
    paidAmount: '2000',
    paymentMethod: 'cash',
    organizationId: orgId,
  })
);
const invoiceId = (sale as { invoice?: { id: string }; id?: string }).invoice?.id ?? (sale as { id: string }).id;
const invRow = await db.execute(sql`select total, paid_amount, remaining_amount from invoices where id = ${invoiceId}`);
console.log('SALE', invoiceId, JSON.stringify((invRow as never as { rows: unknown[] }).rows[0]));

// 3) دفعة جزئية 3,000 من البنك — نفس مسار الترحيل اللي مسار الدفعات بيستخدمه
await db.transaction(async (tx) =>
  postEntry(tx, {
    sourceType: 'customer_payment',
    sourceId: null,
    description: 'دفعة جزئية على فاتورة الاختبار',
    lines: [
      { account: methodAccountKey('bank_transfer'), debit: '3000' },
      { account: 'ar_customers', credit: '3000', partyType: 'customer', partyId: custId },
    ],
  })
);
await db.execute(sql`update customers set balance = balance - 3000 where id = ${custId}`);
await db.execute(sql`update invoices set paid_amount = paid_amount + 3000, remaining_amount = remaining_amount - 3000 where id = ${invoiceId}`);

// 4) استلام آجل 5 × 600 من المورد + دفعة مورد 1,000
const grn = await db.transaction(async (tx) =>
  receiveGoods(tx, {
    supplierId: supId,
    section: 'detergents',
    isCredit: true,
    warehouseId: whId,
    lines: [{ itemType: 'product', itemId: prodId, quantity: '5', unitPrice: '600' }],
    organizationId: orgId,
  })
);
const grnRow = await db.execute(sql`select id, total, is_credit from goods_receipts order by created_at desc limit 1`);
console.log('GRN', JSON.stringify((grnRow as never as { rows: unknown[] }).rows[0]));

await db.transaction(async (tx) =>
  createSupplierPayment(tx, { supplierId: supId, amount: '1000', paymentMethod: 'bank_transfer', organizationId: orgId })
);

// 5) مصروف 800 نقدي على تصنيف «كهرباء» (بيعمل حساب فرعي لو مش موجود)
await db.transaction(async (tx) =>
  (async () => {
    const ref = await getExpenseAccountRef(tx, null, 'كهرباء');
    await postEntry(tx, {
      sourceType: 'expense',
      sourceId: null,
      description: 'فاتورة كهرباء',
      lines: [
        { account: ref, debit: '800' },
        { account: methodAccountKey('cash'), credit: '800' },
      ],
    });
  })()
);

// 6) مرتجع مبيعات 2 قطعة برصيد دائن للعميل
const ret = await db.transaction(async (tx) =>
  createReturn(tx, { invoiceId, items: [{ productId: prodId, quantity: '2' }], refundMethod: 'credit', reason: 'مرتجع اختبار' })
);
const retRow = await db.execute(sql`select count(*)::int n from journal_entries where source_type='sales_return'`);
console.log('RETURN_ENTRIES', JSON.stringify((retRow as never as { rows: unknown[] }).rows[0]));

// ——— المطابقة ———
const tb = await db.execute(sql`
  select coalesce(sum(t.d),0) d, coalesce(sum(t.c),0) c from accounts a
  left join (select l.account_id, sum(l.debit) d, sum(l.credit) c from journal_lines l join journal_entries e on e.id=l.entry_id
    where e.status='posted' group by l.account_id) t on t.account_id=a.id where a.is_postable`);
const tbr = (tb as never as { rows: { d: string; c: string }[] }).rows[0];
const TB_D = Number(tbr.d), TB_C = Number(tbr.c);

const isr = await db.execute(sql`
  select a.code, a.type, a.normal_balance nb, sum(l.debit) d, sum(l.credit) c
  from accounts a join journal_lines l on l.account_id=a.id join journal_entries e on e.id=l.entry_id
  where a.type in ('revenue','expense') and e.status='posted'
  group by a.id, a.code, a.type, a.normal_balance`);
const isRows = (isr as never as { rows: { code: string; type: string; nb: string; d: string; c: string }[] }).rows;
const nat = (r: { nb: string; d: string; c: string }) => (r.nb === 'credit' ? Number(r.c) - Number(r.d) : Number(r.d) - Number(r.c));
const rev = isRows.filter((r) => r.code === '4100').reduce((s, r) => s + nat(r), 0);
const rets = isRows.filter((r) => r.code === '4200').reduce((s, r) => s + nat(r), 0);
const cogs = isRows.filter((r) => r.code === '5100').reduce((s, r) => s + nat(r), 0);
const expAll = isRows.filter((r) => r.type === 'expense').reduce((s, r) => s + nat(r), 0);
const netSales = rev - rets;
const gross = netSales - cogs;
const opex = expAll - cogs;
const net = gross - opex;

const bs = await db.execute(sql`
  select a.type, coalesce(sum(t.d),0) d, coalesce(sum(t.c),0) c from accounts a
  left join (select l.account_id, sum(l.debit) d, sum(l.credit) c from journal_lines l join journal_entries e on e.id=l.entry_id
    where e.status='posted' group by l.account_id) t on t.account_id=a.id group by a.type`);
const bsr = (bs as never as { rows: { type: string; d: string; c: string }[] }).rows;
const g = (t: string) => bsr.find((r) => r.type === t) ?? { d: '0', c: '0' };
const assets = Number(g('asset').d) - Number(g('asset').c);
const liab = Number(g('liability').c) - Number(g('liability').d);
const equity = Number(g('equity').c) - Number(g('equity').d);
const profit = (Number(g('revenue').c) - Number(g('revenue').d)) - (Number(g('expense').d) - Number(g('expense').c));

const ag = await db.execute(sql`
  with o as (select i.customer_id, coalesce(i.remaining_amount,0)::numeric rem from invoices i
    where coalesce(i.remaining_amount,0)>0 and i.status<>'cancelled')
  select coalesce(sum(o.rem),0) aging from o`);
const agingTotal = Number((ag as never as { rows: { aging: string }[] }).rows[0].aging);
const custRows = (await db.execute(sql`select coalesce(sum(balance),0)::text as b from customers`)) as never as { rows: { b: string }[] };
const custBal = Number(custRows.rows[0]?.b ?? 0);

const orphan = await db.execute(sql`
  select e.source_type, count(*)::int n from journal_entries e
  where (e.source_type='invoice' and not exists (select 1 from invoices i where i.id=e.source_id))
     or (e.source_type='goods_receipt' and not exists (select 1 from goods_receipts g where g.id=e.source_id))
     or (e.source_type='supplier_payment' and not exists (select 1 from supplier_payments p where p.id=e.source_id))
     or (e.source_type='expense' and e.source_id is not null and not exists (select 1 from expenses x where x.id=e.source_id))
  group by e.source_type`);
const orphans = (orphan as never as { rows: unknown[] }).rows;

const rows: [string, string, string, boolean][] = [
  ['ميزان المراجعة: مدين = دائن', TB_D.toFixed(2), TB_C.toFixed(2), Math.abs(TB_D - TB_C) < 0.005],
  ['صافي المبيعات (10,000 − 2,000)', '8000.00', netSales.toFixed(2), Math.abs(netSales - 8000) < 0.005],
  ['تكلفة البضاعة المباعة (6,000 − 1,200)', '4800.00', cogs.toFixed(2), Math.abs(cogs - 4800) < 0.005],
  ['مجمل الربح', '3200.00', gross.toFixed(2), Math.abs(gross - 3200) < 0.005],
  ['المصروفات التشغيلية', '800.00', opex.toFixed(2), Math.abs(opex - 800) < 0.005],
  ['صافي الربح', '2400.00', net.toFixed(2), Math.abs(net - 2400) < 0.005],
  ['الميزانية: الأصول = الخصوم + الحقوق + الربح', assets.toFixed(2), (liab + equity + profit).toFixed(2), Math.abs(assets - (liab + equity + profit)) < 0.005],
  ['أعمار الديون = أرصدة العملاء', custBal.toFixed(2), agingTotal.toFixed(2), Math.abs(agingTotal - custBal) < 0.005],
  ['كل قيد بيرجع لمصدره (قيود يتيمة)', '0', String(orphans.length), orphans.length === 0],
];
console.log('RESULT_TABLE');
for (const r of rows) console.log(`${r[3] ? 'PASS' : 'FAIL'}\t${r[0]}\tمتوقع ${r[1]}\tطلع ${r[2]}`);
console.log('DETAILS', JSON.stringify({ assets, liab, equity, profit, agingTotal, custBal, orphans }));
await pool.end();
