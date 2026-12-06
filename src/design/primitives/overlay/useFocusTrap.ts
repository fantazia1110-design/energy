'use client';

import { useEffect, useRef, type RefObject } from 'react';

/** العناصر القابلة للوصول بالـ Tab داخل الحاوية (لا تشمل tabindex="-1" ولا المعطّلة). */
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export interface FocusTrapOptions {
  /**
   * القوائم غير النافذة (مثل ActionMenu) تُغلق عند Tab بدل تدوير التركيز.
   * الافتراضي true = حصر تام للتركيز كما في المودال.
   */
  trapTab?: boolean;
}

/**
 * مصدر واحد لسلوك التركيز في كل الطبقات المنبثقة:
 * حفظ التركيز الأصلي ← تركيز أول عنصر ← حصر Tab/Shift+Tab ← Escape ← استعادة التركيز.
 * المستمع يُثبَّت على document في مرحلة capture ليعمل مع العناصر المنقولة عبر portal.
 */
export function useFocusTrap(
  active: boolean,
  ref: RefObject<HTMLElement | null>,
  onEscape?: () => void,
  options?: FocusTrapOptions,
) {
  /* أحدث callback بلا إعادة تشغيل الeffect عند كل render (مثل onClose المضمّن). */
  const onEscapeRef = useRef(onEscape);
  const trapTab = options?.trapTab !== false;

  /* حدّث أحدث callback بعد الرسم (لا أثناء الرسم) حتى لا يتغير ref في مرحلة render. */
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const container = ref.current;
    if (!container) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.getAttribute('aria-hidden') !== 'true' && el.getClientRects().length > 0,
      );

    /* التركيز الأول — نفس ترتيب DOM (زر الإغلاق في المودال يأتي قبل الجسم). */
    const initiallyFocused = focusables()[0] ?? container;
    initiallyFocused.focus?.({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onEscapeRef.current) {
        e.preventDefault();
        onEscapeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !trapTab) return;

      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (e.shiftKey) {
        if (current === first || !container.contains(current)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (current === last || !container.contains(current)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus?.({ preventScroll: true });
      }
    };
  }, [active, ref, trapTab]);
}

export default useFocusTrap;
