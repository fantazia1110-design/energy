'use client';
import { P } from '../system/palette';

import React from 'react';
import { Award, Crown, Medal, Store, type LucideIcon } from 'lucide-react';
import { getQuality, loadQualities, type QualityDef } from '@/lib/quality-store';
import { QM_COLORS } from '@/design/qm-palette';

/* ============================================================
 * درجات جودة التركيبات — هوية موحدة في كل الصفحات:
 * شارة متدرجة بلون الجودة + أيقونة 3D معبرة + لمعة وقوف.
 * ============================================================ */

const BUILTIN_ICONS: Record<string, LucideIcon> = {
  popular: Store,
  medium: Medal,
  vip: Crown,
};

/* إيموجي ملوّن حقيقي معبر لكل درجة */
const BUILTIN_EMOJI: Record<string, string> = {
  popular: '🏪',
  medium: '🥈',
  vip: '👑',
};

/* شرح افتراضي للدرجات المدمجة (حتى مع بيانات مخزنة قديمة بدون وصف) */
const BUILTIN_DESC: Record<string, string> = {
  popular: 'خامات اقتصادية بسعر منافس للسوق الشعبي',
  medium: 'توازن مثالي بين الجودة والسعر',
  vip: 'أفخر الخامات بأعلى تركيز للتميز في الإضافة والتعديل وكل مكان',
};

/* ترتيب المستويات: VIP أعلى درجة ثم متوسطة ثم شعبية (المخصصة = 0 فتأتي في الآخر) */
const BUILTIN_RANK: Record<string, number> = {
  popular: 1,
  medium: 2,
  vip: 3,
};

/* اسم شريط المستوى (يظهر في نموذج بطاقات المستوى) */
const BUILTIN_TIER: Record<string, string> = {
  popular: 'اقتصادي',
  medium: 'متوازن',
  vip: 'الأعلى',
};

/* نص معبّر قصير يظهر تحت عنوان الجودة */
const BUILTIN_TAGLINE: Record<string, string> = {
  popular: 'اقتصادي يناسب ميزانيتك',
  medium: 'توازن مثالي بين الجودة والسعر',
  vip: 'فخامة وأداء بلا منازع',
};

/* مميزات كل درجة (2-3 نقاط تظهر داخل الكارت) */
const BUILTIN_FEATURES: Record<string, string[]> = {
  popular: ['سعر منافس للسوق', 'خامات اقتصادية', 'مناسبة للإنتاج الكبير'],
  medium: ['توازن الجودة والسعر', 'خامات مختارة بعناية', 'الأكثر طلبًا في السوق'],
  vip: ['أعلى تركيز للخامات', 'أفخر المكوّنات', 'تميّز في الإضافة والتعديل'],
};

/* نسبة مستوى الجودة (تظهر كشريط تقدّم) */
const BUILTIN_PERCENT: Record<string, number> = {
  popular: 50,
  medium: 75,
  vip: 100,
};

/**
 * لوحة ألوان الجودات المخصّصة — أصل بصري مشترك،
 * تُستخدم في نافذة إدارة الجودة داخل كتلة `quality-family`.
 */
export const QUALITY_PALETTE = [
  QM_COLORS.violet600, QM_COLORS.violet400, QM_COLORS.violet700, QM_COLORS.violet800, QM_COLORS.violet500,
  QM_COLORS.amber600, QM_COLORS.amber500, QM_COLORS.amber400, QM_COLORS.orange600, QM_COLORS.orange400,
  QM_COLORS.blue600, QM_COLORS.blue500, QM_COLORS.blue400, QM_COLORS.blue700, QM_COLORS.blue300,
  QM_COLORS.emerald600, QM_COLORS.emerald500, QM_COLORS.emerald400, QM_COLORS.emerald700, QM_COLORS.emerald300,
  QM_COLORS.red600, QM_COLORS.red500, QM_COLORS.red400, QM_COLORS.red700, QM_COLORS.red200,
  QM_COLORS.pink600, QM_COLORS.pink500, QM_COLORS.pink400, QM_COLORS.pink700, QM_COLORS.pink300,
  QM_COLORS.cyan600, QM_COLORS.cyan500, QM_COLORS.cyan400, QM_COLORS.cyan700, QM_COLORS.cyan300,
  QM_COLORS.indigo600, QM_COLORS.indigo500, QM_COLORS.indigo400, QM_COLORS.indigo700, QM_COLORS.indigo300,
  QM_COLORS.yellow700, QM_COLORS.yellow600, QM_COLORS.yellow500, QM_COLORS.yellow800, QM_COLORS.yellow300,
  QM_COLORS.slate600, QM_COLORS.slate500, QM_COLORS.slate400, QM_COLORS.slate700, QM_COLORS.slate300,
] as const;

export interface QualityMeta {
  id: string;
  label: string;
  c: string;
  cl: string;
  desc?: string;
  emoji: string;
  Icon: LucideIcon;
  /** رتبة المستوى: 1 شعبية، 2 متوسطة، 3 VIP، 0 للمخصصة */
  rank?: number;
  /** اسم شريط المستوى (اقتصادي/متوازن/الأعلى) */
  tier?: string;
  /** نص معبّر قصير أسفل عنوان الجودة */
  tagline?: string;
  /** مميزات مختصرة تظهر داخل الكارت */
  features?: string[];
  /** نسبة مستوى الجودة 0-100 (شريط التقدم) */
  percent?: number;
  /** عدد النجوم = رتبة المستوى (0-3) */
  stars?: number;
}

/** بيانات الجودة (مدمجة + مخصصة من المخزن) — أيقونة افتراضية للمخصصة */
export function qualityMeta(id?: string | null): QualityMeta | null {
  if (!id) return null;
  const q = getQuality(id);
  if (!q) return null;
  return {
    id: q.id,
    label: q.name,
    c: q.c,
    cl: q.cl,
    desc: q.desc || BUILTIN_DESC[q.id],
    emoji: BUILTIN_EMOJI[q.id] ?? '⭐',
    Icon: BUILTIN_ICONS[q.id] ?? Award,
    rank: BUILTIN_RANK[q.id] ?? 0,
    tier: BUILTIN_TIER[q.id],
    tagline: BUILTIN_TAGLINE[q.id],
    features: BUILTIN_FEATURES[q.id] ?? [],
    percent: BUILTIN_PERCENT[q.id] ?? 0,
    stars: BUILTIN_RANK[q.id] ?? 0,
  };
}

/**
 * يحوّل تعريفات الجودات القادمة من الصفحة المستضيفة إلى بيانات عرض.
 * نقي تمامًا: لا يقرأ المخزن — وهذا ما تسمح به كتلة `quality-family`.
 */
export function qualitiesToMeta(list: QualityDef[]): QualityMeta[] {
  return list
    .map((q) => ({
      id: q.id,
      label: q.name,
      c: q.c,
      cl: q.cl,
      desc: q.desc || BUILTIN_DESC[q.id],
      emoji: BUILTIN_EMOJI[q.id] ?? '⭐',
      Icon: BUILTIN_ICONS[q.id] ?? Award,
      rank: BUILTIN_RANK[q.id] ?? 0,
      tier: BUILTIN_TIER[q.id],
      tagline: BUILTIN_TAGLINE[q.id],
      features: BUILTIN_FEATURES[q.id] ?? [],
      percent: BUILTIN_PERCENT[q.id] ?? 0,
      stars: BUILTIN_RANK[q.id] ?? 0,
    }))
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
}

/** كل الجودات مرتّبة تصاعديًا (شعبية ← متوسطة ← VIP ← المخصصة) — فيعرض RTL الـVIP على أقصى اليسار */
export function allQualities(): QualityMeta[] {
  return qualitiesToMeta(loadQualities());
}

/* نجمة ذهبية 3D — نفس النجمة في نموذج التركيبات وفي كل اختيارات الجودة */
export function QualityGoldStar({ on, size = 16 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`q-star${on ? ' on' : ''}`} aria-hidden="true">
      <path
        d="M12 2.6l2.95 5.98 6.6.96-4.78 4.66 1.13 6.57L12 17.66 6.1 20.77l1.13-6.57L2.45 9.54l6.6-.96z"
        fill="url(#qStarGold)"
        stroke={P['rgba-120-62-0-0-72']}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M12 5.4l1.9 3.86 4.26.62-3.08 3.01.73 4.24L12 15.9l-3.81 1.24.73-4.24-3.08-3.01 4.26-.62z"
        fill="url(#qStarGoldHi)"
        stroke="none"
      />
    </svg>
  );
}

/* تعريف تدرّجات الذهب — يُرسم مرة واحدة */
export function QualityGoldStarDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <linearGradient id="qStarGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={QM_COLORS.cfff7d1} />
          <stop offset="42%" stopColor={QM_COLORS.cffd24a} />
          <stop offset="100%" stopColor={QM_COLORS.cd98200} />
        </linearGradient>
        <linearGradient id="qStarGoldHi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={P['rgba-255-255-255-0-9']} />
          <stop offset="58%" stopColor={P['rgba-255-255-255-0']} />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** شارة الجودة — حبة متدرجة + أيقونة 3D + لمعة */
export function QualityBadge({ id, className }: { id?: string | null; className?: string }) {
  const m = qualityMeta(id);
  if (!m) return null;
  const { Icon } = m;
  return (
    <span
      className={`quality-badge${className ? ` ${className}` : ''}`}
      style={{ ['--qc' as string]: m.c } as React.CSSProperties}
      title={`الجودة: ${m.label}`}
    >
      <span className="quality-badge-icon">
        <Icon size={15} strokeWidth={2.6} />
      </span>
      {m.label}
    </span>
  );
}
