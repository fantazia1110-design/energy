'use client';

/** Compatibility facade — canonical implementation lives in src/design/primitives/Badge. */
export {
  UnitBadge,
  UnitBadge as default,
  resolveUnitVisualCategory,
  unitCategoryVisual,
  UNIT_VISUAL_META,
} from '@/design/primitives/Badge';
export type { UnitVisualCategory, UnitCategoryVisualMeta } from '@/design/primitives/Badge';
