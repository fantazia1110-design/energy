#!/usr/bin/env node
/**
 * اختبار اختيار المستودع (warehouse selection):
 *  1) إضافة خامة/منتج/تعبئة برصيد افتتاحي + مستودع مختار → الرصيد ينزل على المستودع
 *     المختار وتُسجَّل حركة مخزون بـ warehouse_id (سابقًا: رصيد بلا حركة ولا مستودع).
 *  2) استلام مشتريات بـ warehouseId → ينزل على المستودع المختار ويُخزَّن على إذن الاستلام.
 *  3) استلام بدون مستودع → يقع على المستودع الافتراضي للصنف (وليس WH-MAIN الأعمى).
 *  4) أمر تصنيع بمستودع استهلاك ومستودع إخراج → الاستهلاك يُخصم من مستودع الاستهلاك
 *     والمنتج النهائي يُضاف لمستودع الإخراج.
 *  5) استهلاك بدون مستودع → يُخصم من المستودع صاحب أكبر رصيد فعلي من الصنف.
 *  6) مستودع غير موجود → 404 مفهوم.
 *  7) اتساق بيانات الديمو: مجموع أرصدة المستودعات = الرصيد الإجمالي لكل صنف مزروع.
 *
 * المتطلبات: خادم التطبيق يعمل وقاعدة بيانات تجريبية مزروعة (seed-demo-data).
 *   BASE_URL=http://127.0.0.1:3100 DATABASE_URL=postgresql://... node scripts/tests/warehouse-selection.mjs
 *
 * الخروج 0 = كل الفحوص نجحت. يُنشئ أصنافًا اختبارية (بادئة QA-WH).
 */
import pg from 'pg';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3100';
const DB_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:55432/app_db';
const pool = new pg.Pool({ connectionString: DB_URL });
const q = (s, p) => pool.query(s, p).then((r) => r.rows);

const RUN = Date.now().toString(36);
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
const whStock = async (whId, itemType, itemId) =>
  Number(
    (
      await q(
        'select coalesce(sum(quantity),0) q from warehouse_stocks where warehouse_id=$1 and item_type=$2 and item_id=$3',
        [whId, itemType, itemId]
      )
    )[0].q
  );
const globalQty = async (table, id) =>
  Number((await q(`select current_quantity from ${table} where id=$1`, [id]))[0].current_quantity);

async function main() {
  const whs = await q('select id, code from warehouses');
  const WH = Object.fromEntries(whs.map((w) => [w.code, w.id]));
  const unit = (await q("select id from units where symbol='كجم' limit 1"))[0];

  /* ---------- W1: خامة جديدة برصيد افتتاحي على مستودع مختار ---------- */
  let r = await api('POST', '/api/raw-materials', {
    name: { ar: `QA-WH خامة مستودع ${RUN}` },
    code: `QA-WH-RM-${RUN}`,
    section: 'detergents',
    unitId: unit.id,
    currentQuantity: '50',
    currentPrice: '10',
    warehouseId: WH['WH-DET'],
  });
  check('W1 create raw material ok', r.json.success, JSON.stringify(r.json).slice(0, 250));
  const rmId = r.json.data?.id;
  check('W1 warehouseId stored on item', r.json.data?.warehouseId === WH['WH-DET'], r.json.data?.warehouseId);
  check('W1 global qty 50', near(await globalQty('raw_materials', rmId), 50));
  check('W1 stock in WH-DET = 50', near(await whStock(WH['WH-DET'], 'raw_material', rmId), 50), await whStock(WH['WH-DET'], 'raw_material', rmId));
  check('W1 stock in WH-MAIN = 0', near(await whStock(WH['WH-MAIN'], 'raw_material', rmId), 0));
  const mv = await q(
    "select warehouse_id, movement_type from inventory_movements where item_id=$1 and movement_type='manual_add' order by created_at desc limit 1",
    [rmId]
  );
  check('W1 opening movement has warehouse_id', mv[0]?.warehouse_id === WH['WH-DET'], mv[0]);

  // GET list exposes warehouse name
  r = await api('GET', `/api/raw-materials?section=detergents&search=${encodeURIComponent('QA-WH')}`);
  const rmRow = r.json.data?.find((m) => m.id === rmId);
  check('W1 GET list shows warehouse name', rmRow?.warehouseName?.ar === 'مستودع المنظفات', JSON.stringify(rmRow?.warehouseName));

  /* ---------- W2: منتج جديد برصيد افتتاحي على مستودع مختار ---------- */
  r = await api('POST', '/api/products', {
    name: { ar: `QA-WH منتج مستودع ${RUN}` },
    section: 'detergents',
    productType: 'purchased',
    currentQuantity: '30',
    retailPrice: '20',
    warehouseId: WH['WH-MAIN'],
  });
  check('W2 create product ok', r.json.success, JSON.stringify(r.json).slice(0, 250));
  const prdId = r.json.data?.id;
  check('W2 stock in WH-MAIN = 30', near(await whStock(WH['WH-MAIN'], 'product', prdId), 30), await whStock(WH['WH-MAIN'], 'product', prdId));
  check('W2 global qty 30', near(await globalQty('products', prdId), 30));

  /* ---------- W3: صنف تعبئة برصيد افتتاحي على مستودع مختار ---------- */
  r = await api('POST', '/api/packaging', {
    name: { ar: `QA-WH عبوة مستودع ${RUN}` },
    currentQuantity: '80',
    warehouseId: WH['WH-RAW'],
  });
  check('W3 create packaging ok', r.json.success, JSON.stringify(r.json).slice(0, 250));
  const pkgId = r.json.data?.id;
  check('W3 stock in WH-RAW = 80', near(await whStock(WH['WH-RAW'], 'packaging', pkgId), 80), await whStock(WH['WH-RAW'], 'packaging', pkgId));

  /* ---------- W4: استلام مشتريات على مستودع مختار ---------- */
  const sup = (await q("select id from suppliers where section='detergents' limit 1"))[0];
  const detBefore = await whStock(WH['WH-DET'], 'raw_material', rmId);
  r = await api('POST', '/api/goods-receipts', {
    supplierId: sup.id,
    section: 'detergents',
    isCredit: false,
    warehouseId: WH['WH-DET'],
    lines: [{ itemType: 'raw_material', itemId: rmId, quantity: 20, unitPrice: 10 }],
  });
  check('W4 receipt ok', r.json.success, JSON.stringify(r.json).slice(0, 250));
  const receiptId = r.json.data?.id || r.json.data?.receipt?.id;
  check('W4 stock in WH-DET +20', near(await whStock(WH['WH-DET'], 'raw_material', rmId), detBefore + 20), `${detBefore} -> ${await whStock(WH['WH-DET'], 'raw_material', rmId)}`);
  const rcpt = await q('select warehouse_id from goods_receipts where id=$1', [receiptId]);
  check('W4 warehouse stored on receipt', rcpt[0]?.warehouse_id === WH['WH-DET'], rcpt[0]);
  r = await api('GET', '/api/goods-receipts?section=detergents&limit=5');
  const rcptRow = r.json.data?.find((x) => x.id === receiptId);
  check('W4 list shows warehouse name', rcptRow?.warehouseName === 'مستودع المنظفات', JSON.stringify(rcptRow?.warehouseName));

  /* ---------- W5: استلام بدون مستودع → المستودع الافتراضي للصنف ---------- */
  const detBefore2 = await whStock(WH['WH-DET'], 'raw_material', rmId);
  const mainBefore2 = await whStock(WH['WH-MAIN'], 'raw_material', rmId);
  r = await api('POST', '/api/goods-receipts', {
    supplierId: sup.id,
    section: 'detergents',
    isCredit: false,
    lines: [{ itemType: 'raw_material', itemId: rmId, quantity: 10, unitPrice: 10 }],
  });
  check('W5 receipt without warehouse ok', r.json.success, JSON.stringify(r.json).slice(0, 250));
  check('W5 lands on item home WH-DET +10', near(await whStock(WH['WH-DET'], 'raw_material', rmId), detBefore2 + 10), `${detBefore2} -> ${await whStock(WH['WH-DET'], 'raw_material', rmId)}`);
  check('W5 NOT on WH-MAIN', near(await whStock(WH['WH-MAIN'], 'raw_material', rmId), mainBefore2), `${mainBefore2} -> ${await whStock(WH['WH-MAIN'], 'raw_material', rmId)}`);

  /* ---------- W6: مستودع غير موجود → 404 ---------- */
  r = await api('POST', '/api/goods-receipts', {
    supplierId: sup.id,
    section: 'detergents',
    warehouseId: '00000000-0000-0000-0000-000000000000',
    lines: [{ itemType: 'raw_material', itemId: rmId, quantity: 1, unitPrice: 10 }],
  });
  check('W6 unknown warehouse rejected 404', !r.json.success && r.status === 404, `${r.status} ${JSON.stringify(r.json).slice(0, 150)}`);

  /* ---------- W7: أمر تصنيع بمستودع استهلاك وإخراج ---------- */
  const prod = (await q("select id from products where section='detergents' and code='PRD-DET-001' limit 1"))[0];
  const rmDet = (await q("select id from raw_materials where section='detergents' and code='RM-DET-001' limit 1"))[0];
  const consBefore = await whStock(WH['WH-RAW'], 'raw_material', rmDet.id);
  const outBefore = await whStock(WH['WH-DET'], 'product', prod.id);
  const globBefore = await globalQty('products', prod.id);
  r = await api('POST', '/api/production-batches', {
    section: 'detergents',
    productId: prod.id,
    plannedQuantity: 2,
    consumptionWarehouseId: WH['WH-RAW'],
    outputWarehouseId: WH['WH-DET'],
  });
  check('W7 batch created', r.json.success, JSON.stringify(r.json).slice(0, 250));
  const batchId = r.json.data?.batch?.id || r.json.data?.id;
  const bRow = await q('select consumption_warehouse_id, output_warehouse_id from production_batches where id=$1', [batchId]);
  check('W7 warehouses stored on batch', bRow[0]?.consumption_warehouse_id === WH['WH-RAW'] && bRow[0]?.output_warehouse_id === WH['WH-DET'], bRow[0]);
  r = await api('PUT', `/api/production-batches/${batchId}`, { action: 'start' });
  check('W7 start ok', r.json.success, JSON.stringify(r.json).slice(0, 250));
  r = await api('PUT', `/api/production-batches/${batchId}`, { action: 'complete', actualQuantity: 2 });
  check('W7 complete ok', r.json.success, JSON.stringify(r.json).slice(0, 250));
  // الاستهلاك خُصم من WH-RAW (وليس الافتراضي WH-MAIN)
  const consAfter = await whStock(WH['WH-RAW'], 'raw_material', rmDet.id);
  check('W7 consumption deducted from WH-RAW', consAfter < consBefore, `${consBefore} -> ${consAfter}`);
  check('W7 output added to WH-DET +2', near(await whStock(WH['WH-DET'], 'product', prod.id), outBefore + 2), `${outBefore} -> ${await whStock(WH['WH-DET'], 'product', prod.id)}`);
  check('W7 global product +2', near(await globalQty('products', prod.id), globBefore + 2));
  const cmv = await q(
    "select warehouse_id from inventory_movements where reference_id=$1 and movement_type='production_consumption' limit 1",
    [batchId]
  );
  check('W7 consumption movement carries warehouse_id', cmv[0]?.warehouse_id === WH['WH-RAW'], cmv[0]);

  /* ---------- W8: استهلاك بدون مستودع → أكبر حامل فعلي ---------- */
  // RM-DET-001 داخل تركيبة PRD-DET-001 فعلًا → أمر بدون مستودع يخصم من أكبر حامل لها.
  const rmDet2 = (await q("select id from raw_materials where section='detergents' and code='RM-DET-001' limit 1"))[0];
  const holders = await q(
    "select warehouse_id, quantity::float q from warehouse_stocks where item_id=$1 and item_type='raw_material' order by quantity desc limit 1",
    [rmDet2.id]
  );
  const biggest = holders[0];
  if (biggest) {
    const beforeQ = biggest.q;
    r = await api('POST', '/api/production-batches', {
      section: 'detergents',
      productId: prod.id,
      plannedQuantity: 1,
    });
    const b2 = r.json.data?.batch?.id || r.json.data?.id;
    await api('PUT', `/api/production-batches/${b2}`, { action: 'start' });
    r = await api('PUT', `/api/production-batches/${b2}`, { action: 'complete', actualQuantity: 1 });
    check('W8 batch without warehouse completes', r.json.success, JSON.stringify(r.json).slice(0, 250));
    const afterQ = await whStock(biggest.warehouse_id, 'raw_material', rmDet2.id);
    check('W8 consumption hit largest holder', afterQ < beforeQ, `${biggest.warehouse_id}: ${beforeQ} -> ${afterQ}`);
  } else {
    check('W8 largest holder exists', false, 'no warehouse_stocks for RM-DET-002');
  }

  /* ---------- W9: اتساق الديمو — مجموع المستودعات = الإجمالي ---------- */
  // يُفحص فقط على قاعدة مزروعة حديثًا بالنسخة المصلحة؛ صفوف QA-WH أعلاه متسقة بالتصميم.
  for (const [table, type] of [['raw_materials', 'raw_material'], ['products', 'product'], ['packaging_items', 'packaging']]) {
    const bad = await q(
      `select count(*) c from ${table} x
       where x.current_quantity <> coalesce((select sum(ws.quantity) from warehouse_stocks ws where ws.item_id=x.id and ws.item_type='${type}'),0)
         and x.code not like 'QA-WH%'`
    );
    check(`W9 ${type} warehouse sums match global`, Number(bad[0].c) === 0, `${bad[0].c} mismatched`);
  }

  console.log(`\n${pass} PASS / ${fail} FAIL`);
  await pool.end();
  process.exit(fail ? 1 : 0);
}

main().catch(async (e) => {
  console.error('FATAL', e);
  await pool.end();
  process.exit(1);
});
