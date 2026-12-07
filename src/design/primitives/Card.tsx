'use client';
import { P } from '../system/palette';

import React, { useLayoutEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { formatPercent } from '@/lib/display-format';

/**
 * Canonical Card primitive family — the single source for every card variant
 * (form / stat / table card). Implementations are the originals moved verbatim
 * so public APIs and rendered markup stay identical. Legacy `@/components/ui`
 * paths are compatibility facades that re-export from here.
 */

/** كارت فورم موحّد — الشكل الوحيد لأي مجموعة حقول في البرنامج:
 * card + card-header form-card-head (أيقونة + عنوان) + card-body (الحقول) + card-footer.
 *
 * اللون بياخد من القسم عبر `--sc` (بتاع `moduleCssVars`)، وممكن يتOverride
 * لكل كارت بـ `accent` عشان البلوكات الفرعية (زي «المكونات والكميات»
 * اللي بنفسجي جوّه قسم التركيبات البنفسجي).
 *
 * كل المؤثرات (الشكل، الحواف، لمعة الوقوف، الرفع، التوهّج) في المصدر المركزي
 * الوحيد: src/design/form-surface.css — لا تضف أي قاعدة شكل هنا أو في globals.
 */
export function FormCard({
  title,
  subtitle,
  icon,
  accent,
  actions,
  children,
  footer,
  className,
  bodyClassName,
  maxWidth,
  style,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  /** لون الهيدر — لو فاضي بياخد لون القسم `--sc` */
  accent?: string;
  /** عناصر يمين الهيدر: شارات أو أزرار إجراء */
  actions?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  maxWidth?: number;
  /** أنماط إضافية على الكارت نفسه (زي تأخير الأنيميشن) */
  style?: React.CSSProperties;
}) {
  const hasHeader = !!(title || icon);

  return (
    <div
      className={`card${className ? ` ${className}` : ''}`}
      style={
        {
          ...style,
          ...(accent ? { '--sc': accent } : null),
          ...(maxWidth ? { maxWidth, marginInline: 'auto' } : null),
        } as React.CSSProperties
      }
    >
      {hasHeader && (
        <div className={`card-header form-card-head flex items-center justify-between gap-4`}>
          <div className="form-card-head-text flex items-center gap-3 min-w-0">
            {icon && (
              <div className="form-card-head-icon">
                {(() => {
                  const Icon = icon;
                  return <Icon size={20} strokeWidth={2.3} className="text-[color:var(--sys-surface)]" />;
                })()}
              </div>
            )}
            <div className="min-w-0">
              {title && <h2 className="form-card-head-title truncate">{title}</h2>}
              {subtitle && <p className="form-card-head-sub truncate">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="form-card-head-actions">{actions}</div>}
        </div>
      )}
      <div className={`card-body${bodyClassName ? ` ${bodyClassName}` : ''}`}>{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
}

/** أزرار الفوتر في طرفين: الحفظ على اليمين (بداية RTL) والإلغاء على الشمال */
export function FormFooter({ children, align = 'center' }: { children: React.ReactNode; align?: 'start' | 'center' | 'end' }) {
  const justify = align === 'center' ? 'center' : 'space-between';
  return (
    <div className="form-actions flex items-center flex-wrap gap-3" style={{ justifyContent: justify }}>
      {children}
    </div>
  );
}

/** Carrier alias used by the unified `Card` public name. */
export const Card = FormCard;

interface StatCardProps {
  title?: string;
  label?: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  delay?: number;
  index?: number;
  className?: string;
  /**
   * @deprecated لون الكارت بقى لون القسم نفسه (`--sc`) — القيم دي بتتجاهَل.
   * سايبينها في الواجهة عشان كل مستهلكي المكوّن ما يتكسروش.
   */
  color?: string;
  /** @deprecated نفس السبب — الكارت بياخد `--sc-light` من القسم. */
  colorLight?: string;
  /** أيقونة الكارت بمربع متدرّج بدل الأبيض */
  gradientIcon?: boolean;
}

export function StatCard({
  title,
  label,
  value,
  subtitle,
  icon,
  trend,
  delay = 0,
  index = 0,
  className = '',
  gradientIcon = false,
}: StatCardProps) {
  const valueRef = useRef<HTMLParagraphElement>(null);
  const heading = label ?? title ?? '';
  /* ألوان كل كارت تُمرَّر كمتغيرات CSS مرة واحدة؛ حالات المرور/الوقوف
     كلها في src/design/motion.css — بلا useState ولا معالجات hover هنا.
   توهّج المرور مشتق من --sc نفسه عبر color-mix، فيصلح مع ألوان البالتة. */
  /* الأيقونة العادية تاخد شكلها ثلاثي الأبعاد من التوكنات المركزية؛
     gradientIcon فقط هو اللي يطلب تدرّجاً خاصاً فيبعت متغيراته هنا. */
  /* قرار صاحب المشروع: كل بطاقات الإحصاء بلون القسم الواحد — لا ألوان ثابتة
     لكل كارت (كانت بتطلع أحمر/برتقالي/أخضر/أزرق فالتباين بين الشاشات).
     بنسيب `--sc` يورّث من الصفحة (AppShell بيكتب لون القسم على <html>)،
     وأي لون بيتسلّم من المستهلك بيتجاهَل. */
  const statVars = {
    ...(gradientIcon
      ? {
          '--icon-bg': 'var(--sc)',
          '--icon-color': 'var(--ds-color-white)',
        }
      : {}),
  } as React.CSSProperties;

  useLayoutEffect(() => {
    const el = valueRef.current;
    if (!el) return;
    const fitToWidth = () => {
      /* نرجّع المقاس من CSS قبل القياس عشان الرقم ما يتقلّش تراكمياً مع كل resize */
      el.style.removeProperty('font-size');
      const base = parseFloat(getComputedStyle(el).fontSize) || 24;
      const cw = el.clientWidth;
      const sw = el.scrollWidth;
      if (sw > cw && cw > 0) {
        const fit = (base * cw) / sw;
        if (fit > 0) el.style.fontSize = `${fit}px`;
      }
    };
    fitToWidth();
    window.addEventListener('resize', fitToWidth);
    return () => window.removeEventListener('resize', fitToWidth);
  }, [value]);

  return (
    <div
      className={`bravo-stat-card group relative flex items-center overflow-hidden animate-slide-up ${className}`}
      style={{
        animationDelay: `${0.1 + (delay || index) * 0.1}s`,
        animationFillMode: 'backwards' as const,
        cursor: 'pointer',
        ...statVars,
      } as React.CSSProperties}
    >
      <div className="bravo-stat-card-body">
        <p ref={valueRef} suppressHydrationWarning className="bravo-stat-card-value">{value}</p>
        {heading && (
          <p className="bravo-stat-card-heading">{heading}</p>
        )}
        {subtitle && (() => {
          const isText = typeof subtitle === 'string';
          return (
            <p suppressHydrationWarning className={`bravo-stat-card-subtitle${isText ? ' bravo-stat-card-subtitle--text' : ''}`}>{subtitle}</p>
          );
        })()}
        {trend && (
          <div className="bravo-stat-card-trend" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--rem-0-3)', padding: 'var(--rem-0-2) var(--rem-0-6)', borderRadius: 'var(--rem-2)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={trend.isPositive ? P['4ade80'] : P['f87171']} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              {trend.isPositive ? (
                <>
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </>
              ) : (
                <>
                  <line x1="7" y1="7" x2="17" y2="17" />
                  <polyline points="17 17 7 17 7 7" />
                </>
              )}
            </svg>
            <span suppressHydrationWarning className="num-text" style={{ fontSize: 'var(--rem-0-85)', color: 'var(--ds-color-white)', whiteSpace: 'nowrap' }}>{formatPercent(trend.value)}</span>
          </div>
        )}
      </div>
      <div className="bravo-stat-card-icon">{icon}</div>
    </div>
  );
}

/** غلاف الجدول الموحد (الفواصل والحدود بلون الوحدة) */
export function RMTableCard({ children }: { children: React.ReactNode }) {
  return <CardShell className="rm-table-card">{children}</CardShell>;
}

/** غلاف كارت فارغ — نفس ماركب `.card` بالحرف (div + كلاس card) عشان أي شاشة
 * تقدر تستخدمه بدل ما تكرر الـdiv. (اسمه CardShell لأن Card محجوز لـFormCard.)
 */
export function CardShell({
  className = '',
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`card ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
