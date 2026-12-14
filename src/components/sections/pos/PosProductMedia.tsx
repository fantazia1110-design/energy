'use client';

import { useState } from 'react';
import { Package } from 'lucide-react';
import { Img } from '@/design/primitives/Image';
import { getLocalizedName } from '@/lib/localization';
import type { PosProduct } from '../views/PosView.parts';

/** Real product image, shared by the catalog and cart. No invented photos. */
export default function PosProductMedia({ product, compact = false }: { product: PosProduct; compact?: boolean }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const image = product.images?.find((source) => source.trim().length > 0);
  const hasImage = image && image !== failedSource;
  return (
    <span className={`posv-product-media${compact ? ' is-compact' : ''}`}>
      {hasImage ? <Img src={image} alt={getLocalizedName(product.name)} loading="lazy" onError={() => setFailedSource(image)} /> : <>
        <span className="posv-product-fallback" aria-hidden="true">{product.emoji || <Package size={compact ? 24 : 46} strokeWidth={1.5} />}</span>
        {!compact && <span className="posv-missing-photo">لا توجد صورة للمنتج</span>}
      </>}
    </span>
  );
}
