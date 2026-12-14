'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Shared margin between trigger and popup (matches all four originals). */
export const PORTAL_POPUP_MARGIN = 6;

export interface PortalPopupCoords {
  top: number;
  left: number;
  width: number;
  maxW: number;
}

export interface UsePortalPopupOptions {
  /** Fallback popup height when the popup is not rendered yet (280 / 240 / 220 per owner). */
  estimatedHeight?: number;
  margin?: number;
  align?: 'left' | 'right' | 'center';
  /** Keep a tall picker visible even when neither side of its trigger has enough room. */
  fitViewport?: boolean;
  edgePadding?: number;
  /** Minimum trigger-based width before content expansion. */
  getMinWidth?: (triggerRect: DOMRect) => number;
  expandToContent?: boolean;
  /** Viewport inset used when computing maxW (24 / 16). Ignored when hasMaxWidth is false. */
  inset?: number;
  /** false = no maxW at all (HeaderImportExport). */
  hasMaxWidth?: boolean;
  maxWidthSource?: 'trigger' | 'width';
  /** Select/UnitSelect: scroll trigger to center when flipped above. */
  centerOnFlip?: boolean;
  /** Select: false (Escape only inside the search input). Others: true. */
  globalEscape?: boolean;
}

/**
 * Shared popup shell extracted from Select / UnitSelect / ActionMenu / HeaderImportExport.
 * Only positioning + open/close lifecycle + listener cleanup is shared.
 * Each consumer keeps its own trigger, vars, rendering, search and selection behavior.
 */
export function usePortalPopup(options: UsePortalPopupOptions = {}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PortalPopupCoords>({ top: 0, left: 0, width: 0, maxW: 0 });
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const opts = useRef(options);
  useLayoutEffect(() => {
    opts.current = options;
  });

  /* القوائم المنبثقة تُكبَّر بـ CSS zoom (responsive-system.css). لذلك كل
     الحسابات هنا تتم في «مساحة القائمة» المحلية قبل التكبير: نقسم إحداثيات
     الزر والشاشة على المعامل، وبعد أن يضربه المتصفح يعود مطابقًا لمكان الزر
     وحجمه الحقيقي على الشاشة — بلا انزياح ولا خروج من حدود الشاشة.
     المعامل يُقرأ من مساحة العمل لأنه صار تعبير calc يُحسب من عرض الشاشة
     وحالة السايدبار، وقراءته كنص من --rs-zoom تُرجع NaN. */
  const zoomFactor = () => {
    if (typeof window === 'undefined') return 1;
    const host = document.querySelector('#bravo-workspace') ?? document.documentElement;
    const raw = parseFloat(getComputedStyle(host).zoom);
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  };

  /* scrollHeight هو الارتفاع الطبيعي للمحتوى حتى لو القائمة مقلّمة بـ max-height.
     القياس بـ offsetHeight كان بيعمل حلقة: نقصّ → القياس يصغر → نفك التقصيم
     → يكبر تاني → ResizeObserver يعيد الحساب → رعشة واضحة عند الفتح. */
  const naturalHeight = () => popupRef.current?.scrollHeight ?? (opts.current.estimatedHeight ?? 240);

  const reposition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const o = opts.current;
    const z = zoomFactor();
    const margin = (o.margin ?? PORTAL_POPUP_MARGIN) / z;
    /* حافة var(--p-px-10) محلية على الأقل: حركة الظهور translateY(-6px) ترفع القائمة
       بـ var(--p-px-6)، فلو كانت الحافة أصغر تطلع القائمة خارج أعلى الشاشة. */
    const edge = Math.max((o.edgePadding ?? 4) / z, 10);
    const gr = el.getBoundingClientRect();
    const r = {
      top: gr.top / z,
      bottom: gr.bottom / z,
      left: gr.left / z,
      right: gr.right / z,
      width: gr.width / z,
      height: gr.height / z,
    } as DOMRect;
    const viewport = o.fitViewport ? window.visualViewport : null;
    const viewportTop = (viewport?.offsetTop ?? 0) / z;
    const viewportLeft = (viewport?.offsetLeft ?? 0) / z;
    const vh = (viewport?.height ?? window.innerHeight) / z;
    const vw = (viewport?.width ?? window.innerWidth) / z;
    const ph = naturalHeight();
    const spaceBelow = viewportTop + vh - r.bottom;
    /* اقلب للأعلى لو المكان اللي تحت أضيق، واللي فوق أوسع — بدل ما تقتطع النافذة من الحافة */
    const flipAbove = spaceBelow < ph + margin * 2 && r.top > spaceBelow;
    const available = Math.max(
      120 / z,
      flipAbove ? r.top - margin * 2 : vh - r.bottom - margin * 2,
    );
    const usableHeight = o.fitViewport ? Math.max(1, vh - edge * 2) : available;
    const visibleH = Math.min(ph, usableHeight);
    if (popupRef.current) {
      const clamp = ph > usableHeight + 1;
      if (clamp) popupRef.current.style.setProperty('max-height', `${usableHeight}px`, 'important');
      else popupRef.current.style.removeProperty('max-height');
      popupRef.current.style.overflowY = clamp ? 'auto' : '';
    }
    /* التموضع النهائي يُحسب مرة واحدة على الارتفاع المرئي بعد القصّ،
       فما فيش قفزة بين أول رسم والـ rAF اللي بعده. */
    const wantedTop = flipAbove ? Math.max(edge, r.top - visibleH - margin) : r.bottom + margin;
    const top = Math.max(viewportTop + edge, Math.min(wantedTop, viewportTop + vh - visibleH - edge));
    let w: number;
    if (o.getMinWidth) w = o.getMinWidth(r);
    else w = r.width;
    if (o.expandToContent !== false && popupRef.current) {
      const contentW = popupRef.current.scrollWidth ?? 0;
      if (contentW > w) w = contentW;
    }
    let maxW = 0;
    if (o.hasMaxWidth !== false) {
      const inset = (o.inset ?? 24) / z;
      const src = o.maxWidthSource === 'trigger' ? r.width : w;
      maxW = Math.max(src, vw - inset);
      if (o.fitViewport) maxW = Math.max(1, vw - edge * 2);
      if (w > maxW) w = maxW;
    }
    const alignRight = o.align === 'right';
    const left = o.align === 'center'
      ? Math.max(viewportLeft + edge, Math.min(r.left + (r.width - w) / 2, viewportLeft + vw - w - edge))
      : alignRight
      ? Math.max(edge, Math.min(r.right - w, vw - w - edge))
      : Math.max(edge, Math.min(r.left, vw - w - edge));
    setCoords((prev) =>
      prev.top === top && prev.left === left && prev.width === w && prev.maxW === maxW
        ? prev
        : { top, left, width: w, maxW },
    );
  };

  useLayoutEffect(() => {
    if (!open) return;
    if (popupRef.current) popupRef.current.style.removeProperty('max-height');
    reposition();
    const el = triggerRef.current;
    const o = opts.current;
    const z = zoomFactor();
    const margin = (o.margin ?? PORTAL_POPUP_MARGIN) / z;
    const edge = Math.max((o.edgePadding ?? 4) / z, 10);
    if (o.centerOnFlip && el) {
      const gr = el.getBoundingClientRect();
      const rTop = gr.top / z;
      const spaceBelow = window.innerHeight / z - gr.bottom / z;
      if (spaceBelow < naturalHeight() + margin * 2 && rTop > spaceBelow) {
        el.scrollIntoView({ block: 'center' });
        reposition();
      }
    }
    /* الارتفاع النهائي يتحدد بعد أول رسم ثم قد يتغير مع تحميل الخيارات.
       نعيد الحساب بعد الرسم، ومع أي تغيير في الارتفاع، حتى يبقى التثبيت
       داخل حدود الشاشة في كل المقاسات. */
    const raf = window.requestAnimationFrame(() => reposition());
    let lastH = naturalHeight();
    const ro = typeof ResizeObserver !== 'undefined' && popupRef.current
      ? new ResizeObserver(() => {
          const h = naturalHeight();
          if (Math.abs(h - lastH) > 1) {
            lastH = h;
            reposition();
          }
        })
      : null;
    if (ro && popupRef.current) ro.observe(popupRef.current);
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
    // reposition/naturalHeight يقرآن refs فقط (هوية ثابتة سلوكيًا) — إضافتهما للتبعيات تعيد التشغيل كل رندر
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onScroll = (e: Event) => {
      if (popupRef.current && popupRef.current.contains(e.target as Node)) return;
      reposition();
    };
    const onResize = () => reposition();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('scroll', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('scroll', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const useEscape = opts.current.globalEscape !== false;
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapRef.current && !wrapRef.current.contains(target) && !(popupRef.current && popupRef.current.contains(target))) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    if (useEscape) document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      if (useEscape) document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return { open, setOpen, coords, setCoords, wrapRef, triggerRef, popupRef, reposition };
}

export default usePortalPopup;
