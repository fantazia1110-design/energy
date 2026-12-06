#!/usr/bin/env node
/**
 * اختبار إصلاح المرتجعات (returns refund fix):
 *  1) قيمة المرتجع تُحسب بعد خصم الفاتورة (prorated).
 *  2) الكاشير يختار: استرداد نقدي (افتراضي — بسقف المدفوع فعلاً ناقص المسترد سابقًا)
 *     أو رصيد دائن للعميل.
 *  3) إلغاء فاتورة مدفوعة بدون تحديد طريقة يحوّل المدفوع رصيدًا دائنًا (الاختيار النقدي
 *     ومسارات الإلغاء الأخرى في cancel-refund.mjs).
 *
 * المتطلبات: خادم التطبيق يعمل وقاعدة بيانات تجريبية مزروعة (seed-demo-data).
 *   BASE_URL=http://127.0.0.1:3100 DATABASE_URL=postgresql://... node scripts/tests/returns-refund.mjs
 *
 * الخروج 0 = كل الفحوص نجحت. يُنشئ فواتير/مرتجعات اختبارية (بادئة QA-RET).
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
const custBal = async (id) => Number((await q('select balance from customers where id=$1', [id]))[0].balance);
const stockOf = async (id) => Number((await q('select current_quantity from products where id=$1', [id]))[0].current_quantity);

async function main() {
  const cust = (await q("select id from customers where section='detergents' and code='CUS-DET-001' limit 1"))[0];
  const prod = (await q("select id from products where section='detergents' and code='PRD-DET-001' limit 1"))[0];
  if (!cust || !prod) throw new Error('بيانات الديمو غير مزروعة (شغّل seed-demo-data أولاً)');
  const CUS = cust.id, P1 = prod.id;
  const uid = Date.now();

  // ---------- R1: مرتجع كامل لفاتورة مدفوعة جزئياً — استرداد نقدي تلقائي ----------
  // فاتورة 500 (5×100)، مدفوع 200، متبقٍ 300. مرتجع كامل → يُسدد الدين 300 ويُسترد 200 نقدًا.
  let r = await api('POST', '/api/invoices', {
    section: 'detergents', customerId: CUS,
    items: [{ productId: P1, quantity: 5, unitPrice: 100 }],
    paidAmount: 200, paymentMethod: 'cash', notes: `QA-RET-R1-${uid}`,
  });
  const inv1 = r.json.data;
  const bal0 = await custBal(CUS);
  const it1 = (await q('select id from invoice_items where invoice_id=$1', [inv1.id]))[0];
  r = await api('POST', `/api/invoices/${inv1.id}/returns`, {
    items: [{ invoiceItemId: it1.id, quantity: 5 }], idempotencyKey: `qa-ret-r1-${uid}`,
  });
  check('R1 return ok', r.json.success, JSON.stringify(r.json).slice(0, 200));
  check('R1 creditApplied=300 (يسدد الدين)', near(r.json.creditApplied, 300), r.json.creditApplied);
  check('R1 refund=200 نقدًا (تلقائي حتى المدفوع)', near(r.json.refund, 200), r.json.refund);
  check('R1 customerCredit=0', near(r.json.customerCredit, 0), r.json.customerCredit);
  check('R1 رصيد العميل عاد كما كان', near(await custBal(CUS), bal0 - 300), `${bal0} -> ${await custBal(CUS)}`);
  const payRows = await q('select amount::float a from payments where invoice_id=$1 order by created_at', [inv1.id]);
  check('R1 قيد استرداد -200 في الدفعات', payRows.some((p) => near(p.a, -200)), JSON.stringify(payRows));

  // ---------- R2: قيمة المرتجع بعد خصم الفاتورة ----------
  // فاتورة 2×100 مع خصم 10% → الإجمالي 180 مدفوع بالكامل. مرتجع وحدة → 90 (مش 100) استرداد نقدي.
  r = await api('POST', '/api/invoices', {
    section: 'detergents', customerId: CUS,
    items: [{ productId: P1, quantity: 2, unitPrice: 100 }],
    discountPercentage: 10, paidAmount: 180, paymentMethod: 'cash', notes: `QA-RET-R2-${uid}`,
  });
  const inv2 = r.json.data;
  const it2 = (await q('select id from invoice_items where invoice_id=$1', [inv2.id]))[0];
  const bal2 = await custBal(CUS);
  r = await api('POST', `/api/invoices/${inv2.id}/returns`, {
    items: [{ invoiceItemId: it2.id, quantity: 1 }], idempotencyKey: `qa-ret-r2-${uid}`,
  });
  check('R2 return ok', r.json.success, JSON.stringify(r.json).slice(0, 200));
  check('R2 قيمة المرتجع 90 (بعد الخصم)', near(r.json.total, 90), r.json.total);
  check('R2 refund=90 نقدًا', near(r.json.refund, 90), r.json.refund);
  check('R2 الرصيد لا يتغير (مدفوعة بالكامل)', near(await custBal(CUS), bal2), `${bal2} -> ${await custBal(CUS)}`);
  // مرتجع الوحدة الثانية: المتبقي القابل للاسترداد = 180-90 = 90
  r = await api('POST', `/api/invoices/${inv2.id}/returns`, {
    items: [{ invoiceItemId: it2.id, quantity: 1 }], idempotencyKey: `qa-ret-r2b-${uid}`,
  });
  check('R2b refund=90 (سقف المدفوع ناقص المسترد)', near(r.json.refund, 90), r.json.refund);

  // ---------- R3: اختيار الرصيد الدائن ----------
  r = await api('POST', '/api/invoices', {
    section: 'detergents', customerId: CUS,
    items: [{ productId: P1, quantity: 1, unitPrice: 100 }],
    paidAmount: 100, paymentMethod: 'cash', notes: `QA-RET-R3-${uid}`,
  });
  const inv3 = r.json.data;
  const it3 = (await q('select id from invoice_items where invoice_id=$1', [inv3.id]))[0];
  const bal3 = await custBal(CUS);
  r = await api('POST', `/api/invoices/${inv3.id}/returns`, {
    items: [{ invoiceItemId: it3.id, quantity: 1 }], refundMethod: 'credit', idempotencyKey: `qa-ret-r3-${uid}`,
  });
  check('R3 return ok (credit)', r.json.success, JSON.stringify(r.json).slice(0, 200));
  check('R3 refund=0', near(r.json.refund, 0), r.json.refund);
  check('R3 customerCredit=100', near(r.json.customerCredit, 100), r.json.customerCredit);
  check('R3 رصيد العميل -100 (لصالحه)', near(await custBal(CUS), bal3 - 100), `${bal3} -> ${await custBal(CUS)}`);
  const mvCredit = await q("select amount::float a from customer_account_movements where reference_type='return_credit' and reference_id=$1", [r.json.data.id]);
  check('R3 حركة رصيد دائن موثقة', mvCredit.length === 1 && near(mvCredit[0].a, 100), JSON.stringify(mvCredit));

  // ---------- R4: إلغاء فاتورة مدفوعة بالكامل — الافتراضي تحويل المدفوع رصيدًا دائنًا ----------
  // (الاسترداد النقدي أصبح اختيارًا صريحًا refundMethod=cash — يُختبر في cancel-refund.mjs)
  const s4 = await stockOf(P1);
  r = await api('POST', '/api/invoices', {
    section: 'detergents', customerId: CUS,
    items: [{ productId: P1, quantity: 1, unitPrice: 100 }],
    paidAmount: 100, paymentMethod: 'cash', notes: `QA-RET-R4-${uid}`,
  });
  const inv4 = r.json.data;
  const bal4 = await custBal(CUS);
  r = await api('DELETE', `/api/invoices/${inv4.id}`);
  check('R4 cancel ok', r.json.success, JSON.stringify(r.json).slice(0, 150));
  check('R4 المخزون عاد +1', near(await stockOf(P1), s4), `${s4} -> ${await stockOf(P1)}`);
  check('R4 الرصيد ينخفض بالمدفوع (رصيد دائن)', near(await custBal(CUS), bal4 - 100), `${bal4} -> ${await custBal(CUS)}`);
  const pay4 = await q('select amount::float a, payment_method m, notes from payments where invoice_id=$1 order by created_at', [inv4.id]);
  check('R4 لا قيد صرف نقدي (الافتراضي رصيد دائن)', !pay4.some((p) => p.a < 0), JSON.stringify(pay4));
  const mv4 = await q("select amount::float a from customer_account_movements where reference_id=$1 and description like '%رصيد دائن%'", [inv4.id]);
  check('R4 حركة رصيد دائن 100 موثقة', mv4.some((m) => near(m.a, 100)), JSON.stringify(mv4));

  // ---------- R5: الإديمبوتنسي لا يزال يعمل ----------
  const key = `qa-ret-r5-${uid}`;
  const body5 = { items: [{ invoiceItemId: it3.id, quantity: 1 }], idempotencyKey: key };
  // it3 already fully returned in R3 — expect validation error, not crash; use inv2's item which is exhausted too. Instead test duplicate replay on a fresh return:
  r = await api('POST', '/api/invoices', {
    section: 'detergents', customerId: CUS,
    items: [{ productId: P1, quantity: 1, unitPrice: 50 }], paidAmount: 50, notes: `QA-RET-R5-${uid}`,
  });
  const inv5 = r.json.data;
  const it5 = (await q('select id from invoice_items where invoice_id=$1', [inv5.id]))[0];
  const body5b = { items: [{ invoiceItemId: it5.id, quantity: 1 }], idempotencyKey: key };
  const r5a = await api('POST', `/api/invoices/${inv5.id}/returns`, body5b);
  const r5b = await api('POST', `/api/invoices/${inv5.id}/returns`, body5b);
  check('R5 أول مرتجع ناجح', r5a.json.success, JSON.stringify(r5a.json).slice(0, 150));
  check('R5 الإعادة duplicate بلا مرتجع ثانٍ', r5b.json.duplicated === true, JSON.stringify(r5b.json).slice(0, 150));
  const retCount = await q('select count(*)::int c from sales_returns where invoice_id=$1', [inv5.id]);
  check('R5 مرتجع واحد فقط', retCount[0].c === 1, JSON.stringify(retCount));

  console.log(`\n==== ${pass} passed, ${fail} failed ====`);
  await pool.end();
  process.exit(fail > 0 ? 1 : 0);
}

main().catch(async (e) => { console.error('FATAL', e); await pool.end(); process.exit(1); });
