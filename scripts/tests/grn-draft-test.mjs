import pg from 'pg';
const { Client } = pg;
const url = 'postgresql://postgres:postgres@127.0.0.1:55432/bravo_idem_test';
const c = new Client({ connectionString: url });
await c.connect();
const check = await c.query('SELECT current_database() AS db');
console.log('db=' + check.rows[0].db);
// منشأة مطابقة لما في migration/seedGha. الرحلةكاملة:
// 1. أنشئ PO بحالة draft من خلال API واجهة الخادم مباشرة لكي نختبر مرحلة ماقبل اعتماد
// -> لكن هذا خطر الترابط يجب أن يكون تشغيلي؛ لذلك نستدعي API بالطريقة نفسها ثم نرسل GRN مباشر قبل الاعتماد.
const BASE = process.env.GRN_BASE || 'http://127.0.0.1:3478';
const uniq = Date.now();
const post = (p, b) => fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json().then(j => ({ status: r.status, body: j })));
const get = (p) => fetch(BASE + p).then(r => r.json().then(j => ({ status: r.status, body: j })));
const put = (p, b) => fetch(BASE + p, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json().then(j => ({ status: r.status, body: j })));

const supplier = await post('/api/suppliers', { name: { ar: 'مورد GRNDraft ' + uniq }, section: 'detergents' });
console.log('supplier=', supplier.body?.data?.id);
const sid = supplier.body?.data?.id;

const rm = await post('/api/raw-materials', { name: { ar: 'خامة GRNDraft ' + uniq }, section: 'detergents', currentQuantity: '0' });
console.log('rm=', rm.body?.data?.id);
const rmid = rm.body?.data?.id;

const kg = (await get('/api/units')).body?.data?.find(u => String(u.symbol).toLowerCase() === 'kg');
const unitId = kg?.id || null;
console.log('unitId=', unitId);

const po = await post('/api/purchase-orders', { supplierId: sid, section: 'detergents', lines: [{ itemType: 'raw_material', itemId: rmid, unitId, quantity: '1', unitPrice: '10' }], currencyCode: 'EGP' });
const poId = po.body?.data?.id;
console.log('poId=', poId, 'status=', po.body?.data?.status || po.body);

const grn = await post('/api/goods-receipts', { supplierId: sid, poId, section: 'detergents', isCredit: true, lines: [{ itemType: 'raw_material', itemId: rmid, unitId, quantity: '1', unitPrice: '10' }] });
console.log('GRN before approve -> expected 400 but got:', grn.status, JSON.stringify(grn.body).slice(0, 300));

const approve = await put('/api/purchase-orders/' + poId, { status: 'approved' });
console.log('approve status=', approve.status);

const grn2 = await post('/api/goods-receipts', { supplierId: sid, poId, section: 'detergents', isCredit: true, lines: [{ itemType: 'raw_material', itemId: rmid, unitId, quantity: '1', unitPrice: '10' }] });
console.log('GRN after approve -> expected 201/200:', grn2.status, grn2.body?.data?.grnNumber || JSON.stringify(grn2.body).slice(0, 120));

// Cleanup on bravo_idem_test (read-only network for other envs)
const ins = await c.query(`INSERT INTO raw_material_prices (raw_material_id, price, effective_date) VALUES ($1,'10',now()) ON CONFLICT DO NOTHING`, [rmid]);
console.log('price hist rows touched=', ins.rowCount);
await c.end();
