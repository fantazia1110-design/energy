#!/usr/bin/env node
/**
 * ============================================================
 *  بذر الوضع المحاسبي الكامل: شجرة الحسابات + قيود تجريبية
 *  ------------------------------------------------------------
 *  يكمّل scripts/seed-demo-data.mjs: بعد ما تتزرع الفواتير والمشتريات
 *  والمصروفات، السكربت ده:
 *    1) يفعّل الوضع المحاسبي الكامل  (settings: accounting_mode = "full")
 *    2) يزرع شجرة الحسابات الافتراضية من src/lib/accounting-chart-seed.ts
 *       (نفس المصدر الوحيد — بلا نسخة ثانية من الشجرة)
 *    3) يولّد قيودًا مزدوجة متوازنة من المستندات الموجودة:
 *       رأس مال افتتاحي · فواتير مبيعات (+ تكلفة بضاعة مباعة) · تحصيلات
 *       أوامر شراء · دفعات موردين · مصروفات · إنتاج تام
 *
 *  ✔ idempotent: لا يكرّر قيدًا لنفس (source_type, source_id).
 *  ✔ آمن: لا يمسّ أي قيد يدوي غير تجريبي.
 *
 *  الاستخدام:
 *     node scripts/seed-accounting-demo.mjs
 *     node scripts/seed-accounting-demo.mjs --reset   # حذف القيود التجريبية فقط
 * ============================================================
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_URL =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:55432/app_db';
const DEMO_TAG = '[DEMO]';
const RESET = process.argv.includes('--reset');

/* ---------- أدوات ---------- */
const num = (v) => Number(v || 0);
const money = (v) => Math.round(num(v) * 100) / 100;
const pad = (n) => String(n).padStart(6, '0');

/** method → حساب النظام */
function methodAccount(method) {
  const m = String(method || '').toLowerCase();
  if (m === 'bank' || m === 'bank_transfer' || m === 'check' || m === 'cheque') return 'bank';
  if (m === 'instapay' || m === 'vodafone_cash' || m === 'wallet' || m === 'wallet_transfer') return 'wallet';
  return 'cash';
}

/* ---------- الشجرة: من المصدر الوحيد ---------- */
function loadChartSeed() {
  const file = path.join(__dirname, '..', 'src', 'lib', 'accounting-chart-seed.ts');
  const src = fs.readFileSync(file, 'utf8');
  const re =
    /^\s*\[('(?:[^'\\]|\\.)*'),\s*('(?:[^'\\]|\\.)*'),\s*('(?:[^'\\]|\\.)*'),\s*('(?:[^'\\]|\\.)*'),\s*(null|'(?:[^'\\]|\\.)*'),\s*(null|'(?:[^'\\]|\\.)*'),\s*(true|false)\],/gm;
  const unq = (t) => (t === 'null' ? null : t.slice(1, -1).replace(/\\'/g, "'"));
  const rows = [];
  let m;
  while ((m = re.exec(src))) {
    rows.push([unq(m[1]), unq(m[2]), unq(m[3]), unq(m[4]), unq(m[5]), unq(m[6]), m[7] === 'true']);
  }
  if (!rows.length) throw new Error('تعذّر قراءة الشجرة من accounting-chart-seed.ts');
  return rows;
}

async function ensureChart(c, orgId) {
  const { rows } = await c.query('SELECT count(*)::int AS n FROM accounts');
  if (rows[0].n > 0) return 0;
  const ids = new Map();
  let inserted = 0;
  for (const [code, name, type, normal, parent, key, postable] of loadChartSeed()) {
    const { rows: ins } = await c.query(
      `INSERT INTO accounts (organization_id, code, name, type, normal_balance, parent_id, is_postable, is_system, system_key)
       VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,true,$8)
       ON CONFLICT DO NOTHING RETURNING id`,
      [orgId, code, JSON.stringify({ ar: name }), type, normal, parent ? ids.get(parent) ?? null : null, postable, key]
    );
    if (ins[0]) {
      ids.set(code, ins[0].id);
      inserted++;
    }
  }
  return inserted;
}

/* ---------- القيود ---------- */
async function accountMap(c) {
  const { rows } = await c.query('SELECT id, system_key FROM accounts WHERE system_key IS NOT NULL');
  const map = new Map();
  for (const r of rows) map.set(r.system_key, r.id);
  return map;
}

let seqCounter = 0;
async function postEntry(c, acc, p) {
  const lines = p.lines.filter((l) => money(l.debit) > 0 || money(l.credit) > 0);
  if (lines.length < 2) return null;
  const td = money(lines.reduce((s, l) => s + money(l.debit), 0));
  const tc = money(lines.reduce((s, l) => s + money(l.credit), 0));
  if (!td || td !== tc) return null;

  if (p.sourceId) {
    const dup = await c.query(
      'SELECT 1 FROM journal_entries WHERE source_type=$1 AND source_id=$2 LIMIT 1',
      [p.sourceType, p.sourceId]
    );
    if (dup.rowCount) return null;
  }
  const { rows: sq } = await c.query("SELECT nextval('journal_entry_seq') AS n");
  const n = Number(sq[0].n);
  seqCounter++;
  const year = new Date(p.date).getFullYear();
  const { rows: ent } = await c.query(
    `INSERT INTO journal_entries
      (organization_id, entry_number, entry_date, section, source_type, source_id, description, status, total_debit, total_credit)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'posted',$8,$9) RETURNING id`,
    [
      p.orgId,
      `JE-${year}-${pad(n)}`,
      p.date,
      p.section ?? null,
      p.sourceType,
      p.sourceId ?? null,
      `${DEMO_TAG} ${p.description}`,
      td,
      tc,
    ]
  );
  const entryId = ent[0].id;
  let i = 0;
  for (const l of lines) {
    i++;
    await c.query(
      `INSERT INTO journal_lines (entry_id, line_no, account_id, debit, credit, party_type, party_id, section, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        entryId,
        i,
        acc.get(l.account),
        money(l.debit),
        money(l.credit),
        l.partyType ?? null,
        l.partyId ?? null,
        p.section ?? null,
        l.description ?? null,
      ]
    );
  }
  return entryId;
}

async function main() {
  const pool = new Pool({ connectionString: DB_URL });
  const c = await pool.connect();
  const log = (...a) => console.log('[acc-demo]', ...a);
  try {
    await c.query('BEGIN');
    const { rows: orgs } = await c.query('SELECT id FROM organizations LIMIT 1');
    if (!orgs[0]) throw new Error('مفيش organization — شغّل scripts/seed-demo-data.mjs الأول');
    const orgId = orgs[0].id;

    if (RESET) {
      const del = await c.query(`DELETE FROM journal_entries WHERE description LIKE '%${DEMO_TAG}%' RETURNING id`);
      log(`حُذف ${del.rowCount} قيدًا تجريبيًا`);
      await c.query('COMMIT');
      return;
    }

    /* 1) الوضع المحاسبي الكامل */
    const cur = await c.query("SELECT id FROM settings WHERE key='accounting_mode' ORDER BY created_at LIMIT 1");
    if (cur.rowCount) {
      await c.query("UPDATE settings SET value='\"full\"'::jsonb, updated_at=now() WHERE id=$1", [cur.rows[0].id]);
    } else {
      await c.query(
        "INSERT INTO settings (organization_id, key, value) VALUES ($1,'accounting_mode','\"full\"'::jsonb)",
        [orgId]
      );
    }
    log('الوضع المحاسبي = full');

    /* 2) شجرة الحسابات */
    const inserted = await ensureChart(c, orgId);
    const acc = await accountMap(c);
    const need = ['cash', 'bank', 'wallet', 'ar_customers', 'inv_raw', 'inv_product', 'ap_suppliers', 'tax_payable', 'capital', 'sales', 'cogs', 'expense_misc'];
    for (const k of need) if (!acc.get(k)) throw new Error(`حساب ناقص في الشجرة: ${k}`);
    log(`الشجرة: ${inserted} حسابًا جديدًا (${acc.size} حساب نظام)`);

    /* 3) القيود */
    let made = 0;
    let skipped = 0;
    const push = async (p) => {
      const id = await postEntry(c, acc, p);
      if (id) made++;
      else skipped++;
    };

    /* 3أ) رأس مال افتتاحي: حجمه يكفي لتغطية المصروفات والمدفوعات التجريبية */
    const { rows: out } = await c.query(
      `SELECT
         (SELECT COALESCE(SUM(amount),0) FROM expenses) +
         (SELECT COALESCE(SUM(amount),0) FROM supplier_payments) AS total`
    );
    const capital = Math.ceil(money(out[0].total) / 1000) * 1000 + 500000;
    const cashPart = money(capital * 0.3);
    const bankPart = money(capital - cashPart);
    await push({
      orgId,
      date: '2026-01-01T09:00:00Z',
      section: null,
      sourceType: 'opening',
      sourceId: null,
      description: 'رأس مال افتتاحي — إيداع نقدي وبنكي',
      lines: [
        { account: 'cash', debit: cashPart, credit: 0, description: 'الصندوق' },
        { account: 'bank', debit: bankPart, credit: 0, description: 'البنك' },
        { account: 'capital', debit: 0, credit: capital, description: 'رأس المال' },
      ],
    });

    /* 3ب) فواتير المبيعات + تكلفة البضاعة المباعة */
    const { rows: invs } = await c.query(
      `SELECT id, invoice_number, invoice_date, section, subtotal, discount_amount, tax_amount, total, cost_total, customer_id
         FROM invoices ORDER BY invoice_date`
    );
    for (const v of invs) {
      const net = money(num(v.subtotal) - num(v.discount_amount));
      const tax = money(v.tax_amount);
      const lines = [
        { account: 'ar_customers', debit: money(v.total), credit: 0, partyType: 'customer', partyId: v.customer_id, description: v.invoice_number },
        { account: 'sales', debit: 0, credit: net, description: v.invoice_number },
      ];
      if (tax > 0) lines.push({ account: 'tax_payable', debit: 0, credit: tax, description: 'ضريبة مبيعات' });
      await push({ orgId, date: v.invoice_date, section: v.section, sourceType: 'invoice', sourceId: v.id, description: `فاتورة مبيعات ${v.invoice_number}`, lines });

      const cost = money(v.cost_total);
      if (cost > 0) {
        await push({
          orgId,
          date: v.invoice_date,
          section: v.section,
          sourceType: 'invoice_cogs',
          sourceId: v.id,
          description: `تكلفة بضاعة مباعة ${v.invoice_number}`,
          lines: [
            { account: 'cogs', debit: cost, credit: 0 },
            { account: 'inv_product', debit: 0, credit: cost },
          ],
        });
      }
    }

    /* 3ج) تحصيلات الفواتير */
    const { rows: pays } = await c.query(
      `SELECT p.id, p.amount, p.method, p.created_at, i.section, i.customer_id, i.invoice_number
         FROM invoice_payments p JOIN invoices i ON i.id = p.invoice_id`
    );
    for (const p of pays) {
      const amt = money(p.amount);
      if (amt <= 0) continue;
      await push({
        orgId,
        date: p.created_at,
        section: p.section,
        sourceType: 'invoice_payment',
        sourceId: p.id,
        description: `تحصيل ${p.invoice_number}`,
        lines: [
          { account: methodAccount(p.method), debit: amt, credit: 0 },
          { account: 'ar_customers', debit: 0, credit: amt, partyType: 'customer', partyId: p.customer_id },
        ],
      });
    }

    /* 3د) أوامر الشراء */
    const { rows: pos } = await c.query(
      `SELECT id, po_number, order_date, section, total, supplier_id FROM purchase_orders ORDER BY order_date`
    );
    for (const p of pos) {
      const amt = money(p.total);
      if (amt <= 0) continue;
      await push({
        orgId,
        date: p.order_date,
        section: p.section,
        sourceType: 'purchase_order',
        sourceId: p.id,
        description: `أمر شراء ${p.po_number}`,
        lines: [
          { account: 'inv_raw', debit: amt, credit: 0 },
          { account: 'ap_suppliers', debit: 0, credit: amt, partyType: 'supplier', partyId: p.supplier_id },
        ],
      });
    }

    /* 3هـ) دفعات الموردين */
    const { rows: spays } = await c.query(
      `SELECT id, amount, payment_method, payment_date, supplier_id FROM supplier_payments`
    );
    for (const p of spays) {
      const amt = money(p.amount);
      if (amt <= 0) continue;
      await push({
        orgId,
        date: p.payment_date,
        section: null,
        sourceType: 'supplier_payment',
        sourceId: p.id,
        description: 'دفعة لمورد',
        lines: [
          { account: 'ap_suppliers', debit: amt, credit: 0, partyType: 'supplier', partyId: p.supplier_id },
          { account: methodAccount(p.payment_method), debit: 0, credit: amt },
        ],
      });
    }

    /* 3و) المصروفات */
    const { rows: exps } = await c.query(
      `SELECT id, amount, expense_date, section, payment_method, description FROM expenses`
    );
    for (const e of exps) {
      const amt = money(e.amount);
      if (amt <= 0) continue;
      await push({
        orgId,
        date: e.expense_date,
        section: e.section,
        sourceType: 'expense',
        sourceId: e.id,
        description: `مصروف — ${String(e.description || '').slice(0, 40)}`,
        lines: [
          { account: 'expense_misc', debit: amt, credit: 0 },
          { account: methodAccount(e.payment_method), debit: 0, credit: amt },
        ],
      });
    }

    /* 3ز) الإنتاج التام */
    const { rows: batches } = await c.query(
      `SELECT id, batch_number, section, total_cost, raw_materials_cost, packaging_cost,
              labor_cost, electricity_cost, water_cost, transport_cost, overhead_cost, other_costs,
              COALESCE(actual_end_date, planned_end_date, planned_start_date) AS d
         FROM production_batches
        WHERE status IN ('completed','ready') AND total_cost > 0`
    );
    for (const b of batches) {
      const total = money(b.total_cost);
      const materials = money(num(b.raw_materials_cost) + num(b.packaging_cost));
      const cashside = money(total - materials);
      if (total <= 0) continue;
      const lines = [{ account: 'inv_product', debit: total, credit: 0, description: b.batch_number }];
      if (materials > 0) lines.push({ account: 'inv_raw', debit: 0, credit: materials });
      if (cashside > 0) lines.push({ account: 'cash', debit: 0, credit: cashside, description: 'تشغيل وإنتاج' });
      await push({ orgId, date: b.d, section: b.section, sourceType: 'production', sourceId: b.id, description: `دفعة إنتاج ${b.batch_number}`, lines });
    }

    await c.query('COMMIT');
    log(`قيود أُنشئت: ${made} · متخطّاة (موجودة/غير متوازنة): ${skipped}`);
    const sum = await c.query(
      `SELECT COUNT(*)::int n, COALESCE(SUM(total_debit),0) d, COALESCE(SUM(total_credit),0) c FROM journal_entries WHERE status='posted'`
    );
    log(`الإجمالي: ${sum.rows[0].n} قيدًا · مدين ${sum.rows[0].d} · دائن ${sum.rows[0].c}`);
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error('[acc-demo] FAIL:', e.message);
  process.exit(1);
});
