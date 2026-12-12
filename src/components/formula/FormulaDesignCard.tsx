'use client';
import { detailSurface } from '@/lib/detail-surface';

import React from 'react';
import { Img } from '@/design/primitives/Image';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { QualityBadge } from '@/components/formula/quality';
import Stable from '@/design/primitives/StableSpan';
import { formatNumber } from '@/lib/utils';
import { moduleCssVars } from '@/config/sections';
import {
  DEFAULT_FORMULA_CARD_DESIGN,
  FORMULA_CARD_DESIGN_EVENT,
  FORMULA_CARD_DESIGN_STORAGE_KEY,
  FORMULA_CARD_DESIGNS,
} from '@/config/formula-card-designs';
import '@/design/screens/views.css';

/** إيموجي جديد (Unicode 13+) مش موجود في خطوط ويندوز/لينكس فبيظهر مربع فارغ: نبدله بأقرب إيموجي قديم */
const EMOJI_FALLBACK: Record<string, string> = { '\u{1FAB5}': '\u{1F333}', '\u{1FAB7}': '\u{1F338}', '\u{1FAB4}': '\u{1F331}', '\u{1FAA9}': '\u{1F3B5}' };
const safeEmoji = (e?: string) => (e && EMOJI_FALLBACK[e]) || e || '\u{1F9EA}';

/** الحد الأدنى من بيانات التركيبة اللي كل التصاميم بتحتاجها */
export interface FormulaCardData {
  id: string;
  code?: string;
  name: string;
  description?: string;
  category: string;
  status: string;
  emoji?: string;
  image?: string;
  quality?: string;
}

/** اختيار تصميم الكارت — نفس نمط فلتر الأقسام، محفوظ محلياً ومتزامن بين التبويبات */
function subscribeDesign(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FORMULA_CARD_DESIGN_STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(FORMULA_CARD_DESIGN_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(FORMULA_CARD_DESIGN_EVENT, onChange);
  };
}

function getDesignSnapshot(): number {
  try {
    const raw = window.localStorage.getItem(FORMULA_CARD_DESIGN_STORAGE_KEY);
    const n = raw ? parseInt(raw, 10) : DEFAULT_FORMULA_CARD_DESIGN;
    return FORMULA_CARD_DESIGNS.some((d) => d.id === n) ? n : DEFAULT_FORMULA_CARD_DESIGN;
  } catch {
    return DEFAULT_FORMULA_CARD_DESIGN;
  }
}

const getServerDesignSnapshot = () => DEFAULT_FORMULA_CARD_DESIGN;

export function useFormulaCardDesign() {
  const design = React.useSyncExternalStore(
    subscribeDesign,
    getDesignSnapshot,
    getServerDesignSnapshot,
  );

  const setDesign = (n: number) => {
    const safe = FORMULA_CARD_DESIGNS.some((d) => d.id === n) ? n : DEFAULT_FORMULA_CARD_DESIGN;
    try {
      window.localStorage.setItem(FORMULA_CARD_DESIGN_STORAGE_KEY, String(safe));
      window.dispatchEvent(new Event(FORMULA_CARD_DESIGN_EVENT));
    } catch {
      /* التخزين غير متاح — التصميم يفضّل لجلسة العمل الحالية فقط */
    }
  };

  return { design, setDesign };
}

/**
 * كارت التركيبة — التصميم المعتمد الوحيد «حقل اللون».
 * الشارات عناصر مستقلة داخل شبكة المحتوى، وكل شارة تحتفظ بلونها وشكلها
 * الأصلي بدل ما تتسطّح في قالب واحد.
 */
export default function FormulaDesignCard({
  design,
  formula,
  catCount = 0,
  accent,
  accentLight,
  sectionColor,
  actions,
  onOpen,
  selectionControl,
  preview = false,
  className = '',
  selected = false,
  animationDelay,
}: {
  design: number;
  formula: FormulaCardData;
  catCount?: number;
  accent?: string;
  accentLight?: string;
  /** لون القسم الرئيسي (perfumes/detergents/cosmetics) */
  sectionColor?: string;
  actions?: React.ReactNode;
  onOpen?: () => void;
  selectionControl?: React.ReactNode;
  preview?: boolean;
  className?: string;
  selected?: boolean;
  /** تأخير دخول الكارت في الشبكة (يُمرَّر من الفهرس حسب ترتيب العنصر) */
  animationDelay?: string;
}) {
  const safeDesign = FORMULA_CARD_DESIGNS.some((d) => d.id === design)
    ? design
    : DEFAULT_FORMULA_CARD_DESIGN;

  const clickable = typeof onOpen === 'function' && !preview;

  /* المتغيرات الديناميكية تمرّ عبر moduleCssVars — المسار الوحيد المسموح للـ CSS vars */
  const cardVars: Record<string, string> = {};
  if (accent) cardVars['--fcd-accent'] = accent;
  if (accentLight) cardVars['--fcd-accent-light'] = accentLight;
  if (sectionColor) cardVars['--fcd-section'] = sectionColor;
  if (animationDelay) cardVars['animation-delay'] = animationDelay;

  return (
    <article
      className={`fcd-card fcd-d${safeDesign}${preview ? ' is-preview' : ''}${className ? ` ${className}` : ''}`}
      style={moduleCssVars(null, cardVars)}
      data-design={safeDesign}
      data-selected={selected ? 'true' : undefined}
      /* الكارت فيه روابط وأزرار فعليّة؛ إعطاؤه role=button يعمل nested-interactive.
         فتح التفاصيل متاح بلوحة المفاتيح عبر رابط «عرض» داخل الكارت. */
      {...(clickable && onOpen ? detailSurface(onOpen) : {})}
    >
      <div className="fcd-media">
        <span className="fcd-media-frame">
          {formula.image ? (
            <Img src={formula.image} alt={formula.name} draggable={false} />
          ) : (
            <span className="fcd-emoji" aria-hidden="true">{safeEmoji(formula.emoji)}</span>
          )}
        </span>
      </div>

      <div className="fcd-content">
        <span className="fcd-cat rm-status-pill">
          {formula.category}
          <b className="fcd-count"><Stable>{formatNumber(catCount, 0)}</Stable></b>
        </span>
        <span className="fcd-status"><StatusBadge status={formula.status} /></span>
        <span className="fcd-quality"><QualityBadge id={formula.quality} /></span>
        {formula.code && (
          <span className="fcd-code rm-code" lang="en" dir="ltr">
            {formula.code}
          </span>
        )}

        <h2 className="fcd-name">{formula.name}</h2>
        {formula.description && <p className="fcd-desc">{formula.description}</p>}

        <div className="fcd-actions">{actions}</div>
      </div>

      {selectionControl}
    </article>
  );
}
