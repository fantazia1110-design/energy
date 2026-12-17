/** Read-only checks for the fictional sample dataset in an explicitly selected database. */
import assert from 'node:assert/strict';
import pg from 'pg';
if (!process.env.DEMO_TEST_DATABASE_URL) throw new Error('DEMO_TEST_DATABASE_URL is required');
const client = new pg.Client({ connectionString: process.env.DEMO_TEST_DATABASE_URL });
try {
  await client.connect(); await client.query('BEGIN TRANSACTION READ ONLY');
  const counts = await client.query(`SELECT
    (SELECT count(*)::int FROM raw_materials WHERE code LIKE 'EX-%') materials,
    (SELECT count(*)::int FROM products WHERE code LIKE 'EX-%') products,
    (SELECT count(*)::int FROM formulas WHERE code LIKE 'EX-%' AND status='draft') formulas,
    (SELECT count(*)::int FROM suppliers WHERE code LIKE 'EX-%') suppliers,
    (SELECT count(*)::int FROM customers WHERE code LIKE 'EX-%') customers,
    (SELECT count(*)::int FROM invoices WHERE invoice_number LIKE 'EX-%' AND status='draft') invoices`);
  assert.deepEqual(counts.rows[0],{materials:9,products:6,formulas:6,suppliers:3,customers:3,invoices:3});
  const inconsistencies = await client.query(`SELECT
    (SELECT count(*)::int FROM (SELECT m.id,m.current_quantity,COALESCE(sum(s.quantity),0) q FROM raw_materials m LEFT JOIN warehouse_stocks s ON s.item_id=m.id AND s.item_type='raw_material' WHERE m.code LIKE 'EX-%' GROUP BY m.id) x WHERE current_quantity<>q) AS material_stock,
    (SELECT count(*)::int FROM (SELECT p.id,p.current_quantity,COALESCE(sum(s.quantity),0) q FROM products p LEFT JOIN warehouse_stocks s ON s.item_id=p.id AND s.item_type='product' WHERE p.code LIKE 'EX-%' GROUP BY p.id) x WHERE current_quantity<>q) AS product_stock,
    (SELECT count(*)::int FROM (SELECT i.id,i.total,COALESCE(sum(l.total),0) q FROM invoices i LEFT JOIN invoice_items l ON l.invoice_id=i.id WHERE i.invoice_number LIKE 'EX-%' GROUP BY i.id) x WHERE total<>q) AS invoice_totals,
    (SELECT count(*)::int FROM products p LEFT JOIN formulas f ON f.id=p.formula_id AND f.status='draft' LEFT JOIN formula_versions v ON v.id=p.formula_version_id AND v.formula_id=f.id WHERE p.code LIKE 'EX-%' AND (f.id IS NULL OR v.id IS NULL)) AS invalid_formulas`);
  assert.deepEqual(inconsistencies.rows[0],{material_stock:0,product_stock:0,invoice_totals:0,invalid_formulas:0});
  await client.query('COMMIT'); console.log('Fictional demo counts, draft status, stock and invoice checks passed');
} catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
finally { await client.end(); }
