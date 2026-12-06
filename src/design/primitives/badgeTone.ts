import { P } from '../system/palette';
import React from 'react';

/** fallback كهرماني غامق — واضح على أي خلفية فاتحة */
const SAFE_FALLBACK = P['b45309'];

/** fallback تدرّجي للّون لما يبقى متغيّر CSS (بنفسه مش قابل للقراءة هنا) */
const FALLBACK_TONE = 'var(--sc, var(--badge-fallback))';

/**
 * أبيض على أبيض: لو لون الكارت فاتح جداً (أبيض/رمادي/بيج فاتح)
 * نرجع لكهرماني غامق، عشان الشارة تفضل مقروءة.
 */
function isTooLight(color: string): boolean {
  const v = String(color || '').trim();
  if (!v) return true;
  const m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  let r = 0;
  let g = 0;
  let b = 0;
  if (m) {
    r = parseFloat(m[1]);
    g = parseFloat(m[2]);
    b = parseFloat(m[3]);
  } else if (v.startsWith('#')) {
    let h = v.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (h.length < 6) return true;
    r = parseInt(h.slice(0, 2), 16);
    g = parseInt(h.slice(2, 4), 16);
    b = parseInt(h.slice(4, 6), 16);
  } else {
    /* متغيّر CSS أو لون مسمّى — مش بنعرف فاتح ولا غامق، فنRespectه */
    return false;
  }
  /* سطوع نسبي: تحت ≈ 0.62 = فاتح جداً */
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

/**
 * يدور على لون الكارت الحقيقي: أقرب سلف متحكم فيه بلون صريح.
 * الكروت بتحدّد ألوانها inline في الـstyle، فأقرب عنصر عليه
 * `--sc` inline هو لون الكارت. الـ[قسم] أبعد مستوى وبنخليه آخر حل.
 */
function resolveCardTone(el: HTMLElement | null): string | null {
  let node: HTMLElement | null = el;
  let guard = 0;
  while (node && guard < 40) {
    const inline = node.style && node.style.getPropertyValue('--sc');
    if (inline && inline.trim()) return inline.trim();
    node = node.parentElement;
    guard += 1;
  }
  return null;
}

/**
 * قاعدة لون الشارات الموحّدة (عملة + وحدة قياس) — ثابتة في البرنامج كله:
 *   1) accent الصريح            — أولوية قصوى
 *   2) لون الكارت نفسه         — المتغيّر الحقيقي
 *   3) var(--sc) لون القسم      — fallback متوافق
 *   4) كهرماني غامق             — لو بره أي قسم
 * الاستثناء الوحيد: الأبيض على الأبيض (لون كارت فاتح جداً).
 */
export function useBadgeTone(accent: string | undefined, ref: React.RefObject<HTMLElement | null>) {
  const [tone, setTone] = React.useState<string>(accent || FALLBACK_TONE);

  React.useEffect(() => {
    const apply = () => {
      if (accent) {
        setTone(accent);
        return;
      }
      const cardTone = resolveCardTone(ref.current);
      if (cardTone) {
        setTone(isTooLight(cardTone) ? SAFE_FALLBACK : cardTone);
        return;
      }
      setTone(FALLBACK_TONE);
    };
    /* تأجيل التحديث لرسمة الإطار التالي حتى لا نُحدّث الحالة داخل الـeffect مباشرة */
    const raf = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(raf);
  }, [accent, ref]);

  return tone;
}

/** تدرّج موحّد للشارتين — نفس معادلة rm-status-pill:
    طرف فاتح (70% لون + أبيض) ← اللون الأساسي ← طرف عميق (82% لون + أسود) */
export function badgeGradient(tone: string, angle = 135) {
  return `linear-gradient(${angle}deg, color-mix(in srgb, ${tone} 70%, var(--p-ffffff)) 0%, ${tone} 62%, color-mix(in srgb, ${tone} 82%, var(--p-000000)) 100%)`;
}