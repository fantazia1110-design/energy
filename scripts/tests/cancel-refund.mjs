#!/usr/bin/env node
/**
 * اختبار اختيار مصير المدفوع عند إلغاء فاتورة عليها دفعات:
 *  - credit (الافتراضي): المدفوع يتحول رصيدًا دائنًا للعميل (حركة حساب، بلا قيد صرف نقدي،
 *    وإجمالي مدفوعات العميل لا يتغير لأن المال ما زال محتجزًا لصالحه).
 *  - cash: قيد صرف سالب في سجل الدفعات وإجمالي المدفوعات ينخفض بالمدفوع.
 *
 * المتطلبات: خادم التطبيق يعمل وقاعدة بيانات تجريبية مزروعة (seed-demo-data).
 *   BASE_URL=http://127.0.0.1:3100 DATABASE_URL=postgresql://... node scripts/tests/cancel-refund.mjs
 *
 * الخروج 0 = كل الفحوص نجحت. يُنشئ فواتير اختبارية (بادئة QA-CXL).
 */
import pg from 'pg';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3100';
const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:55432/app_db';
const pool = new pg.Pool({ connectionString: DB_URL });
const q = (s, p) => pool.query(s, p).then((r) => r.rows);

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, '=>', detail); }
}
const near = (a, b, tol = 0.005) => Math.abs(Number(a) - Number(b)) < tol;
async function api(method, path, body) {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, json: await r.json() };
}
const custRow = async (id) => (await q('select balance::float b, total_payments::float tp from customers where id=$1', [id]))[0];
const stockOf = async (id) => Number((await q('select current_quantity from products where id=$1', [id]))[0].current_quantity);
const payRows = async (invId) => q('select amount::float a from payments where invoice_id=$1', [invId]);
const movements = async (invId) =>
  q("select movement_type t, amount::float a, balance_before::float bb, balance_after::float ba, description d from customer_account_movements where reference_id=$1 order by created_at, amount", [invId]);

async function makeInvoice(CUS, P1, uid, tag, paid) {
  const r = await api('POST', '/api/invoices', {
    section: 'detergents', customerId: CUS,
    items: [{ productId: P1, quantity: 5, unitPrice: 100 }],
    paidAmount: paid, paymentMethod: 'cash', notes: `QA-CXL-${tag}-${uid}`,
  });
  if (!r.json.success) throw new Error(`invoice ${tag}: ${JSON.stringify(r.json).slice(0, 200)}`);
  return r.json.data;
}

async function main() {
  const cust = (await q("select id from customers where section='detergents' and code='CUS-DET-001' limit 1"))[0];
  const prod = (await q("select id from products where section='detergents' and code='PRD-DET-001' limit 1"))[0];
  if (!cust || !prod) throw new Error('بيانات الديمو غير مزروعة (شغّل seed-demo-data أولاً)');
  const CUS = cust.id, P1 = prod.id;
  const uid = Date.now();

  // ---------- C1: إلغاء فاتورة مدفوعة جزئيًا بدون تحديد الطريقة → الافتراضي رصيد دائن ----------
  // فاتورة 500، مدفوع 200، متبقٍ 300. الإلغاء يزيل الدين 300 ويحوّل الـ200 رصيدًا دائنًا.
  let inv = await makeInvoice(CUS, P1, uid, 'C1', 200);
  let before = await custRow(CUS);
  const s1 = await stockOf(P1);
  let r = await api('DELETE', `/api/invoices/${inv.id}`);
  check('C1 cancel ok', r.json.success, JSON.stringify(r.json).slice(0, 150));
  let after = await custRow(CUS);
  check('C1 الرصيد انخفض 500 (إزالة دين 300 + رصيد دائن 200)', near(after.b, before.b - 500), `${before.b} -> ${after.b}`);
  check('C1 إجمالي المدفوعات لا يتغير (المال محتجز كرصيد)', near(after.tp, before.tp), `${before.tp} -> ${after.tp}`);
  const pay1 = await payRows(inv.id);
  check('C1 لا قيد صرف نقدي', !pay1.some((p) => p.a < 0), JSON.stringify(pay1));
  const mv1 = await movements(inv.id);
  check('C1 حركة إزالة الدين 300', mv1.some((m) => m.t === 'credit' && near(m.a, 300)), JSON.stringify(mv1));
  check('C1 حركة رصيد دائن 200', mv1.some((m) => m.t === 'credit' && near(m.a, 200) && m.d.includes('رصيد دائن')), JSON.stringify(mv1));
  check('C1 المخزون عاد +5', near(await stockOf(P1), s1 + 5), `${s1} -> ${await stockOf(P1)}`);
  const inv1row = (await q("select status, remaining_amount::float ra from invoices where id=$1", [inv.id]))[0];
  check('C1 الحالة cancelled والمتبقي صفر', inv1row.status === 'cancelled' && near(inv1row.ra, 0), JSON.stringify(inv1row));

  // ---------- C2: إلغاء بنفس الفاتورة المدفوعة جزئيًا لكن باختيار استرداد نقدي ----------
  inv = await makeInvoice(CUS, P1, uid, 'C2', 200);
  before = await custRow(CUS);
  r = await api('DELETE', `/api/invoices/${inv.id}?refundMethod=cash`);
  check('C2 cancel ok', r.json.success, JSON.stringify(r.json).slice(0, 150));
  after = await custRow(CUS);
  check('C2 الرصيد انخفض 300 فقط (إزالة الدين)', near(after.b, before.b - 300), `${before.b} -> ${after.b}`);
  check('C2 إجمالي المدفوعات انخفض 200', near(after.tp, before.tp - 200), `${before.tp} -> ${after.tp}`);
  const pay2 = await payRows(inv.id);
  check('C2 قيد صرف -200 في الدفعات', pay2.some((p) => near(p.a, -200)), JSON.stringify(pay2));
  const mv2 = await movements(inv.id);
  check('C2 لا حركة رصيد دائن', !mv2.some((m) => m.d.includes('رصيد دائن')), JSON.stringify(mv2));

  // ---------- C3: مسار PUT مع refundMethod=cash ----------
  inv = await makeInvoice(CUS, P1, uid, 'C3', 200);
  before = await custRow(CUS);
  r = await api('PUT', `/api/invoices/${inv.id}`, { status: 'cancelled', refundMethod: 'cash' });
  check('C3 cancel ok (PUT)', r.json.success, JSON.stringify(r.json).slice(0, 150));
  after = await custRow(CUS);
  check('C3 الرصيد انخفض 300 فقط', near(after.b, before.b - 300), `${before.b} -> ${after.b}`);
  const pay3 = await payRows(inv.id);
  check('C3 قيد صرف -200 موجود', pay3.some((p) => near(p.a, -200)), JSON.stringify(pay3));

  // ---------- C4: طريقة استرداد غير صالحة → 400 ----------
  inv = await makeInvoice(CUS, P1, uid, 'C4', 100);
  r = await api('PUT', `/api/invoices/${inv.id}`, { status: 'cancelled', refundMethod: 'banana' });
  check('C4 طريقة غير صالحة تُرفض 400', r.status === 400 && !r.json.success, `${r.status} ${JSON.stringify(r.json).slice(0, 120)}`);
  const inv4row = (await q('select status from invoices where id=$1', [inv.id]))[0];
  check('C4 الفاتورة لم تُلغَ', inv4row.status !== 'cancelled', inv4row.status);
  // نظّفها بالمسار الصحيح
  await api('DELETE', `/api/invoices/${inv.id}`);

  // ---------- C5: فاتورة غير مدفوعة — إلغاء افتراضي بلا قيود استرداد ----------
  inv = await makeInvoice(CUS, P1, uid, 'C5', 0);
  before = await custRow(CUS);
  r = await api('DELETE', `/api/invoices/${inv.id}`);
  check('C5 cancel ok', r.json.success, JSON.stringify(r.json).slice(0, 150));
  after = await custRow(CUS);
  check('C5 الرصيد انخفض 500 (كامل الدين)', near(after.b, before.b - 500), `${before.b} -> ${after.b}`);
  const pay5 = await payRows(inv.id);
  check('C5 لا دفعات على الإطلاق', pay5.length === 0, JSON.stringify(pay5));
  const mv5 = await movements(inv.id);
  check('C5 حركة إزالة دين واحدة فقط', mv5.filter((m) => m.t === 'credit').length === 1 && near(mv5[0].a, 500), JSON.stringify(mv5));

  console.log(`\n==== ${pass} passed, ${fail} failed ====`);
  await pool.end();
  process.exit(fail > 0 ? 1 : 0);
}

main().catch(async (e) => { console.error('FATAL', e); await pool.end(); process.exit(1); });
