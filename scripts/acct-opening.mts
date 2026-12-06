import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { sql } from 'drizzle-orm';
import { postOpeningBalances, previewOpeningBalances } from '../src/lib/accounting-opening';

const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@127.0.0.1:55432/app_db' });
const db = drizzle(pool);

const supId = '66666666-6666-4666-8666-666666666666';
await db.execute(sql`insert into suppliers (id, name, balance) values (${supId}, ${JSON.stringify({ ar: 'مورد اختبار' })}::jsonb, 500) on conflict (id) do nothing`);

const before = await db.transaction(async (tx) => previewOpeningBalances(tx));
console.log('PREVIEW', JSON.stringify({ ar: before.ar.total, arRows: before.ar.rows.length, ap: before.ap.total, inv: before.inventory, posted: before.alreadyPosted }));

const r1 = await db.transaction(async (tx) => postOpeningBalances(tx, { cash: '250', bank: '1000' }));
console.log('POSTED', r1.entry?.entryNumber, r1.entry?.totalDebit, r1.entry?.totalCredit);

const lines = await db.execute(sql`
  select a.code, sum(l.debit) d, sum(l.credit) c
  from journal_lines l join journal_entries e on e.id=l.entry_id join accounts a on a.id=l.account_id
  where e.source_type='opening' group by a.code order by a.code`);
console.log('OPENING_LINES', JSON.stringify((lines as unknown as { rows: unknown[] }).rows));

const tb = await db.execute(sql`
  select coalesce(t.d,0) d, coalesce(t.c,0) c from accounts a
  left join (select l.account_id, sum(l.debit) d, sum(l.credit) c from journal_lines l join journal_entries e on e.id=l.entry_id
    where e.status='posted' group by l.account_id) t on t.account_id=a.id where a.is_postable`);
const rows = (tb as unknown as { rows: { d: string; c: string }[] }).rows;
const D = rows.reduce((s, r) => s + Number(r.d), 0), C = rows.reduce((s, r) => s + Number(r.c), 0);
console.log('TB_AFTER_OPENING', D.toFixed(2), C.toFixed(2), 'balanced', Math.abs(D - C) < 0.005);

const sub = await db.execute(sql`select coalesce(sum(balance),0) cb from customers where balance>0`);
const subS = await db.execute(sql`select coalesce(sum(balance),0) sb from suppliers where balance>0`);
const acc = await db.execute(sql`select a.code, coalesce(sum(l.debit-l.credit),0) net from accounts a
  left join journal_lines l on l.account_id=a.id left join journal_entries e on e.id=l.entry_id and e.status='posted'
  where a.code in ('1200','2100') group by a.code order by a.code`);
console.log('SUBLEDGER', JSON.stringify({ customers: (sub as never as { rows: unknown[] }).rows, suppliers: (subS as never as { rows: unknown[] }).rows, gl: (acc as never as { rows: unknown[] }).rows }));

try {
  await db.transaction(async (tx) => postOpeningBalances(tx, {}));
  console.log('SECOND_POST=ALLOWED_BAD');
} catch (e) {
  console.log('SECOND_POST_REJECTED:', (e as Error).message);
}
await pool.end();
