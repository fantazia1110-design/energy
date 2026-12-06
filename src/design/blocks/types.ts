/**
 * أنواع عقد الكتل — المرجع: docs/architecture/BRAVO-BLOCK-CONTRACT.md
 *
 * الكتلة لا تعرف أي صفحة، ولا تجلب بيانات، ولا تمرّر ألوانًا.
 */

/** مصدر لون الكتلة: هوية القسم المستضيف أو لونها الخاص. */
export type BlockTone = 'section' | 'accent';

/** دورة حياة الكتلة في السجل. */
export type BlockStatus = 'planned' | 'active' | 'deprecated';

/** الخصائص التي ترثها كل كتلة. */
export interface BlockBaseProps {
  /** الافتراضي `section`. يُختار وقت التركيب لا داخل الكتلة. */
  tone?: BlockTone;
  /** حجم/كثافة معرّفة في السجل فقط. */
  size?: 'sm' | 'md' | 'lg';
  /**
   * فتحة تنسيق محصورة للحالات الاستثنائية.
   * لا تُستخدم لتمرير ألوان أو لتغيير بنية الكتلة.
   */
  className?: string;
}

/** مدخل واحد لكل كتلة في السجل. */
export interface BlockRegistryEntry {
  readonly id: string;
  readonly implementationPath: `src/${string}`;
  /** variants منفّذة فعليًا، لا مخطط لها. */
  readonly variants: readonly string[];
  readonly states: readonly string[];
  readonly tones: readonly BlockTone[];
  /** هل تقبل accent فرعيًا (شارة/أيقونة)؟ */
  readonly accentable: boolean;
  /** مواضع التركيب المعتمدة (توثيقية فقط). */
  readonly placements: readonly string[];
  readonly status: BlockStatus;
  /** ملاحظة قصيرة عن الحالة أو سبب الـdeprecation. */
  readonly note?: string;
}
