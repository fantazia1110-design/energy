/**
 * اختبار D1 عبر HTTP حقيقي ضد قاعدة الاختبار المعزولة.
 * يثبت أن الـendpoint الفعلي لا يُسجّل عمليتين ماليتين عند إعادة الإرسال.
 */
const BASE = process.env.IDEM_BASE || 'http://127.0.0.1:3477';

// نقرأ عدد الدفعات من قاعدة الاختبار مباشرة (لا يوجد endpoint قائمة للدفعات).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
/* pg من النسخة المكتبية أو من تبعيات المشروع، مع تخطي صريح لو غير متاح */
const nodePath = require('node:path');
function loadPg() {
  for (const candidate of [nodePath.join(process.cwd(), 'desktop-resources', 'pg', 'node_modules', 'pg'), 'pg']) {
    try { return require(candidate); } catch { /* جرّب التالي */ }
  }
  return null;
}
const pgModule = loadPg();
if (!pgModule) {
  console.log('SKIP: حزمة pg غير متاحة (شغّل npm install أو استخدم النسخة المكتبية).');
  process.exit(0);
}
if (!String(process.env.DATABASE_URL || '').trim()) {
  console.log('SKIP: DATABASE_URL غير مضبوط — الاختبار محتاج قاعدة اختبار معزولة.');
  process.exit(0);
}
const { Client } = pgModule;
const TEST_DB = process.env.TEST_DB_NAME || 'bravo_idem_test';
if (TEST_DB === 'app_db') { console.error('REFUSING: app_db is protected'); process.exit(1); }
const pgConn = { host: '127.0.0.1', port: Number(process.env.DEV_DB_PORT || 55432), user: 'postgres', password: 'postgres', database: TEST_DB };
async function countPayments(customerId) {
  const c = new Client(pgConn);
  await c.connect();
  const r = await c.query('SELECT count(*)::int AS n FROM payments WHERE customer_id = $1', [customerId]);
  await c.end();
  return r.rows[0].n;
}
async function getBalance(customerId) {
  const c = new Client(pgConn);
  await c.connect();
  const r = await c.query('SELECT balance FROM customers WHERE id = $1', [customerId]);
  await c.end();
  return r.rows[0] ? Number(r.rows[0].balance) : null;
}

const post = async (path, body) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const get = async (path) => {
  const r = await fetch(BASE + path);
  return { status: r.status, body: await r.json().catch(() => null) };
};

let pass = 0, fail = 0;
const rows = [];
const check = async (name, fn) => {
  try { await fn(); pass++; rows.push({ s: 'PASS', name }); }
  catch (e) { fail++; rows.push({ s: 'FAIL', name, e: String(e.message).slice(0, 240) }); }
};
const assert = (c, m) => { if (!c) throw new Error(m); };

// عميل للاختبار
const cust = await post('/api/customers', { name: { ar: 'عميل اختبار idem ' + Date.now() }, phone: '0100000' + String(Date.now()).slice(-4), section: 'detergents' });
const customerId = cust.body?.data?.id;
console.log('customer:', cust.status, customerId || JSON.stringify(cust.body).slice(0, 120));

if (!customerId) {
  console.log('\nBLOCKED: could not create a test customer — cannot run HTTP payment test.');
  console.log('reason:', JSON.stringify(cust.body).slice(0, 300));
  process.exit(2);
}

const countBefore = await countPayments(customerId);

await check('double-submit with same key creates ONE payment', async () => {
  const key = 'http-key-' + Date.now();
  const payload = { amount: 100, paymentMethod: 'cash', idempotencyKey: key };
  const balBefore = await getBalance(customerId);
  const r1 = await post('/api/customers/' + customerId + '/payments', payload);
  const r2 = await post('/api/customers/' + customerId + '/payments', payload);
  assert(r1.status === 200, 'first status ' + r1.status);
  assert(r2.status === 200, 'second status ' + r2.status);
  assert(r1.body?.duplicated !== true, 'first should not be marked duplicated');
  assert(r2.body?.duplicated === true, 'second should be marked duplicated');
  const countAfter = await countPayments(customerId);
  assert(countAfter - countBefore === 1, 'expected exactly 1 new payment, got ' + (countAfter - countBefore));
  // لا مضاعفة لتحديث الرصيد: خصم واحد فقط رغم الإرسال المزدوج.
  const balAfter = await getBalance(customerId);
  assert(balAfter === balBefore - 100, 'expected single balance deduction to ' + (balBefore - 100) + ', got ' + balAfter);
});

await check('different key creates a separate payment', async () => {
  const r = await post('/api/customers/' + customerId + '/payments', { amount: 50, paymentMethod: 'cash', idempotencyKey: 'other-' + Date.now() });
  assert(r.status === 200, 'status ' + r.status);
  assert(r.body?.duplicated !== true, 'should be a new payment');
});

await check('no key still works (backward compatible)', async () => {
  const r = await post('/api/customers/' + customerId + '/payments', { amount: 10, paymentMethod: 'cash' });
  assert(r.status === 200, 'status ' + r.status);
});

await check('invalid key rejected with 400', async () => {
  const r = await post('/api/customers/' + customerId + '/payments', { amount: 10, paymentMethod: 'cash', idempotencyKey: '   ' });
  assert(r.status === 400, 'expected 400, got ' + r.status);
});

await check('concurrent same-key requests create ONE payment', async () => {
  const key = 'conc-' + Date.now();
  const payload = { amount: 25, paymentMethod: 'cash', idempotencyKey: key };
  const b = await countPayments(customerId);
  const balB = await getBalance(customerId);
  const results = await Promise.all(Array.from({ length: 6 }, () => post('/api/customers/' + customerId + '/payments', payload)));
  const created = (await countPayments(customerId)) - b;
  assert(created === 1, 'expected exactly 1 payment from 6 concurrent, got ' + created);
  const ok = results.filter((r) => r.status === 200).length;
  assert(ok >= 1, 'at least one should succeed, got ' + ok);
  // التزامن لا يضاعف الرصيد أيضًا: خصم واحد فقط.
  const balA = await getBalance(customerId);
  assert(balA === balB - 25, 'expected single balance deduction to ' + (balB - 25) + ', got ' + balA);
});

// محاكاة انقطاع/فشل قبل الالتزام: طلب مرفوض (400) بمفتاح K، ثم إعادة المحاولة بنفس K تنجح مرة واحدة.
await check('failed request with key K then retry with same key succeeds ONCE', async () => {
  const key = 'retry-' + Date.now();
  const bad = await post('/api/customers/' + customerId + '/payments', { amount: -5, paymentMethod: 'cash', idempotencyKey: key });
  assert(bad.status === 400, 'invalid amount should be 400, got ' + bad.status);
  const before = await countPayments(customerId);
  const good = await post('/api/customers/' + customerId + '/payments', { amount: 40, paymentMethod: 'cash', idempotencyKey: key });
  assert(good.status === 200, 'retry should succeed, got ' + good.status + ' ' + JSON.stringify(good.body).slice(0, 160));
  assert(good.body?.duplicated !== true, 'retry after failure should be a fresh payment');
  const created = (await countPayments(customerId)) - before;
  assert(created === 1, 'expected exactly 1 payment after retry, got ' + created);
});

/* ── D1 Returns: ربط المرتجع بمفتاح مستقل (invoice_return.create) ──
   كل العمليات على قاعدة الاختبار فقط وتُقاس آثارها مباشرة من SQL:
   عدد sales_returns · رصيد المخزون · رصيد العميل · قيمة الاسترداد · أثر آخر.
*/

async function queryOne(sql, params) {
  const c = new Client(pgConn);
  await c.connect();
  const r = await c.query(sql, params);
  await c.end();
  return r.rows[0];
}
const countReturns = async (invoiceId) => Number((await queryOne('SELECT count(*)::int AS n FROM sales_returns WHERE invoice_id = $1', [invoiceId])).n);
const getStock = async (productId) => Number((await queryOne('SELECT current_quantity AS q FROM products WHERE id = $1', [productId])).q);
const countRefundRows = async (invoiceId) => Number((await queryOne('SELECT count(*)::int AS n FROM payments WHERE invoice_id = $1 AND amount < 0', [invoiceId])).n);
const getInvoiceReturnAmount = async (invoiceId) => Number((await queryOne('SELECT return_amount AS a FROM invoices WHERE id = $1', [invoiceId])).a);

// عملة افتراضية مطلوبة لتثبيت العملة عند إنشاء الفاتورة (الاختبار يستخدم إدراج مباشر)
await (async () => {
  const c = new Client(pgConn);
  await c.connect();
  if (TEST_DB !== 'bravo_idem_test') throw new Error('refusing to seed currency outside bravo_idem_test');
  await c.query(
    `INSERT INTO currencies (code, name, symbol, rate, is_default, is_active) VALUES ('EGP', $1::jsonb, 'E£', 1, true, true) ON CONFLICT DO NOTHING`,
    [JSON.stringify({ ar: 'جنيه', en: 'EGP' })]
  );
  await c.end();
})();

// عدادات آثار قبل التهيئة (كل سيناريو يقيس DelTa ضد لقطته)
const prodRes = await post('/api/products', { name: { ar: 'منتج اختبار المرتجع ' + Date.now() }, section: 'detergents', retailPrice: '10', currentQuantity: '50' });
const productId = prodRes.body?.data?.id;
console.log('product:', prodRes.status, productId || JSON.stringify(prodRes.body).slice(0, 120));
if (!productId) { console.log('\nBLOCKED: product seed failed'); process.exit(2); }

// فاتورة نصف مدفوعة (qty=2 × 10 = 20، مدفوع 10) — تسمح برصيد واسترداد محاسبيين
const invRes = await post('/api/invoices', { customerId, section: 'detergents', items: [{ productId, quantity: '2', unitPrice: '10' }], payments: [{ method: 'cash', amount: '10' }], idempotencyKey: 'seed-inv-' + Date.now() });
const invoiceId = invRes.body?.data?.id;
console.log('invoice:', invRes.status, invoiceId || JSON.stringify(invRes.body).slice(0, 160));
if (!invoiceId) { console.log('\nBLOCKED: invoice seed failed'); process.exit(2); }

await check('returns: مفتاح غائب → 400', async () => {
  const r = await post('/api/invoices/' + invoiceId + '/returns', { items: [{ productId, quantity: '1' }] });
  assert(r.status === 400, 'expected 400, got ' + r.status);
});

await check('returns: تكرار نفس المفتاح يُعيد نفس المرتجع دون أثر مالي/مخزوني مكرر', async () => {
  const key = 'ret-key-' + Date.now();
  const payload = { items: [{ productId, quantity: '1' }], reason: 'فحص', idempotencyKey: key };
  const returnsBefore = await countReturns(invoiceId);
  const stockBefore = await getStock(productId);
  const balBefore = await getBalance(customerId);
  const retAmtBefore = await getInvoiceReturnAmount(invoiceId);
  const r1 = await post('/api/invoices/' + invoiceId + '/returns', payload);
  assert(r1.status === 200, 'first status ' + r1.status + ' ' + JSON.stringify(r1.body).slice(0, 160));
  assert(r1.body?.duplicated !== true, 'first should not be duplicated');
  const returnId = r1.body?.data?.id || r1.body?.data?.returnRecord?.id;
  const r2 = await post('/api/invoices/' + invoiceId + '/returns', payload);
  assert(r2.status === 200, 'second status ' + r2.status);
  assert(r2.body?.duplicated === true, 'second should be duplicated');
  const returnId2 = r2.body?.data?.returnId;
  assert(returnId2 === returnId, 'duplicate must reference original returnId, got ' + returnId2);
  const returnsAfter = await countReturns(invoiceId);
  assert(returnsAfter - returnsBefore === 1, 'expected exactly 1 new return, got ' + (returnsAfter - returnsBefore));
  const stockAfter = await getStock(productId);
  assert(stockAfter - stockBefore === 1, 'expected single stock restore +1, got ' + (stockAfter - stockBefore));
  const balAfter = await getBalance(customerId);
  assert(balAfter === balBefore - 10, 'expected single credit -10 to ' + (balBefore - 10) + ', got ' + balAfter);
  const retAmtAfter = await getInvoiceReturnAmount(invoiceId);
  assert(retAmtAfter - retAmtBefore === 10, 'expected single return_amount +10, got ' + (retAmtAfter - retAmtBefore));
});

await check('returns: مفتاح جديد ⇒ عملية مستقلة (مرتجع ثانٍ أثرته منفصلة)', async () => {
  const r = await post('/api/invoices/' + invoiceId + '/returns', { items: [{ productId, quantity: '1' }], reason: 'ثاني', idempotencyKey: 'ret-key-2-' + Date.now() });
  assert(r.status === 200, 'status ' + r.status);
  assert(r.body?.duplicated !== true, 'should be a new return');
  // المبلغ المرتجع بعد: الفاتورة نصف مدفوعة ⇒ total 10 لكن remaining 10 ⇒ credit 10 ⇒ balance -10 أكثر (مجموع مرتجعين)
});

await check('returns: مفتاح نطاق آخر (invoice.create) لا يُخلط مع مرتجع (scope مُستقل)', async () => {
  const key = 'xscope-' + Date.now();
  const inv2 = await post('/api/invoices', { customerId, section: 'detergents', items: [{ productId, quantity: '1', unitPrice: '10' }], payments: [{ method: 'cash', amount: '10' }], idempotencyKey: key });
  assert(inv2.status === 200, 'invoice create status ' + inv2.status + ' ' + JSON.stringify(inv2.body).slice(0, 160));
  const inv2Id = inv2.body?.data?.id;
  const r = await post('/api/invoices/' + inv2Id + '/returns', { items: [{ productId, quantity: '1' }], idempotencyKey: key });
  assert(r.status === 200, 'returns with other-scope key status ' + r.status);
  assert(r.body?.duplicated !== true, 'other scope must not be treated as duplicate');
});

await check('returns: فشل (كمية زائدة) ثم إعادة بمفتاح نفسه تنجح مرة واحدة', async () => {
  // فاتورة طازة: الفاتورة الرئيسية نفدت حدها بـtestين سابقين
  const invRetry = await post('/api/invoices', { customerId, section: 'detergents', items: [{ productId, quantity: '2', unitPrice: '10' }], payments: [{ method: 'cash', amount: '10' }], idempotencyKey: 'seed-retry-' + Date.now() });
  assert(invRetry.status === 200, 'retry-invoice status ' + invRetry.status);
  const invRetryId = invRetry.body?.data?.id;
  const key = 'ret-retry-' + Date.now();
  const bad = await post('/api/invoices/' + invRetryId + '/returns', { items: [{ productId, quantity: '999' }], idempotencyKey: key });
  assert(bad.status === 400, 'over-return should be 400, got ' + bad.status);
  const before = await countReturns(invRetryId);
  const good = await post('/api/invoices/' + invRetryId + '/returns', { items: [{ productId, quantity: '1' }], idempotencyKey: key });
  assert(good.status === 200, 'retry should succeed, got ' + good.status + ' ' + JSON.stringify(good.body).slice(0, 160));
  assert(good.body?.duplicated !== true, 'retry after failure should be fresh');
  const created = (await countReturns(invRetryId)) - before;
  assert(created === 1, 'expected exactly 1 return after retry, got ' + created);
});

await check('returns: طلبان متزامنان بالمفتاح نفسه ⇒ أثر واحد فقط', async () => {
  // فاتورة طازة قابلة للراجع الكامل للتحكم في الحد الأقصى
  const inv3 = await post('/api/invoices', { customerId, section: 'detergents', items: [{ productId, quantity: '3', unitPrice: '10' }], payments: [{ method: 'cash', amount: '30' }], idempotencyKey: 'seed-3-' + Date.now() });
  assert(inv3.status === 200, 'invoice3 status ' + inv3.status);
  const inv3Id = inv3.body?.data?.id;
  const key = 'ret-conc-' + Date.now();
  const payload = { items: [{ productId, quantity: '1' }], reason: 'مزامن', idempotencyKey: key };
  const b = await countReturns(inv3Id);
  const results = await Promise.all(Array.from({ length: 6 }, () => post('/api/invoices/' + inv3Id + '/returns', payload)));
  const created = (await countReturns(inv3Id)) - b;
  assert(created === 1, 'expected exactly 1 return from 6 concurrent, got ' + created);
  // الأثر الواحد: بدء السباق يعيد نفس المرجع بعد أول نجاحِّية
  const first = results.find((r) => r.body?.duplicated !== true);
  assert(first && first.status === 200, 'at least one should be a fresh success');
});

await check('returns: محتوى مختلف مع نفس المفتاح ⇒ يُعاد الأصلي (سياسة D1 المركزية)', async () => {
  const inv4 = await post('/api/invoices', { customerId, section: 'detergents', items: [{ productId, quantity: '2', unitPrice: '10' }], payments: [{ method: 'cash', amount: '20' }], idempotencyKey: 'seed-4-' + Date.now() });
  assert(inv4.status === 200, 'invoice4 status ' + inv4.status);
  const inv4Id = inv4.body?.data?.id;
  const key = 'ret-diff-' + Date.now();
  const r1 = await post('/api/invoices/' + inv4Id + '/returns', { items: [{ productId, quantity: '1' }], idempotencyKey: key });
  assert(r1.status === 200, 'first status ' + r1.status);
  const returnId1 = r1.body?.data?.id;
  const before = await countReturns(inv4Id);
  // محتوى آخر (quantity 2) بنفس المفتاح
  const r2 = await post('/api/invoices/' + inv4Id + '/returns', { items: [{ productId, quantity: '2' }], idempotencyKey: key });
  assert(r2.status === 200, 'second status ' + r2.status);
  assert(r2.body?.duplicated === true, 'different content with same key must return original');
  assert(r2.body?.data?.returnId === returnId1, 'must reference original return');
  const created = (await countReturns(inv4Id)) - before;
  assert(created === 0, 'expected no new return for different content with same key, got ' + created);
});

await check('returns: استرداد نقدي (سطر payments سالب) يؤثِّر مرة واحدة', async () => {
  // فاتورة مدفوعة بالكامل (remaining 0) ⇒ creditApplied 0 ⇒ refund = refundAmount (سالب)
  const inv5 = await post('/api/invoices', { customerId, section: 'detergents', items: [{ productId, quantity: '1', unitPrice: '5' }], payments: [{ method: 'cash', amount: '5' }], idempotencyKey: 'seed-5-' + Date.now() });
  assert(inv5.status === 200, 'invoice5 status ' + inv5.status);
  const inv5Id = inv5.body?.data?.id;
  const key = 'ret-refund-' + Date.now();
  const payload = { items: [{ productId, quantity: '1' }], refundAmount: '5', idempotencyKey: key };
  const b = await countRefundRows(inv5Id);
  const sumRefund = async () => Number((await queryOne('SELECT COALESCE(SUM(amount), 0)::numeric AS s FROM payments WHERE invoice_id = $1 AND amount < 0', [inv5Id])).s);
  const sumBefore = await sumRefund();
  const r1 = await post('/api/invoices/' + inv5Id + '/returns', payload);
  assert(r1.status === 200, 'first refund status ' + r1.status + ' ' + JSON.stringify(r1.body).slice(0, 160));
  const sumAfter1 = await sumRefund();
  assert(sumAfter1 - sumBefore === -5, 'expected single refund -5 in DB, got delta ' + (sumAfter1 - sumBefore));
  const r2 = await post('/api/invoices/' + inv5Id + '/returns', payload);
  assert(r2.body?.duplicated === true, 'second should be duplicated');
  const created = (await countRefundRows(inv5Id)) - b;
  assert(created === 1, 'expected exactly 1 negative refund row, got ' + created);
  // أثر واحد فقط حتى بعد التكرار (المجموع ثابت)
  assert((await sumRefund()) === sumAfter1, 'refund total must not change on duplicate');
});

console.log('\n=== D1 HTTP idempotency (real endpoints, isolated DB) ===');
for (const r of rows) console.log(r.s + '  ' + r.name + (r.e ? '   <- ' + r.e : ''));
console.log('\nPASS=' + pass + '  FAIL=' + fail + '  TOTAL=' + (pass + fail) + '\n');
process.exit(fail === 0 ? 0 : 1);
