'use client';

import { CONTROL_EVENT, policyBool } from '@/design/system/control/policy';

/**
 * Cache only the fixed public application icons via the service worker.
 * Customer images, attachments and API responses are not cached for offline use.
 * Old bravo-images-* caches remain untouched and require an operator-led review.
 */

const IMAGE_MESSAGE = 'bravo-images-offline';
const WARM_MESSAGE = 'bravo-images-warm';

let started = false;

function enabled(): boolean {
  return policyBool('media', 'syncImagesOffline', true);
}

function activeWorker(): ServiceWorker | null {
  try {
    return navigator.serviceWorker?.controller ?? null;
  } catch {
    return null;
  }
}

function pushConfig(): void {
  const worker = activeWorker();
  if (!worker) return;
  worker.postMessage({ type: IMAGE_MESSAGE, enabled: enabled() });
}

/** العامل نفسه يقبل أيقونات البرنامج العامة فقط ويرفض أي مسار آخر. */
function warmVisibleImages(): void {
  const worker = activeWorker();
  if (!worker || !enabled() || typeof document === 'undefined') return;
  const urls = Array.from(document.images)
    .map((img) => img.currentSrc || img.src)
    .filter((src) => src.startsWith(window.location.origin))
    .slice(0, 120);
  if (urls.length === 0) return;
  worker.postMessage({ type: WARM_MESSAGE, urls });
}

export function initOfflineImages(): void {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;
  if (started) return;
  started = true;

  try {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then(async () => {
        await navigator.serviceWorker.ready;
        pushConfig();
        warmVisibleImages();
      })
      .catch(() => {
        /* بلا Service Worker (HTTP غير آمن مثلًا) — نكمل عادي */
      });
  } catch {
    return;
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    pushConfig();
  });
  window.addEventListener(CONTROL_EVENT, () => {
    pushConfig();
    warmVisibleImages();
  });
  window.addEventListener('online', warmVisibleImages);
  /* بعد اكتمال أول رسم تكون الصور موجودة في DOM */
  window.setTimeout(warmVisibleImages, 1500);
}
