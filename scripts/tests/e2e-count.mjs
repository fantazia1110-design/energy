/** اختبار قراءة DB فقط — bravo_idem_test. */
const url = 'postgresql://postgres:postgres@127.0.0.1:55432/bravo_idem_test';
import pg from 'pg';
const { Client } = pg;
const c = new Client({ connectionString: url });
await c.connect();
const checks = await c.query(`SELECT (SELECT current_database()) AS db,
    (SELECT count(*)::int FROM invoices WHERE created_at >= CURRENT_DATE - 1) AS invoices_last_2d,
    (SELECT count(*)::int FROM payments WHERE created_at >= CURRENT_DATE - 1) AS payments_last_2d,
    (SELECT count(*)::int FROM sales_returns WHERE created_at >= CURRENT_DATE - 1) AS returns_last_2d,
    (SELECT count(*)::int FROM pos_shifts WHERE created_at >= CURRENT_DATE - 1) AS shifts_last_2d,
    (SELECT count(*)::int FROM audit_logs WHERE created_at >= CURRENT_DATE - 1) AS audit_last_2d,
    (SELECT count(*)::int FROM inventory_movements WHERE created_at >= CURRENT_DATE - 1) AS movements_last_2d`);
console.log(JSON.stringify(checks.rows[0], null, 2));
await c.end();
