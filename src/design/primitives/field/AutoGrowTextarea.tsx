'use client';

import React, { useEffect, useRef, type TextareaHTMLAttributes } from 'react';

/** حقل بياخد ارتفاعه أوتوماتيك حسب المحتوى */
export default function AutoGrowTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  useEffect(fit, [props.value]);

  return <textarea ref={ref} onInput={fit} {...props} />;
}
