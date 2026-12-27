/* Only cache the fixed public install icons; never cache ERP/user images or API responses.
 * Legacy bravo-images-* caches are deliberately not deleted: they could contain
 * the only local copy of an image. They are not read by this worker. */
const PUBLIC_CACHE = 'bravo-public-icons-v3';
const PUBLIC_ICONS = new Set(['/pwa-icons/bravo-180.png', '/pwa-icons/bravo-192.png', '/pwa-icons/bravo-512.png']);
let iconsOffline = true;

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  // Purge superseded icon caches so a stale worker can never resurrect them.
  // Legacy bravo-images-* caches are deliberately preserved (see header note).
  const names = await caches.keys();
  await Promise.all(names
    .filter(name => name.startsWith('bravo-public-icons-') && name !== PUBLIC_CACHE)
    .map(name => caches.delete(name)));
  await self.clients.claim();
})()));

function publicIconUrl(input) {
  try {
    const url = new URL(input, self.location.origin);
    if (url.origin !== self.location.origin || url.search || url.hash || !PUBLIC_ICONS.has(url.pathname)) return null;
    return url.href;
  } catch { return null; }
}

async function getPublicIcon(url) {
  const cache = await caches.open(PUBLIC_CACHE);
  const hit = await cache.match(url);
  if (hit) return hit;
  // Public assets only; avoid storing a response tied to the current login.
  const response = await fetch(url, { credentials: 'omit', cache: 'no-store', redirect: 'error' });
  const control = response.headers.get('cache-control') || '';
  const type = response.headers.get('content-type') || '';
  if (response.ok && !response.redirected && /^image\/png(?:\s*;|$)/i.test(type) && !/(?:^|,)\s*(?:private|no-store)\b/i.test(control)) {
    await cache.put(url, response.clone());
  }
  return response;
}

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'bravo-images-offline') { iconsOffline = data.enabled !== false; return; }
  if (iconsOffline && data.type === 'bravo-images-warm' && Array.isArray(data.urls)) {
    const urls = [...new Set(data.urls.slice(0, 120).map(publicIconUrl).filter(Boolean))];
    event.waitUntil(Promise.all(urls.map(url => getPublicIcon(url).catch(() => undefined))));
  }
});

self.addEventListener('fetch', event => {
  if (!iconsOffline || event.request.method !== 'GET') return;
  const url = publicIconUrl(event.request.url);
  if (url) event.respondWith(getPublicIcon(url));
});
