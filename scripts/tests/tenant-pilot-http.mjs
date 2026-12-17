/** Destructive integration test: creates/drops only fixed databases on disposable local port 55434. */
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { migrateCentral } from '../migrate-central.mjs';
import { prepareTenant } from '../../src/saas/provision-tenant.mjs';
import { stageTenantAdmin } from '../../src/saas/tenant-onboarding.mjs';
import { loginTenant, revokeTenantSession } from '../../src/saas/tenant-auth.mjs';
import { auditTenantIntegrity } from '../../src/saas/tenant-integrity-audit.mjs';

if (process.env.ALLOW_DISPOSABLE_PILOT_TEST !== '1') throw new Error('Explicit disposable-test consent required');
const base = new URL(process.env.PILOT_TEST_BASE_URL || 'http://127.0.0.1:5100');
if (base.protocol !== 'http:' || base.hostname !== '127.0.0.1' || base.port !== '5100') throw new Error('Only the isolated local test server is allowed');
const url = (name) => `postgresql://postgres@127.0.0.1:55434/${name}`;
const names=['central','tenant_a','tenant_b'];
const admin = new pg.Client({connectionString:url('postgres')});
await admin.connect();
const directory = (await admin.query('SHOW data_directory')).rows[0].data_directory;
if (directory !== '/tmp/bravo-pilot-test/data') { await admin.end(); throw new Error('Not the dedicated disposable PostgreSQL cluster'); }
const existing=await admin.query('SELECT datname FROM pg_database WHERE datname=ANY($1)',[names]);
if (existing.rowCount) { await admin.end(); throw new Error('Refusing to overwrite existing databases'); }
const created=[]; let centralPool;
try {
  for (const name of names) { await admin.query(`CREATE DATABASE "${name}"`); created.push(name); }
  centralPool=new pg.Pool({connectionString:url('central')});
  const c=await centralPool.connect();
  try { await migrateCentral(c,new URL('../central-migrations/',import.meta.url)); } finally { c.release(); }
  const secrets=new Map([['a',url('tenant_a')],['b',url('tenant_b')]]);
  const resolveSecret=async (ref) => secrets.get(ref);
  const deps={centralPool,resolveSecret,rateLimitSecret:randomBytes(32)};
  const planId=randomUUID();
  await centralPool.query("INSERT INTO central_plans(id,code,name,billing_interval,seat_limit,price,currency) VALUES ($1,'pilot','Pilot','monthly',2,0,'USD')",[planId]);
  const tenants=['a','b'].map((ref) => ({ref,id:randomUUID(),slug:`test-${randomUUID()}`,password:`Disposable-${randomUUID()}`}));
  for (const tenant of tenants) {
    await prepareTenant({centralPool,tenantId:tenant.id,slug:tenant.slug,name:`Test ${tenant.ref}`,secretRef:tenant.ref,resolveSecret});
    tenant.admin=await stageTenantAdmin({centralPool,tenantId:tenant.id,planId,email:'same@example.test',password:tenant.password,adminName:'Test',resolveSecret});
    // Test only: no production activation workflow is implied.
    await centralPool.query("UPDATE central_tenants SET status='active' WHERE id=$1",[tenant.id]);
    await centralPool.query("UPDATE central_subscriptions SET status='active' WHERE tenant_id=$1",[tenant.id]);
    const client=new pg.Client({connectionString:secrets.get(tenant.ref)}); await client.connect();
    try {
      tenant.unitId=randomUUID();
      await client.query("INSERT INTO units (id,name,symbol,type,is_base) VALUES ($1,$2,'kg','weight',true)",[tenant.unitId,{ar:'kg'}]);
      await client.query("INSERT INTO currencies (id,code,name,symbol,rate,is_default,is_active) VALUES ($1,'EGP',$2,'EGP',1,true,true) ON CONFLICT (code) DO NOTHING",[randomUUID(),{ar:'EGP'}]);
      await client.query("INSERT INTO categories (id,name,type,section,is_active) VALUES ($1,$2,'product','detergents',true)",[randomUUID(),{ar:`category-${tenant.ref}`}]);
      await client.query("INSERT INTO currencies (id,code,name,symbol,rate,is_default,is_active) VALUES ($1,$2,$3,$2,1,false,true)",[randomUUID(),`T${tenant.ref.toUpperCase()}`,{ar:`currency-${tenant.ref}`}]);
      for (const section of ['detergents','cosmetics','perfumes']) {
        for (const table of ['raw_materials','products','customers','suppliers']) {
          await client.query(`INSERT INTO ${table} (id,section,code,name) VALUES ($1,$2,$3,$4)`,[randomUUID(),section,`test-${tenant.ref}-${section}`,{ar:`${tenant.ref}-${section}`}]);
        }
        await client.query('INSERT INTO formulas (id,section,code,name,base_batch_size) VALUES ($1,$2,$3,$4,100)',[randomUUID(),section,`test-${tenant.ref}-${section}`,{ar:`${tenant.ref}-${section}`}]);
        const customer=(await client.query('SELECT id FROM customers WHERE section=$1',[section])).rows[0].id;
        const product=(await client.query('SELECT id FROM products WHERE section=$1',[section])).rows[0].id;
        await client.query('INSERT INTO invoices (id,section,invoice_number,customer_id,total) VALUES ($1,$2,$3,$4,42)',[randomUUID(),section,`INV-${tenant.ref}-${section}`,customer]);
        await client.query('INSERT INTO production_batches (id,section,batch_number,product_id,planned_quantity) VALUES ($1,$2,$3,$4,10)',[randomUUID(),section,`BATCH-${tenant.ref}-${section}`,product]);
        const supplier=(await client.query('SELECT id FROM suppliers WHERE section=$1',[section])).rows[0].id;
        const po=randomUUID(), receipt=randomUUID();
        await client.query('INSERT INTO purchase_orders (id,section,po_number,supplier_id,total) VALUES ($1,$2,$3,$4,12)',[po,section,`PO-${tenant.ref}-${section}`,supplier]);
        await client.query('INSERT INTO goods_receipts (id,section,grn_number,po_id,supplier_id,total) VALUES ($1,$2,$3,$4,$5,12)',[receipt,section,`GR-${tenant.ref}-${section}`,po,supplier]);
        await client.query('INSERT INTO expenses (id,section,amount,description) VALUES ($1,$2,17,$3)',[randomUUID(),section,`${tenant.ref}-${section}`]);
        await client.query('INSERT INTO warehouses (id,section,code,name) VALUES ($1,$2,$3,$4)',[randomUUID(),section,`WH-${tenant.ref}-${section}`,{ar:`${tenant.ref}-${section}`}]);
      }
      await client.query("INSERT INTO packaging_items (id,code,name,type) VALUES ($1,$2,$3,'bottle')",[randomUUID(),`PK-${tenant.ref}`,{ar:`${tenant.ref}-packaging`}]);
      const otherOrganization=randomUUID();
      await client.query('INSERT INTO organizations (id,name) VALUES ($1,$2)',[otherOrganization,{ar:'Other organization'}]);
      await client.query("INSERT INTO suppliers (id,organization_id,code,name) VALUES ($1,$2,$3,$4)",[randomUUID(),otherOrganization,`other-supplier-${tenant.ref}`,{ar:'foreign-supplier'}]);
      await client.query("INSERT INTO categories (id,organization_id,name,type,is_active) VALUES ($1,$2,$3,'raw_material',true)",[randomUUID(),otherOrganization,{ar:'foreign-category'}]);
      await client.query("INSERT INTO categories (id,name,type,is_active) VALUES ($1,$2,'raw_material',true)",[randomUUID(),{ar:`shared-category-${tenant.ref}`}]);
      await client.query("INSERT INTO units (id,organization_id,name,symbol,type) VALUES ($1,$2,$3,$4,'piece')",[randomUUID(),otherOrganization,{ar:'foreign-unit'},`foreign-${tenant.ref}`]);
      await client.query("INSERT INTO currencies (id,organization_id,code,name,symbol,rate) VALUES ($1,$2,$3,$4,$3,1)",[randomUUID(),otherOrganization,`X${tenant.ref.toUpperCase()}`,{ar:'foreign-currency'}]);
      tenant.movementMaterial=(await client.query("SELECT id FROM raw_materials WHERE section='detergents'")).rows[0].id;
      const foreignProduct=randomUUID();
      await client.query("INSERT INTO products (id,organization_id,section,code,name) VALUES ($1,$2,NULL,$3,$4),($5,$2,NULL,$6,$4)",[tenant.movementMaterial,otherOrganization,`collision-${tenant.ref}`,{ar:'private-foreign-product'},foreignProduct,`foreign-${tenant.ref}`]);
      await client.query("INSERT INTO inventory_movements (organization_id,item_type,item_id,movement_type,quantity,quantity_before,quantity_after,notes) SELECT organization_id,'raw_material',$2,'manual_add',1,0,1,$3 FROM users WHERE id=$1",[tenant.admin.adminUserId,tenant.movementMaterial,`own-movement-${tenant.ref}`]);
      await client.query("INSERT INTO inventory_movements (organization_id,item_type,item_id,movement_type,quantity,quantity_before,quantity_after,notes) VALUES ($1,'raw_material',$2,'manual_add',1,0,1,'other-movement'),(NULL,'raw_material',$2,'manual_add',1,0,1,'unowned-movement')",[otherOrganization,tenant.movementMaterial]);
      await client.query("INSERT INTO inventory_movements (organization_id,item_type,item_id,movement_type,quantity,quantity_before,quantity_after,notes) SELECT organization_id,'product',$2,'manual_add',1,0,1,'foreign-item' FROM users WHERE id=$1",[tenant.admin.adminUserId,foreignProduct]);
      await client.query('INSERT INTO audit_logs (organization_id,user_id,action,entity_type) SELECT organization_id,id,$2,$3 FROM users WHERE id=$1',[tenant.admin.adminUserId,`own-${tenant.ref}`,'test-isolation']);
      await client.query('INSERT INTO audit_logs (organization_id,action,entity_type) VALUES ($1,$2,$3), (NULL,$4,$3)',[otherOrganization,`other-${tenant.ref}`,'test-isolation',`unowned-${tenant.ref}`]);
      const foreignUser=tenant.foreignUser=randomUUID();
      await client.query('INSERT INTO users (id,organization_id,email,name) VALUES ($1,$2,$3,$4)',[foreignUser,otherOrganization,`other-${tenant.ref}@example.test`,{ar:'foreign-user'}]);
      await client.query("INSERT INTO audit_logs (organization_id,user_id,action,entity_type,entity_id,old_data,new_data,ip_address,user_agent) SELECT organization_id,$2,'test','cross-user',$2,$3,$3,$4::text,$4::text FROM users WHERE id=$1",[tenant.admin.adminUserId,foreignUser,{foreignUser,secret:'sensitive-foreign-payload'},'sensitive-header']);
      const supplier=(await client.query("SELECT id FROM suppliers WHERE section='detergents'")).rows[0].id;
      tenant.otherPoId=randomUUID(); tenant.otherReceiptId=randomUUID();
      await client.query("INSERT INTO purchase_orders (id,organization_id,section,po_number,supplier_id) VALUES ($1,$2,'detergents','other-org',$3)",[tenant.otherPoId,otherOrganization,supplier]);
      await client.query("INSERT INTO goods_receipts (id,organization_id,section,grn_number,supplier_id) VALUES ($1,$2,'detergents','other-org',$3)",[tenant.otherReceiptId,otherOrganization,supplier]);
      tenant.otherFormulaId=randomUUID();
      await client.query("INSERT INTO formulas (id,organization_id,section,code,name,base_batch_size) VALUES ($1,$2,'detergents','other-org',$3,100)",[tenant.otherFormulaId,otherOrganization,{ar:'must-not-appear'}]);
    } finally { await client.end(); }
    tenant.session=await loginTenant(deps,{slug:tenant.slug,email:'same@example.test',password:tenant.password,ip:'127.0.0.1'});
    assert(tenant.session);
  }
  const [a,b]=tenants;
  const listUsers=(token) => fetch(new URL('/api/users',base),{headers:token?{authorization:`Bearer ${token}`}:{}});
  assert.equal((await listUsers()).status,401);
  const userResponses=await Promise.all(tenants.map(t=>listUsers(t.session.token)));
  for (let i=0;i<tenants.length;i++) {
    const response=userResponses[i], payload=await response.json(), tenant=tenants[i];
    assert.equal(response.status,200); assert.match(response.headers.get('cache-control'),/no-store/);
    assert.deepEqual(payload.data.map(x=>x.id),[tenant.session.userId]);
    assert(!JSON.stringify(payload).includes('password')); assert(!JSON.stringify(payload).includes(tenant.foreignUser));
    assert(!JSON.stringify(payload).includes(tenants[1-i].session.userId));
  }
  const userClient=new pg.Client({connectionString:secrets.get(a.ref)}); await userClient.connect();
  try {
    await userClient.query("UPDATE users SET role='user',permissions='[]'::jsonb WHERE id=$1",[a.session.userId]);
    assert.equal((await listUsers(a.session.token)).status,403);
  } finally { await userClient.query("UPDATE users SET role='admin' WHERE id=$1",[a.session.userId]); await userClient.end(); }
  assert.equal((await fetch(new URL('/api/users',base),{method:'POST',headers:{authorization:`Bearer ${a.session.token}`}})).status,503);
  const notifications=(token) => fetch(new URL('/api/notifications',base),{headers:token?{authorization:`Bearer ${token}`}:{}});
  assert.equal((await notifications()).status,401);
  for (const tenant of tenants) {
    const client=new pg.Client({connectionString:secrets.get(tenant.ref)}); await client.connect();
    const ids=Array.from({length:12},()=>randomUUID());
    try {
      const own=(await client.query('SELECT organization_id FROM users WHERE id=$1',[tenant.session.userId])).rows[0].organization_id;
      const foreign=(await client.query('SELECT organization_id FROM users WHERE id=$1',[tenant.foreignUser])).rows[0].organization_id;
      for (let i=0;i<3;i++) {
        const organization=[own,foreign,null][i];
        await client.query('INSERT INTO raw_materials(id,organization_id,name,min_stock,current_quantity) VALUES ($1,$2,$3,5,1)',[ids[i],organization,{ar:`notify-raw-${tenant.ref}-${i}`}]);
        await client.query('INSERT INTO products(id,organization_id,name,min_stock,current_quantity) VALUES ($1,$2,$3,5,1)',[ids[3+i],organization,{ar:`notify-product-${tenant.ref}-${i}`}]);
        await client.query('INSERT INTO packaging(id,organization_id,name,min_stock,current_quantity) VALUES ($1,$2,$3,5,1)',[ids[9+i],organization,{ar:`notify-pack-${tenant.ref}-${i}`}]);
        await client.query("INSERT INTO invoices(id,organization_id,invoice_number,customer_id,status,due_date,remaining_amount) SELECT $1,$2,$3,id,'confirmed',now()-interval '1 day',10 FROM customers LIMIT 1",[ids[6+i],organization,`notify-invoice-${tenant.ref}-${i}`]);
      }
      const response=await notifications(tenant.session.token), payload=await response.json();
      assert.equal(response.status,200); assert.match(response.headers.get('cache-control'),/no-store/);
      for (const id of [ids[0],ids[3],ids[6],ids[9]]) assert(payload.data.some(x=>x.id.endsWith(id)));
      for (const id of [ids[1],ids[2],ids[4],ids[5],ids[7],ids[8],ids[10],ids[11]]) assert(!JSON.stringify(payload).includes(id));
      await client.query("UPDATE users SET role='user',permissions='[]'::jsonb WHERE id=$1",[tenant.session.userId]);
      const restricted=await (await notifications(tenant.session.token)).json();
      assert(restricted.data.some(x=>x.id===`pr:${ids[3]}`)); assert(restricted.data.some(x=>x.id===`pk:${ids[9]}`));
      assert(!restricted.data.some(x=>x.id===`rm:${ids[0]}` || x.id===`inv:${ids[6]}`));
    } finally {
      await client.query("UPDATE users SET role='admin' WHERE id=$1",[tenant.session.userId]);
      await client.query('DELETE FROM invoices WHERE id=ANY($1::uuid[])',[ids.slice(6,9)]);
      await client.query('DELETE FROM packaging WHERE id=ANY($1::uuid[])',[ids.slice(9)]);
      await client.query('DELETE FROM products WHERE id=ANY($1::uuid[])',[ids.slice(3,6)]);
      await client.query('DELETE FROM raw_materials WHERE id=ANY($1::uuid[])',[ids.slice(0,3)]);
      await client.end();
    }
  }
  const options=(token, query='') => fetch(new URL(`/api/raw-material-form-options?${query}`,base),{headers:token?{authorization:`Bearer ${token}`}:{}});
  assert.equal((await options()).status,401);
  for (const tenant of tenants) {
    const response=await options(tenant.session.token), data=(await response.json()).data;
    assert.equal(response.status,200); assert.match(response.headers.get('cache-control'),/no-store/);
    assert(data.categories.some(x=>x.name===`shared-category-${tenant.ref}`));
    assert(data.suppliers.some(x=>x.name===`${tenant.ref}-detergents`)); assert(data.units.some(x=>x.id===tenant.unitId));
    for (const list of [data.categories,data.suppliers,data.units]) assert(!list.some(x=>x.name.startsWith('foreign-')));
    const scoped=(await (await options(tenant.session.token,'section=detergents')).json()).data;
    assert(scoped.categories.some(x=>x.name===`shared-category-${tenant.ref}`)); assert(scoped.suppliers.every(x=>x.name===`${tenant.ref}-detergents`));
  }
  const movements=(token, query='') => fetch(new URL(`/api/inventory/movements?${query}`,base),{headers:token?{authorization:`Bearer ${token}`}:{}});
  assert.equal((await movements()).status,401);
  const movementResponses=await Promise.all(tenants.map(t=>movements(t.session.token)));
  for (let i=0;i<tenants.length;i++) {
    const response=movementResponses[i], payload=await response.json();
    assert.equal(response.status,200); assert.match(response.headers.get('cache-control'),/no-store/);
    assert.deepEqual(payload.data.map(x=>x.notes),[`own-movement-${tenants[i].ref}`]);
    assert.equal(payload.data[0].productName,null); assert.equal(payload.data[0].rawMaterialName.ar,`${tenants[i].ref}-detergents`);
    assert.equal((await (await movements(tenants[i].session.token,`itemId=${tenants[1-i].movementMaterial}`)).json()).data.length,0);
  }
  for (const query of ['itemId=invalid','itemType=packaging','limit=-1']) assert.equal((await movements(a.session.token,query)).status,400);
  const audit=(token, query='entityType=test-isolation') => fetch(new URL(`/api/audit-logs?${query}`,base),{headers:token?{authorization:`Bearer ${token}`}:{}});
  assert.equal((await audit()).status,401);
  const auditResponses=await Promise.all(tenants.map(t=>audit(t.session.token)));
  for (let i=0;i<tenants.length;i++) {
    const response=auditResponses[i], payload=await response.json();
    assert.equal(response.status,200); assert.match(response.headers.get('cache-control'),/no-store/);
    assert.equal(payload.pagination.total,1); assert.deepEqual(payload.data.map(x=>x.action),[`own-${tenants[i].ref}`]);
    assert.equal(payload.data[0].userId,tenants[i].session.userId);
  }
  const foreignActor=await (await audit(a.session.token,'entityType=cross-user')).json();
  assert.equal(foreignActor.pagination.total,1); assert.equal(foreignActor.data[0].userId,null); assert.equal(foreignActor.data[0].userName,null);
  for (const field of ['entityId','oldData','newData','ipAddress','userAgent']) assert.equal(foreignActor.data[0][field],null);
  assert(!JSON.stringify(foreignActor).includes(a.foreignUser)); assert(!JSON.stringify(foreignActor).includes('sensitive-'));
  assert.equal((await audit(a.session.token,`entityType=cross-user&entityId=${a.foreignUser}`)).status,400);
  const filteredActor=await (await audit(a.session.token,`entityType=cross-user&userId=${a.foreignUser}`)).json();
  assert.equal(filteredActor.pagination.total,0);
  assert.equal((await audit(a.session.token,'userId=not-a-uuid')).status,400);
  assert.equal((await audit(a.session.token,'from=not-a-date')).status,400);
  assert.equal((await audit(a.session.token,'page=999999999999999999999')).status,400);
  for (const kind of ['categories?type=product&section=detergents','categories?type=raw_material','units','currencies']) {
    const load=(token) => fetch(new URL(`/api/${kind}`,base),{headers:token?{authorization:`Bearer ${token}`}:{}});
    assert.equal((await load()).status,401);
    for (const tenant of tenants) {
      const response=await load(tenant.session.token), payload=await response.json();
      assert.equal(response.status,200); assert.match(response.headers.get('cache-control'),/no-store/);
      if (kind.startsWith('categories?type=product')) { assert(payload.data.some(x=>x.name.ar===`category-${tenant.ref}`)); assert(!payload.data.some(x=>x.name.ar===`category-${tenant===a?'b':'a'}`)); }
      if (kind.startsWith('categories?type=raw_material')) assert(payload.data.some(x=>x.name.ar===`shared-category-${tenant.ref}`));
      assert(!payload.data.some(x=>x.name?.ar?.startsWith('foreign-')), `Foreign reference in ${kind}`);
      if (kind==='units') { assert(payload.data.some(x=>x.id===tenant.unitId)); assert(!payload.data.some(x=>x.id===(tenant===a?b:a).unitId)); }
      if (kind==='currencies') { assert(payload.data.some(x=>x.name.ar===`currency-${tenant.ref}`)); assert(!payload.data.some(x=>x.name.ar===`currency-${tenant===a?'b':'a'}`)); }
    }
  }
  for (const [kind, prefix, hidden] of [['purchase-orders','PO','otherPoId'],['goods-receipts','GR','otherReceiptId']]) {
    const ids=new Map();
    assert.equal((await fetch(new URL(`/api/${kind}`,base))).status,401);
    for (const tenant of tenants) {
      for (const section of ['detergents','cosmetics','perfumes']) {
        const response=await fetch(new URL(`/api/${kind}?section=${section}`,base),{headers:{authorization:`Bearer ${tenant.session.token}`}});
        const body=await response.json(); assert.equal(response.status,200); assert.match(response.headers.get('cache-control'),/no-store/);
        assert.equal(body.data.length,1); assert.equal(body.data[0][kind==='purchase-orders'?'poNumber':'grnNumber'],`${prefix}-${tenant.ref}-${section}`);
        assert.equal(body.data[0].supplierName,`${tenant.ref}-${section}`);
        if (section==='detergents') ids.set(tenant.ref,body.data[0].id);
      }
      const hiddenResponse=await fetch(new URL(`/api/${kind}/${tenant[hidden]}`,base),{headers:{authorization:`Bearer ${tenant.session.token}`}});
      assert.equal(hiddenResponse.status,404);
    }
    for (const tenant of tenants) {
      const detail=(id) => fetch(new URL(`/api/${kind}/${id}`,base),{headers:{authorization:`Bearer ${tenant.session.token}`}});
      const own=await detail(ids.get(tenant.ref)), cross=await detail(ids.get(tenant===a?'b':'a'));
      assert.equal(own.status,200); assert.equal(cross.status,404);
      const payload=await own.json(); assert.equal(payload.data[kind==='purchase-orders'?'poNumber':'grnNumber'],`${prefix}-${tenant.ref}-detergents`);
    }
  }
  const request=(kind,section,token,method='GET',original=false) => fetch(new URL(`/api/${original ? '' : 'tenant-pilot/'}${kind}?section=${section}`,base),{method,headers:token ? {authorization:`Bearer ${token}`} : {}});
  assert.equal((await request('raw-materials','detergents')).status,401);
  assert.equal((await request('products','detergents','x'.repeat(43))).status,401);
  assert.equal((await request('products','bad',a.session.token)).status,400);
  const checks=await Promise.all(Array.from({length:24},(_,i) => {
    const tenant=i%2 ? b : a, section=['detergents','cosmetics','perfumes'][i%3], kind=i%4<2 ? 'raw-materials' : 'products';
    return request(kind,section,tenant.session.token).then(async (r)=>({tenant,section,r,body:await r.json()}));
  }));
  for (const {tenant,section,r,body} of checks) {
    assert.equal(r.status,200); assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal(body.data.length,1); assert.equal(body.data[0].name.ar,`${tenant.ref}-${section}`);
    assert(!JSON.stringify(body).includes('postgresql://'));
  }
  // Exercise the original ERP list routes, not only the small pilot routes.
  const originals=await Promise.all(Array.from({length:60},(_,i) => {
    const tenant=i%2 ? b : a, section=['detergents','cosmetics','perfumes'][i%3], kind=['raw-materials','products','customers','suppliers','formulas'][Math.floor(i/2)%5];
    return request(kind,section,tenant.session.token,'GET',true).then(async (r)=>({tenant,section,kind,r,body:await r.json()}));
  }));
  for (const {tenant,section,r,body} of originals) {
    assert.equal(r.status,200); assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal(body.data.length,1); assert.equal(body.data[0].name.ar,`${tenant.ref}-${section}`);
    assert.equal(body.pagination.total,1);
  }
  // Original detail routes must not resolve another company's object IDs, including joins.
  for (const kind of ['raw-materials','products','customers','suppliers','formulas']) {
    const itemA=originals.find((r) => r.tenant===a && r.kind===kind && r.section==='detergents').body.data[0];
    const itemB=originals.find((r) => r.tenant===b && r.kind===kind && r.section==='detergents').body.data[0];
    const detail=(id,token) => fetch(new URL(`/api/${kind}/${id}`,base),{headers:{authorization:`Bearer ${token}`}});
    const [own,cross,ownB,crossB] = await Promise.all([detail(itemA.id,a.session.token),detail(itemB.id,a.session.token),detail(itemB.id,b.session.token),detail(itemA.id,b.session.token)]);
    assert.equal(own.status,200); assert.equal((await own.json()).data.name.ar,'a-detergents');
    assert.equal(ownB.status,200); assert.equal((await ownB.json()).data.name.ar,'b-detergents');
    assert.equal(cross.status,404); assert.equal(crossB.status,404);
    assert.match(own.headers.get('cache-control'),/no-store/);
  }
  const otherOrg=await fetch(new URL(`/api/formulas/${a.otherFormulaId}`,base),{headers:{authorization:`Bearer ${a.session.token}`}});
  assert.equal(otherOrg.status,404);
  assert.equal((await request('raw-materials','detergents',undefined,'GET',true)).status,401);
  assert.equal((await request('products','detergents','x'.repeat(43),'GET',true)).status,401);
  assert.equal((await fetch(new URL('/api/pos',base))).status,503);
  const expanded = await Promise.all(Array.from({length:60}, (_,i) => {
    const tenant=i%2 ? b : a, section=['detergents','cosmetics','perfumes'][i%3], kind=['invoices','expenses','production-batches','packaging','warehouses'][Math.floor(i/2)%5];
    return request(kind,section,tenant.session.token,'GET',true).then(async (r) => ({tenant,section,kind,r,body:await r.json()}));
  }));
  for (const {tenant,section,kind,r,body} of expanded) {
    assert.equal(r.status,200,`${kind} status`); assert.match(r.headers.get('cache-control'),/no-store/);
    assert.equal(body.data.length,1,`${kind} length`);
    const row=body.data[0];
    if (kind==='invoices') { assert.equal(row.invoiceNumber,`INV-${tenant.ref}-${section}`); assert.equal(row.customerName.ar,`${tenant.ref}-${section}`); }
    if (kind==='expenses') { assert.equal(row.description,`${tenant.ref}-${section}`); assert.equal(Number(body.summary.totalAmount),17); }
    if (kind==='production-batches') { assert.equal(row.batchNumber,`BATCH-${tenant.ref}-${section}`); assert.equal(row.productName.ar,`${tenant.ref}-${section}`); }
    if (kind==='packaging') assert.equal(row.name.ar,`${tenant.ref}-packaging`);
    if (kind==='warehouses') assert.equal(row.name,`${tenant.ref}-${section}`);
  }
  const forged = await fetch(new URL('/api/tenant-pilot/products?section=detergents',base), { headers:{ authorization:`Bearer ${a.session.token}`, 'x-tenant-id':b.id, 'x-forwarded-host':'other.example' } });
  assert.equal(forged.status,200);
  assert.equal((await forged.json()).data[0].name.ar,'a-detergents');
  const mutate=(kind, method, token, data, id, options={}) => fetch(new URL(`/api/${kind}${id ? `/${id}` : ''}`,base),{
    method, headers:{ ...(token ? {authorization:`Bearer ${token}`} : {}), origin:options.origin ?? 'http://127.0.0.1:5100', ...(options.omitMarker ? {} : {'x-bravo-tenant-request':'1'}), ...(options.key ? {'idempotency-key':options.key} : {}), 'content-type':'application/json' },
    ...(data ? {body:JSON.stringify(data)} : {}),
  });
  assert.equal((await mutate('customers','POST',a.session.token,{section:'detergents',name:{ar:'x'}},null,{origin:'https://evil.example'})).status,403);
  assert.equal((await mutate('customers','POST',a.session.token,{section:'detergents',name:{ar:'x'}},null,{omitMarker:true})).status,403);
  assert.equal((await mutate('customers','POST',null,{section:'detergents',name:{ar:'x'}})).status,401);
  const writes = await Promise.all(tenants.flatMap((tenant) => ['customers','suppliers'].flatMap((kind) => ['detergents','cosmetics','perfumes'].map(async (section) => {
    const forgedOrg=randomUUID();
    const response=await mutate(kind,'POST',tenant.session.token,{section,code:`NEW-${section}`,name:{ar:`new-${tenant.ref}-${section}`},organizationId:forgedOrg});
    assert.equal(response.status,200,`${kind} create`); const data=(await response.json()).data;
    assert.notEqual(data.organizationId,null); assert.notEqual(data.organizationId,forgedOrg); assert.match(response.headers.get('cache-control'),/no-store/);
    return {tenant,kind,section,id:data.id,organizationId:data.organizationId};
  }))));
  for (const kind of ['customers','suppliers']) {
    const itemA=writes.find((w)=>w.tenant===a && w.kind===kind && w.section==='detergents');
    const itemB=writes.find((w)=>w.tenant===b && w.kind===kind && w.section==='detergents');
    assert.notEqual(itemA.organizationId,itemB.organizationId);
    assert.equal((await mutate(kind,'PUT',a.session.token,{name:{ar:'unauthorized'}},itemB.id)).status,404);
    assert.equal((await mutate(kind,'DELETE',b.session.token,null,itemA.id)).status,404);
    const updates=await Promise.all([mutate(kind,'PUT',a.session.token,{name:{ar:'updated-a'}},itemA.id),mutate(kind,'PUT',b.session.token,{name:{ar:'updated-b'}},itemB.id)]);
    assert.deepEqual(updates.map((r)=>r.status),[200,200]);
    const own=await fetch(new URL(`/api/${kind}/${itemA.id}`,base),{headers:{authorization:`Bearer ${a.session.token}`}});
    assert.equal((await own.json()).data.name.ar,'updated-a');
    assert.equal((await mutate(kind,'DELETE',a.session.token,null,itemA.id)).status,200);
    const adminA=new pg.Client({connectionString:url('tenant_a')}); await adminA.connect();
    try {
      const logs=await adminA.query('SELECT action,user_id,organization_id FROM audit_logs WHERE entity_id=$1 ORDER BY created_at',[itemA.id]);
      assert.deepEqual(logs.rows.map((r)=>r.action),['create','update','delete']);
      assert(logs.rows.every((r)=>r.user_id===a.session.userId && r.organization_id===itemA.organizationId));
      assert.equal((await adminA.query(`SELECT is_active FROM ${kind} WHERE id=$1`,[itemA.id])).rows[0].is_active,false);
    } finally { await adminA.end(); }
  }
  // Create inventory records using the original routes and nested stock transactions.
  const inventoryWrites=await Promise.all(tenants.flatMap((tenant) => ['raw-materials','products'].flatMap((kind) => ['detergents','cosmetics','perfumes'].map(async (section) => {
    const warehouse=expanded.find((r)=>r.tenant===tenant && r.kind==='warehouses' && r.section===section).body.data[0];
    const forgedOrg=randomUUID();
    const response=await mutate(kind,'POST',tenant.session.token,{section,code:`STOCK-${section}`,name:{ar:`stock-${tenant.ref}-${section}`},warehouseId:warehouse.id,currentQuantity:'2',organizationId:forgedOrg});
    assert.equal(response.status,200,`${kind} stock create`); const data=(await response.json()).data;
    assert.notEqual(data.organizationId,forgedOrg);
    return {tenant,kind,section,id:data.id,warehouseId:warehouse.id,organizationId:data.organizationId};
  }))));
  for (const tenant of tenants) {
    const client=new pg.Client({connectionString:url(`tenant_${tenant.ref}`)}); await client.connect();
    try { for (const item of inventoryWrites.filter((w)=>w.tenant===tenant)) {
      const itemType=item.kind==='products' ? 'product' : 'raw_material';
      const stock=await client.query('SELECT quantity FROM warehouse_stocks WHERE item_type=$1 AND item_id=$2 AND warehouse_id=$3',[itemType,item.id,item.warehouseId]);
      assert.equal(Number(stock.rows[0].quantity),2);
      const movement=await client.query('SELECT organization_id FROM inventory_movements WHERE item_type=$1 AND item_id=$2',[itemType,item.id]);
      assert.equal(movement.rowCount,1); assert.equal(movement.rows[0].organization_id,item.organizationId);
      const audit=await client.query('SELECT user_id FROM audit_logs WHERE entity_id=$1 AND action=$2',[item.id,'create']);
      assert.equal(audit.rowCount,1); assert.equal(audit.rows[0].user_id,tenant.session.userId);
    } } finally { await client.end(); }
  }
  for (const kind of ['raw-materials','products']) {
    const itemA=inventoryWrites.find((w)=>w.tenant===a && w.kind===kind && w.section==='detergents');
    const itemB=inventoryWrites.find((w)=>w.tenant===b && w.kind===kind && w.section==='detergents');
    assert.equal((await mutate(kind,'PUT',a.session.token,{name:{ar:'cross attempt'}},itemB.id)).status,404);
    assert.equal((await mutate(kind,'DELETE',b.session.token,null,itemA.id)).status,404);
    assert.equal((await mutate(kind,'PUT',a.session.token,{currentQuantity:'900'},itemA.id)).status,409);
    assert.equal((await mutate(kind,'PUT',a.session.token,{name:{ar:'updated stock a'}},itemA.id)).status,200);
    assert.equal((await mutate(kind,'DELETE',a.session.token,null,itemA.id)).status,200);
    const client=new pg.Client({connectionString:url('tenant_a')}); await client.connect();
    try {
      const table=kind==='products'?'products':'raw_materials';
      const row=await client.query(`SELECT is_active,current_quantity FROM ${table} WHERE id=$1`,[itemA.id]);
      assert.equal(row.rows[0].is_active,false); assert.equal(Number(row.rows[0].current_quantity),2);
      const logs=await client.query('SELECT action,user_id FROM audit_logs WHERE entity_id=$1 ORDER BY created_at',[itemA.id]);
      assert.deepEqual(logs.rows.map((x)=>x.action),['create','update','delete']);
      assert(logs.rows.every((x)=>x.user_id===a.session.userId));
    } finally { await client.end(); }
  }
  // Formula creation and version updates run in the tenant's transaction.
  const formulaData=(tenant,ingredient) => ({section:'detergents',name:{ar:`test-formula-${tenant.ref}`},baseBatchSize:100,batchUnitId:tenant.unitId,ingredients:[{rawMaterialId:ingredient,percentage:100}],organizationId:randomUUID(),createdBy:randomUUID()});
  const materialA=originals.find((r)=>r.tenant===a && r.kind==='raw-materials' && r.section==='detergents').body.data[0].id;
  const materialB=originals.find((r)=>r.tenant===b && r.kind==='raw-materials' && r.section==='detergents').body.data[0].id;
  const otherRefClient=new pg.Client({connectionString:url('tenant_a')}); await otherRefClient.connect();
  try {
    const otherOrganization=(await otherRefClient.query("SELECT id FROM organizations WHERE name->>'ar'='Other organization'")).rows[0].id;
      a.otherSupplierId=randomUUID(); a.otherMaterialId=randomUUID(); a.otherUnitId=randomUUID(); a.otherCustomerId=randomUUID(); a.otherProductId=randomUUID(); a.otherWarehouseId=randomUUID(); a.otherPackagingId=randomUUID(); a.otherLegacyPackagingId=randomUUID(); a.otherFormulaCategoryId=randomUUID();
      await otherRefClient.query("INSERT INTO warehouses (id,organization_id,code,name,is_default) VALUES ($1,$2,'other-warehouse',$3,true)",[a.otherWarehouseId,otherOrganization,{ar:'other warehouse'}]);
      await otherRefClient.query("INSERT INTO packaging (id,organization_id,code,name,type) VALUES ($1,$2,'other-legacy-package',$3,'bottle')",[a.otherLegacyPackagingId,otherOrganization,{ar:'other legacy packaging'}]);
      await otherRefClient.query("INSERT INTO packaging_items (id,organization_id,code,name,type) VALUES ($1,$2,'other-package',$3,'bottle')",[a.otherPackagingId,otherOrganization,{ar:'other packaging'}]);
      await otherRefClient.query("INSERT INTO categories (id,organization_id,name,type,section,is_active) VALUES ($1,$2,$3,'formula','detergents',true)",[a.otherFormulaCategoryId,otherOrganization,{ar:'other formula category'}]);
      await otherRefClient.query("INSERT INTO customers (id,organization_id,section,code,name) VALUES ($1,$2,'detergents','other-customer',$3)",[a.otherCustomerId,otherOrganization,{ar:'other customer'}]);
      await otherRefClient.query("INSERT INTO products (id,organization_id,section,code,name) VALUES ($1,$2,'detergents','other-product',$3)",[a.otherProductId,otherOrganization,{ar:'other product'}]);
      const owner=(await otherRefClient.query('SELECT organization_id FROM users WHERE id=$1',[a.session.userId])).rows[0].organization_id;
      a.ownLegacyPackagingId=randomUUID();
      await otherRefClient.query("INSERT INTO packaging (id,organization_id,code,name,type) VALUES ($1,$2,'own-legacy-package',$3,'bottle')",[a.ownLegacyPackagingId,owner,{ar:'own legacy packaging'}]);
      const ownProduct=originals.find(r=>r.tenant===a && r.kind==='products' && r.section==='cosmetics').body.data[0].id;
      a.foreignBatch=randomUUID(); a.badProductBatch=randomUUID(); a.badFormulaBatch=randomUUID(); a.safeBatch=randomUUID();
      const foreignVersion=randomUUID();
      await otherRefClient.query('INSERT INTO formula_versions (id,formula_id,version,base_batch_size) VALUES ($1,$2,1,1)',[foreignVersion,a.otherFormulaId]);
      await otherRefClient.query("INSERT INTO production_batches (id,organization_id,section,batch_number,product_id,planned_quantity,formula_version_id,formula_snapshot) VALUES ($1,$2,'cosmetics','foreign-batch',$3,1,NULL,$4),($5,$6,'cosmetics','bad-product-batch',$7,1,NULL,$4),($8,$6,'cosmetics','bad-formula-batch',$3,1,$9,$4),($10,$6,'cosmetics','safe-batch',$3,1,NULL,$4)",[a.foreignBatch,otherOrganization,ownProduct,{secret:'hidden'},a.badProductBatch,owner,a.otherProductId,a.badFormulaBatch,foreignVersion,a.safeBatch]);
      await otherRefClient.query("INSERT INTO suppliers (id,organization_id,section,code,name) VALUES ($1,$2,'detergents','other-supplier',$3)",[a.otherSupplierId,otherOrganization,{ar:'other supplier'}]);
      await otherRefClient.query("INSERT INTO raw_materials (id,organization_id,section,code,name) VALUES ($1,$2,'detergents','other-material',$3)",[a.otherMaterialId,otherOrganization,{ar:'other material'}]);
      await otherRefClient.query("INSERT INTO units (id,organization_id,name,symbol,type) VALUES ($1,$2,$3,'xx','weight')",[a.otherUnitId,otherOrganization,{ar:'other unit'}]);
      const ownCustomer=originals.find(r=>r.tenant===a && r.kind==='customers' && r.section==='detergents').body.data[0].id;
      const ownSupplier=originals.find(r=>r.tenant===a && r.kind==='suppliers' && r.section==='detergents').body.data[0].id;
      a.foreignInvoice=randomUUID(); a.foreignPayment=randomUUID(); a.foreignExpense=randomUUID(); a.foreignExpenseCategory=randomUUID();
      await otherRefClient.query("INSERT INTO categories (id,organization_id,name,type,section,is_active) VALUES ($1,$2,$3,'expense','cosmetics',true)",[a.foreignExpenseCategory,otherOrganization,{ar:'foreign expense category'}]);
      await otherRefClient.query("INSERT INTO expenses (id,organization_id,section,amount,description,category_id) VALUES ($1,$2,'cosmetics',321,'foreign expense',$3)",[a.foreignExpense,otherOrganization,a.foreignExpenseCategory]);
      await otherRefClient.query("INSERT INTO invoices (id,organization_id,section,invoice_number,customer_id,total) VALUES ($1,$2,'detergents','foreign-invoice',$3,123)",[a.foreignInvoice,otherOrganization,ownCustomer]);
      await otherRefClient.query("INSERT INTO payments (id,organization_id,customer_id,amount,payment_method) VALUES ($1,$2,$3,123,'cash')",[a.foreignPayment,otherOrganization,ownCustomer]);
      await otherRefClient.query("INSERT INTO customer_account_movements (customer_id,movement_type,amount,balance_before,balance_after,reference_type,reference_id) VALUES ($1,'debit',123,0,123,'invoice',$2),($1,'credit',123,123,0,'payment',$3)",[ownCustomer,a.foreignInvoice,a.foreignPayment]);
      await otherRefClient.query("UPDATE raw_materials SET supplier_id=$2,current_price=100,current_quantity=20 WHERE id=$1",[a.otherMaterialId,ownSupplier]);
      const ownWarehouse=expanded.find(r=>r.tenant===a && r.kind==='warehouses' && r.section==='cosmetics').body.data[0].id;
      await otherRefClient.query("INSERT INTO warehouse_stocks (warehouse_id,item_type,item_id,quantity) VALUES ($1,'raw_material',$2,20),($1,'product',$3,30),($1,'packaging',$4,40)",[ownWarehouse,a.otherMaterialId,a.otherProductId,a.otherPackagingId]);
      await otherRefClient.query("UPDATE packaging_items SET capacity_unit_id=$1,warehouse_id=$2,artwork_file='/other-company/artwork',images=$3 WHERE code='PK-a'",[a.otherUnitId,a.otherWarehouseId,JSON.stringify(['/other-company/image'])]);
      await otherRefClient.query("INSERT INTO warehouse_stocks (warehouse_id,item_type,item_id,quantity) SELECT $1,'packaging',id,5 FROM packaging_items WHERE code='PK-a'",[ownWarehouse]);
      await otherRefClient.query('UPDATE production_batches SET consumption_warehouse_id=$2,output_warehouse_id=$2 WHERE id=$1',[a.safeBatch,a.otherWarehouseId]);
  } finally { await otherRefClient.end(); }
  for (const [kind,id] of [['customers',a.otherCustomerId],['suppliers',a.otherSupplierId],['raw-materials',a.otherMaterialId],['products',a.otherProductId]]) {
    const detail=await fetch(new URL(`/api/${kind}/${id}`,base),{headers:{authorization:`Bearer ${a.session.token}`}});
    assert.equal(detail.status,404,`${kind} other organization detail`);
    assert.equal((await mutate(kind,'PUT',a.session.token,{name:{ar:'unauthorized'}},id)).status,404,`${kind} other organization update`);
    assert.equal((await mutate(kind,'DELETE',a.session.token,null,id)).status,404,`${kind} other organization delete`);
    const list=await fetch(new URL(`/api/${kind}?section=detergents`,base),{headers:{authorization:`Bearer ${a.session.token}`}});
    assert(!(await list.json()).data.some(x=>x.id===id),`${kind} other organization list`);
  }
  // Corrupt historical links within a company database; read APIs must not expose foreign IDs or file references.
  const refsClient=new pg.Client({connectionString:url('tenant_a')}); await refsClient.connect();
  const ownProductId=originals.find(r=>r.tenant===a && r.kind==='products' && r.section==='detergents').body.data[0].id;
  const ownFormulaId=originals.find(r=>r.tenant===a && r.kind==='formulas' && r.section==='detergents').body.data[0].id;
  const oldMaterial=(await refsClient.query('SELECT category_id,supplier_id,unit_id,warehouse_id,images,documents,substitutes FROM raw_materials WHERE id=$1',[materialA])).rows[0];
  const oldProduct=(await refsClient.query('SELECT category_id,formula_id,unit_id,package_unit_id,packaging_id,warehouse_id,images FROM products WHERE id=$1',[ownProductId])).rows[0];
  const oldFormula=(await refsClient.query('SELECT images,category_id FROM formulas WHERE id=$1',[ownFormulaId])).rows[0];
  const tempVersion=randomUUID(), tempStep=randomUUID();
  try {
    await refsClient.query('INSERT INTO formula_versions (id,formula_id,version,base_batch_size) VALUES ($1,$2,1,1)',[tempVersion,ownFormulaId]);
    await refsClient.query('INSERT INTO formula_steps (id,formula_version_id,step_number,title,images) VALUES ($1,$2,1,$3,$4)',[tempStep,tempVersion,{ar:'test'},JSON.stringify(['/other/step'])]);
    await refsClient.query('UPDATE raw_materials SET category_id=$2,supplier_id=$3,unit_id=$4,warehouse_id=$5,images=$6,documents=$7,substitutes=$8 WHERE id=$1',[materialA,a.otherFormulaCategoryId,a.otherSupplierId,a.otherUnitId,a.otherWarehouseId,JSON.stringify(['/other/file']),JSON.stringify([{name:'other',url:'/other/doc'}]),JSON.stringify([a.otherMaterialId])]);
    await refsClient.query('UPDATE products SET category_id=$2,formula_id=$3,unit_id=$4,package_unit_id=$4,packaging_id=$5,warehouse_id=$6,images=$7 WHERE id=$1',[ownProductId,a.otherFormulaCategoryId,a.otherFormulaId,a.otherUnitId,a.otherLegacyPackagingId,a.otherWarehouseId,JSON.stringify(['/other/file'])]);
    await refsClient.query('UPDATE formulas SET images=$2,category_id=$3 WHERE id=$1',[ownFormulaId,JSON.stringify(['/other/file']),a.otherFormulaCategoryId]);
    const read=async path => {const r=await fetch(new URL(path,base),{headers:{authorization:`Bearer ${a.session.token}`}}); assert.equal(r.status,200); return (await r.json()).data;};
    const rawViews=[await read(`/api/raw-materials/${materialA}`),(await read('/api/raw-materials?section=detergents')).find(x=>x.id===materialA)];
    for(const row of rawViews) for(const field of ['categoryId','supplierId','unitId','warehouseId','images','documents','substitutes']) assert.equal(row[field],null,`raw ${field}`);
    const productViews=[await read(`/api/products/${ownProductId}`),(await read('/api/products?section=detergents')).find(x=>x.id===ownProductId)];
    for(const row of productViews) for(const field of ['categoryId','formulaId','unitId','packageUnitId','warehouseId','images']) assert.equal(row[field],null,`product ${field}`);
    assert.equal(productViews[0].packagingId,null);
    const formulaResult=await read(`/api/formulas/${ownFormulaId}`);
    assert.equal(formulaResult.images,null); assert.equal(formulaResult.steps[0].images,null);
    assert.equal((await read('/api/formulas?section=detergents')).find(x=>x.id===ownFormulaId).images,null);
    assert(!(await read(`/api/raw-materials?category=${a.otherFormulaCategoryId}`)).some(x=>x.id===materialA));
    assert(!(await read(`/api/raw-materials?supplier=${a.otherSupplierId}`)).some(x=>x.id===materialA));
    assert(!(await read(`/api/formulas?category=${a.otherFormulaCategoryId}`)).some(x=>x.id===ownFormulaId));
  } finally {
    await refsClient.query('UPDATE raw_materials SET category_id=$2,supplier_id=$3,unit_id=$4,warehouse_id=$5,images=$6,documents=$7,substitutes=$8 WHERE id=$1',[materialA,oldMaterial.category_id,oldMaterial.supplier_id,oldMaterial.unit_id,oldMaterial.warehouse_id,JSON.stringify(oldMaterial.images),JSON.stringify(oldMaterial.documents),JSON.stringify(oldMaterial.substitutes)]);
    await refsClient.query('UPDATE products SET category_id=$2,formula_id=$3,unit_id=$4,package_unit_id=$5,packaging_id=$6,warehouse_id=$7,images=$8 WHERE id=$1',[ownProductId,oldProduct.category_id,oldProduct.formula_id,oldProduct.unit_id,oldProduct.package_unit_id,oldProduct.packaging_id,oldProduct.warehouse_id,JSON.stringify(oldProduct.images)]);
    await refsClient.query('UPDATE formulas SET images=$2,category_id=$3 WHERE id=$1',[ownFormulaId,JSON.stringify(oldFormula.images),oldFormula.category_id]);
    await refsClient.query('DELETE FROM formula_steps WHERE id=$1',[tempStep]);
    await refsClient.query('DELETE FROM formula_versions WHERE id=$1',[tempVersion]); await refsClient.end();
  }
  assert.equal((await mutate('products','PUT',a.session.token,{packagingId:a.otherLegacyPackagingId},ownProductId)).status,404);
  assert.equal((await mutate('products','PUT',a.session.token,{packagingId:a.otherPackagingId},ownProductId)).status,404);
  assert.equal((await mutate('products','PUT',a.session.token,{packagingId:a.ownLegacyPackagingId},ownProductId)).status,200);
  const ownReferenceResponse=await fetch(new URL(`/api/products/${ownProductId}`,base),{headers:{authorization:`Bearer ${a.session.token}`}});
  assert.equal((await ownReferenceResponse.json()).data.packagingId,a.ownLegacyPackagingId);
  assert.equal((await mutate('products','PUT',a.session.token,{packagingId:null},ownProductId)).status,200);
  // Deliberately inconsistent purchase/receipt references must not disclose another organization.
  const badRefs=new pg.Client({connectionString:url('tenant_a')}); await badRefs.connect();
  const ownerId=(await badRefs.query('SELECT organization_id FROM users WHERE id=$1',[a.session.userId])).rows[0].organization_id;
  const foreignOwner=(await badRefs.query('SELECT organization_id FROM suppliers WHERE id=$1',[a.otherSupplierId])).rows[0].organization_id;
  const badPo=randomUUID(), foreignPo=randomUUID(), badReceipt=randomUUID(), foreignLine=randomUUID(), badExpense=randomUUID();
  try {
    await badRefs.query("INSERT INTO purchase_orders (id,organization_id,section,po_number,supplier_id) VALUES ($1,$2,'detergents','bad-ref-po',$3),($4,$5,'detergents','foreign-ref-po',$3)",[badPo,ownerId,a.otherSupplierId,foreignPo,foreignOwner]);
    await badRefs.query("INSERT INTO purchase_order_lines (id,po_id,item_type,item_id,unit_id) VALUES ($1,$2,'raw_material',$3,$4),($5,$6,'raw_material',$7,$8),($9,$6,'raw_material',$3,$10),($11,$6,'raw_material',$3,$4)",[foreignLine,foreignPo,materialA,a.unitId,randomUUID(),badPo,a.otherMaterialId,a.unitId,randomUUID(),a.otherUnitId,randomUUID()]);
    await badRefs.query("INSERT INTO goods_receipts (id,organization_id,section,grn_number,po_id,supplier_id,warehouse_id) VALUES ($1,$2,'detergents','bad-ref-receipt',$3,$4,$5)",[badReceipt,ownerId,foreignPo,a.otherSupplierId,a.otherWarehouseId]);
    await badRefs.query("INSERT INTO goods_receipt_lines (id,receipt_id,po_line_id,item_type,item_id,unit_id) VALUES ($1,$2,$3,'raw_material',$4,$5),($6,$2,NULL,'raw_material',$7,$5),($8,$2,NULL,'raw_material',$4,$9)",[randomUUID(),badReceipt,foreignLine,materialA,a.unitId,randomUUID(),a.otherMaterialId,randomUUID(),a.otherUnitId]);
    await badRefs.query("INSERT INTO purchase_order_lines (id,po_id,item_type,item_id) VALUES ($1,$2,'raw_material',$3),($4,$2,'unknown',$5)",[randomUUID(),badPo,randomUUID(),randomUUID(),randomUUID()]);
    await badRefs.query("INSERT INTO expenses (id,organization_id,section,amount,category_id,attachments) VALUES ($1,$2,'detergents',1,$3,$4)",[badExpense,ownerId,a.foreignExpenseCategory,JSON.stringify(['/foreign/attachment'])]);
    await assert.rejects(auditTenantIntegrity(badRefs,b.id,ownerId), /TENANT_IDENTITY_MISMATCH/);
    await assert.rejects(auditTenantIntegrity(badRefs,a.id,randomUUID()), /ORGANIZATION_NOT_FOUND/);
    const statements=[];
    const readOnlyClient={query:async (...args)=>{statements.push(args[0]); return badRefs.query(...args);}};
    const integrity=await auditTenantIntegrity(readOnlyClient,a.id,ownerId);
    assert.match(statements[0],/REPEATABLE READ READ ONLY/);
    assert(statements.every(query=>/^\s*(SELECT|BEGIN|COMMIT|ROLLBACK)\b/i.test(query)));
    assert(Number(integrity.ownership.raw_materials.unowned)>0);
    for(const key of ['order_supplier','receipt_supplier','receipt_order','receipt_warehouse','expense_category']) assert(Number(integrity.crossOrganization[key])>0, key);
    assert(Number(integrity.polymorphic.order_line_raw_material.cross_organization)>0);
    assert(Number(integrity.polymorphic.receipt_line_raw_material.cross_organization)>0);
    assert(Number(integrity.polymorphic.order_line_raw_material.missing)>0);
    assert(Number(integrity.polymorphic.order_line_unknown_type)>0);
    assert(Number(integrity.polymorphic.warehouse_stock_raw_material.ambiguous)>0);
    assert(!JSON.stringify(integrity).includes('other supplier'));
    const read=async path=>{const response=await fetch(new URL(path,base),{headers:{authorization:`Bearer ${a.session.token}`}}); assert.equal(response.status,200); return (await response.json()).data;};
    assert.equal((await read(`/api/expenses/${badExpense}`)).categoryId,null);
    const expenseListed=(await read('/api/expenses?section=detergents')).find(x=>x.id===badExpense);
    assert.equal(expenseListed.categoryId,null); assert.equal(expenseListed.attachments,null);
    const po=(await read(`/api/purchase-orders/${badPo}`)); assert.equal(po.supplierId,null); assert.equal(po.supplierName,null);
    assert.equal(po.lines.length,1); assert.equal(po.lines[0].itemId,materialA); assert.equal(po.lines[0].itemName,'a-detergents');
    const gr=(await read(`/api/goods-receipts/${badReceipt}`));
    assert.equal(gr.supplierId,null); assert.equal(gr.warehouseId,null); assert.equal(gr.poId,null); assert.equal(gr.lines.length,1); assert.equal(gr.lines[0].poLineId,null);
    const poList=await read('/api/purchase-orders?section=detergents'); const grList=await read('/api/goods-receipts?section=detergents');
    assert.equal(poList.find(x=>x.id===badPo).supplierId,null);
    const listedReceipt=grList.find(x=>x.id===badReceipt); assert.equal(listedReceipt.supplierId,null); assert.equal(listedReceipt.warehouseId,null); assert.equal(listedReceipt.poId,null);
    assert(!(await read(`/api/purchase-orders?supplier=${a.otherSupplierId}`)).some(x=>x.id===badPo));
    assert(!(await read(`/api/goods-receipts?supplier=${a.otherSupplierId}`)).some(x=>x.id===badReceipt));
    assert(!(await read(`/api/goods-receipts?po=${foreignPo}`)).some(x=>x.id===badReceipt));
  } finally {
    await badRefs.query('DELETE FROM expenses WHERE id=$1',[badExpense]);
    await badRefs.query('DELETE FROM goods_receipt_lines WHERE receipt_id=$1',[badReceipt]); await badRefs.query('DELETE FROM goods_receipts WHERE id=$1',[badReceipt]);
    await badRefs.query('DELETE FROM purchase_order_lines WHERE po_id=ANY($1::uuid[])',[[badPo,foreignPo]]); await badRefs.query('DELETE FROM purchase_orders WHERE id=ANY($1::uuid[])',[[badPo,foreignPo]]); await badRefs.end();
  }
  const packagingView=await (await fetch(new URL('/api/packaging',base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  assert(!packagingView.data.some(x=>x.id===a.otherPackagingId));
  const ownPackaging=packagingView.data.find(x=>x.code==='PK-a');
  assert.equal(ownPackaging.capacityUnitId,null); assert.equal(ownPackaging.warehouseId,null); assert.equal(ownPackaging.images,null);
  const packageDetail=(id,token) => fetch(new URL(`/api/packaging/${id}`,base),{headers:token ? {authorization:`Bearer ${token}`} : {}});
  const ownPackageResponse=await packageDetail(ownPackaging.id,a.session.token);
  assert.equal(ownPackageResponse.status,200); assert.match(ownPackageResponse.headers.get('cache-control'),/no-store/);
  const detailPackage=(await ownPackageResponse.json()).data;
  assert.equal(detailPackage.capacityUnitId,null); assert.equal(detailPackage.capacityUnitSymbol,null);
  assert.equal(detailPackage.artworkFile,null); assert.equal(detailPackage.images,null);
  assert.equal((await packageDetail(a.otherPackagingId,a.session.token)).status,404);
  assert.equal((await packageDetail(ownPackaging.id,b.session.token)).status,404);
  assert.equal((await packageDetail(ownPackaging.id,null)).status,401);
  assert.equal((await mutate('packaging','PUT',a.session.token,{name:{ar:'blocked'}},ownPackaging.id)).status,503);
  const disabledUser=new pg.Client({connectionString:url('tenant_a')}); await disabledUser.connect();
  try {
    await disabledUser.query('UPDATE users SET is_active=false WHERE id=$1',[a.session.userId]);
    assert.equal((await packageDetail(ownPackaging.id,a.session.token)).status,401);
  } finally { await disabledUser.query('UPDATE users SET is_active=true WHERE id=$1',[a.session.userId]); await disabledUser.end(); }
  const warehouseView=await (await fetch(new URL('/api/warehouses?section=cosmetics',base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  assert(!warehouseView.data.some(x=>x.id===a.otherWarehouseId));
  const visibleWarehouse=expanded.find(r=>r.tenant===a && r.kind==='warehouses' && r.section==='cosmetics').body.data[0].id;
  assert.equal(warehouseView.data.find(x=>x.id===visibleWarehouse).stats.itemsCount,3);
  const warehouseDetail=(id,token)=>fetch(new URL(`/api/warehouses/${id}`,base),{headers:token ? {authorization:`Bearer ${token}`} : {}});
  const warehouseResponse=await warehouseDetail(visibleWarehouse,a.session.token);
  assert.equal(warehouseResponse.status,200); assert.match(warehouseResponse.headers.get('cache-control'),/no-store/);
  const warehouseDataView=(await warehouseResponse.json()).data;
  assert.equal(warehouseDataView.warehouse.id,visibleWarehouse); assert.equal(warehouseDataView.stock.length,3);
  assert(!warehouseDataView.stock.some(x=>[a.otherMaterialId,a.otherProductId,a.otherPackagingId].includes(x.itemId)));
  assert.equal(warehouseDataView.stock.find(x=>x.itemId===ownPackaging.id).unit,'');
  assert.equal((await warehouseDetail(a.otherWarehouseId,a.session.token)).status,404);
  assert.equal((await warehouseDetail(visibleWarehouse,b.session.token)).status,404);
  assert.equal((await warehouseDetail(visibleWarehouse,null)).status,401);
  assert.equal((await mutate('warehouses','PATCH',a.session.token,{isDefault:true},visibleWarehouse)).status,503);
  const batches=await (await fetch(new URL('/api/production-batches?section=cosmetics',base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  assert.equal(batches.pagination.total,2); assert(batches.data.some(x=>x.id===a.safeBatch));
  assert(!batches.data.some(x=>[a.foreignBatch,a.badProductBatch,a.badFormulaBatch].includes(x.id)));
  assert.equal(batches.data.find(x=>x.id===a.safeBatch).formulaSnapshot,null);
  const batchDetail=(id,token) => fetch(new URL(`/api/production-batches/${id}`,base),{headers:token ? {authorization:`Bearer ${token}`} : {}});
  const batchResponse=await batchDetail(a.safeBatch,a.session.token);
  assert.equal(batchResponse.status,200); assert.match(batchResponse.headers.get('cache-control'),/no-store/);
  const batchData=(await batchResponse.json()).data;
  assert.equal(batchData.formulaSnapshot,null); assert.equal(batchData.consumptionWarehouseId,null); assert.equal(batchData.outputWarehouseId,null);
  for (const id of [a.foreignBatch,a.badProductBatch,a.badFormulaBatch]) assert.equal((await batchDetail(id,a.session.token)).status,404);
  assert.equal((await batchDetail(a.safeBatch,b.session.token)).status,404);
  assert.equal((await batchDetail(a.safeBatch,null)).status,401);
  assert.equal((await mutate('production-batches','PUT',a.session.token,{action:'start'},a.safeBatch)).status,503);
  const ownSupplier=originals.find(r=>r.tenant===a && r.kind==='suppliers' && r.section==='detergents').body.data[0].id;
  const ownCustomer=originals.find(r=>r.tenant===a && r.kind==='customers' && r.section==='detergents').body.data[0].id;
  const ownDetail=await (await fetch(new URL(`/api/customers/${ownCustomer}`,base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  assert(!ownDetail.data.invoices.some(x=>x.id===a.foreignInvoice)); assert(!ownDetail.data.payments.some(x=>x.id===a.foreignPayment));
  assert(!ownDetail.data.movements.some(x=>[a.foreignInvoice,a.foreignPayment].includes(x.referenceId)));
  const supplierDetail=await (await fetch(new URL(`/api/suppliers/${ownSupplier}`,base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  const supplierList=await (await fetch(new URL('/api/suppliers?section=detergents',base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  assert.equal(supplierDetail.data.materialsCount,0); assert.equal(supplierList.data.find(x=>x.id===ownSupplier).materialsCount,0);
  assert.equal((await mutate('suppliers','PUT',a.session.token,{balance:'999'},ownSupplier)).status,409);
  for (const kind of ['raw-materials','products']) {
    const baseInput={section:'cosmetics',name:{ar:`foreign-reference-${kind}`},code:`foreign-ref-${kind}`};
    for (const [field,value] of [['unitId',a.otherUnitId],['warehouseId',b.movementMaterial], ...(kind==='raw-materials'?[['supplierId',a.otherSupplierId]]:[])]) {
      assert.equal((await mutate(kind,'POST',a.session.token,{...baseInput,[field]:value})).status,404,`${kind} foreign ${field}`);
    }
    const wrongWarehouse=expanded.find(r=>r.tenant===a && r.kind==='warehouses' && r.section==='detergents').body.data[0].id;
    assert.equal((await mutate(kind,'POST',a.session.token,{...baseInput,warehouseId:wrongWarehouse})).status,404);
    assert.equal((await mutate(kind,'POST',a.session.token,{...baseInput,currentQuantity:'3'})).status,400);
    assert.equal((await mutate(kind,'POST',a.session.token,{...baseInput,currentQuantity:'bad'})).status,400);
  }
  assert.equal((await mutate('products','POST',a.session.token,{section:'cosmetics',name:{ar:'version blocked'},formulaVersionId:randomUUID()})).status,409);
  const orderInput=(tenant) => ({section:'detergents', supplierId:originals.find(r=>r.tenant===tenant && r.kind==='suppliers' && r.section==='detergents').body.data[0].id,
    lines:[{itemType:'raw_material',itemId:tenant===a?materialA:materialB,unitId:tenant.unitId,quantity:'2',unitPrice:'3'}],organizationId:randomUUID(),createdBy:randomUUID()});
  const orders=new Map(tenants.map(t=>[t.ref,orderInput(t)]));
  assert.equal((await mutate('purchase-orders','POST',a.session.token,orders.get('a'))).status,400);
  const crossOrder={...orders.get('a'),supplierId:orders.get('b').supplierId};
  assert.equal((await mutate('purchase-orders','POST',a.session.token,crossOrder,null,{key:'cross-supplier'})).status,404);
  const crossItem={...orders.get('a'),lines:[{...orders.get('a').lines[0],itemId:materialB}]};
  assert.equal((await mutate('purchase-orders','POST',a.session.token,crossItem,null,{key:'cross-item'})).status,404);
  assert.equal((await mutate('purchase-orders','POST',a.session.token,{...orders.get('a'),supplierId:a.otherSupplierId},null,{key:'other-org-supplier'})).status,404);
  assert.equal((await mutate('purchase-orders','POST',a.session.token,{...orders.get('a'),lines:[{...orders.get('a').lines[0],itemId:a.otherMaterialId}]},null,{key:'other-org-item'})).status,404);
  assert.equal((await mutate('purchase-orders','POST',a.session.token,{...orders.get('a'),lines:[{...orders.get('a').lines[0],unitId:a.otherUnitId}]},null,{key:'other-org-unit'})).status,404);
  assert.equal((await mutate('purchase-orders','POST',a.session.token,{...orders.get('a'),section:'perfumes'},null,{key:'wrong-section'})).status,404);
  const invalidOrder={...orders.get('a'),lines:[{...orders.get('a').lines[0],unitPrice:'-1'}]};
  assert.equal((await mutate('purchase-orders','POST',a.session.token,invalidOrder,null,{key:'invalid-order'})).status,400);
  const orderResults=await Promise.all(tenants.flatMap(t=>[0,1].map(async()=>{
    const r=await mutate('purchase-orders','POST',t.session.token,orders.get(t.ref),null,{key:'order-shared-key'});
    const body=await r.json(); assert.equal(r.status,200,JSON.stringify(body)); return {tenant:t,body};
  })));
  for (const tenant of tenants) {
    const records=orderResults.filter(r=>r.tenant===tenant);
    assert.deepEqual(records.map(r=>Boolean(r.body.duplicated)).sort(),[false,true]);
    const created=records.find(r=>!r.body.duplicated).body.data;
    assert.equal(records.find(r=>r.body.duplicated).body.data.id,created.id); assert.equal(created.createdBy,tenant.session.userId);
    assert.notEqual(created.organizationId,orders.get(tenant.ref).organizationId);
    assert.equal((await mutate('purchase-orders','POST',tenant.session.token,{...orders.get(tenant.ref),notes:'different'},null,{key:'order-shared-key'})).status,409);
    const c=new pg.Client({connectionString:url(`tenant_${tenant.ref}`)}); await c.connect();
    try { assert.equal((await c.query("SELECT count(*)::int n FROM purchase_order_lines WHERE po_id=$1",[created.id])).rows[0].n,1);
      assert.equal((await c.query("SELECT count(*)::int n FROM audit_logs WHERE entity_id=$1 AND action='create' AND user_id=$2",[created.id,tenant.session.userId])).rows[0].n,1); }
    finally { await c.end(); }
  }
  const orderA=orderResults.find(r=>r.tenant===a && !r.body.duplicated).body.data.id;
  const orderB=orderResults.find(r=>r.tenant===b && !r.body.duplicated).body.data.id;
  assert.equal((await mutate('purchase-orders','PUT',a.session.token,{action:'approve'},orderB)).status,404);
  assert.equal((await mutate('purchase-orders','PUT',a.session.token,{action:'cancel'},a.otherPoId)).status,404);
  assert.equal((await mutate('purchase-orders','PUT',a.session.token,{action:'unknown'},orderA)).status,400);
  const transitions=await Promise.all(['approve','cancel'].map(action=>mutate('purchase-orders','PUT',a.session.token,{action},orderA)));
  assert.equal(transitions[1].status,200); assert([200,409].includes(transitions[0].status));
  const detailOrder=await fetch(new URL(`/api/purchase-orders/${orderA}`,base),{headers:{authorization:`Bearer ${a.session.token}`}});
  assert.equal((await detailOrder.json()).data.status,'cancelled');
  const auditOrderClient=new pg.Client({connectionString:url('tenant_a')}); await auditOrderClient.connect();
  try {
    const rows=(await auditOrderClient.query("SELECT user_id FROM audit_logs WHERE entity_id=$1 AND action='update'",[orderA])).rows;
    assert.equal(rows.length,transitions.filter(r=>r.status===200).length); assert(rows.every(r=>r.user_id===a.session.userId));
  } finally { await auditOrderClient.end(); }
  assert.equal((await mutate('purchase-orders','PUT',a.session.token,{action:'approve'},orderA)).status,409);
  assert.equal((await mutate('purchase-orders','PUT',b.session.token,{action:'approve'},orderB)).status,200);
  const transitionDb=new pg.Client({connectionString:url('tenant_b')}); await transitionDb.connect();
  try { await transitionDb.query("UPDATE purchase_orders SET status='partial' WHERE id=$1",[orderB]); }
  finally { await transitionDb.end(); }
  assert.equal((await mutate('purchase-orders','PUT',b.session.token,{action:'approve'},orderB)).status,409);
  assert.equal((await mutate('purchase-orders','PUT',b.session.token,{action:'cancel'},orderB)).status,409);
  // Restricted tenant receipt: one PO line, explicit owned warehouse and stock unit.
  const receipts=new Map();
  for (const tenant of tenants) {
    const material=tenant===a?materialA:materialB;
    const c=new pg.Client({connectionString:url(`tenant_${tenant.ref}`)}); await c.connect();
    try { await c.query('UPDATE raw_materials SET unit_id=$1,current_quantity=0,avg_cost=0 WHERE id=$2',[tenant.unitId,material]); }
    finally { await c.end(); }
    const response=await mutate('purchase-orders','POST',tenant.session.token,orders.get(tenant.ref),null,{key:'receipt-order'});
    assert.equal(response.status,200); const order=(await response.json()).data;
    assert.equal((await mutate('purchase-orders','PUT',tenant.session.token,{action:'approve'},order.id)).status,200);
    const detail=await fetch(new URL(`/api/purchase-orders/${order.id}`,base),{headers:{authorization:`Bearer ${tenant.session.token}`}});
    const po=(await detail.json()).data;
    const warehouse=expanded.find(r=>r.tenant===tenant && r.kind==='warehouses' && r.section==='detergents').body.data[0];
    const body={section:'detergents',poId:order.id,supplierId:order.supplierId,warehouseId:warehouse.id,isCredit:true,
      lines:[{poLineId:po.lines[0].id,itemType:'raw_material',itemId:material,unitId:tenant.unitId,quantity:'1',unitPrice:'3'}],organizationId:randomUUID(),createdBy:randomUUID()};
    receipts.set(tenant.ref,{body,order,material,warehouse});
  }
  assert.equal((await mutate('goods-receipts','POST',a.session.token,receipts.get('a').body)).status,400);
  assert.notEqual((await mutate('goods-receipts','POST',a.session.token,{...receipts.get('a').body,poId:receipts.get('b').order.id},null,{key:'cross-po'})).status,200);
  assert.notEqual((await mutate('goods-receipts','POST',a.session.token,{...receipts.get('a').body,warehouseId:receipts.get('b').warehouse.id},null,{key:'cross-warehouse'})).status,200);
  assert.equal((await mutate('goods-receipts','POST',a.session.token,{...receipts.get('a').body,lines:[receipts.get('a').body.lines[0],receipts.get('a').body.lines[0]]},null,{key:'duplicate-lines'})).status,400);
  const receiptResults=await Promise.all(tenants.flatMap(t=>[0,1].map(async()=>{
    const r=await mutate('goods-receipts','POST',t.session.token,receipts.get(t.ref).body,null,{key:'receipt-same-key'}); const body=await r.json();
    assert.equal(r.status,200,JSON.stringify(body)); return {tenant:t,body};
  })));
  for (const tenant of tenants) {
    const rows=receiptResults.filter(r=>r.tenant===tenant); assert.deepEqual(rows.map(r=>Boolean(r.body.duplicated)).sort(),[false,true]);
    const created=rows.find(r=>!r.body.duplicated).body.data;
    assert.equal(rows.find(r=>r.body.duplicated).body.data.id,created.id); assert.equal(created.createdBy,tenant.session.userId);
    assert.equal((await mutate('goods-receipts','POST',tenant.session.token,{...receipts.get(tenant.ref).body,notes:'different'},null,{key:'receipt-same-key'})).status,409);
    const c=new pg.Client({connectionString:url(`tenant_${tenant.ref}`)}); await c.connect();
    try {
      const entry=receipts.get(tenant.ref);
      const raw=(await c.query('SELECT current_quantity,avg_cost FROM raw_materials WHERE id=$1',[entry.material])).rows[0];
      assert.equal(Number(raw.current_quantity),1); assert.equal(Number(raw.avg_cost),3);
      assert.equal(Number((await c.query('SELECT quantity FROM warehouse_stocks WHERE warehouse_id=$1 AND item_id=$2',[entry.warehouse.id,entry.material])).rows[0].quantity),1);
      assert.equal((await c.query("SELECT count(*)::int n FROM inventory_movements WHERE reference_id=$1",[created.id])).rows[0].n,1);
      const journal=(await c.query("SELECT id,total_debit,total_credit,status,organization_id,created_by FROM journal_entries WHERE source_type='goods_receipt' AND source_id=$1",[created.id])).rows;
      assert.equal(journal.length,1); assert.equal(Number(journal[0].total_debit),3); assert.equal(Number(journal[0].total_credit),3);
      assert.equal(journal[0].organization_id,created.organizationId); assert.equal(journal[0].created_by,tenant.session.userId);
      assert.equal(journal[0].status,'posted');
      assert.equal(Number((await c.query('SELECT balance FROM suppliers WHERE id=$1',[entry.order.supplierId])).rows[0].balance),3);
      assert.equal((await c.query("SELECT count(*)::int n FROM audit_logs WHERE entity_id=$1 AND action='receive' AND user_id=$2",[created.id,tenant.session.userId])).rows[0].n,1);
      assert.equal((await c.query('SELECT status FROM purchase_orders WHERE id=$1',[entry.order.id])).rows[0].status,'partial');
    } finally { await c.end(); }
  }
  assert.equal((await mutate('formulas','POST',a.session.token,formulaData(a,materialB))).status,400);
  assert.equal((await mutate('formulas','POST',a.session.token,formulaData(a,a.otherMaterialId))).status,400);
  const wrongSectionMaterial=originals.find(r=>r.tenant===a && r.kind==='raw-materials' && r.section==='cosmetics').body.data[0].id;
  assert.equal((await mutate('formulas','POST',a.session.token,formulaData(a,wrongSectionMaterial))).status,400);
  assert.equal((await mutate('formulas','POST',a.session.token,{...formulaData(a,materialA),batchUnitId:a.otherUnitId})).status,400);
  assert.equal((await mutate('formulas','POST',a.session.token,{...formulaData(a,materialA),categoryId:a.otherFormulaCategoryId})).status,400);
  assert.equal((await mutate('formulas','POST',a.session.token,{...formulaData(a,materialA),ingredients:[{rawMaterialId:materialA,percentage:100,unitId:a.otherUnitId}]})).status,400);
  assert.equal((await mutate('formulas','PUT',a.session.token,formulaData(a,materialA),a.otherFormulaId)).status,404);
  assert.equal((await mutate('formulas','DELETE',a.session.token,null,a.otherFormulaId)).status,404);
  const invalid=formulaData(a,materialA); invalid.ingredients[0].percentage=99;
  assert.equal((await mutate('formulas','POST',a.session.token,invalid)).status,400);
  const formulaResponses=await Promise.all([mutate('formulas','POST',a.session.token,formulaData(a,materialA)),mutate('formulas','POST',b.session.token,formulaData(b,materialB))]);
  assert.deepEqual(formulaResponses.map((r)=>r.status),[200,200]);
  const [newFormulaA,newFormulaB]=await Promise.all(formulaResponses.map((r)=>r.json()));
  assert.equal(newFormulaA.data.createdBy,a.session.userId); assert.equal(newFormulaB.data.createdBy,b.session.userId);
  const formulaFixture=new pg.Client({connectionString:url('tenant_a')}); await formulaFixture.connect();
  try {
    await formulaFixture.query('UPDATE formulas SET category_id=$2,batch_unit_id=$3 WHERE id=$1',[newFormulaA.data.id,a.otherFormulaCategoryId,a.otherUnitId]);
    await formulaFixture.query('UPDATE products SET formula_id=$2 WHERE id=$1',[a.otherProductId,newFormulaA.data.id]);
    await formulaFixture.query('INSERT INTO formula_ingredients (formula_version_id,raw_material_id,percentage,quantity,unit_id) VALUES ($1,$2,1,1,$3)',[newFormulaA.versionId,a.otherMaterialId,a.otherUnitId]);
  } finally { await formulaFixture.end(); }
  const formulaView=await (await fetch(new URL(`/api/formulas/${newFormulaA.data.id}`,base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  assert.equal(formulaView.data.categoryId,null); assert.equal(formulaView.data.batchUnitId,null);
  assert(!formulaView.data.ingredients.some(x=>x.rawMaterialId===a.otherMaterialId));
  assert(!formulaView.data.products.includes('other product'));
  const cleanupFormula=new pg.Client({connectionString:url('tenant_a')}); await cleanupFormula.connect();
  try { await cleanupFormula.query('UPDATE products SET formula_id=NULL WHERE id=$1',[a.otherProductId]); } finally { await cleanupFormula.end(); }
  assert.equal((await mutate('formulas','PUT',a.session.token,{...formulaData(a,materialA),section:'perfumes'},newFormulaA.data.id)).status,400);
  assert.equal((await mutate('formulas','PUT',a.session.token,formulaData(a,a.otherMaterialId),newFormulaA.data.id)).status,400);
  assert.equal((await mutate('formulas','PUT',a.session.token,formulaData(a,materialA),newFormulaB.data.id)).status,404);
  assert.equal((await mutate('formulas','DELETE',b.session.token,null,newFormulaA.data.id)).status,404);
  assert.equal((await mutate('formulas','PUT',a.session.token,formulaData(a,materialA),newFormulaA.data.id)).status,200);
  assert.equal((await mutate('formulas','DELETE',a.session.token,null,newFormulaA.data.id)).status,200);
  const formulaClient=new pg.Client({connectionString:url('tenant_a')}); await formulaClient.connect();
  try {
    const versions=await formulaClient.query('SELECT version,created_by FROM formula_versions WHERE formula_id=$1 ORDER BY version',[newFormulaA.data.id]);
    assert.deepEqual(versions.rows.map((r)=>r.version),[1,2]); assert(versions.rows.every((r)=>r.created_by===a.session.userId));
    const logs=await formulaClient.query('SELECT action,user_id FROM audit_logs WHERE entity_id=$1 ORDER BY created_at',[newFormulaA.data.id]);
    assert.deepEqual(logs.rows.map((r)=>r.action),['create','update','archive']); assert(logs.rows.every((r)=>r.user_id===a.session.userId));
  } finally { await formulaClient.end(); }
  // One logical sale per company despite concurrent retries of the same key.
  const saleInput=(tenant) => {
    const product=inventoryWrites.find((w)=>w.tenant===tenant && w.kind==='products' && w.section==='cosmetics');
    const customer=originals.find((r)=>r.tenant===tenant && r.kind==='customers' && r.section==='cosmetics').body.data[0];
    return {section:'cosmetics',customerId:customer.id,items:[{productId:product.id,quantity:1,unitPrice:5}],idempotencyKey:'same-key-two-companies',organizationId:randomUUID(),createdBy:randomUUID()};
  };
  for (const [key, value, expected] of [['customerId',a.otherCustomerId,404],['shiftId',randomUUID(),400]]) {
    const attempt={...saleInput(a),[key]:value,idempotencyKey:`invalid-${key}`};
    assert.equal((await mutate('invoices','POST',a.session.token,attempt)).status,expected);
  }
  assert.equal((await mutate('invoices','POST',a.session.token,{...saleInput(a),items:[{productId:a.otherProductId,quantity:1,unitPrice:5}],idempotencyKey:'other-product-sale'})).status,404);
  assert.equal((await mutate('invoices','POST',a.session.token,{...saleInput(a),items:[{...saleInput(a).items[0],discountAmount:-1}],idempotencyKey:'negative-sale'})).status,400);
  assert.equal((await mutate('invoices','POST',a.session.token,{...saleInput(a),discountAmount:10,taxAmount:10,idempotencyKey:'excess-discount-sale'})).status,400);
  assert.equal((await mutate('invoices','POST',a.session.token,{...saleInput(a),items:[saleInput(a).items[0],saleInput(a).items[0]],idempotencyKey:'multi-sale'})).status,400);
  const insufficientWarehouse=new pg.Client({connectionString:url('tenant_a')}); await insufficientWarehouse.connect();
  const saleProduct=inventoryWrites.find(w=>w.tenant===a && w.kind==='products' && w.section==='cosmetics');
  try {
    await insufficientWarehouse.query("UPDATE warehouse_stocks SET reserved_quantity=quantity WHERE item_type='product' AND item_id=$1",[saleProduct.id]);
    assert.equal((await mutate('invoices','POST',a.session.token,{...saleInput(a),idempotencyKey:'reserved-stock-sale'})).status,409);
    assert.equal(Number((await insufficientWarehouse.query('SELECT current_quantity FROM products WHERE id=$1',[saleProduct.id])).rows[0].current_quantity),2);
  } finally { await insufficientWarehouse.query("UPDATE warehouse_stocks SET reserved_quantity=0 WHERE item_type='product' AND item_id=$1",[saleProduct.id]); await insufficientWarehouse.end(); }
  const missingKey=saleInput(a); delete missingKey.idempotencyKey;
  assert.equal((await mutate('invoices','POST',a.session.token,missingKey)).status,400);
  const saleResults=await Promise.all(tenants.flatMap((tenant)=>[0,1].map(async()=>{
    const response=await mutate('invoices','POST',tenant.session.token,saleInput(tenant));
    const data=await response.json(); assert.equal(response.status,200,JSON.stringify(data)); return {tenant,data};
  })));
  for (const tenant of tenants) {
    const rows=saleResults.filter((r)=>r.tenant===tenant);
    assert.deepEqual(rows.map((r)=>Boolean(r.data.duplicated)).sort(),[false,true]);
    const created=rows.find((r)=>!r.data.duplicated).data.data;
    assert.equal(rows.find((r)=>r.data.duplicated).data.data.invoiceId,created.id);
    assert.equal(created.createdBy,tenant.session.userId);
    const altered=saleInput(tenant); altered.items[0].quantity=2;
    assert.equal((await mutate('invoices','POST',tenant.session.token,altered)).status,409);
    const product=inventoryWrites.find((w)=>w.tenant===tenant && w.kind==='products' && w.section==='cosmetics');
    const client=new pg.Client({connectionString:url(`tenant_${tenant.ref}`)}); await client.connect();
    try {
      assert.equal(Number((await client.query('SELECT current_quantity FROM products WHERE id=$1',[product.id])).rows[0].current_quantity),1);
      assert.equal(Number((await client.query("SELECT quantity FROM warehouse_stocks WHERE item_type='product' AND item_id=$1 AND warehouse_id=$2",[product.id,product.warehouseId])).rows[0].quantity),1);
      assert.equal((await client.query("SELECT warehouse_id FROM inventory_movements WHERE item_type='product' AND item_id=$1 AND movement_type='sale'",[product.id])).rows[0].warehouse_id,product.warehouseId);
      assert.equal((await client.query("SELECT count(*)::int n FROM audit_logs WHERE entity_id=$1 AND action='sell' AND user_id=$2",[created.id,tenant.session.userId])).rows[0].n,1);
    } finally { await client.end(); }
  }
  const invoiceA=saleResults.find((r)=>r.tenant===a && !r.data.duplicated).data.data.id;
  const invoiceB=saleResults.find((r)=>r.tenant===b && !r.data.duplicated).data.data.id;
  const corruptedInvoice=new pg.Client({connectionString:url('tenant_a')}); await corruptedInvoice.connect();
  try {
    const otherOrg=(await corruptedInvoice.query("SELECT id FROM organizations WHERE name->>'ar'='Other organization'")).rows[0].id;
    await corruptedInvoice.query("INSERT INTO invoice_items (invoice_id,product_id,quantity,unit_price,total) VALUES ($1,$2,1,123,123)",[invoiceA,a.otherProductId]);
    await corruptedInvoice.query("INSERT INTO invoice_payments (organization_id,invoice_id,method,amount) VALUES ($1,$2,'cash',123)",[otherOrg,invoiceA]);
  } finally { await corruptedInvoice.end(); }
  const invoiceDetail=(id,tenant)=>fetch(new URL(`/api/invoices/${id}`,base),{headers:{authorization:`Bearer ${tenant.session.token}`}});
  assert.equal((await invoiceDetail(a.foreignInvoice,a)).status,404);
  const listedInvoices=await (await fetch(new URL('/api/invoices?section=detergents',base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  assert(!listedInvoices.data.some(x=>x.id===a.foreignInvoice));
  const [ownInvoice,crossInvoice,otherInvoice,otherCross]=await Promise.all([invoiceDetail(invoiceA,a),invoiceDetail(invoiceB,a),invoiceDetail(invoiceB,b),invoiceDetail(invoiceA,b)]);
  assert.equal(ownInvoice.status,200); const ownInvoiceBody=await ownInvoice.json();
  assert.equal(ownInvoiceBody.data.items.length,1); assert(!ownInvoiceBody.data.payments.some(p=>Number(p.amount)===123));
  assert.equal(otherInvoice.status,200); assert.equal((await otherInvoice.json()).data.items.length,1);
  assert.equal(crossInvoice.status,404); assert.equal(otherCross.status,404);
  // Warehouse creation and expense ledger entries use isolated company databases.
  const warehouseResults=await Promise.all(tenants.map((tenant)=>mutate('warehouses','POST',tenant.session.token,{section:'detergents',code:'WH-NEW',name:{ar:`warehouse-${tenant.ref}`},organizationId:randomUUID()})));
  assert.deepEqual(warehouseResults.map((r)=>r.status),[200,200]);
  const warehouseData=await Promise.all(warehouseResults.map((r)=>r.json()));
  assert.notEqual(warehouseData[0].data.organizationId,warehouseData[1].data.organizationId);
  const defaults=await Promise.all(['one','two'].map(suffix=>mutate('warehouses','POST',a.session.token,{section:'detergents',code:`WH-DEFAULT-${suffix}`,name:{ar:`default-${suffix}`},isDefault:true})));
  assert.deepEqual(defaults.map(r=>r.status),[200,200]);
  const defaultIds=(await Promise.all(defaults.map(r=>r.json()))).map(x=>x.data.id);
  const warehouseCheck=new pg.Client({connectionString:url('tenant_a')}); await warehouseCheck.connect();
  try {
    const owner=warehouseData[0].data.organizationId;
    assert.equal((await warehouseCheck.query('SELECT count(*)::int n FROM warehouses WHERE organization_id=$1 AND is_default=true',[owner])).rows[0].n,1);
    assert.equal((await warehouseCheck.query('SELECT is_default FROM warehouses WHERE id=$1',[a.otherWarehouseId])).rows[0].is_default,true);
    const defaultAudit=await warehouseCheck.query("SELECT entity_id,user_id FROM audit_logs WHERE entity_id=ANY($1::uuid[]) AND action='create'",[defaultIds]);
    assert.equal(defaultAudit.rowCount,2); assert(defaultAudit.rows.every(row=>row.user_id===a.session.userId));
  } finally { await warehouseCheck.end(); }
  assert.equal((await fetch(new URL(`/api/expenses/${a.foreignExpense}`,base),{headers:{authorization:`Bearer ${a.session.token}`}})).status,404);
  const visibleExpenses=await (await fetch(new URL('/api/expenses?section=cosmetics',base),{headers:{authorization:`Bearer ${a.session.token}`}})).json();
  assert(!visibleExpenses.data.some(x=>x.id===a.foreignExpense)); assert.equal(Number(visibleExpenses.summary.totalAmount),17);
  assert.equal((await mutate('expenses','POST',a.session.token,{section:'cosmetics',amount:12,categoryId:a.foreignExpenseCategory},null,{key:'foreign-expense-category'})).status,400);
  assert.equal((await mutate('expenses','POST',a.session.token,{section:'cosmetics',amount:12,categoryId:'bad'},null,{key:'invalid-expense-category'})).status,400);
  const sameNameExpense=await mutate('expenses','POST',a.session.token,{section:'cosmetics',amount:1,category:'foreign expense category'},null,{key:'same-name-foreign-category'});
  assert.equal(sameNameExpense.status,200); assert.notEqual((await sameNameExpense.json()).data.categoryId,a.foreignExpenseCategory);
  assert.equal((await mutate('expenses','POST',a.session.token,{section:'cosmetics',amount:12,description:'test'})).status,400);
  const policyClient=new pg.Client({connectionString:url('tenant_b')}); await policyClient.connect();
  try { await policyClient.query("INSERT INTO settings (key,value) VALUES ('ui.policy',$1)",[{permissions_workflow:{autoPostJournals:{value:false}}}]); }
  finally { await policyClient.end(); }
  const expenseData={section:'cosmetics',amount:12,description:'test expense',category:'test category',paymentMethod:'cash'};
  const expenses=await Promise.all(tenants.flatMap((tenant)=>[0,1].map(async()=>{
    const r=await mutate('expenses','POST',tenant.session.token,expenseData,null,{key:'same-expense-key'});
    const body=await r.json(); assert.equal(r.status,200,JSON.stringify(body)); return {tenant,body};
  })));
  for (const tenant of tenants) {
    const group=expenses.filter((r)=>r.tenant===tenant);
    assert.deepEqual(group.map((r)=>Boolean(r.body.duplicated)).sort(),[false,true]);
    const created=group.find((r)=>!r.body.duplicated).body.data;
    assert.equal(group.find((r)=>r.body.duplicated).body.data.id,created.id);
    assert.equal(created.createdBy,tenant.session.userId);
    const altered={...expenseData,amount:13};
    assert.equal((await mutate('expenses','POST',tenant.session.token,altered,null,{key:'same-expense-key'})).status,409);
    const c=new pg.Client({connectionString:url(`tenant_${tenant.ref}`)}); await c.connect();
    try {
      const entries=await c.query("SELECT id,organization_id,created_by,status FROM journal_entries WHERE source_type='expense' AND source_id=$1",[created.id]);
      assert.equal(entries.rowCount,1); assert.equal(entries.rows[0].organization_id,created.organizationId); assert.equal(entries.rows[0].created_by,tenant.session.userId);
      assert.equal(entries.rows[0].status,tenant===b ? 'draft' : 'posted');
      assert.equal((await c.query("SELECT count(*)::int n FROM audit_logs WHERE entity_id=$1 AND user_id=$2",[created.id,tenant.session.userId])).rows[0].n,1);
    } finally { await c.end(); }
  }
  const expenseA=expenses.find((r)=>r.tenant===a && !r.body.duplicated).body.data.id;
  const expenseB=expenses.find((r)=>r.tenant===b && !r.body.duplicated).body.data.id;
  const expenseDetail=(id,tenant)=>fetch(new URL(`/api/expenses/${id}`,base),{headers:{authorization:`Bearer ${tenant.session.token}`}});
  const [ownExpense,crossExpense]=await Promise.all([expenseDetail(expenseA,a),expenseDetail(expenseB,a)]);
  assert.equal(ownExpense.status,200); assert.equal((await ownExpense.json()).data.description,'test expense');
  assert.equal(crossExpense.status,404);
  const expenseFromOther=expenses.find((r)=>r.tenant===b && !r.body.duplicated).body.data;
  const crossedCategory={section:'detergents',amount:2,categoryId:expenseFromOther.categoryId};
  assert.equal((await mutate('expenses','POST',a.session.token,crossedCategory,null,{key:'foreign-category'})).status,400);
  // Distinct expense categories allocate distinct accounts even concurrently.
  const categoryResults=await Promise.all(['utilities-test','rent-test'].map((category,i) => mutate('expenses','POST',a.session.token,{section:'detergents',amount:5,description:category,category},null,{key:`category-expense-${i}`})));
  assert.deepEqual(categoryResults.map((r)=>r.status),[200,200]);
  const categoryClient=new pg.Client({connectionString:url('tenant_a')}); await categoryClient.connect();
  try {
    const accounts=await categoryClient.query("SELECT a.code FROM accounts a JOIN categories c ON c.id=a.category_id WHERE c.name->>'ar' IN ('test category','utilities-test','rent-test')");
    assert.equal(accounts.rowCount,3); assert.equal(new Set(accounts.rows.map((r)=>r.code)).size,3);
  } finally { await categoryClient.end(); }
  // A failed audit write must roll back the business insert as well.
  const auditFailure=new pg.Client({connectionString:url('tenant_a')}); await auditFailure.connect();
  try {
    await auditFailure.query("CREATE FUNCTION reject_test_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'test audit failure'; END $$");
    await auditFailure.query('CREATE TRIGGER reject_test_audit BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION reject_test_audit()');
    const ownOrg=warehouseData[0].data.organizationId;
    const defaultBefore=(await auditFailure.query('SELECT id FROM warehouses WHERE organization_id=$1 AND is_default=true',[ownOrg])).rows[0].id;
    const failedDefault=await mutate('warehouses','POST',a.session.token,{section:'detergents',code:'AUDIT-WH-ROLLBACK',name:{ar:'rollback default'},isDefault:true});
    assert.equal(failedDefault.status,503);
    assert.equal((await auditFailure.query('SELECT id FROM warehouses WHERE organization_id=$1 AND is_default=true',[ownOrg])).rows[0].id,defaultBefore);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM warehouses WHERE code='AUDIT-WH-ROLLBACK'")).rows[0].n,0);
    const result=await mutate('customers','POST',a.session.token,{section:'detergents',code:'AUDIT-ROLLBACK',name:{ar:'rollback'}});
    assert.equal(result.status,503);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM customers WHERE code='AUDIT-ROLLBACK'")).rows[0].n,0);
    const warehouse=expanded.find((r)=>r.tenant===a && r.kind==='warehouses' && r.section==='detergents').body.data[0];
    const stockResult=await mutate('raw-materials','POST',a.session.token,{section:'detergents',code:'AUDIT-STOCK-ROLLBACK',name:{ar:'rollback stock'},currentQuantity:'2',warehouseId:warehouse.id});
    assert.equal(stockResult.status,503);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM raw_materials WHERE code='AUDIT-STOCK-ROLLBACK'")).rows[0].n,0);
    const saleRollback=saleInput(a); saleRollback.idempotencyKey='audit-sale-rollback';
    const before=(await auditFailure.query('SELECT count(*)::int n FROM invoices')).rows[0].n;
    const invoiceResult=await mutate('invoices','POST',a.session.token,saleRollback);
    assert.equal(invoiceResult.status,503);
    assert.equal((await auditFailure.query('SELECT count(*)::int n FROM invoices')).rows[0].n,before);
    assert.equal(Number((await auditFailure.query('SELECT current_quantity FROM products WHERE id=$1',[saleRollback.items[0].productId])).rows[0].current_quantity),1);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM idempotency_keys WHERE key='audit-sale-rollback'")).rows[0].n,0);
    const rollbackOrder=(await auditFailure.query("SELECT id FROM purchase_orders WHERE po_number='PO-a-cosmetics'")).rows[0].id;
    assert.equal((await mutate('purchase-orders','PUT',a.session.token,{action:'approve'},rollbackOrder)).status,503);
    assert.equal((await auditFailure.query('SELECT status FROM purchase_orders WHERE id=$1',[rollbackOrder])).rows[0].status,'draft');
    const beforeStock=Number((await auditFailure.query('SELECT current_quantity FROM raw_materials WHERE id=$1',[receipts.get('a').material])).rows[0].current_quantity);
    const beforeReceipts=(await auditFailure.query('SELECT count(*)::int n FROM goods_receipts')).rows[0].n;
    const failedReceipt=await mutate('goods-receipts','POST',a.session.token,receipts.get('a').body,null,{key:'audit-receipt-rollback'});
    assert.equal(failedReceipt.status,503);
    assert.equal(Number((await auditFailure.query('SELECT current_quantity FROM raw_materials WHERE id=$1',[receipts.get('a').material])).rows[0].current_quantity),beforeStock);
    assert.equal((await auditFailure.query('SELECT count(*)::int n FROM goods_receipts')).rows[0].n,beforeReceipts);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM idempotency_keys WHERE key='audit-receipt-rollback'")).rows[0].n,0);
    const orderCount=(await auditFailure.query('SELECT count(*)::int n FROM purchase_orders')).rows[0].n;
    const orderResult=await mutate('purchase-orders','POST',a.session.token,orders.get('a'),null,{key:'audit-order-rollback'});
    assert.equal(orderResult.status,503);
    assert.equal((await auditFailure.query('SELECT count(*)::int n FROM purchase_orders')).rows[0].n,orderCount);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM idempotency_keys WHERE key='audit-order-rollback'")).rows[0].n,0);
    const expenseResult=await mutate('expenses','POST',a.session.token,{section:'cosmetics',amount:21,description:'audit-rollback-expense',category:'rollback-category'},null,{key:'audit-expense-rollback'});
    assert.equal(expenseResult.status,503);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM expenses WHERE description='audit-rollback-expense'")).rows[0].n,0);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM categories WHERE name->>'ar'='rollback-category'")).rows[0].n,0);
    assert.equal((await auditFailure.query("SELECT count(*)::int n FROM idempotency_keys WHERE key='audit-expense-rollback'")).rows[0].n,0);
    await auditFailure.query('DROP TRIGGER reject_test_audit ON audit_logs');
    await auditFailure.query('DROP FUNCTION reject_test_audit()');
  } finally { await auditFailure.end(); }
  const warehouseFailure=new pg.Client({connectionString:url('tenant_a')}); await warehouseFailure.connect();
  try {
    await warehouseFailure.query("CREATE FUNCTION reject_test_warehouse() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced warehouse failure'; END $$");
    await warehouseFailure.query('CREATE TRIGGER reject_test_warehouse BEFORE INSERT OR UPDATE ON warehouse_stocks FOR EACH ROW EXECUTE FUNCTION reject_test_warehouse()');
    const before=(await warehouseFailure.query('SELECT count(*)::int n FROM goods_receipts')).rows[0].n;
    const failed=await mutate('goods-receipts','POST',a.session.token,receipts.get('a').body,null,{key:'warehouse-receipt-rollback'});
    assert.ok(failed.status>=500);
    assert.equal((await warehouseFailure.query('SELECT count(*)::int n FROM goods_receipts')).rows[0].n,before);
    assert.equal(Number((await warehouseFailure.query('SELECT current_quantity FROM raw_materials WHERE id=$1',[receipts.get('a').material])).rows[0].current_quantity),1);
    assert.equal((await warehouseFailure.query("SELECT count(*)::int n FROM idempotency_keys WHERE key='warehouse-receipt-rollback'")).rows[0].n,0);
    const beforeSales=(await warehouseFailure.query('SELECT count(*)::int n FROM invoices')).rows[0].n;
    const failedSale=await mutate('invoices','POST',a.session.token,{...saleInput(a),idempotencyKey:'warehouse-sale-rollback'});
    assert.ok(failedSale.status>=500);
    assert.equal((await warehouseFailure.query('SELECT count(*)::int n FROM invoices')).rows[0].n,beforeSales);
    assert.equal((await warehouseFailure.query("SELECT count(*)::int n FROM idempotency_keys WHERE key='warehouse-sale-rollback'")).rows[0].n,0);
    assert.equal(Number((await warehouseFailure.query('SELECT current_quantity FROM products WHERE id=$1',[saleProduct.id])).rows[0].current_quantity),1);
    for (const kind of ['raw-materials','products']) {
      const code=`STOCK-FAIL-${kind}`;
      const warehouse=expanded.find(r=>r.tenant===a && r.kind==='warehouses' && r.section==='cosmetics').body.data[0].id;
      const failedCreate=await mutate(kind,'POST',a.session.token,{section:'cosmetics',code,name:{ar:code},currentQuantity:'2',warehouseId:warehouse});
      assert.ok(failedCreate.status>=500);
      const table=kind==='products'?'products':'raw_materials';
      assert.equal((await warehouseFailure.query(`SELECT count(*)::int n FROM ${table} WHERE code=$1`,[code])).rows[0].n,0);
    }
  } finally {
    await warehouseFailure.query('DROP TRIGGER IF EXISTS reject_test_warehouse ON warehouse_stocks');
    await warehouseFailure.query('DROP FUNCTION IF EXISTS reject_test_warehouse()');
    await warehouseFailure.end();
  }
  const saleRace=await Promise.all(['sale-race-1','sale-race-2'].map(idempotencyKey=>mutate('invoices','POST',a.session.token,{...saleInput(a),idempotencyKey})));
  assert.deepEqual(saleRace.map(r=>r.status).sort(),[200,400]);
  const saleRaceCheck=new pg.Client({connectionString:url('tenant_a')}); await saleRaceCheck.connect();
  try {
    assert.equal(Number((await saleRaceCheck.query('SELECT current_quantity FROM products WHERE id=$1',[saleProduct.id])).rows[0].current_quantity),0);
    assert.equal(Number((await saleRaceCheck.query("SELECT quantity FROM warehouse_stocks WHERE item_type='product' AND item_id=$1",[saleProduct.id])).rows[0].quantity),0);
  } finally { await saleRaceCheck.end(); }
  // Two independent retries for the last remaining unit: only one may commit.
  const race=await Promise.all(['race-receipt-1','race-receipt-2'].map(key=>mutate('goods-receipts','POST',a.session.token,receipts.get('a').body,null,{key})));
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const raceClient=new pg.Client({connectionString:url('tenant_a')}); await raceClient.connect();
  try {
    const item=(await raceClient.query('SELECT current_quantity FROM raw_materials WHERE id=$1',[receipts.get('a').material])).rows[0];
    assert.equal(Number(item.current_quantity),2);
    assert.equal((await raceClient.query('SELECT status FROM purchase_orders WHERE id=$1',[receipts.get('a').order.id])).rows[0].status,'received');
    assert.equal(Number((await raceClient.query('SELECT balance FROM suppliers WHERE id=$1',[receipts.get('a').order.supplierId])).rows[0].balance),6);
  } finally { await raceClient.end(); }
  const tenantB=new pg.Client({connectionString:url('tenant_b')}); await tenantB.connect();
  try { await tenantB.query("UPDATE users SET role='user' WHERE id=$1",[b.session.userId]); } finally { await tenantB.end(); }
  assert.equal((await audit(b.session.token)).status,403);
  assert.equal((await movements(b.session.token)).status,403);
  assert.equal((await options(b.session.token)).status,403);
  assert.equal((await request('raw-materials','detergents',b.session.token)).status,403);
  assert.equal((await request('raw-materials','detergents',b.session.token,'GET',true)).status,403);
  assert.equal((await request('products','detergents',b.session.token)).status,200);
  assert.equal((await request('products','detergents',b.session.token,'GET',true)).status,200);
  assert.equal((await request('customers','detergents',b.session.token,'GET',true)).status,200);
  assert.equal((await request('suppliers','detergents',b.session.token,'GET',true)).status,403);
  assert.equal((await request('formulas','detergents',b.session.token,'GET',true)).status,403);
  for (const kind of ['invoices','expenses','production-batches','warehouses','purchase-orders','goods-receipts']) assert.equal((await request(kind,'detergents',b.session.token,'GET',true)).status,403);
  const bBatch=expanded.find(r=>r.tenant===b && r.kind==='production-batches').body.data[0].id;
  assert.equal((await batchDetail(bBatch,b.session.token)).status,403);
  const bWarehouse=expanded.find(r=>r.tenant===b && r.kind==='warehouses').body.data[0].id;
  assert.equal((await warehouseDetail(bWarehouse,b.session.token)).status,403);
  assert.equal((await request('packaging','detergents',b.session.token,'GET',true)).status,200);
  assert.equal((await mutate('customers','POST',b.session.token,{section:'detergents',name:{ar:'unauthorized'}})).status,403);
  assert.equal((await mutate('formulas','POST',b.session.token,formulaData(b,materialB))).status,403);
  assert.equal((await mutate('purchase-orders','POST',b.session.token,orders.get('b'),null,{key:'unprivileged-order'})).status,403);
  assert.equal((await mutate('purchase-orders','PUT',b.session.token,{action:'cancel'},orderB)).status,403);
  assert.equal((await mutate('goods-receipts','POST',b.session.token,receipts.get('b').body,null,{key:'receipt-denied'})).status,403);
  await centralPool.query("UPDATE central_tenants SET database_secret_ref='unused' WHERE id=$1",[a.id]);
  await centralPool.query("UPDATE central_tenants SET database_secret_ref='a' WHERE id=$1",[b.id]);
  assert.equal((await request('products','detergents',b.session.token)).status,401);
  assert.equal((await request('products','detergents',b.session.token,'GET',true)).status,401);
  await centralPool.query("UPDATE central_tenants SET database_secret_ref='b' WHERE id=$1",[b.id]);
  await centralPool.query("UPDATE central_tenants SET database_secret_ref='a' WHERE id=$1",[a.id]);
  await centralPool.query("UPDATE central_tenants SET status='suspended' WHERE id=$1",[a.id]);
  assert.equal((await mutate('customers','POST',a.session.token,{section:'detergents',name:{ar:'suspended'}})).status,401);
  assert.equal((await request('products','detergents',a.session.token)).status,401);
  assert.equal((await request('products','detergents',a.session.token,'GET',true)).status,401);
  assert.equal((await request('products','detergents',b.session.token,'DELETE')).status,503);
  assert.equal((await request('products','detergents',b.session.token,'POST',true)).status,403);
  await revokeTenantSession(centralPool,b.session.token);
  assert.equal((await request('products','detergents',b.session.token)).status,401);
  console.log('Pilot HTTP tests passed: concurrent two-company data, three sections, permissions, wrong DB identity, suspension and revocation');
} finally {
  if (centralPool) await centralPool.end();
  for (const name of created.reverse()) await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
  await admin.end();
}
