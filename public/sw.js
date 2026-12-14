/* ============================================================================
 * BRAVO — Service Worker للصور (media.syncImagesOffline)
 * ----------------------------------------------------------------------------
 * • يخزّن كل صورة في البرنامج (images / icons / _next/image …) في كاش دائم.
 * • استراتيجية «الكاش أولًا ثم تحديث صامت»: الصورة تُعرض فورًا من الجهاز
 *   (سريعة + تعمل بلا إنترنت) وفي نفس الوقت تُحدَّث في الخلفية عند وجود شبكة.
 * • لا يلمس أي طلب غير صورة، ولا أي طلب غير GET، ولا أي نطاق خارج البرنامج.
 * • التفعيل/الإيقاف يجي من الواجهة عبر postMessage لأن الـSW لا يقرأ localStorage.
 * ========================================================================== */
const IMAGE_CACHE = 'bravo-images-v1';
const MAX_ENTRIES = 600;

let imagesOffline = true;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('bravo-images-') && k !== IMAGE_CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'bravo-images-offline') {
    imagesOffline = data.enabled !== false;
    return;
  }
  /* تسخين مسبق: الواجهة تبعت روابط الصور الظاهرة لتُخزَّن قبل انقطاع الشبكة. */
  if (data.type === 'bravo-images-warm' && Array.isArray(data.urls)) {
    event.waitUntil(warmImages(data.urls));
  }
});

async function trimCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_ENTRIES) return;
  for (const request of keys.slice(0, keys.length - MAX_ENTRIES)) await cache.delete(request);
}

async function warmImages(urls) {
  const cache = await caches.open(IMAGE_CACHE);
  await Promise.all(
    urls.slice(0, 120).map(async (url) => {
      try {
        if (await cache.match(url)) return;
        const res = await fetch(url, { cache: 'force-cache' });
        if (res && (res.ok || res.type === 'opaque')) await cache.put(url, res.clone());
      } catch {
        /* صورة واحدة فشلت لا توقف الباقي */
      }
    }),
  );
  await trimCache(cache);
}

function isImageRequest(request, url) {
  if (request.destination === 'image') return true;
  if (url.pathname.startsWith('/_next/image')) return true;
  return /\.(png|jpe?g|webp|gif|svg|avif|ico|bmp)$/i.test(url.pathname);
}

async function cacheFirst(request) {
  const cache = await caches.open(IMAGE_CACHE);
  const hit = await cache.match(request);
  if (hit) {
    /* تحديث صامت في الخلفية — لا يؤثر على سرعة العرض */
    fetch(request)
      .then(async (res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          await cache.put(request, res.clone());
          await trimCache(cache);
        }
      })
      .catch(() => {});
    return hit;
  }
  const res = await fetch(request);
  if (res && (res.ok || res.type === 'opaque')) {
    await cache.put(request, res.clone());
    await trimCache(cache);
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!imagesOffline) return;
  if (request.method !== 'GET') return;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (!isImageRequest(request, url)) return;
  event.respondWith(cacheFirst(request));
});
