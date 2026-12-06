import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { sql } from 'drizzle-orm';
import { getSupplierAging } from '../src/lib/accounting-aging';

const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@127.0.0.1:55432/app_db' });
const db = drizzle(pool);

const sup1 = '77777777-7777-4777-8777-777777777777';
const sup2 = '88888888-8888-4888-8888-888888888888';
await db.execute(sql`insert into suppliers (id, name, balance) values (${sup1}, ${JSON.stringify({ ar: 'مورد بإيصالات' })}::jsonb, 900) on conflict (id) do nothing`);
await db.execute(sql`insert into suppliers (id, name, balance) values (${sup2}, ${JSON.stringify({ ar: 'مورد بدون إيصالات' })}::jsonb, 300) on conflict (id) do nothing`);
// إيصال آجل 500 قبل 40 يوم + إيصال آجل 700 قبل 5 أيام → الرصيد 900 يغطي الأحدث (700) + 200 من الأقدم
await db.execute(sql`insert into goods_receipts (supplier_id, grn_number, receipt_date, is_credit, total, status) values (${sup1}, 'GRN-T1', now() - interval '40 days', true, 500, 'posted') on conflict do nothing`);
await db.execute(sql`insert into goods_receipts (supplier_id, grn_number, receipt_date, is_credit, total, status) values (${sup1}, 'GRN-T2', now() - interval '5 days', true, 700, 'posted') on conflict do nothing`);

const rows = await db.transaction(async (tx) => getSupplierAging(tx));
console.log('SUPPLIER_AGING', JSON.stringify(rows));
const sum = rows.reduce((s, r) => s + Number(r.total), 0);
console.log('TOTAL', sum.toFixed(2), 'expected 1200.00');
await pool.end();
