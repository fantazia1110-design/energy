#!/usr/bin/env node
/**
 * Add fictional, realistic-looking ERP records to an explicitly selected demo DB.
 * No records are deleted or overwritten. New formulas are EMPTY DRAFTS, not recipes.
 * All operations and the idempotency marker are in one transaction.
 */
import { createHash } from 'node:crypto';
import pg from 'pg';

const { DEMO_DATABASE_URL, CONFIRM_FICTIONAL_DEMO_SEED } = process.env;
if (!DEMO_DATABASE_URL || CONFIRM_FICTIONAL_DEMO_SEED !== '1') {
  console.error('An explicit DEMO_DATABASE_URL and CONFIRM_FICTIONAL_DEMO_SEED=1 are required. Never target production.');
  process.exit(1);
}
const sections = [
  { section:'detergents', code:'DET', label:'العناية المنزلية', supplier:'شركة الوادي الافتراضية للخامات', customer:'متجر النخيل الافتراضي',
    materials:[['ماء منقّى','Purified water','لتر','3.00','250'],['مادة فعالة للتنظيف SLES','Sodium laureth sulfate','كجم','82.00','90'],['عطر ليمون للمستحضرات','Lemon fragrance sample','كجم','380.00','25']],
    products:[['سائل أطباق نسيم الليمون ١ لتر','Lemon dishwashing liquid 1 L','1','لتر',6500,3300,120],['منظف أسطح برائحة الليمون ٥٠٠ مل','Lemon surface cleaner 500 ml','500','مل',4800,2400,90]] },
  { section:'cosmetics', code:'COS', label:'العناية الشخصية', supplier:'شركة الندى الافتراضية للمكونات', customer:'متجر زهرة الافتراضي',
    materials:[['جليسرين نباتي','Vegetable glycerin','كجم','125.00','80'],['زبدة الشيا','Shea butter','كجم','450.00','35'],['ماء منقّى للمستحضرات','Cosmetic purified water','لتر','4.00','180']],
    products:[['لوشن مرطب للجسم ٢٥٠ مل','Moisturizing body lotion 250 ml','250','مل',14500,7600,100],['كريم يدين بزبدة الشيا ١٠٠ مل','Shea hand cream 100 ml','100','مل',9800,5100,75]] },
  { section:'perfumes', code:'PER', label:'العطور', supplier:'شركة الأريج الافتراضية للعطور', customer:'بوتيك النسيم الافتراضي',
    materials:[['كحول عطري للاستخدام التجريبي','Perfumer alcohol sample','لتر','165.00','75'],['مركز عطري برائحة الورد','Rose fragrance concentrate sample','كجم','1850.00','12'],['مركز عطري برائحة العنبر','Amber fragrance concentrate sample','كجم','2100.00','10']],
    products:[['عطر ورد الصباح ٥٠ مل','Morning Rose perfume 50 ml','50','مل',42000,21000,60],['عطر عنبر المساء ٥٠ مل','Evening Amber perfume 50 ml','50','مل',46500,23500,55]] },
];
const note = 'بيانات افتراضية للاختبار فقط؛ لا تصلح للتصنيع أو الفوترة الفعلية.';
function stableId(key) {
  const bytes = createHash('sha256').update(`bravo-realistic-fixture-v1:${key}`).digest().subarray(0,16);
  bytes[6] = (bytes[6] & 15) | 80; bytes[8] = (bytes[8] & 63) | 128;
  const x = bytes.toString('hex'); return `${x.slice(0,8)}-${x.slice(8,12)}-${x.slice(12,16)}-${x.slice(16,20)}-${x.slice(20)}`;
}
const money = (cents) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2,'0')}`;
const client = new pg.Client({ connectionString: DEMO_DATABASE_URL, connectionTimeoutMillis: 5000 });
async function insert(table, row) {
  // Table and column identifiers are authored here, never read from user input.
  const columns = Object.keys(row);
  const sql = `INSERT INTO ${table} (${columns.map((c) => `"${c}"`).join(',')}) VALUES (${columns.map((_,i) => `$${i+1}`).join(',')})`;
  await client.query(sql, Object.values(row));
}
async function main() {
  await client.connect();
  await client.query('BEGIN');
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('bravo-realistic-fixture-v1'))");
    const orgs = await client.query('SELECT id FROM organizations ORDER BY created_at LIMIT 2');
    if (orgs.rowCount !== 1) throw new Error('Expected exactly one demo organization; refusing to guess a target');
    const org = orgs.rows[0].id;
    const id = (key) => stableId(`${org}:${key}`);
    const marker = id('complete');
    if ((await client.query('SELECT 1 FROM settings WHERE id=$1',[marker])).rowCount) {
      await client.query('COMMIT'); console.log('Already seeded; existing data was left untouched.'); return;
    }
    const unitRows = await client.query("SELECT id,symbol FROM units WHERE symbol IN ('كجم','لتر','مل','قطعة')");
    const units = Object.fromEntries(unitRows.rows.map((r) => [r.symbol,r.id]));
    if (['كجم','لتر','مل','قطعة'].some((u) => !units[u])) throw new Error('Required units are missing');
    const whRows = await client.query("SELECT id,code FROM warehouses WHERE code IN ('WH-RAW','WH-MAIN') AND is_active=true");
    const wh = Object.fromEntries(whRows.rows.map((r) => [r.code,r.id]));
    if (!wh['WH-RAW'] || !wh['WH-MAIN']) throw new Error('Required demo warehouses are missing');
    const admin = (await client.query("SELECT id FROM users WHERE role='admin' AND is_active=true ORDER BY created_at LIMIT 1")).rows[0]?.id ?? null;
    for (const s of sections) {
      const supplier = id(`${s.code}:supplier`), customer = id(`${s.code}:customer`);
      await insert('suppliers', { id:supplier, organization_id:org, section:s.section, code:`EX-${s.code}-SUP-01`, name:{ar:s.supplier}, email:`supplier.${s.code.toLowerCase()}@example.invalid`, supplier_type:'raw_materials', notes:note, is_active:true });
      await insert('customers', { id:customer, organization_id:org, section:s.section, code:`EX-${s.code}-CUS-01`, name:{ar:s.customer}, email:`customer.${s.code.toLowerCase()}@example.invalid`, credit_limit:'10000.00', balance:'0.00', total_purchases:'0.00', total_payments:'0.00', notes:note, is_active:true });
      const cats = {};
      for (const type of ['raw_material','formula','product']) {
        cats[type] = id(`${s.code}:category:${type}`);
        await insert('categories', { id:cats[type], organization_id:org, name:{ar:`${s.label} — أمثلة`}, description:{ar:note}, type, section:s.section, is_active:true });
      }
      for (let i=0;i<s.materials.length;i++) {
        const [ar,en,unit,price,quantity] = s.materials[i], raw = id(`${s.code}:raw:${i}`);
        await insert('raw_materials', { id:raw, organization_id:org, section:s.section, code:`EX-${s.code}-RM-${i+1}`, name:{ar,en}, scientific_name:en, category_id:cats.raw_material, supplier_id:supplier, unit_id:units[unit], description:{ar:note}, current_price:price, avg_cost:price, current_quantity:quantity, min_stock:'10', warehouse_id:wh['WH-RAW'], is_active:true });
        await insert('raw_material_prices', { id:id(`${s.code}:raw-price:${i}`), raw_material_id:raw, price, effective_date:new Date(), supplier_id:supplier, notes:note, created_by:admin });
        await insert('warehouse_stocks', { id:id(`${s.code}:raw-stock:${i}`), warehouse_id:wh['WH-RAW'], item_type:'raw_material', item_id:raw, quantity, min_stock:'10', location:'EX-RAW' });
        await insert('inventory_movements', { id:id(`${s.code}:raw-movement:${i}`), organization_id:org, item_type:'raw_material', item_id:raw, movement_type:'manual_add', quantity, unit_id:units[unit], quantity_before:'0', quantity_after:quantity, reference_type:'opening_balance', warehouse_id:wh['WH-RAW'], notes:note, created_by:admin });
      }
      const products=[];
      for (let i=0;i<s.products.length;i++) {
        const [ar,en,packageSize,packageUnit,retail,cost,quantity] = s.products[i];
        const formula=id(`${s.code}:formula:${i}`), version=id(`${s.code}:formula-version:${i}`), product=id(`${s.code}:product:${i}`);
        await insert('formulas', { id:formula, organization_id:org, section:s.section, code:`EX-${s.code}-FRM-${i+1}`, name:{ar:`مسودة تركيبة ${ar}`,en:`Draft ${en}`}, category_id:cats.formula, description:{ar:'مسودة فارغة للتجربة، تحتاج إعدادًا ومراجعة مختص قبل الاستخدام.'}, base_batch_size:'100', batch_unit_id:units['كجم'], notes:note, status:'draft', current_version:1, created_by:admin, is_active:true });
        await insert('formula_versions', { id:version, formula_id:formula, version:1, base_batch_size:'100', batch_unit_id:units['كجم'], change_reason:'مسودة تجريبية بلا مكونات', created_by:admin });
        await insert('products', { id:product, organization_id:org, section:s.section, code:`EX-${s.code}-PRD-${i+1}`, sku:`EX-${s.code}-${i+1}`, name:{ar,en}, category_id:cats.product, formula_id:formula, formula_version_id:version, description:{ar:note}, package_size:packageSize, package_unit_id:units[packageUnit], product_type:'manufactured', unit_id:units['قطعة'], production_cost:money(cost), avg_cost:money(cost), wholesale_price:money(Math.floor(retail*85/100)), retail_price:money(retail), current_quantity:String(quantity), min_stock:'10', warehouse_id:wh['WH-MAIN'], is_active:true });
        await insert('warehouse_stocks', { id:id(`${s.code}:product-stock:${i}`), warehouse_id:wh['WH-MAIN'], item_type:'product', item_id:product, quantity:String(quantity), min_stock:'10', location:'EX-FINISHED' });
        await insert('inventory_movements', { id:id(`${s.code}:product-movement:${i}`), organization_id:org, item_type:'product', item_id:product, movement_type:'manual_add', quantity:String(quantity), unit_id:units['قطعة'], quantity_before:'0', quantity_after:String(quantity), reference_type:'opening_balance', warehouse_id:wh['WH-MAIN'], notes:note, created_by:admin });
        products.push({ id:product, retail, cost });
      }
      const invoice=id(`${s.code}:invoice`), total=products.reduce((sum,p)=>sum+p.retail*2,0);
      await insert('invoices', { id:invoice, organization_id:org, section:s.section, invoice_number:`EX-${s.code}-DRAFT-001`, customer_id:customer, subtotal:money(total), total:money(total), paid_amount:'0', remaining_amount:money(total), status:'draft', currency_code:'EGP', base_currency_code:'EGP', exchange_rate:'1', notes:note, created_by:admin });
      for (let i=0;i<products.length;i++) {
        const p=products[i];
        await insert('invoice_items', { id:id(`${s.code}:invoice-item:${i}`), invoice_id:invoice, product_id:p.id, quantity:'2', unit_price:money(p.retail), total:money(p.retail*2), cost_at_time:money(p.cost), notes:note });
      }
    }
    await insert('settings', { id:marker, organization_id:org, key:'demo.realistic_fixture.v1', value:{ seed:'fictional', warning:note } });
    await client.query('COMMIT');
    console.log('Seeded 9 fictional materials, 6 draft formulas, 6 products, 3 suppliers, 3 customers and 3 draft invoices, with opening stocks and movements.');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
}
main().catch((error) => { console.error('Demo seed failed:',error.message);process.exitCode=1; }).finally(() => client.end());
