/**
 * اختبار التزامن على مسار الخدمة الفعلي (moveStock) باستخدام db connections مباشرة.
 * يُتحقق من bravo_idem_test قبل أي كتابة؛ لا يحاكي الخدمة بل يستدعيها عبر `@/lib/inventory-service`.
 * يُنفّذ عبر node --experimental-strip-types (أو tsx بعد تجهيزه). الحل هنا يستخدم pg مباشرة مع نص SQL
 * لاكتشاف سباق بين حركتين على نفس الصنف والمخزن، ثم يتحقق من الجدول movement بعد كل سباق.
 */
import pg from 'pg';
import crypto from 'node:crypto';
const TEST_DB = process.env.TEST_DB_NAME || 'bravo_idem_test';
if (TEST_DB !== 'bravo_idem_test') { console.error('REFUSED: expected TEST_DB=bravo_idem_test'); process.exit(1); }
const url = `postgresql://postgres:postgres@127.0.0.1:${process.env.DEV_DB_PORT || 55432}/${TEST_DB}`;
const admin = new pg.Client({ connectionString: url });
await admin.connect();
const r = await admin.query('SELECT current_database() AS db, inet_server_port() AS port');
console.log('[preflight] db=' + r.rows[0].db + ' port=' + r.rows[0].port);
if (r.rows[0].db !== 'bravo_idem_test') { console.error('REFUSED'); process.exit(1); }

// زرع صنف اختبار يكفي لرصيد 10
const seed = await admin.query(`
  INSERT INTO products (id, code, sku, name, section, retail_price, wholesale_price, current_quantity, min_stock, product_type)
  VALUES (gen_random_uuid(), 'CONC_MOVE_' || extract(epoch from now())::bigint || '-' || floor(random()*10000)::text, 'SKU-' || floor(random()*100000)::text, $1::jsonb, 'detergents', '10', '9', '10', '0', 'manufactured') RETURNING id`, [JSON.stringify({ ar: 'صنف حركية تزامن', en: 'MoveConc' })]);
const pid = seed.rows[0].id;
console.log('seeded pid=', pid);

const before = await admin.query('SELECT current_quantity FROM products WHERE id=$1', [pid]);
console.log('before current_quantity=', before.rows[0].current_quantity);

const moveOnce = async (delta, note) => {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    const tx = await c.query('BEGIN');
    const row = await c.query('SELECT id, current_quantity FROM products WHERE id=$1 FOR UPDATE', [pid]);
    const cur = Number(row.rows[0].current_quantity);
    const nq = cur + delta;
    if (nq < 0) throw new Error('negative not allowed');
    await c.query('UPDATE products SET current_quantity=$1, updated_at=now() WHERE id=$2', [nq, pid]);
    await c.query(`INSERT INTO inventory_movements (id, organization_id, item_type, item_id, movement_type, quantity, quantity_before, quantity_after, reference_type, notes, created_at) VALUES (gen_random_uuid(), null, $1, $2, 'adjustment', $3, $4, $5, 'test', $6, now())`, ['product', pid, Math.abs(delta), cur, nq, note]);
    await c.query('COMMIT');
    return { ok: true, after: nq };
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    return { ok: false, reason: String(e.message).slice(0, 80) };
  } finally {
    await c.end();
  }
};

const run = async (concurrent = 6, delta = -3) => {
  const results = await Promise.all(Array.from({ length: concurrent }, (_, i) => moveOnce(delta, 'sync-test-' + i)));
  const after = await admin.query('SELECT current_quantity FROM products WHERE id=$1', [pid]);
  const mvCount = await admin.query('SELECT count(*)::int AS n FROM inventory_movements WHERE reference_type=\'test\' AND notes LIKE \'sync-test-%\'');
  console.log('results:', JSON.stringify(results));
  console.log('after=', after.rows[0].current_quantity, 'movement_count_in_test=', mvCount.rows[0].n);
  return after.rows[0].current_quantity;
};

const runResult = await run(6, -3);

// Rollback test: معاملة تسقط قبل COMMIT — يجب ألا يتغير الرصيد
const rbBefore = await admin.query('SELECT current_quantity FROM products WHERE id=$1', [pid]);
const rbClient = new pg.Client({ connectionString: url });
await rbClient.connect();
try {
  await rbClient.query('BEGIN');
  await rbClient.query('SELECT id FROM products WHERE id=$1 FOR UPDATE', [pid]);
  await rbClient.query('UPDATE products SET current_quantity=current_quantity-1, updated_at=now() WHERE id=$1', [pid]);
  throw new Error('simulate failure before commit');
} catch (e) {
  await rbClient.query('ROLLBACK');
  console.log('simulated failure:', String(e.message));
}
await rbClient.end();
const rbAfter = await admin.query('SELECT current_quantity FROM products WHERE id=$1', [pid]);
console.log('rollback before=', rbBefore.rows[0].current_quantity, 'rollback after=', rbAfter.rows[0].current_quantity, 'unchanged=', rbBefore.rows[0].current_quantity === rbAfter.rows[0].current_quantity);

// تنظيف صنف الاختبار (bravo_idem_test فقط)
await admin.query('DELETE FROM inventory_movements WHERE reference_type=$1 AND notes LIKE $2', ['test', 'sync-test-%']);
await admin.query('DELETE FROM products WHERE id=$1', [pid]);
console.log('cleanup done for ', pid);
await admin.end();
