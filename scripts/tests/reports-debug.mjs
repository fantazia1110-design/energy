import pg from 'pg';
const { Client } = pg;
const url = 'postgresql://postgres:postgres@127.0.0.1:55432/bravo_idem_test';
const c = new Client({ connectionString: url });
await c.connect();
const q = async (sql, params=[]) => (await c.query(sql, params)).rows;
const ret = await q(`SELECT sales_return_items.return_id, sales_return_items.quantity, sales_return_items.cost_at_time FROM sales_return_items  LIMIT 5`);
console.log('recent return items:', JSON.stringify(ret));
const cogs = await q(`SELECT COALESCE(SUM(cost_total),0)::numeric AS total_cogs FROM invoices WHERE invoice_date >= '2026-11-09' AND invoice_date < '2026-12-31' AND status IN ('confirmed','paid','partially_paid')`);
console.log('sum cost_total Nov 9+:', JSON.stringify(cogs));
const retc = await q(`SELECT COALESCE(SUM(quantity * cost_at_time),0)::numeric AS returns_cogs FROM sales_return_items JOIN sales_returns ON sales_return_items.return_id = sales_returns.id WHERE sales_returns.return_date >= '2026-11-09'`);
console.log('returns cogs Nov 9+:', JSON.stringify(retc));
// أُجِّل إغلاق الاتصال إلى نهاية الاستعلامات (كان يغلق قبلها في الأصل).


const invs = await q(`SELECT id, invoice_number, invoice_date::date FROM invoices WHERE total = 50 AND cost_total = 20 ORDER BY invoice_date DESC LIMIT 4`);
console.log('invs:', JSON.stringify(invs));
const rets = await q(`SELECT id, return_number, return_date::date, return_amount, total FROM sales_returns ORDER BY return_date DESC LIMIT 5`);
console.log('returns:', JSON.stringify(rets));
await c.end();
