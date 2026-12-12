'use client';

import React, { useSyncExternalStore } from 'react';
import { Check, LayoutGrid } from 'lucide-react';
import CategoryFilterStrip from '@/design/primitives/CategoryFilterStrip';
import { Button } from '@/design/primitives/Button';
import {
  FILTER_CATEGORIES,
  FILTER_DESIGNS,
  FILTER_DESIGN_COUNT,
  FILTER_DESIGN_STORAGE_KEY,
  type FilterCategory,
} from '@/config/category-filter';

function subscribeDesign(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FILTER_DESIGN_STORAGE_KEY) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('bravo:filter-design-changed', onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('bravo:filter-design-changed', onChange);
  };
}

function getDesignSnapshot(): number {
  try {
    const raw = window.localStorage.getItem(FILTER_DESIGN_STORAGE_KEY);
    const n = raw ? parseInt(raw, 10) : 9;
    return FILTER_DESIGNS.some((d) => d.id === n) ? n : (FILTER_DESIGNS[0]?.id ?? 9);
  } catch {
    return FILTER_DESIGNS[0]?.id ?? 9;
  }
}

const getServerDesignSnapshot = () => FILTER_DESIGNS[0]?.id ?? 9;

/** التصميم المختار حالياً — يُحفظ محلياً ليُستخدم في فلتر الأقسام */
export function useSectionFilterDesign() {
  const design = useSyncExternalStore(
    subscribeDesign,
    getDesignSnapshot,
    getServerDesignSnapshot,
  );

  const setDesign = (n: number) => {
    const safe = FILTER_DESIGNS.some((d) => d.id === n) ? n : (FILTER_DESIGNS[0]?.id ?? 9);
    try {
      window.localStorage.setItem(FILTER_DESIGN_STORAGE_KEY, String(safe));
      window.dispatchEvent(new Event('bravo:filter-design-changed'));
    } catch {
      /* ignore */
    }
  };

  return { design, setDesign };
}

interface SectionImageFilterProps {
  design: number;
  value: string;
  onChange: (id: string) => void;
  categories?: FilterCategory[];
  showResult?: boolean;
}

/** All category filters use one shared strip; legacy design ids are retained for compatibility. */
export function SectionImageFilter({ value, onChange, categories = FILTER_CATEGORIES }: SectionImageFilterProps) {
  return <CategoryFilterStrip options={categories.map(c => ({ id:c.id, label:c.label, count:c.count, image:c.image }))} value={value} onChange={onChange} />;
}

/** معرض التصاميم العشرة — يظهر داخل قسم العطور، ورقم كل تصميم ظاهر للمستخدم */
export default function SectionFilterGallery({
  title = 'تصاميم فلتر الأقسام',
}: {
  title?: string;
}) {
  const { design: chosen, setDesign } = useSectionFilterDesign();
  const [active, setActive] = React.useState<Record<number, string>>(() =>
    Object.fromEntries(FILTER_DESIGNS.map((d) => [d.id, 'all'])),
  );

  return (
    <div className="sfg-root">
      <header className="sfg-hero">
        <span className="sfg-hero-icon">
          <LayoutGrid size={22} />
        </span>
        <div>
          <h2>{title}</h2>
          <p>التصميم المختار لفلتر التركيبات حسب القسم؛ كل قسم له صورة واضحة واسمه وعدّاده.</p>
        </div>
        <span className="sfg-hero-badge">{String(chosen).padStart(2, '0')}</span>
      </header>

      <div className="sfg-grid">
        {FILTER_DESIGNS.map((d) => (
          <section
            key={d.id}
            className={`sfg-card${chosen === d.id ? ' is-chosen' : ''}`}
            data-design={d.id}
          >
            <div className="sfg-card-head">
              <span className="sfg-num">{String(d.id).padStart(2, '0')}</span>
              <div className="sfg-card-title">
                <h3>{d.title}</h3>
                <p>{d.desc}</p>
              </div>
              <Button
                bare
                type="button"
                className={`sfg-choose${chosen === d.id ? ' is-chosen' : ''}`}
                onClick={() => setDesign(d.id)}
              >
                {chosen === d.id ? (
                  <>
                    <Check size={15} /> مختار
                  </>
                ) : (
                  'اختيار'
                )}
              </Button>
            </div>
            <div className="sfg-card-body">
              <SectionImageFilter
                design={d.id}
                value={active[d.id] ?? 'all'}
                onChange={(id) => setActive((prev) => ({ ...prev, [d.id]: id }))}
              />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// تصدير اسمي موازي للاسم الافتراضي — يصلح استيراد FormulasView.tsx للصيغة { SectionFilterGallery }
export { SectionFilterGallery };
