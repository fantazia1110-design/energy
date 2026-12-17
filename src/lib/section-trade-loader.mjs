const SECTIONS = new Set(['detergents', 'cosmetics', 'perfumes']);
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
