'use client';

import { useCurrencyStyle } from '@/lib/currency-style';
import React from 'react';
import { Droplets, Hash, Percent, Ruler, Weight } from 'lucide-react';
import { getProgramCurrencyCode, refresh as refreshCurrencies, DEFAULT_CURRENCY_SYMBOL } from '@/lib/currencies';
import { currencySymbol } from '@/lib/display-format';
import { useBadgeTone, badgeGradient } from '@/design/primitives/badgeTone';
import { CONTROL_EVENT, readPolicy } from '@/design/system/control/policy';

/**
 * لغة عرض شارة العملة (currencyBadgeLanguage):
 * auto/ar = رمز العملة العربي الحالي، en/fr = كود العملة (EGP/USD).
 * القراءة من السياسة مرة واحدة + إبطال الكاش عند أي تغيير في التحكم المركزي
 * حتى لا تتكرر قراءة localStorage في كل شارة من آلاف الشارات.
 */
let cachedBadgeLang: string | null = null;
function getBadgeLang(): string {
  if (cachedBadgeLang === null) {
    const raw = readPolicy().currency_units?.currencyBadgeLanguage?.value;
    cachedBadgeLang = typeof raw === 'string' ? raw : 'auto';
  }
  return cachedBadgeLang;
}
if (typeof window !== 'undefined') {
  window.addEventListener(CONTROL_EVENT, () => {
    cachedBadgeLang = null;
  });
}
function subscribeBadgeLang(onChange: () => void): () => void {
  window.addEventListener(CONTROL_EVENT, onChange);
  return () => window.removeEventListener(CONTROL_EVENT, onChange);
}

/**
 * Canonical Badge primitive family — the single source for every badge variant
 * (status / currency / unit / vc-tag). Implementations are the originals moved
 * verbatim so public APIs and rendered markup stay identical. Legacy
 * `@/components/ui` paths are compatibility facades that re-export from here.
 */

/** شارة الحالة الأساسية الموحّدة — نفس StatusBadge في جدول الخامات */
export function RMStatusPill({
  bg,
  border,
  children,
}: {
  bg: string;
  border: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className="rm-status-pill"
      style={{
        ['--pill-bg' as string]: bg,
        ['--pill-border' as string]: border,
        whiteSpace: 'normal',
        overflow: 'visible',
        overflowWrap: 'anywhere',
        wordBreak: 'break-word',
        
        maxWidth: '100%',
      }}
    >
      {children}
    </span>
  );
}

/** شارة الحالة الموحّدة — يغطي كل حالات البرنامج في مكان واحد:
 * فواتير، مبيعات، إنتاج، مخزون، مواد خام، ديون، تركيبات.
 *
 * استخدم <StatusBadge status={...} /> وخلّ مكوّننا ياخد باقي الشكل،
 * أو عدّل الألوان هنا فتتغير في كل البرنامج (نفس رؤية rm-table).
 */
export type StatusBadgeUserStatus = 'normal' | 'warning' | 'critical';

/* ألوان الحالات تُقرأ من المصادر المركزية (tokens.css) فقط — لا قيم محلية. */
const TONES = {
  neutral: { bg: 'var(--ds-theme-badge-neutral-bg)', border: 'var(--ds-theme-badge-neutral-border)' },
  blue: { bg: 'var(--ds-theme-badge-blue-bg)', border: 'var(--ds-theme-badge-blue-border)' },
  indigo: { bg: 'var(--ds-theme-badge-indigo-bg)', border: 'var(--ds-theme-badge-indigo-border)' },
  green: { bg: 'var(--ds-theme-badge-green-bg)', border: 'var(--ds-theme-badge-green-border)' },
  /* كهرمان التركيبات الداكن الثابت — للحالات: تحت الاختبار */
  testAmber: { bg: 'var(--ds-theme-badge-test-amber-bg)', border: 'var(--ds-theme-badge-test-amber-border)' },
  amber: { bg: 'var(--ds-theme-badge-amber-bg)', border: 'var(--ds-theme-badge-amber-border)' },
  orange: { bg: 'var(--ds-theme-badge-orange-bg)', border: 'var(--ds-theme-badge-orange-border)' },
  red: { bg: 'var(--ds-theme-badge-red-bg)', border: 'var(--ds-theme-badge-red-border)' },
} as const;

type Tone = keyof typeof TONES;

/**
 * خريطة كل الحالات المستخدمة في الشاشات — المصدر الوحيد الجدير بالتعديل.
 * لو جات حالة مش معروفة بترجع رمادية مع نص الحالة نفسه.
 */
const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  /* ==== فواتير / مبيعات ==== */
  draft: { label: 'مسودة', tone: 'neutral' },
  confirmed: { label: 'مؤكدة', tone: 'blue' },
  paid: { label: 'مدفوعة', tone: 'green' },
  partially_paid: { label: 'مدفوعة جزئياً', tone: 'amber' },
  cancelled: { label: 'ملغية', tone: 'red' },
  /* ==== حالات التصنيع ==== */
  awaiting_stock: { label: 'بانتظار المخزون', tone: 'amber' },
  ready: { label: 'جاهز', tone: 'green' },
  shortage: { label: 'ناقص مواد', tone: 'red' },
  paused: { label: 'متوقف', tone: 'amber' },
  /* ==== إنتاج ==== */
  planned: { label: 'مخطط', tone: 'indigo' },
  in_progress: { label: 'جاري التصنيع', tone: 'orange' },
  quality_check: { label: 'فحص الجودة', tone: 'blue' },
  completed: { label: 'مكتمل', tone: 'green' },
  /* ==== مخزون / مواد خام ==== */
  available: { label: 'متوفر', tone: 'green' },
  in_stock: { label: 'متوفر', tone: 'green' },
  low_stock: { label: 'مخزون منخفض', tone: 'amber' },
  out_of_stock: { label: 'نفذ المخزون', tone: 'red' },
  'مخزون منخفض': { label: 'مخزون منخفض', tone: 'amber' },
  'نفذ المخزون': { label: 'نفذ المخزون', tone: 'red' },
  Available: { label: 'متوفر', tone: 'green' },
  'Low Stock': { label: 'مخزون منخفض', tone: 'amber' },
  'Out of Stock': { label: 'نفذ المخزون', tone: 'red' },
  /* ==== ديون ==== */
  normal: { label: 'سداد منتظم', tone: 'green' },
  warning: { label: 'متأخر', tone: 'amber' },
  critical: { label: 'حرج', tone: 'red' },
  unpaid: { label: 'غير مسدد', tone: 'neutral' },
  partial: { label: 'جزئي', tone: 'amber' },
  overdue: { label: 'متأخر', tone: 'red' },
  /* ==== تركيبات (ألوان ثابتة موحدة: معتمدة خضراء / تحت الاختبار كهرمانية / مسودة رمادية / مؤرشفة زرقاء) ==== */
  testing: { label: 'تحت الاختبار', tone: 'testAmber' },
  approved: { label: 'معتمدة', tone: 'green' },
  archived: { label: 'مؤرشفة', tone: 'blue' },
  obsolete: { label: 'ملغاة', tone: 'red' },
  /* ==== عام / أشكال نصية ==== */
  active: { label: 'نشط', tone: 'green' },
  inactive: { label: 'غير نشط', tone: 'neutral' },
  /* ==== أشكال عربية تُستخدم مباشرة في الشاشات ==== */
  متوفر: { label: 'متوفر', tone: 'green' },
  متاح: { label: 'متاح', tone: 'green' },
  نشط: { label: 'نشط', tone: 'green' },
  'غير نشط': { label: 'غير نشط', tone: 'neutral' },
  مدفوع: { label: 'مدفوع', tone: 'green' },
  مدفوعة: { label: 'مدفوعة', tone: 'green' },
  'تم الدفع': { label: 'مدفوعة', tone: 'green' },
  'تم التحصيل': { label: 'مدفوعة', tone: 'green' },
  'مدفوع جزئياً': { label: 'مدفوعة جزئياً', tone: 'amber' },
  'مدفوعة جزئياً': { label: 'مدفوعة جزئياً', tone: 'amber' },
  مؤكد: { label: 'مؤكدة', tone: 'blue' },
  مؤكدة: { label: 'مؤكدة', tone: 'blue' },
  منخفض: { label: 'مخزون منخفض', tone: 'amber' },
  معتمدة: { label: 'معتمدة', tone: 'green' },
  'تحت الاختبار': { label: 'تحت الاختبار', tone: 'testAmber' },
  مؤرشفة: { label: 'مؤرشفة', tone: 'blue' },
  مكتمل: { label: 'مكتمل', tone: 'green' },
  مخطط: { label: 'مخطط', tone: 'indigo' },
  جاري: { label: 'جاري التصنيع', tone: 'orange' },
  'فحص الجودة': { label: 'فحص الجودة', tone: 'blue' },
  ملغية: { label: 'ملغية', tone: 'red' },
  ملغي: { label: 'ملغية', tone: 'red' },
  ملغاة: { label: 'ملغاة', tone: 'red' },
  متأخر: { label: 'متأخر', tone: 'amber' },
  حرج: { label: 'حرج', tone: 'red' },
  'سداد منتظم': { label: 'سداد منتظم', tone: 'green' },
  جزئي: { label: 'جزئي', tone: 'amber' },
  'غير مسدد': { label: 'غير مسدد', tone: 'neutral' },
  منتهي: { label: 'منتهي', tone: 'green' },
  متقدم: { label: 'متقدم', tone: 'green' },
  متوسط: { label: 'متوسط', tone: 'amber' },
  مبتدئ: { label: 'مبتدئ', tone: 'green' },
  'قيد التجربة': { label: 'قيد التجربة', tone: 'amber' },
  'قيد الانتظار': { label: 'قيد الانتظار', tone: 'amber' },
  'قيد المعالجة': { label: 'قيد المعالجة', tone: 'amber' },
  مستحق: { label: 'مستحق', tone: 'amber' },
  ضعيف: { label: 'ضعيف', tone: 'neutral' },
  جيد: { label: 'جيد', tone: 'green' },
};

export function StatusBadge({
  status,
  label,
  tone,
  className,
}: {
  status?: string | null;
  /** نص مخصص يتخطّى خريطة الحالات */
  label?: React.ReactNode;
  /** لون مخصص يتخطّى الخريطة */
  tone?: Tone | 'custom';
  className?: string;
}) {
  if (label !== undefined && tone && tone !== 'custom') {
    const t = TONES[tone];
    return (
      <RMStatusPill bg={t.bg} border={t.border}>
        {label}
      </RMStatusPill>
    );
  }
  if (label !== undefined) {
    return (
      <RMStatusPill bg="var(--ds-theme-badge-neutral-bg)" border="var(--ds-theme-badge-neutral-border)">
        {label}
      </RMStatusPill>
    );
  }
  const hit = STATUS_MAP[String(status ?? '')];
  if (!hit) {
    return (
      <RMStatusPill bg="var(--ds-theme-badge-neutral-bg)" border="var(--ds-theme-badge-neutral-border)">
        {status ?? '—'}
      </RMStatusPill>
    );
  }
  const t = TONES[hit.tone];
  return (
    <RMStatusPill bg={t.bg} border={t.border}>
      {hit.label}
    </RMStatusPill>
  );
}

/** Carrier alias for the unified `Badge` public name. */
export const Badge = StatusBadge;

/** دالة مساعدة قديمة بنفس السلوك للاستخدام البرمجي السريع */
export function getStatusBadge(status: string) {
  return <StatusBadge status={status} />;
}

export { TONES };

/** يجلب رمز عملة البرنامج بأمان مع التصيير */
export function useCurrencySymbol(defaultSymbol = DEFAULT_CURRENCY_SYMBOL) {
  const [symbol, setSymbol] = React.useState(defaultSymbol);
  React.useEffect(() => {
    let t: number | undefined;
    const sync = () => {
      const list = refreshCurrencies();
      const code = getProgramCurrencyCode();
      const cur =
        list.find((c) => c.code.toUpperCase() === code.toUpperCase()) ||
        list.find((c) => c.isDefault) ||
        list[0];
      if (cur) {
        const sym = cur.symbol || cur.code;
        window.clearTimeout(t);
        t = window.setTimeout(() => setSymbol(sym), 0);
      }
    };
    sync();
    /* يتحدّث لما الإعدادات تتزامن من الخادم أو العملة تتغيّر */
    window.addEventListener('bravo:currency-changed', sync);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('bravo:currency-changed', sync);
    };
  }, []);
  return symbol;
}

/**
 * شارة عملة موحّدة — نفس قالب وحدة القياس بالحرف.
 */
export function CurrencyBadge({
  symbol,
  size = 'md',
  className,
  accent,
  variant,
}: {
  symbol?: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  accent?: string;
  /** 'text' = رمز العملة كنص صغير بجانب الرقم بدل الشارة الملونة */
  variant?: 'badge' | 'text';
}) {
  const globalStyle = useCurrencyStyle();
  const style = variant ?? globalStyle; /* variant صريح يتفوق على الإعداد المركزي */
  const autoSymbol = useCurrencySymbol(symbol || currencySymbol());
  const badgeLang = React.useSyncExternalStore(subscribeBadgeLang, getBadgeLang, () => 'auto');
  const showCode = badgeLang === 'en' || badgeLang === 'fr';
  const display = symbol || (showCode ? getProgramCurrencyCode() : autoSymbol) || currencySymbol();
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const tone = useBadgeTone(accent, ref);

  return (
    <span
      ref={ref}
      className={`currency-badge currency-badge-${size}${style === 'text' ? ' currency-badge--text' : ''}${className ? ` ${className}` : ''}`}
      style={
        {
          ...(accent ? { ['--sc' as string]: accent } : null),
          ...(style === 'text' ? null : { background: badgeGradient(tone) }),
        } as React.CSSProperties
      }
    >
      <span className="currency-badge-label">{display}</span>
    </span>
  );
}

export type UnitVisualCategory = 'weight' | 'volume' | 'count' | 'percentage' | 'unknown';

/** يحوّل رمز فئة الوحدة إلى فئة بصرية */
export function resolveUnitVisualCategory(type?: string | null): UnitVisualCategory {
  switch ((type || '').trim().toLowerCase()) {
    case 'weight':
      return 'weight';
    case 'volume':
      return 'volume';
    case 'piece':
    case 'count':
      return 'count';
    case 'percentage':
    case 'percent':
      return 'percentage';
    default:
      return 'unknown';
  }
}

export interface UnitCategoryVisualMeta {
  label: string;
  to?: string;
  from?: string;
  icon: React.ReactNode;
}

export const UNIT_VISUAL_META: Record<UnitVisualCategory, UnitCategoryVisualMeta> = {
  weight: { label: 'وزن', icon: <Weight size={15} /> },
  volume: { label: 'حجم', icon: <Droplets size={15} /> },
  count: { label: 'عدد', icon: <Hash size={15} /> },
  percentage: { label: 'نسبة مئوية', icon: <Percent size={15} /> },
  unknown: { label: 'وحدة', icon: <Ruler size={15} /> },
} as Record<UnitVisualCategory, UnitCategoryVisualMeta>;

export function unitCategoryVisual(type?: string | null): UnitCategoryVisualMeta {
  return UNIT_VISUAL_META[resolveUnitVisualCategory(type)];
}

/** أيقونة الفئة بنفس نسبة حجم الشارة */
function sizedIcon(icon: React.ReactNode, size: 'xs' | 'sm' | 'md') {
  const px = size === 'xs' ? 13 : size === 'md' ? 16 : 14;
  return React.isValidElement(icon)
    ? React.cloneElement(icon as React.ReactElement<{ size?: number | string }>, { size: px })
    : icon;
}

/** شارة وحدة القياس — بنفس هوية شاشة إدارة وحدات القياس */
export function UnitBadge({
  symbol,
  unitType,
  label,
  className,
  size = 'sm',
  accent,
}: {
  symbol?: string | null;
  unitType?: string | null;
  label?: string | null;
  className?: string;
  size?: 'xs' | 'sm' | 'md';
  accent?: string;
}) {
  const meta = unitCategoryVisual(unitType);
  const txt = label ? `${label} ` : '';
  const sizeCls = `unit-badge-${size}`;
  const gap = size === 'xs' ? 'var(--p-rem-0-4)' : size === 'md' ? 'var(--p-rem-0-6)' : 'var(--p-rem-0-5)';
  const ref = React.useRef<HTMLSpanElement | null>(null);
  const tone = useBadgeTone(accent, ref);
  const icon = sizedIcon(meta.icon, size);
  return (
    <span
      ref={ref}
      className={`unit-badge ${sizeCls} ${className || ''}`}
      style={{
        ...(accent ? { ['--sc' as string]: accent } : null),
        background: badgeGradient(tone),
        maxWidth: '100%',
      }}
    >
      <span className="unit-badge-content" style={{ gap }}>
        <span style={{ display: 'inline-flex', flexShrink: 0 }}>{icon}</span>
        <span dir="ltr">{txt}{symbol || '—'}</span>
      </span>
    </span>
  );
}

/** VcTag — وسم معرّف مستقر لعنصر فردي (Instance-level override). */
export function VcTag({ id, children, className = '' }: { id: string; children: React.ReactNode; className?: string }) {
  return (
    <span data-vc-id={id} className={className} style={{ display: 'contents' }}>
      {children}
    </span>
  );
}
