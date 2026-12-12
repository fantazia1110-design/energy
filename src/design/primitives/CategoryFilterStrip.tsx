'use client';

import React, { useId, useRef } from 'react';
import { ChevronLeft, ChevronRight, Layers3 } from 'lucide-react';
import { Img } from '@/design/primitives/Image';
import { formatNumber } from '@/lib/utils';

export interface CategoryFilterOption { id: string; label: string; count: number; image?: string }

/** Shared RTL/LTR category filter: native touch scrolling, mouse dragging and keyboard buttons. */
export default function CategoryFilterStrip({ options, value, onChange, title = 'تصفية حسب القسم' }: {
  options: CategoryFilterOption[];
  value: string;
  onChange: (id: string) => void;
  title?: string;
}) {
  const id = useId();
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, scroll: 0, active: false, moved: false });
  function scrollBy(amount: number) { rail.current?.scrollBy({ left: amount, behavior: 'smooth' }); }
  return (
    <section className="category-strip" aria-label={title} data-category-template="standard">
      <div className="category-strip-heading">
        <h2><Layers3 size={18} aria-hidden="true" />{title}</h2>
        <div className="category-strip-tools">
          <span>اسحب لعرض الأقسام</span>
          <button type="button" aria-label="تمرير الأقسام لليمين" aria-controls={id} onClick={() => scrollBy(260)}><ChevronRight size={18} /></button>
          <button type="button" aria-label="تمرير الأقسام لليسار" aria-controls={id} onClick={() => scrollBy(-260)}><ChevronLeft size={18} /></button>
        </div>
      </div>
      <div id={id} ref={rail} className="category-strip-rail" role="group" aria-label={title}
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse' || event.button !== 0) return;
          drag.current = { x: event.clientX, scroll: event.currentTarget.scrollLeft, active: true, moved: false };
        }}
        onPointerMove={(event) => {
          if (!drag.current.active) return;
          const delta = event.clientX - drag.current.x;
          if (Math.abs(delta) > 6) {
            drag.current.moved = true;
            event.currentTarget.scrollLeft = drag.current.scroll - delta;
          }
        }}
        onPointerUp={() => { drag.current.active = false; }}
        onPointerLeave={() => { drag.current.active = false; }}
        onPointerCancel={() => { drag.current.active = false; }}
        onClickCapture={(event) => { if (drag.current.moved) { event.preventDefault(); event.stopPropagation(); drag.current.moved = false; } }}
      >
        {options.map(option => (
          <button key={option.id} type="button" className="category-strip-option" aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            onFocus={event => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })}>
            <span className="category-strip-image" aria-hidden="true">
              <Img src={option.image || '/images/category-filters/formula.svg'} alt="" width={64} height={64} draggable={false} />
            </span>
            <span className="category-strip-info">
              <span className="category-strip-label">{option.label}</span>
              <span className="category-strip-meta"><span className="category-strip-count">{formatNumber(option.count, 0)}</span><span>عنصر</span></span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
