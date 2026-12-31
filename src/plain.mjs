/* ═════════ ملف JS المحايد الموحّد — كان lib/*.mjs + saas/local-client-policy ═════════ */


/* ═══ src/lib/section-loaders.mjs (مدمج) ═══ */
/* لودرز الأقسام الموحّد — كل محمّلات/مقدّرات الأقسام في ملف مركزي واحد. */

/* ═════════ section-dashboard-loader.mjs (مدمج) ═════════ */
// Read-only data loading for the three section dashboards.
const J_lib_section_loaders__SECTIONS__DASHBOARD = new Set(['detergents']);
const J_lib_section_loaders__SOURCES = [
  ['rawMaterials', 'raw-materials', 20, 'الخامات'],
  ['formulas', 'formulas', 20, 'التركيبات'],
  ['products', 'products', 20, 'المنتجات'],
  ['suppliers', 'suppliers', 20, 'الموردين'],
  ['production', 'production-batches', 10, 'الإنتاج'],
];

async function J_lib_section_loaders__loadSectionDashboard(section, { fetcher = fetch, signal } = {}) {
  if (!J_lib_section_loaders__SECTIONS__DASHBOARD.has(section)) throw new Error('INVALID_SECTION');
  const results = await Promise.all(J_lib_section_loaders__SOURCES.map(async ([key, path, limit, label]) => {
    try {
      const query = new URLSearchParams({ section, limit: String(limit) });
      const response = await fetcher(`/api/${path}?${query}`, { signal, cache: 'no-store' });
      if (!response.ok) throw new Error('REQUEST_FAILED');
      const body = await response.json();
      if (body?.success !== true || !Array.isArray(body.data)) throw new Error('INVALID_RESPONSE');
      const total = body.pagination?.total;
      if (!Number.isSafeInteger(total) || total < body.data.length) throw new Error('INVALID_PAGINATION');
      return { key, data: body.data, total };
    } catch (error) {
      if (signal?.aborted) throw error;
      return { key, label };
    }
  }));
  const failures = results.filter((result) => result.label).map((result) => result.label);
  if (failures.length) return { ok: false, failures };
  return { ok: true, data: Object.fromEntries(results.map(({ key, data }) => [key, data])), totals: Object.fromEntries(results.map(({ key, total }) => [key, total])) };
}

/* ═════════ section-dashboard-mapping.mjs (مدمج) ═════════ */
// Preserve real record identities and values for the section overview tables.
const J_lib_section_loaders__numeric = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
function J_lib_section_loaders__estimateIngredientQuantity(batchSize, percent) {
  const size = J_lib_section_loaders__numeric(batchSize), share = J_lib_section_loaders__numeric(percent);
  return size !== null && share !== null ? Math.max(0, size) * share / 100 : 0;
}
function J_lib_section_loaders__mapSectionMaterial(row) {
  const stock = J_lib_section_loaders__numeric(row.currentQuantity);
  const reserved = J_lib_section_loaders__numeric(row.reservedQuantity);
  const min = J_lib_section_loaders__numeric(row.minStock);
  return {
    id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    code: row.code || '', scientificName: row.scientificName || '',
    stock, unit: row.unitSymbol || '', min,
    reserved, available: stock !== null && reserved !== null ? Number((stock - reserved).toFixed(4)) : null,
    status: stock === null || min === null ? 'غير محدد' : min > 0 && stock <= min ? 'منخفض' : 'متوفر',
    price: J_lib_section_loaders__numeric(row.currentPrice),
  };
}
function J_lib_section_loaders__mapSectionProduct(row) {
  const stock = J_lib_section_loaders__numeric(row.currentQuantity), minStock = J_lib_section_loaders__numeric(row.minStock);
  const isLow = stock === null || minStock === null ? null : minStock > 0 && stock <= minStock;
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    price: J_lib_section_loaders__numeric(row.retailPrice), stock, minStock, isLow,
    category: row.categoryName?.ar || (typeof row.categoryName === 'string' ? row.categoryName : '') };
}
const J_lib_section_loaders__BATCH_STATUS = { draft: 'مسودة', awaiting_stock: 'بانتظار المخزون', planned: 'مخطط', shortage: 'نقص مواد', ready: 'جاهز', approved: 'معتمد', in_progress: 'جاري', paused: 'متوقف مؤقتًا', quality_check: 'فحص جودة', completed: 'مكتمل', cancelled: 'ملغى' };
function J_lib_section_loaders__mapSectionProduction(row) {
  const planned = J_lib_section_loaders__numeric(row.plannedQuantity), actual = J_lib_section_loaders__numeric(row.actualQuantity);
  return { id: row.id, batch: row.batchNumber || row.id || '',
    product: row.productName?.ar || (typeof row.productName === 'string' ? row.productName : ''),
    qty: planned === null ? null : `${planned}`, status: J_lib_section_loaders__BATCH_STATUS[row.status] || row.status || 'غير محدد',
    progress: planned !== null && planned > 0 && actual !== null && actual >= 0 ? Math.round(actual / planned * 100) : null };
}
function J_lib_section_loaders__mapSectionSupplier(row) {
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    material: '', phone: row.phone || '', materialsCount: J_lib_section_loaders__numeric(row.materialsCount), balance: J_lib_section_loaders__numeric(row.balance) };
}

function J_lib_section_loaders__mapSectionFormula(row) {
  const ingredients = J_lib_section_loaders__numeric(row.ingredientsCount);
  const statuses = { draft: 'مسودة', testing: 'تحت الاختبار', approved: 'معتمدة', archived: 'مؤرشفة' };
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    status: statuses[row.status] || row.status || 'غير محدد',
    ingredients: ingredients !== null && Number.isSafeInteger(ingredients) && ingredients >= 0 ? ingredients : null,
    category: row.categoryName?.ar || (typeof row.categoryName === 'string' ? row.categoryName : '') };
}

/* ═════════ section-insights-loader.mjs (مدمج) ═════════ */
const J_lib_section_loaders__sections = new Set(['detergents']);
const J_lib_section_loaders__sources__INSIGHTS = [
  ['report', 'reports/summary', 'object'], ['purchases', 'purchases/summary', 'array'],
  ['expenses', 'expenses', 'expenses'], ['debts', 'debts', 'array'],
  ['rawMaterials', 'raw-materials', 'complete'], ['products', 'products', 'complete'],
  ['batches', 'production-batches', 'complete'],
];
const J_lib_section_loaders__PAGE_SIZE = 500;
const J_lib_section_loaders__validNumber = value => value !== null && value !== undefined && typeof value !== 'boolean' &&
  !(typeof value === 'string' && !value.trim()) && Number.isFinite(Number(value));
const J_lib_section_loaders__hasNumbers = (object, keys) => object && typeof object === 'object' && keys.every(key => J_lib_section_loaders__validNumber(object[key]));

// Read every page (no row cap). Detect changing totals, duplicates, short
// pages and invalid metadata; distinct HTTP requests are not a database snapshot.
async function J_lib_section_loaders__loadAllPages(path, section, fetcher, signal) {
  const all = [], ids = new Set();
  let expectedTotal = null;
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({limit:String(J_lib_section_loaders__PAGE_SIZE), page:String(page)});
    if (section) params.set('section', section);
    const response = await fetcher(`/api/${path}?${params}`, {signal,cache:'no-store'});
    if (!response.ok) throw new Error('INSIGHTS_UNAVAILABLE');
    const body = await response.json();
    if (body?.success !== true || !Array.isArray(body.data)) throw new Error('INSIGHTS_INVALID');
    const {total, page: actualPage, limit} = body.pagination ?? {};
    if (!Number.isSafeInteger(total) || total < 0 || actualPage !== page || limit !== J_lib_section_loaders__PAGE_SIZE ||
        (expectedTotal !== null && total !== expectedTotal)) throw new Error('INSIGHTS_INCOMPLETE');
    expectedTotal = total;
    const expectedLength = Math.min(J_lib_section_loaders__PAGE_SIZE, Math.max(0, total - (page - 1) * J_lib_section_loaders__PAGE_SIZE));
    if (body.data.length !== expectedLength) throw new Error('INSIGHTS_INCOMPLETE');
    for (const row of body.data) {
      if (!row || typeof row.id !== 'string' || !row.id || ids.has(row.id)) throw new Error('INSIGHTS_INCOMPLETE');
      ids.add(row.id); all.push(row);
    }
    if (all.length === total) return {success:true, data:all, pagination:{total}};
  }
}

// Same checked page reader for the lab; only material records are requested.
async function J_lib_section_loaders__loadSectionLabMaterials(section, {fetcher = fetch, signal} = {}) {
  if (!J_lib_section_loaders__sections.has(section)) throw new Error('INVALID_SECTION');
  return (await J_lib_section_loaders__loadAllPages('raw-materials', section, fetcher, signal)).data;
}

// Complete raw-material list for browsing and export, every page loaded.
async function J_lib_section_loaders__loadRawMaterialList(section, {fetcher = fetch, signal} = {}) {
  if (section !== undefined && !J_lib_section_loaders__sections.has(section)) throw new Error('INVALID_SECTION');
  const rows = (await J_lib_section_loaders__loadAllPages('raw-materials', section, fetcher, signal)).data;
  if (rows.some(row => !J_lib_section_loaders__hasNumbers(row, ['currentPrice', 'currentQuantity', 'reservedQuantity', 'minStock']))) throw new Error('INSIGHTS_INVALID');
  return rows;
}

async function J_lib_section_loaders__loadProductList(section, {fetcher = fetch, signal} = {}) {
  if (section !== undefined && !J_lib_section_loaders__sections.has(section)) throw new Error('INVALID_SECTION');
  const rows = (await J_lib_section_loaders__loadAllPages('products', section, fetcher, signal)).data;
  if (rows.some(row => !J_lib_section_loaders__hasNumbers(row, ['productionCost', 'wholesalePrice', 'retailPrice', 'currentQuantity', 'minStock']))) throw new Error('INSIGHTS_INVALID');
  return rows;
}

// Refuse incomplete metrics instead of presenting failed or truncated sources__INSIGHTS as zero.
async function J_lib_section_loaders__loadSectionInsightsSources(section, {fetcher = fetch, signal} = {}) {
  if (!J_lib_section_loaders__sections.has(section)) throw new Error('INVALID_SECTION');
  const rows = await Promise.all(J_lib_section_loaders__sources__INSIGHTS.map(async ([key,path,kind]) => {
    if (kind === 'complete') return [key, await J_lib_section_loaders__loadAllPages(path, section, fetcher, signal)];
    const params = new URLSearchParams({section});
    if (kind === 'expenses') params.set('limit','1');
    const response = await fetcher(`/api/${path}?${params}`, {signal,cache:'no-store'});
    if (!response.ok) throw new Error('INSIGHTS_UNAVAILABLE');
    const body = await response.json();
    if (body?.success !== true) throw new Error('INSIGHTS_UNAVAILABLE');
    if (kind === 'object') {
      if (!body.data || typeof body.data !== 'object' || !body.data.stats || typeof body.data.stats !== 'object' ||
          !Array.isArray(body.data.salesData) || !Array.isArray(body.data.topProducts) ||
          !J_lib_section_loaders__hasNumbers(body.data.stats, ['netSales','grossProfit','profitMargin','totalInvoices','totalUnitsSold']) ||
          body.data.salesData.some(row => typeof row?.month !== 'string' || !J_lib_section_loaders__hasNumbers(row, ['sales','cost'])) ||
          body.data.topProducts.some(row => !J_lib_section_loaders__hasNumbers(row, ['quantity','revenue']))) throw new Error('INSIGHTS_INVALID');
    } else if (!Array.isArray(body.data)) throw new Error('INSIGHTS_INVALID');
    if (kind === 'expenses' && !J_lib_section_loaders__hasNumbers(body.summary, ['totalAmount'])) throw new Error('INSIGHTS_INVALID');
    if (key === 'purchases' && body.data.some(row => !J_lib_section_loaders__hasNumbers(row, ['totalReceived','totalPaid','balance','ordersCount']))) throw new Error('INSIGHTS_INVALID');
    if (key === 'debts' && body.data.some(row => !J_lib_section_loaders__hasNumbers(row, ['remainingDebt']))) throw new Error('INSIGHTS_INVALID');
    return [key,body];
  }));
  return Object.fromEntries(rows);
}

/* ═════════ section-inventory-estimate.mjs (مدمج) ═════════ */
// Approximate valuation from current quantities and listed costs, not a ledger valuation.
function J_lib_section_loaders__numberOrNull(value) {
  if (value == null || typeof value === 'boolean' || (typeof value === 'string' && !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function J_lib_section_loaders__estimateStockValue(rows, priceKeys) {
  let total = 0;
  for (const row of rows) {
    const quantity = J_lib_section_loaders__numberOrNull(row?.currentQuantity);
    const prices = priceKeys.map(key => J_lib_section_loaders__numberOrNull(row?.[key])).filter(value => value !== null);
    if (quantity === null || prices.length === 0) return null;
    // Existing estimate uses a nonzero cost when available; zero is retained if all costs are zero.
    const price = prices.find(value => value !== 0) ?? prices[0];
    total += quantity * price;
    if (!Number.isFinite(total)) return null;
  }
  return total;
}
function J_lib_section_loaders__countLowStock(rows) {
  let count = 0;
  for (const row of rows) {
    const current = J_lib_section_loaders__numberOrNull(row?.currentQuantity), min = J_lib_section_loaders__numberOrNull(row?.minStock);
    if (current === null || min === null) return null;
    if (min > 0 && current <= min) count++;
  }
  return count;
}

/* ═════════ section-lab-estimate.mjs (مدمج) ═════════ */
// Convert only within the same physical dimension using explicit database factors.
// No inferred density or packaging/container conversions.
function J_lib_section_loaders__convertLabQuantity(quantity, from, to, units) {
  if (!Number.isFinite(quantity) || quantity < 0 || !from || !to) return null;
  if (from === to) return quantity;
  if (!Array.isArray(units)) return null;
  const f = units.find(x => x.id === from), t = units.find(x => x.id === to);
  if (!f || !t || f.type !== t.type || !['weight', 'volume'].includes(f.type)) return null;
  // Only standard, verified factors are accepted. Legacy databases may have
  // defaulted every conversion factor to 1; never silently trust those rows.
  const known = { 'كجم':['weight',1], 'جم':['weight',0.001], 'مجم':['weight',0.000001], 'طن':['weight',1000], 'لتر':['volume',1], 'مل':['volume',0.001] };
  const fc = known[f.symbol], tc = known[t.symbol];
  const ff = Number(f.conversionFactor), tf = Number(t.conversionFactor);
  if (!fc || !tc || fc[0] !== f.type || tc[0] !== t.type || ff !== fc[1] || tf !== tc[1]) return null;
  const result = quantity * ff / tf;
  return Number.isFinite(result) ? result : null;
}
function J_lib_section_loaders__calculateLabEstimate({ batchSize, unit, ingredients, costs, units }) {
  if (!Number.isFinite(batchSize) || batchSize <= 0) return { ok: false, reason: 'batch' };
  if (!Array.isArray(ingredients) || ingredients.length === 0) return { ok: false, reason: 'ingredients' };
  if (ingredients.some(item => !Number.isFinite(item.percent) || item.percent < 0 || item.percent > 100)) return { ok: false, reason: 'percent' };
  if (Math.abs(ingredients.reduce((sum, item) => sum + item.percent, 0) - 100) > 0.0001) return { ok: false, reason: 'total' };
  if (!unit || ingredients.some(item => J_lib_section_loaders__convertLabQuantity(1, unit, item.unit, units) === null)) return { ok: false, reason: 'unit' };
  if (ingredients.some(item => !Number.isFinite(item.price) || item.price < 0)) return { ok: false, reason: 'price' };
  const fields = ['packaging','labor','electricity','overhead','lossPct','marginPct'];
  if (!costs || fields.some(key => !Number.isFinite(costs[key]) || costs[key] < 0)) return { ok: false, reason: 'costs' };
  let raw = 0;
  for (const item of ingredients) {
    const quantity = J_lib_section_loaders__convertLabQuantity(batchSize * (item.percent / 100), unit, item.unit, units);
    if (quantity === null) return {ok:false, reason:'overflow'};
    raw += quantity * item.price;
  }
  const loss = raw * costs.lossPct / 100;
  const total = raw + loss + costs.packaging + costs.labor + costs.electricity + costs.overhead;
  const unitCost = total / batchSize;
  const price = unitCost * (1 + costs.marginPct / 100);
  const profit = price * batchSize - total;
  if (![raw, loss, total, unitCost, price, profit].every(Number.isFinite)) return { ok: false, reason: 'overflow' };
  return { ok: true, raw, loss, total, unitCost, price, profit };
}

// Accept a single decimal separator and Arabic-Indic or Western digits. Grouping
// separators and ambiguous formatted numbers are rejected rather than guessed.
function J_lib_section_loaders__parseLabNumber(value) {
  if (typeof value !== 'string') return NaN;
  const normalized = value.trim().replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6f0)).replace(/[٫,]/g, '.');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return NaN;
  const result = Number(normalized);
  return Number.isFinite(result) ? result : NaN;
}

/* ═════════ section-learning-loader.mjs (مدمج) ═════════ */
const J_lib_section_loaders__sources__LEARNING = { academy: '/api/academy/lessons', books: '/api/books' };
async function J_lib_section_loaders__loadSectionLearning(tab, { fetcher = fetch, signal } = {}) {
  if (!Object.prototype.hasOwnProperty.call(J_lib_section_loaders__sources__LEARNING, tab)) throw new Error('INVALID_REQUEST');
  const response = await fetcher(J_lib_section_loaders__sources__LEARNING[tab], { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('REQUEST_FAILED');
  const payload = await response.json();
  if (payload?.success !== true || !Array.isArray(payload.data)) throw new Error('INVALID_RESPONSE');
  return payload.data;
}

/* ═════════ section-report-display.mjs (مدمج) ═════════ */
// Completion is a count ratio, not a manufacturing efficiency measure.
function J_lib_section_loaders__productionCompletion(production) {
  const { total, completed } = production;
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(completed) || total < 0 || completed < 0 || completed > total) {
    throw new Error('INVALID_PRODUCTION_COUNTS');
  }
  return total === 0 ? null : completed / total * 100;
}

/* ═════════ section-trade-loader.mjs (مدمج) ═════════ */
const J_lib_section_loaders__SECTIONS = new Set(['detergents']);
const J_lib_section_loaders__TABS = new Set(['sales', 'invoices', 'customers']);
/** Load only the active section and tab; never turn failures into empty data. */
async function J_lib_section_loaders__loadSectionTrade(section, tab, { fetcher = fetch, signal, page = 1 } = {}) {
  if (!J_lib_section_loaders__SECTIONS.has(section) || !J_lib_section_loaders__TABS.has(tab) || !Number.isSafeInteger(page) || page < 1) throw new Error('INVALID_REQUEST');
  const endpoint = tab === 'customers' ? 'customers' : 'invoices';
  const params = new URLSearchParams({ section, limit: '20', page: String(page) });
  const response = await fetcher(`/api/${endpoint}?${params}`, { cache: 'no-store', signal });
  if (!response.ok) throw new Error('REQUEST_FAILED');
  const payload = await response.json();
  if (payload?.success !== true || !Array.isArray(payload.data)) throw new Error('INVALID_RESPONSE');
  const pagination = payload.pagination;
  if (!pagination || !Number.isSafeInteger(pagination.total) || pagination.total < 0 ||
      pagination.page !== page || pagination.limit !== 20 ||
      pagination.totalPages !== Math.ceil(pagination.total / 20) ||
      payload.data.length > 20 || (page === 1 && payload.data.length > pagination.total)) throw new Error('INVALID_RESPONSE');
  return { rows: payload.data, total: pagination.total, totalPages: pagination.totalPages, page };

}

/* ═══ src/lib/customer-create.mjs (مدمج) ═══ */
const J_lib_customer_create__sections = new Set(['detergents']);
function J_lib_customer_create__customerCreatePayload(form, section) {
  if (!J_lib_customer_create__sections.has(section)) throw new Error('اختر القسم');
  const name = typeof form.nameAr === 'string' ? form.nameAr.trim() : '';
  if (!name) throw new Error('اسم العميل مطلوب');
  const creditLimit = J_lib_section_loaders__parseLabNumber(form.creditLimit);
  if (!Number.isFinite(creditLimit) || creditLimit < 0 || creditLimit > 9999999999.99 || Math.abs(creditLimit * 100 - Math.round(creditLimit * 100)) > 1e-6) throw new Error('حد الائتمان يجب أن يكون رقمًا غير سالب وبحد أقصى منزلتين عشريتين');
  const optional = key => typeof form[key] === 'string' ? form[key].trim() || undefined : undefined;
  return {section, name:{ar:name}, code:optional('code'), phone:optional('phone'), email:optional('email'), address:optional('address'), creditLimit:String(creditLimit), notes:optional('notes'), priceListId:optional('priceListId')};
}

/* ═══ src/lib/inventory-list.mjs (مدمج) ═══ */
const J_lib_inventory_list__number = value => value == null || typeof value === 'boolean' || (typeof value === 'string' && !value.trim()) || !Number.isFinite(Number(value)) ? null : Number(value);
const J_lib_inventory_list__name = value => typeof value === 'string' ? value : value?.ar || value?.en || 'بدون اسم';
async function J_lib_inventory_list__loadInventoryList(section, options = {}) {
  const [materials, products, packaging] = await Promise.all([J_lib_section_loaders__loadRawMaterialList(section, options), J_lib_section_loaders__loadProductList(section, options), J_lib_inventory_list__loadPackagingList(section, options)]);
  return [...materials.map(row => J_lib_inventory_list__mapRow(row, 'raw_material')), ...packaging.map(row => J_lib_inventory_list__mapRow(row, 'packaging')), ...products.map(row => J_lib_inventory_list__mapRow(row, 'product'))];
}
function J_lib_inventory_list__mapRow(row, type) {
  const currentQuantity = J_lib_inventory_list__number(row.currentQuantity), reservedQuantity = J_lib_inventory_list__number(row.reservedQuantity), minStock = J_lib_inventory_list__number(row.minStock);
  if ([currentQuantity, reservedQuantity, minStock].some(n => n === null)) throw new Error('INVENTORY_INVALID');
  const prices = (type !== 'product' ? [row.currentPrice] : [row.productionCost, row.purchasePrice]).map(J_lib_inventory_list__number).filter(n => n !== null);
  const unitPrice = prices.find(n => n !== 0) ?? prices[0] ?? null;
  const totalValue = unitPrice === null ? null : currentQuantity * unitPrice;
  if (totalValue !== null && !Number.isFinite(totalValue)) throw new Error('INVENTORY_INVALID');
  return { id: `${type === 'raw_material' ? 'rm' : type === 'packaging' ? 'pk' : 'pr'}-${row.id}`, type, code: String(row.code ?? ''), name: J_lib_inventory_list__name(row.name), currentQuantity, reservedQuantity, minStock, unit: type !== 'product' ? String(row.unitSymbol ?? row.capacityUnitSymbol ?? '') : '', unitPrice, totalValue };
}
function J_lib_inventory_list__totalKnownValue(items) {
  if (items.some(i => i.totalValue === null)) return null;
  const total = items.reduce((n, i) => n + i.totalValue, 0);
  return Number.isFinite(total) ? total : null;
}

async function J_lib_inventory_list__loadPackagingList(section, options = {}) {
  try {
    const url = `/api/packaging${section ? `?section=${section}` : ''}`;
    const res = await fetch(url, { signal: options.signal });
    if (!res.ok) return [];
    const json = await res.json();
    const rows = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
    return rows.filter(row => [row.currentQuantity, row.reservedQuantity ?? 0, row.minStock ?? 0].every(v => J_lib_inventory_list__number(v) !== null))
      .map(row => ({ ...row, reservedQuantity: row.reservedQuantity ?? 0, minStock: row.minStock ?? 0 }));
  } catch { return []; }
}

/* ═══ src/lib/raw-material-update-policy.mjs (مدمج) ═══ */
// Stock and its storage unit must not be changed through metadata updates.
// Changing the unit without converting stock and history corrupts inventory.
function J_lib_raw_material_update_policy__hasDirectRawStockUpdate(body) {
  return !!body && typeof body === 'object' && ['currentQuantity', 'reservedQuantity', 'warehouseId', 'unitId'].some(key => body[key] !== undefined);
}

/* ═══ src/saas/local-client-policy.mjs (مدمج) ═══ */
// Explicit, experimental single-company mode. This does not establish production readiness.
const J_saas_local_client_policy__CONFLICTING = ['BRAVO_SAAS_MODE','BRAVO_TENANT_ROUTING_REQUIRED','BRAVO_TENANT_PILOT_API','BRAVO_PLATFORM_API','BRAVO_PREVIEW','BRAVO_PREVIEW_RUNTIME','BRAVO_DEMO_NO_LOGIN'];
function J_saas_local_client_policy__localClientMode(env = process.env) { return env.BRAVO_LOCAL_CLIENT_MODE === '1'; }
function J_saas_local_client_policy__localClientConflict(env = process.env) {
  return J_saas_local_client_policy__localClientMode(env) && J_saas_local_client_policy__CONFLICTING.some(key => env[key] === '1');
}
function J_saas_local_client_policy__localClientBlockedPath(pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) return true;
  let path;
  try { path = decodeURIComponent(pathname); } catch { return true; }
  // Reject encoded separators and backslashes instead of attempting ambiguous normalization.
  if (path.includes('\\') || /%2f|%5c/i.test(pathname) || path.includes('//')) return true;
  return /^\/(?:api\/)?(?:platform|tenant-pilot)(?:\/|$)/i.test(path);
}

/* تصدير بأسماء المستهلكين الأصليين */
export {
  J_lib_section_loaders__loadSectionDashboard as loadSectionDashboard,
  J_lib_section_loaders__estimateIngredientQuantity as estimateIngredientQuantity,
  J_lib_section_loaders__mapSectionMaterial as mapSectionMaterial,
  J_lib_section_loaders__mapSectionProduct as mapSectionProduct,
  J_lib_section_loaders__mapSectionProduction as mapSectionProduction,
  J_lib_section_loaders__mapSectionSupplier as mapSectionSupplier,
  J_lib_section_loaders__mapSectionFormula as mapSectionFormula,
  J_lib_section_loaders__loadSectionLabMaterials as loadSectionLabMaterials,
  J_lib_section_loaders__loadRawMaterialList as loadRawMaterialList,
  J_lib_section_loaders__loadProductList as loadProductList,
  J_lib_section_loaders__loadSectionInsightsSources as loadSectionInsightsSources,
  J_lib_section_loaders__estimateStockValue as estimateStockValue,
  J_lib_section_loaders__countLowStock as countLowStock,
  J_lib_section_loaders__convertLabQuantity as convertLabQuantity,
  J_lib_section_loaders__calculateLabEstimate as calculateLabEstimate,
  J_lib_section_loaders__parseLabNumber as parseLabNumber,
  J_lib_section_loaders__loadSectionLearning as loadSectionLearning,
  J_lib_section_loaders__productionCompletion as productionCompletion,
  J_lib_section_loaders__loadSectionTrade as loadSectionTrade,
  J_lib_customer_create__customerCreatePayload as customerCreatePayload,
  J_lib_inventory_list__loadInventoryList as loadInventoryList,
  J_lib_inventory_list__totalKnownValue as totalKnownValue,
  J_lib_raw_material_update_policy__hasDirectRawStockUpdate as hasDirectRawStockUpdate,
  J_saas_local_client_policy__localClientMode as localClientMode,
  J_saas_local_client_policy__localClientConflict as localClientConflict,
  J_saas_local_client_policy__localClientBlockedPath as localClientBlockedPath
};
