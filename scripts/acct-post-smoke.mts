import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { sql } from 'drizzle-orm';
import { postEntry, reverseEntryBySource } from '../src/lib/accounting-service';

const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@127.0.0.1:55432/app_db' });
const db = drizzle(pool);
const srcId = '11111111-1111-4111-8111-111111111111';

const e1 = await db.transaction(async (tx) =>
  postEntry(tx, {
    sourceType: 'invoice',
    sourceId: srcId,
    description: 'فاتورة اختبار',
    lines: [
      { account: 'ar_customers', debit: 1140, partyType: 'customer' },
      { account: 'sales', credit: 1000 },
      { account: 'tax_payable', credit: 140 },
      { account: 'cogs', debit: 600 },
      { account: 'inv_product', credit: 600 },
    ],
  })
);
console.log('ENTRY1=' + (e1 ? `${e1.entryNumber} D=${e1.totalDebit} C=${e1.totalCredit}` : 'null'));

const again = await db.transaction(async (tx) =>
  postEntry(tx, { sourceType: 'invoice', sourceId: srcId, description: 'تكرار', lines: [{ account: 'sales', credit: 1 }, { account: 'cash', debit: 1 }] })
);
console.log('IDEMPOTENT=' + (again?.entryNumber === e1?.entryNumber));

let unbalanced = 'no-throw';
try {
  await db.transaction(async (tx) =>
    postEntry(tx, { sourceType: 'manual', sourceId: null, description: 'غير متوازن', lines: [{ account: 'sales', credit: 100 }, { account: 'cash', debit: 90 }] })
  );
} catch (e) {
  unbalanced = (e as Error).name + ':' + (e as Error).message;
}
console.log('UNBALANCED=' + unbalanced);

const rev = await db.transaction(async (tx) =>
  reverseEntryBySource(tx, { sourceType: 'invoice', sourceId: srcId }, { sourceType: 'invoice_cancel', description: 'إلغاء' })
);
console.log('REVERSE=' + (rev ? `${rev.entryNumber} D=${rev.totalDebit} C=${rev.totalCredit} revOf=${rev.reversesEntryId === e1?.id}` : 'null'));

const bal = await db.execute(sql`select coalesce(sum(debit),0) d, coalesce(sum(credit),0) c from journal_lines`);
const rows = (bal as unknown as { rows: Array<{ d: string; c: string }> }).rows[0];
console.log('LEDGER_SUM=' + JSON.stringify(rows));
const st = await db.execute(sql`select entry_number, status from journal_entries order by entry_number`);
console.log('ENTRIES=' + JSON.stringify((st as unknown as { rows: unknown[] }).rows));
const arLine = await db.execute(sql`select l.debit, l.credit, a.code from journal_lines l join accounts a on a.id=l.account_id where a.code='1200' order by l.line_no`);
console.log('AR1200=' + JSON.stringify((arLine as unknown as { rows: unknown[] }).rows));
await pool.end();
