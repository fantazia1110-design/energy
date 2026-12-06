'use client';

import React, { useSyncExternalStore } from 'react';
import { Check, LayoutGrid } from 'lucide-react';
import { Img } from '@/design/primitives/Image';
import { Button } from '@/design/primitives/Button';
import { CountText } from '@/design/primitives/Text';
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

/** يبني أسماء الأصناف اللونية لقسم واحد (التوكنز في ملف الأنماط) */
function catClasses(c: FilterCategory, extra = ''): string {
  const countTone = c.count <= 1 ? 'sfg-one' : 'sfg-many';
  return `sfg-cat-${c.tone} ${countTone}${extra ? ` ${extra}` : ''}`;
}

/**
 * فلتر «تصفية حسب القسم» بصور واضحة لكل قسم.
 * الشكل مختلف تماماً حسب رقم التصميم (1..10) — التنسيق في category-filter-gallery.css.
 */
export function SectionImageFilter({
  design,
  value,
  onChange,
  categories = FILTER_CATEGORIES,
  showResult = true,
}: SectionImageFilterProps) {
  const active = categories.find((c) => c.id === value) ?? categories[0];

  return (
    <div className="sfg-filter" data-style={design}>
      <div className="sfg-items">
        {categories.map((c) => (
          <Button
            bare
            key={c.id}
            type="button"
            className={`sfg-item ${catClasses(c, value === c.id ? 'is-active' : '')}`}
            ariaPressed={value === c.id}
            title={`${c.label} — ${c.count} تركيبة`}
            onClick={() => onChange(c.id)}
          >
            <span className="sfg-img">
              <Img src={c.image} alt={c.label} width={72} height={72} />
            </span>
            <span className="sfg-name">{c.label}</span>
            <span className="sfg-count"><CountText value={c.count} /></span>
          </Button>
        ))}
      </div>

      {showResult && (
        <div className={`sfg-result ${catClasses(active)}`}>
          <span className="sfg-result-img">
            <Img src={active.image} alt="" width={40} height={40} />
          </span>
          <span>
            عرض <b><CountText value={active.count} /></b> تركيبة في «{active.label}»
          </span>
        </div>
      )}
    </div>
  );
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
