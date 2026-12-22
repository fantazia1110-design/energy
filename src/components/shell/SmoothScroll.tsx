'use client';

import { useEffect } from 'react';

/**
 * ══════════════════════════════════════════════════════════════════════
 *  تمرير ناعم (سلاسة) عند الطلوع والنزول بعجلة الماوس
 * ══════════════════════════════════════════════════════════════════════
 *  `scroll-behavior: smooth` في CSS بيأثر على القفزات (الأسهم، الـ anchors،
 *  الأزرار) بس — **مش** على عجلة الماوس، وهي اللي بتخلي الصفحة «تهتز»
 *  خطوة ورا خطوة.
 *
 *  ف هنا بنعمل التنعيم بإيدنا: بنقرا عجلة الماوس، وبنقرّب الـ scrollTop
 *  من الرقم الحالي للرقم المطلوب بجزء من الفرق كل فريم (lerp)، فالحركة
 *  بتطلع ناعمة ومستمرة بدل القفزات.
 *
 *  قواعد الحركة:
 *  - بنسيب العجلة شغالة زي ما هي جوّه أي حاوية تمرير داخلية
 *    (قوائم، جداول، مودالات) — عشان ما نكسرش تمريرها.
 *  - بنتجاهل أي عنصر جوّه `.no-smooth`.
 *  - بنحترم `prefers-reduced-motion` ونترك المتصفح يشتغل طبيعي.
 *  - بنوقف الـ lerp أول ما المستخدم يحط إيده على التاتبة أو يعمل
 *    سحب بالماوس، عشان أدوات الكتابة والمعاينة ماتبقاش متأخّرة.
 */

/** مدة التنعيم التقريبية لكل عجلة — بالمللي ثانية */
const EASE_MS = 340;
/** أصغر خطوة — تحت دي الـ scrollTop ما بيتغيّرش والصفحة تقف */
const MIN_STEP = 0.6;

function findScroller(target: EventTarget | null): HTMLElement | null {
  const doc = document.scrollingElement || document.documentElement;
  const docScrollable = doc.scrollHeight - doc.clientHeight > 1;
  let node = target instanceof Element ? target : null;
  // لو الفأرة جوّه حاجة بتتمرير لوحدها (قائمة/جدول/مودال) — سيبها زي ما هي
  while (node && node !== document.body) {
    if (node.classList?.contains('no-smooth')) return null;
    const st = getComputedStyle(node);
    const canScroll = /(auto|scroll|overlay)/.test(st.overflowY) && node.scrollHeight - node.clientHeight > 1;
    if (canScroll) return null;
    node = node.parentElement;
  }
  return docScrollable ? (doc as HTMLElement) : null;
}

export default function SmoothScroll() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const doc = document.scrollingElement || document.documentElement;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let target: number | null = null;
    let raf = 0;
    let last = 0;

    const stop = () => {
      target = null;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };

    const step = (t: number) => {
      if (target === null) return;
      if (!last) last = t;
      // الخطوة الواحدة ليها وقت معيّن — فبنتقدّم بجزء من الفرق كل فريم
      const k = Math.min(1, (t - last) / EASE_MS);
      last = t;
      const cur = doc.scrollTop;
      const next = cur + (target - cur) * (1 - Math.pow(1 - k, 2));
      if (Math.abs(target - next) < MIN_STEP) {
        doc.scrollTop = target;
        stop();
        return;
      }
      doc.scrollTop = next;
      raf = requestAnimationFrame(step);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // زووم
      const el = findScroller(e.target);
      if (!el) return;
      const max = doc.scrollHeight - doc.clientHeight;
      if (max <= 0) return;
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * doc.clientHeight : e.deltaY;
      const next = doc.scrollTop + delta;
      // فوق أو تحت الحد — سيب المتصفح يتصرف طبيعي
      if (next <= 0 || next >= max) {
        stop();
        return;
      }
      e.preventDefault();
      // لو فيه حركة شغالة، نكمّل عليها بدل ما نبدأ من الأول
      target = target === null ? next : target + delta;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(step);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousedown', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('keydown', stop, { passive: true });
    return () => {
      stop();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousedown', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('keydown', stop);
    };
  }, []);

  return null;
}