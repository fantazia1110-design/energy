'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';

/**
 * نص يضبط حجمه تلقائيًا ليتسع داخل إطاره — للأرقام الكبيرة جدًا.
 * يقلّص الخط بخطوات من `base` إلى `min` حتى يتسع النص دون أي قص.
 * (tabular-nums + nowrap — الأرقام لا تُقص أبدًا مهما كبرت)
 */
export default function AutoFitText({
  text,
  base = 1.5,
  min = 0.55,
  step = 0.07,
  className,
  style,
}: {
  text: string;
  /** الحجم الابتدائي بالـ rem */
  base?: number;
  /** أصغر حجم يسمح به */
  min?: number;
  step?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState(base);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let size = base;
    el.style.fontSize = `${size}rem`;
    let guard = 0;
    while (el.scrollWidth > el.clientWidth && size > min && guard < 48) {
      size = Math.max(min, size - step);
      el.style.fontSize = `${size}rem`;
      guard += 1;
    }
    setFontSize(size);
  }, [text, base, min, step]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        width: '100%',
        fontSize: `${fontSize}rem`,
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
        textAlign: 'center',
        overflow: 'hidden',
        lineHeight: 1.25,
      }}
    >
      {text}
    </div>
  );
}
