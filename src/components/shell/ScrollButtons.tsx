'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/design/primitives/Button';

/**
 * أزرار طلوع/نزول ذكية تظهر في كل الصفحات:
 * - زر "نزول لأسفل" يختفي في أسفل الصفحة.
 * - زر "طلوع لأعلى" يختفي في أعلى الصفحة.
 * تلتقط حاوية التمرير الفعلية (نافذة أو عنصر داخلي) وتستمع لحدث التمرير.
 */
export default function ScrollButtons() {
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(false);
  const [scrollable, setScrollable] = useState(true);

  // النافذة/الحاوية بتتحدد مرة ويتم تخزينها — كان كل حدث تمرير بيعمل
  // querySelectorAll + قراءة scrollHeight (forced reflow) في كل فريم.
  const cached = useRef<{ el: HTMLElement; win: boolean } | null>(null);
  const raf = useRef(0);
  const fabRef = useRef<HTMLDivElement>(null);

  const getScroller = useCallback((): { el: HTMLElement; win: boolean } => {
    if (cached.current) return cached.current;
    const scrollEl = document.scrollingElement || document.documentElement;
    const max = scrollEl.scrollHeight - scrollEl.clientHeight;
    let result: { el: HTMLElement; win: boolean };
    if (max > 0) {
      result = { el: scrollEl as HTMLElement, win: true };
    } else {
      // البحث عن حاوية تمرير داخلية قابلة للتمرير
      const inner = Array.from(
        document.querySelectorAll<HTMLElement>(
          '.main-content, .overflow-auto, .overflow-y-auto, [data-scroll]'
        )
      ).find((n) => n.scrollHeight > n.clientHeight + 1);
      result = inner
        ? { el: inner, win: false }
        : { el: scrollEl as HTMLElement, win: true };
    }
    cached.current = result;
    return result;
  }, []);

  // حدث التمرير بييجي عشرات المرات في الثانية — نجمع القراءات في فريم واحد
  const update = useCallback(() => {
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const { el } = getScroller();
      const max = el.scrollHeight - el.clientHeight;
      const st = el.scrollTop ?? 0;
      setScrollable(max > 0);
      setAtTop(st <= 40);
      setAtBottom(st >= max - 40);
    });
  }, [getScroller]);

  useEffect(() => {
    const invalidate = () => {
      cached.current = null;
      update();
    };
    Promise.resolve().then(update);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', invalidate, { passive: true });
    const { el, win } = getScroller();
    if (!win) el.addEventListener('scroll', update, { passive: true });
    // تحديث دوري خفيف يعمل كمان كـ cache invalidation لو اتغير التخطيط
    const t = setInterval(invalidate, 600);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', invalidate);
      if (!win) el.removeEventListener('scroll', update);
      clearInterval(t);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [update, getScroller]);

  // زر القائمة العائم يجلس فوق عمود الأزرار مباشرة — نعلن المسافة الفعلية من
  // أسفل الشاشة إلى أعلى العمود (تتغيّر مع عدد الأزرار ومع المقاس: 12px على
  // الهاتف و96px على اللوح) بدل رقم ثابت يتداخل معه.
  useEffect(() => {
    const publish = () => {
      const rect = fabRef.current?.getBoundingClientRect();
      const space = rect ? Math.max(0, window.innerHeight - rect.top) : 0;
      document.documentElement.style.setProperty('--rs-scroll-fab-space', `${space}px`);
    };
    const id = requestAnimationFrame(publish);
    window.addEventListener('resize', publish);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', publish);
      document.documentElement.style.removeProperty('--rs-scroll-fab-space');
    };
  }, [atTop, atBottom, scrollable]);

  const go = (dir: 'top' | 'bottom') => {
    const { el, win } = getScroller();
    if (!win) {
      el.scrollTo({ top: dir === 'top' ? 0 : el.scrollHeight, behavior: 'smooth' });
    } else {
      const max = el.scrollHeight - el.clientHeight;
      (window as Window & { scrollTo: (o: ScrollToOptions) => void }).scrollTo({
        top: dir === 'top' ? 0 : max,
        behavior: 'smooth',
      });
    }
  };

  if (!scrollable || (atTop && atBottom)) return null;

  return (
    <div ref={fabRef} className="bravo-scroll-fab fixed bottom-24 left-4 z-[9999] flex flex-col items-center gap-3">
      {!atTop && (
        <Button
          bare
          type="button"
          ariaLabel="طلوع لأعلى الصفحة"
          title="طلوع لأعلى الصفحة"
          onClick={() => go('top')}
          className="group grid h-14 w-14 place-items-center dsr-pill border-2 border-violet-300/60 bg-gradient-to-br from-violet-500 to-purple-700 text-white sb-av-1 transition-all duration-300 hover:scale-110 hover:border-[color:var(--c-violet-200)] sb-av-2 active:scale-95 animate-scale-in"
        >
          <ChevronUp className="h-7 w-7 transition-transform duration-300 group-hover:-translate-y-0.5" />
        </Button>
      )}
      {!atBottom && (
        <Button
          bare
          type="button"
          ariaLabel="نزول لأسفل الصفحة"
          title="نزول لأسفل الصفحة"
          onClick={() => go('bottom')}
          className="group grid h-14 w-14 place-items-center dsr-pill border-2 border-emerald-300/60 bg-gradient-to-br from-emerald-400 to-teal-600 text-white sb-av-3 transition-all duration-300 hover:scale-110 hover:border-[color:var(--c-emerald-200)] sb-av-4 active:scale-95 animate-scale-in"
        >
          <ChevronDown className="h-7 w-7 transition-transform duration-300 group-hover:translate-y-0.5" />
        </Button>
      )}
    </div>
  );
}
