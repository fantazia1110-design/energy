import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { sql } from 'drizzle-orm';
import { createSale, cancelInvoice } from '../src/lib/sales-service';

const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@127.0.0.1:55432/app_db' });
const db = drizzle(pool);

// fixtures
const orgId = '22222222-2222-4222-8222-222222222222';
const whId = '33333333-3333-4333-8333-333333333333';
const prodId = '44444444-4444-4444-8444-444444444444';
const custId = '55555555-5555-4555-8555-555555555555';

await db.execute(sql`insert into organizations (id, name) values (${orgId}, ${JSON.stringify({ ar: 'اختبار' })}::jsonb) on conflict (id) do nothing`).catch((e) => console.log('ORG_ERR', (e as Error).message.slice(0, 160)));
await db.execute(sql`insert into warehouses (id, name) values (${whId}, ${JSON.stringify({ ar: 'مخزن اختبار' })}::jsonb) on conflict (id) do nothing`).catch((e) => console.log('WH_ERR', String(e).slice(0, 140)));
await db.execute(sql`insert into products (id, name, avg_cost, current_quantity, section, retail_price, production_cost) values (${prodId}, ${JSON.stringify({ ar: 'منتج اختبار' })}::jsonb, 600, 10, 'detergents', 1000, 600) on conflict (id) do nothing`).catch((e) => console.log('PROD_ERR', String(e).slice(0, 140)));
await db.execute(sql`insert into warehouse_stocks (warehouse_id, item_type, item_id, quantity) values (${whId}, 'product', ${prodId}, 10) on conflict do nothing`).catch((e) => console.log('WS_ERR', String(e).slice(0, 140)));
await db.execute(sql`insert into customers (id, name, phone, balance) values (${custId}, ${JSON.stringify({ ar: 'عميل اختبار' })}::jsonb, '0100000000', 0) on conflict (id) do nothing`).catch((e) => console.log('CUST_ERR', String(e).slice(0, 140)));

const res = await db.transaction(async (tx) =>
  createSale(tx, {
    customerId: custId,
    section: 'detergents',
    items: [{ productId: prodId, quantity: '1', unitPrice: '1000' } as never],
    taxAmount: '140',
    paidAmount: '400',
    paymentMethod: 'cash',
    organizationId: null,
  })
);
console.log('SALE=' + JSON.stringify({ inv: res.invoice?.invoiceNumber, total: res.invoice?.total, paid: res.invoice?.paidAmount, remaining: res.remaining }));

const je = await db.execute(sql`select entry_number, source_type, total_debit, total_credit from journal_entries order by entry_number`);
console.log('ENTRIES=' + JSON.stringify((je as unknown as { rows: unknown[] }).rows));
const sums = await db.execute(sql`select coalesce(sum(debit),0) d, coalesce(sum(credit),0) c from journal_lines`);
console.log('SUMS=' + JSON.stringify((sums as unknown as { rows: unknown[] }).rows));
const ar = await db.execute(sql`select coalesce(sum(l.debit-l.credit),0) net from journal_lines l join accounts a on a.id=l.account_id where a.code='1200'`);
const custBal = await db.execute(sql`select balance from customers where id=${custId}`);
console.log('AR1200=' + JSON.stringify((ar as unknown as { rows: unknown[] }).rows) + ' CUST_BAL=' + JSON.stringify((custBal as unknown as { rows: unknown[] }).rows));
await pool.end();
