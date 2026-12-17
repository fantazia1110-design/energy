const sources = { academy: '/api/academy/lessons', books: '/api/books' };
export async function loadSectionLearning(tab, { fetcher = fetch, signal } = {}) {
  if (!Object.prototype.hasOwnProperty.call(sources, tab)) throw new Error('INVALID_REQUEST');
  const response = await fetcher(sources[tab], { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('REQUEST_FAILED');
  const payload = await response.json();
  if (payload?.success !== true || !Array.isArray(payload.data)) throw new Error('INVALID_RESPONSE');
  return payload.data;
}
