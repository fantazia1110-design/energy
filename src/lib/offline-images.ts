'use client';

import { CONTROL_EVENT, policyBool } from '@/design/system/control/policy';

/**
 * BRAVO — «مزامنة الصور للعمل دون إنترنت» (`media.syncImagesOffline`).
 *
 * · يسجّل `public/sw.js` مرة واحدة لكل جلسة، ويبثّ له حالة المحرك.
 * · عند التفعيل: كل صورة تُعرض تُخزَّن على الجهاز، والصورة الظاهرة تُسخَّن مسبقًا.
 * · عند الإيقاف: الـService Worker يتوقف عن الاعتراض فورًا (بقية التطبيق لا يتأثر).
 * · أي فشل (متصفح قديم / سياق غير آمن) يُتجاهل بهدوء — لا يكسر البرنامج.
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

/** تسخين الصور الظاهرة حاليًا حتى تعمل بلا إنترنت في الزيارة القادمة. */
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
