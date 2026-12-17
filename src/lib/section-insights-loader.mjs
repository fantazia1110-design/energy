const sections = new Set(['detergents', 'cosmetics', 'perfumes']);
const sources = [
  ['report', 'reports/summary', 'object'], ['purchases', 'purchases/summary', 'array'],
  ['expenses', 'expenses', 'expenses'], ['debts', 'debts', 'array'],
  ['rawMaterials', 'raw-materials', 'complete'], ['products', 'products', 'complete'],
  ['batches', 'production-batches', 'complete'],
];
const PAGE_SIZE = 100, MAX_ROWS = 5000;
const validNumber = value => value !== null && value !== undefined && typeof value !== 'boolean' &&
  !(typeof value === 'string' && !value.trim()) && Number.isFinite(Number(value));
const hasNumbers = (object, keys) => object && typeof object === 'object' && keys.every(key => validNumber(object[key]));

// Read all pages within a bounded budget. Detect changing totals, duplicates, short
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
    if (!Number.isSafeInteger(total) || total < 0 || total > MAX_ROWS || actualPage !== page || limit !== PAGE_SIZE ||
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

// Same bounded, checked page reader for the lab; only material records are requested.
export async function loadSectionLabMaterials(section, {fetcher = fetch, signal} = {}) {
  if (!sections.has(section)) throw new Error('INVALID_SECTION');
  return (await loadAllPages('raw-materials', section, fetcher, signal)).data;
}

// Complete raw-material list for browsing and export, bounded to avoid partial totals.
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

// Refuse incomplete metrics instead of presenting failed or truncated sources as zero.
export async function loadSectionInsightsSources(section, {fetcher = fetch, signal} = {}) {
  if (!sections.has(section)) throw new Error('INVALID_SECTION');
  const rows = await Promise.all(sources.map(async ([key,path,kind]) => {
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
