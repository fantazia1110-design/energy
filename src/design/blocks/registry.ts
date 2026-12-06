import type { BlockRegistryEntry } from './types';
import type { QualityFamilyProps } from './quality-family/quality-family.types';
import type { OverlayBlockProps } from './overlay/overlay.types';
import type { FilterBarBlockProps } from './filter-bar/filter-bar.types';
import type { RestoreChoiceProps } from './restore-choice/restore-choice.types';
import type { ListSelectionActionsProps } from './list-selection-actions/list-selection-actions.types';

/**
 * سجل الكتل — المصدر الوحيد لمعرّفات الكتل.
 *
 * - `planned`: المعرّف محجوز، ولا يُركّب حتى يصبح `active`.
 * - `active`: منفّذ ويمرّ الحراس، وهو الوحيد المسموح في `BlockRenderer`.
 * - `deprecated`: يبقى للتوافق فقط.
 *
 * إضافة كتلة = إضافة مدخل هنا + ملف canonical + تشغيل `npm run blocks:check`.
 */
export const BLOCK_REGISTRY = {
  'quality-family': {
    id: 'quality-family',
    implementationPath: 'src/design/blocks/quality-family/index.tsx',
    variants: ['cards', 'pills'],
    states: ['default', 'selected', 'manager-open', 'empty'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: ['formula-lab.step-1', 'formula-lab.step-4-pricing', 'pricing-presentation', 'pricing-export', 'formula-form'],
    status: 'active',
    note: 'م4: نُقلت من components/formula/QualityPicker إلى الكتلة المرجعية. المرحلة B: فورم التركيبات يركّبها بالمرجع عبر فتحات الهوية المحصورة.',
  },
  'overlay': {
    id: 'overlay',
    implementationPath: 'src/design/blocks/overlay/index.tsx',
    variants: ['dialog', 'danger', 'dark'],
    states: ['open', 'closed'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: [
      'formula-lab.step-2-material-picker',
      'formula-lab.step-2-material-creator',
      'formula-lab.step-3-cost-entry',
      'formula-lab.step-3-category-picker',
    ],
    status: 'active',
    note: 'م5: غلاف مسجّل فوق Modal primitive — فتحات header/body/footer؛ لا بنية نافذة ثانية.',
  },
  'filter-bar': {
    id: 'filter-bar',
    implementationPath: 'src/design/blocks/filter-bar/index.tsx',
    variants: ['search-chips', 'search', 'chips'],
    states: ['default', 'selected', 'search-filled', 'disabled'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: ['formula-lab.step-1-formula-picker'],
    status: 'active',
    note: 'م6: بحث + شرائح الفلاتر كتلة واحدة؛ الهوية البرتقالية في filter-bar.palette.ts (ملحق §9.3).',
  },
  'restore-choice': {
    id: 'restore-choice',
    implementationPath: 'src/design/blocks/restore-choice/index.tsx',
    variants: ['merge-replace'],
    states: ['default', 'selected', 'warning'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: ['raw-materials.import', 'suppliers.import'],
    status: 'active',
    note: 'المرحلة D: خيارا طريقة الاسترداد في نافذتي الاستيراد — نسخة واحدة بدل نسختين، الهوية في restore-choice.palette.ts.',
  },
  'list-selection-actions': {
    id: 'list-selection-actions',
    implementationPath: 'src/design/blocks/list-selection-actions/index.tsx',
    variants: ['standard', 'with-select-all', 'bulk-in-select'],
    states: ['idle', 'selection-mode', 'bulk-visible'],
    tones: ['section', 'accent'],
    accentable: true,
    placements: [
      'debts.list', 'expenses.list', 'invoices.list', 'sales.list',
      'inventory.list', 'production.list', 'raw-materials.list',
      'products.list', 'suppliers.list', 'formulas.list', 'customers.list',
    ],
    status: 'active',
    note: 'المرحلة 3: أزرار التحديد/الحذف الجماعي/الاستيراد-التصدير — 11 نسخة مكتوبة يدويًا تحوّلت إلى كتلة واحدة تُركَّب في slotين لكل قائمة.',
  },
} as const satisfies Record<string, BlockRegistryEntry>;

export type BlockId = keyof typeof BLOCK_REGISTRY;

/** خريطة props لكل معرّف — تُوسَّع مع كل كتلة جديدة. */
export interface BlockPropsMap {
  'quality-family': QualityFamilyProps;
  overlay: OverlayBlockProps;
  'filter-bar': FilterBarBlockProps;
  'restore-choice': RestoreChoiceProps;
  'list-selection-actions': ListSelectionActionsProps;
}

export function isBlockId(value: string): value is BlockId {
  return Object.prototype.hasOwnProperty.call(BLOCK_REGISTRY, value);
}

export function getBlockEntry(id: BlockId): BlockRegistryEntry {
  return BLOCK_REGISTRY[id];
}
