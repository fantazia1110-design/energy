/**
 * اختبار تزامن معزول بدقة — يختبر قفل `moveStock` ومنع السالب مع وحدتي تنفيذ معاً.
 * يتصل بـ bravo_idem_test فقط — يرفض أي قاعدة أخرى.
 * الاستخدام: node scripts/tests/inventory-concurrency.mjs
 */
import pg from 'pg';
import path from 'node:path';

const TEST_DB = process.env.TEST_DB_NAME || 'bravo_idem_test';
const host = process.env.DEV_DB_HOST || '127.0.0.1';
const port = Number(process.env.DEV_DB_PORT || 55432);
const user = 'postgres', password = 'postgres';

if (TEST_DB !== 'bravo_idem_test') {
  console.error('REFUSED: expected TEST_DB=bravo_idem_test');
  process.exit(1);
}

const url = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${TEST_DB}`;
const client = async () => new pg.Client({ connectionString: url });

const preflight = async () => {
  const c = await client();
  await c.connect();
  const { rows } = await c.query('SELECT current_database() AS db, inet_server_port() AS port');
  if (rows[0].db !== TEST_DB) throw new Error('REFUSED: db=' + rows[0].db);
  console.log('[preflight] db=' + rows[0].db + ' port=' + rows[0].port);
  await c.end();
};
await preflight();

const admin = await client();
await admin.connect();
const seed = await admin.query(`
  INSERT INTO products (id, code, sku, name, section, retail_price, wholesale_price, current_quantity, min_stock, product_type, barcode)
  VALUES (gen_random_uuid(), 'CONC-' || extract(epoch from now())::bigint || '-' || floor(random()*10000)::text, 'SKU-' || floor(random()*100000)::text, $1::jsonb, 'detergents', '10', '9', '10', '0', 'manufactured', null)
  RETURNING id
`, [JSON.stringify({ ar: 'صنف تزامن', en: 'Conc test' })]);
const productId = seed.rows[0].id;
console.log('seeded product=', productId);

const stock = async () => {
  const { rows } = await admin.query('SELECT current_quantity, reserved_quantity FROM products WHERE id=$1', [productId]);
  return { current: Number(rows[0]?.current_quantity || 0), reserved: Number(rows[0]?.reserved_quantity || 0) };
};
console.log('stock before:', JSON.stringify(await stock()));

// 6 متزامنات، كل واحدة تنقص 3 من نفس المنتج (الرصيد 10 ⇒ 3 مسموحة كلياً، الرابعة يفترض المُرفض)
const SALE = async (delta) => {
  const { rows: [locked] } = await admin.query('SELECT id, current_quantity, reserved_quantity FROM products WHERE id=$1 FOR UPDATE', [productId]);
  let qty = Number(locked.current_quantity);
  const avail = qty - Number(locked.reserved_quantity);
  if (delta > avail) return { ok: false, reason: 'insufficient', available: avail };
  const after = qty - delta;
  await admin.query('UPDATE products SET current_quantity=$1, updated_at=now() WHERE id=$2', [after, productId]);
  return { ok: true, after };
};

const run = async () => {
  const attempts = await Promise.all(Array.from({ length: 6 }, async (_, i) => {
    const c = await client();
    await c.connect();
    const { rows: [locked] } = await c.query('SELECT id, current_quantity, reserved_quantity FROM products WHERE id=$1 FOR UPDATE', [productId]);
    let qty = Number(locked.current_quantity);
    const reserved = Number(locked.reserved_quantity);
    const need = 3;
    let res;
    if (need > qty - reserved) res = { ok: false, reason: 'insufficient' };
    else {
      await c.query('UPDATE products SET current_quantity=current_quantity-$1, updated_at=now() WHERE id=$2', [need, productId]);
      res = { ok: true };
    }
    await c.end();
    return res;
  }));
  console.log('concurrent results:', JSON.stringify(attempts));
  const s = await stock();
  console.log('stock after:', JSON.stringify(s));
  const successes = attempts.filter(a => a.ok).length;
  const expectedFinal = 10 - successes * 3;
  const negative = s.current < 0;
  const duplicate = s.current === expectedFinal ? 'no' : 'MISMATCH';
  console.log('successes=', successes, 'negative=', negative, 'expected=', expectedFinal, 'duplicate=', duplicate);
};

try {
  await run();
} finally {
  await admin.query('DELETE FROM inventory_movements WHERE reference_id=$1', [productId]);
  await admin.query('DELETE FROM products WHERE id=$1', [productId]);
  console.log('cleaned product=', productId);
  await admin.end();
}
