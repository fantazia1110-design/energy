/* لودرز الأقسام الموحّد — كل محمّلات/مقدّرات الأقسام في ملف مركزي واحد. */

/* ═════════ section-dashboard-loader.mjs (مدمج) ═════════ */
// Read-only data loading for the three section dashboards.
const SECTIONS__DASHBOARD = new Set(['detergents']);
const SOURCES = [
  ['rawMaterials', 'raw-materials', 20, 'الخامات'],
  ['formulas', 'formulas', 20, 'التركيبات'],
  ['products', 'products', 20, 'المنتجات'],
  ['suppliers', 'suppliers', 20, 'الموردين'],
  ['production', 'production-batches', 10, 'الإنتاج'],
];

export async function loadSectionDashboard(section, { fetcher = fetch, signal } = {}) {
  if (!SECTIONS__DASHBOARD.has(section)) throw new Error('INVALID_SECTION');
  const results = await Promise.all(SOURCES.map(async ([key, path, limit, label]) => {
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
const numeric = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
export function estimateIngredientQuantity(batchSize, percent) {
  const size = numeric(batchSize), share = numeric(percent);
  return size !== null && share !== null ? Math.max(0, size) * share / 100 : 0;
}
export function mapSectionMaterial(row) {
  const stock = numeric(row.currentQuantity);
  const reserved = numeric(row.reservedQuantity);
  const min = numeric(row.minStock);
  return {
    id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    code: row.code || '', scientificName: row.scientificName || '',
    stock, unit: row.unitSymbol || '', min,
    reserved, available: stock !== null && reserved !== null ? Number((stock - reserved).toFixed(4)) : null,
    status: stock === null || min === null ? 'غير محدد' : min > 0 && stock <= min ? 'منخفض' : 'متوفر',
    price: numeric(row.currentPrice),
  };
}
export function mapSectionProduct(row) {
  const stock = numeric(row.currentQuantity), minStock = numeric(row.minStock);
  const isLow = stock === null || minStock === null ? null : minStock > 0 && stock <= minStock;
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    price: numeric(row.retailPrice), stock, minStock, isLow,
    category: row.categoryName?.ar || (typeof row.categoryName === 'string' ? row.categoryName : '') };
}
const BATCH_STATUS = { draft: 'مسودة', awaiting_stock: 'بانتظار المخزون', planned: 'مخطط', shortage: 'نقص مواد', ready: 'جاهز', approved: 'معتمد', in_progress: 'جاري', paused: 'متوقف مؤقتًا', quality_check: 'فحص جودة', completed: 'مكتمل', cancelled: 'ملغى' };
export function mapSectionProduction(row) {
  const planned = numeric(row.plannedQuantity), actual = numeric(row.actualQuantity);
  return { id: row.id, batch: row.batchNumber || row.id || '',
    product: row.productName?.ar || (typeof row.productName === 'string' ? row.productName : ''),
    qty: planned === null ? null : `${planned}`, status: BATCH_STATUS[row.status] || row.status || 'غير محدد',
    progress: planned !== null && planned > 0 && actual !== null && actual >= 0 ? Math.round(actual / planned * 100) : null };
}
export function mapSectionSupplier(row) {
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    material: '', phone: row.phone || '', materialsCount: numeric(row.materialsCount), balance: numeric(row.balance) };
}

export function mapSectionFormula(row) {
  const ingredients = numeric(row.ingredientsCount);
  const statuses = { draft: 'مسودة', testing: 'تحت الاختبار', approved: 'معتمدة', archived: 'مؤرشفة' };
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    status: statuses[row.status] || row.status || 'غير محدد',
    ingredients: ingredients !== null && Number.isSafeInteger(ingredients) && ingredients >= 0 ? ingredients : null,
    category: row.categoryName?.ar || (typeof row.categoryName === 'string' ? row.categoryName : '') };
}

/* ═════════ section-insights-loader.mjs (مدمج) ═════════ */
const sections = new Set(['detergents']);
const sources__INSIGHTS = [
  ['report', 'reports/summary', 'object'], ['purchases', 'purchases/summary', 'array'],
  ['expenses', 'expenses', 'expenses'], ['debts', 'debts', 'array'],
  ['rawMaterials', 'raw-materials', 'complete'], ['products', 'products', 'complete'],
  ['batches', 'production-batches', 'complete'],
];
const PAGE_SIZE = 500;
const validNumber = value => value !== null && value !== undefined && typeof value !== 'boolean' &&
  !(typeof value === 'string' && !value.trim()) && Number.isFinite(Number(value));
const hasNumbers = (object, keys) => object && typeof object === 'object' && keys.every(key => validNumber(object[key]));

// Read every page (no row cap). Detect changing totals, duplicates, short
// pages and invalid metadata; distinct HTTP requests are not a database snapshot.
async function loadAllPages(path, section, fetcher, signal) {
  const all = [], ids = new Set();
  let expectedTotal = null;
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({limit:String(PAGE_SIZE), page:String(page)});
    if (section) params.set('section', section);
    const response = await fetcher(`/api/${path}?${params}`, {signal,cache:'no-store'});
    if (!response.ok) throw new Error('INSIGHTS_UNAVAILABLE');
    const body = await response.json();
    if (body?.success !== true || !Array.isArray(body.data)) throw new Error('INSIGHTS_INVALID');
    const {total, page: actualPage, limit} = body.pagination ?? {};
    if (!Number.isSafeInteger(total) || total < 0 || actualPage !== page || limit !== PAGE_SIZE ||
        (expectedTotal !== null && total !== expectedTotal)) throw new Error('INSIGHTS_INCOMPLETE');
    expectedTotal = total;
    const expectedLength = Math.min(PAGE_SIZE, Math.max(0, total - (page - 1) * PAGE_SIZE));
    if (body.data.length !== expectedLength) throw new Error('INSIGHTS_INCOMPLETE');
    for (const row of body.data) {
      if (!row || typeof row.id !== 'string' || !row.id || ids.has(row.id)) throw new Error('INSIGHTS_INCOMPLETE');
      ids.add(row.id); all.push(row);
    }
    if (all.length === total) return {success:true, data:all, pagination:{total}};
  }
}

// Same checked page reader for the lab; only material records are requested.
export async function loadSectionLabMaterials(section, {fetcher = fetch, signal} = {}) {
  if (!sections.has(section)) throw new Error('INVALID_SECTION');
  return (await loadAllPages('raw-materials', section, fetcher, signal)).data;
}

// Complete raw-material list for browsing and export, every page loaded.
export async function loadRawMaterialList(section, {fetcher = fetch, signal} = {}) {
  if (section !== undefined && !sections.has(section)) throw new Error('INVALID_SECTION');
  const rows = (await loadAllPages('raw-materials', section, fetcher, signal)).data;
  if (rows.some(row => !hasNumbers(row, ['currentPrice', 'currentQuantity', 'reservedQuantity', 'minStock']))) throw new Error('INSIGHTS_INVALID');
  return rows;
}

export async function loadProductList(section, {fetcher = fetch, signal} = {}) {
  if (section !== undefined && !sections.has(section)) throw new Error('INVALID_SECTION');
  const rows = (await loadAllPages('products', section, fetcher, signal)).data;
  if (rows.some(row => !hasNumbers(row, ['productionCost', 'wholesalePrice', 'retailPrice', 'currentQuantity', 'minStock']))) throw new Error('INSIGHTS_INVALID');
  return rows;
}

// Refuse incomplete metrics instead of presenting failed or truncated sources__INSIGHTS as zero.
export async function loadSectionInsightsSources(section, {fetcher = fetch, signal} = {}) {
  if (!sections.has(section)) throw new Error('INVALID_SECTION');
  const rows = await Promise.all(sources__INSIGHTS.map(async ([key,path,kind]) => {
    if (kind === 'complete') return [key, await loadAllPages(path, section, fetcher, signal)];
    const params = new URLSearchParams({section});
    if (kind === 'expenses') params.set('limit','1');
    const response = await fetcher(`/api/${path}?${params}`, {signal,cache:'no-store'});
    if (!response.ok) throw new Error('INSIGHTS_UNAVAILABLE');
    const body = await response.json();
    if (body?.success !== true) throw new Error('INSIGHTS_UNAVAILABLE');
    if (kind === 'object') {
      if (!body.data || typeof body.data !== 'object' || !body.data.stats || typeof body.data.stats !== 'object' ||
          !Array.isArray(body.data.salesData) || !Array.isArray(body.data.topProducts) ||
          !hasNumbers(body.data.stats, ['netSales','grossProfit','profitMargin','totalInvoices','totalUnitsSold']) ||
          body.data.salesData.some(row => typeof row?.month !== 'string' || !hasNumbers(row, ['sales','cost'])) ||
          body.data.topProducts.some(row => !hasNumbers(row, ['quantity','revenue']))) throw new Error('INSIGHTS_INVALID');
    } else if (!Array.isArray(body.data)) throw new Error('INSIGHTS_INVALID');
    if (kind === 'expenses' && !hasNumbers(body.summary, ['totalAmount'])) throw new Error('INSIGHTS_INVALID');
    if (key === 'purchases' && body.data.some(row => !hasNumbers(row, ['totalReceived','totalPaid','balance','ordersCount']))) throw new Error('INSIGHTS_INVALID');
    if (key === 'debts' && body.data.some(row => !hasNumbers(row, ['remainingDebt']))) throw new Error('INSIGHTS_INVALID');
    return [key,body];
  }));
  return Object.fromEntries(rows);
}

/* ═════════ section-inventory-estimate.mjs (مدمج) ═════════ */
// Approximate valuation from current quantities and listed costs, not a ledger valuation.
function numberOrNull(value) {
  if (value == null || typeof value === 'boolean' || (typeof value === 'string' && !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
export function estimateStockValue(rows, priceKeys) {
  let total = 0;
  for (const row of rows) {
    const quantity = numberOrNull(row?.currentQuantity);
    const prices = priceKeys.map(key => numberOrNull(row?.[key])).filter(value => value !== null);
    if (quantity === null || prices.length === 0) return null;
    // Existing estimate uses a nonzero cost when available; zero is retained if all costs are zero.
    const price = prices.find(value => value !== 0) ?? prices[0];
    total += quantity * price;
    if (!Number.isFinite(total)) return null;
  }
  return total;
}
export function countLowStock(rows) {
  let count = 0;
  for (const row of rows) {
    const current = numberOrNull(row?.currentQuantity), min = numberOrNull(row?.minStock);
    if (current === null || min === null) return null;
    if (min > 0 && current <= min) count++;
  }
  return count;
}

/* ═════════ section-lab-estimate.mjs (مدمج) ═════════ */
// Convert only within the same physical dimension using explicit database factors.
// No inferred density or packaging/container conversions.
export function convertLabQuantity(quantity, from, to, units) {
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
export function calculateLabEstimate({ batchSize, unit, ingredients, costs, units }) {
  if (!Number.isFinite(batchSize) || batchSize <= 0) return { ok: false, reason: 'batch' };
  if (!Array.isArray(ingredients) || ingredients.length === 0) return { ok: false, reason: 'ingredients' };
  if (ingredients.some(item => !Number.isFinite(item.percent) || item.percent < 0 || item.percent > 100)) return { ok: false, reason: 'percent' };
  if (Math.abs(ingredients.reduce((sum, item) => sum + item.percent, 0) - 100) > 0.0001) return { ok: false, reason: 'total' };
  if (!unit || ingredients.some(item => convertLabQuantity(1, unit, item.unit, units) === null)) return { ok: false, reason: 'unit' };
  if (ingredients.some(item => !Number.isFinite(item.price) || item.price < 0)) return { ok: false, reason: 'price' };
  const fields = ['packaging','labor','electricity','overhead','lossPct','marginPct'];
  if (!costs || fields.some(key => !Number.isFinite(costs[key]) || costs[key] < 0)) return { ok: false, reason: 'costs' };
  let raw = 0;
  for (const item of ingredients) {
    const quantity = convertLabQuantity(batchSize * (item.percent / 100), unit, item.unit, units);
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
export function parseLabNumber(value) {
  if (typeof value !== 'string') return NaN;
  const normalized = value.trim().replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6f0)).replace(/[٫,]/g, '.');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return NaN;
  const result = Number(normalized);
  return Number.isFinite(result) ? result : NaN;
}

/* ═════════ section-learning-loader.mjs (مدمج) ═════════ */
const sources__LEARNING = { academy: '/api/academy/lessons', books: '/api/books' };
export async function loadSectionLearning(tab, { fetcher = fetch, signal } = {}) {
  if (!Object.prototype.hasOwnProperty.call(sources__LEARNING, tab)) throw new Error('INVALID_REQUEST');
  const response = await fetcher(sources__LEARNING[tab], { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('REQUEST_FAILED');
  const payload = await response.json();
  if (payload?.success !== true || !Array.isArray(payload.data)) throw new Error('INVALID_RESPONSE');
  return payload.data;
}

/* ═════════ section-report-display.mjs (مدمج) ═════════ */
// Completion is a count ratio, not a manufacturing efficiency measure.
export function productionCompletion(production) {
  const { total, completed } = production;
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(completed) || total < 0 || completed < 0 || completed > total) {
    throw new Error('INVALID_PRODUCTION_COUNTS');
  }
  return total === 0 ? null : completed / total * 100;
}

/* ═════════ section-trade-loader.mjs (مدمج) ═════════ */
const SECTIONS = new Set(['detergents']);
const TABS = new Set(['sales', 'invoices', 'customers']);
/** Load only the active section and tab; never turn failures into empty data. */
export async function loadSectionTrade(section, tab, { fetcher = fetch, signal, page = 1 } = {}) {
  if (!SECTIONS.has(section) || !TABS.has(tab) || !Number.isSafeInteger(page) || page < 1) throw new Error('INVALID_REQUEST');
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
