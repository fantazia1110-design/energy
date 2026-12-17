// Read-only data loading for the three section dashboards.
const SECTIONS = new Set(['detergents', 'cosmetics', 'perfumes']);
const SOURCES = [
  ['rawMaterials', 'raw-materials', 20, 'الخامات'],
  ['formulas', 'formulas', 20, 'التركيبات'],
  ['products', 'products', 20, 'المنتجات'],
  ['suppliers', 'suppliers', 20, 'الموردين'],
  ['production', 'production-batches', 10, 'الإنتاج'],
];

export async function loadSectionDashboard(section, { fetcher = fetch, signal } = {}) {
  if (!SECTIONS.has(section)) throw new Error('INVALID_SECTION');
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
