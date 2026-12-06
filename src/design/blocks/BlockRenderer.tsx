'use client';

import React from 'react';
import { BLOCK_REGISTRY, type BlockId, type BlockPropsMap } from './registry';
import type { BlockRegistryEntry } from './types';
import QualityFamily from './quality-family';
import Overlay from './overlay';
import FilterBarBlock from './filter-bar';
import RestoreChoice from './restore-choice';
import ListSelectionActions from './list-selection-actions';

type BlockComponent = React.ComponentType<Record<string, unknown>>;

/**
 * خريطة التنفيذ — كل كتلة نشطة تُسجّل هنا فقط.
 *
 * الصفحات لا تستورد الكتل مباشرة؛ تمرّ من هنا.
 */
const BLOCK_COMPONENTS: Partial<Record<BlockId, BlockComponent>> = {
  'quality-family': QualityFamily as unknown as BlockComponent,
  overlay: Overlay as unknown as BlockComponent,
  'filter-bar': FilterBarBlock as unknown as BlockComponent,
  'restore-choice': RestoreChoice as unknown as BlockComponent,
  'list-selection-actions': ListSelectionActions as unknown as BlockComponent,
};

export type BlockRendererProps<K extends BlockId> = { id: K } & BlockPropsMap[K];

/**
 * نقطة التركيب الوحيدة لكتل التصميم.
 *
 * - يرفض الكتل غير النشطة.
 * - يمرّر البيانات والأحداث فقط؛ اللون عبر `tone`.
 */
export function BlockRenderer<K extends BlockId>({ id, ...props }: BlockRendererProps<K>) {
  const entry: BlockRegistryEntry = BLOCK_REGISTRY[id];
  const Component = BLOCK_COMPONENTS[id];

  if (entry.status !== 'active' || !Component) {
    if (process.env.NODE_ENV !== 'production') {
      throw new Error(
        `[blocks] "${id}" status=${entry.status}. لا يمكن تركيب كتلة غير نشطة — راجع src/design/blocks/registry.ts`,
      );
    }
    return null;
  }

  return React.createElement(Component, props as unknown as Record<string, unknown>);
}
