'use client';

import React from 'react';
import { CurrencyBadge } from '@/design/primitives/Badge';
import Stable from '@/design/primitives/StableSpan';
import { currencySymbol as programSymbol } from '@/lib/display-format';
import { formatNumber, leanDecimals, parseLocalizedNumber } from '@/lib/number-format';

/**
 * Canonical text/value primitives — the single source for numeric/value display.
 * `Text` keeps its existing TextField alias/API. MoneyAmount and RMMoney are the
 * originals moved verbatim (different markup/ordering), so behavior is unchanged.
 */

export { default as Text } from '@/design/primitives/field/TextField';

export interface MoneyAmountProps {
  /** المبلغ — رقم أو نص */
  value: number | string | null | undefined;
  /** عدد الخانات العشرية (undefined = الافتراضي) */
  decimals?: number;
  /** كود عملة مختلف عن عملة البرنامج */
  code?: string;
  /** حجم الشارة */
  size?: 'xs' | 'sm' | 'md';
  /** لون صريح (يرث لون القسم لو اتسب) */
  accent?: string;
  className?: string;
  /** رمز العملة كنص صغير بدل الشارة (ملخص السلة وكروت الإحصائيات) */
  plain?: boolean;
}

/**
 * المبلغ الرسمي — الرقم + شارة العملة بنفس القالب الموحّد في كل البرنامج.
 */
export function MoneyAmount({
  value,
  decimals,
  code,
  size = 'xs',
  accent,
  className,
  plain,
}: MoneyAmountProps) {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  /* الافتراضي مركزي: صحيح بلا كسر، والكسر بمنزلتين بالكتير — بدل `.000`
     اللي بيطلع من الإعداد العام. أي caller يقدر يفرض عدد الخانات صراحةً. */
  const shownDecimals = decimals ?? leanDecimals(safe);
  return (
    <span className={`money${className ? ` ${className}` : ''}`}>
      <CurrencyBadge size={size} symbol={code ? programSymbol(code) : undefined} accent={accent} variant={plain ? 'text' : 'badge'} />
      <span className="money-number">{formatNumber(safe, shownDecimals)}</span>
    </span>
  );
}

/**
 * الرقم الظاهر الوحيد في كل الأقسام — نفس الشكل، وكل إعداداته (شكل الأرقام،
 * الفواصل، عدد الخانات) جاية من «شكل الأرقام» في الإعدادات. أي رقم نصي في
 * العرض يمرّ على هنا بدل ما يتكتب مباشرة في JSX.
 */
export function NumberText({
  value,
  decimals,
  suffix,
  className,
}: {
  value: number | string | null | undefined;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  /* زي المبلغ: صحيح بلا كسر، والكسر بمنزلتين بالكتير — ما يظهرش `.000`
     إلا لو caller فرض عدد الخانات صراحةً. */
  return (
    <Stable className={`num-text${className ? ` ${className}` : ''}`}>
      {formatNumber(safe, decimals ?? leanDecimals(safe))}{suffix ?? ''}
    </Stable>
  );
}

/** عدّاد صحيح (عدد فواتير/أصناف/خطوات) — نفس شكل الأرقام بلا كسور */
export function CountText({
  value,
  className,
}: {
  value: number | string | null | undefined;
  className?: string;
}) {
  return <NumberText value={value} decimals={0} className={className} />;
}

/** نسبة مئوية بنفس شكل الأرقام، من غير أصفار زايدة (.000) */
export function PercentText({
  value,
  className,
}: {
  value: number | string | null | undefined;
  className?: string;
}) {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return <NumberText value={safe} decimals={leanDecimals(safe)} suffix="%" className={className} />;
}

/** خلية المبلغ الموحدة للجداول — رقم + شارة العملة (مرة واحدة فقط) */
export function RMMoney({
  value,
  className,
}: {
  value: string | number;
  className?: string;
}) {
  const n = typeof value === 'number' ? value : parseLocalizedNumber(value);
  const safe = Number.isFinite(n) ? n : 0;
  return (
    <span className={`rm-money ${className || ''}`}>
      <NumberText value={safe} decimals={leanDecimals(safe)} /> <CurrencyBadge size="xs" variant="text" />
    </span>
  );
}
