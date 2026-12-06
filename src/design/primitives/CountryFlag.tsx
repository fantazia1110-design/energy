'use client';
import { Img } from '@/design/primitives/Image';

import React from 'react';
import { currencyFlagCountry } from '@/lib/currencies';

/**
 * علم البلد (SVG) لعملة ما.
 * يستخدم ملفات SVG محلية في /public/flags كي يظهر العلم على كل الأنظمة
 * (إيموجي الأعلام لا يُعرض على ويندوز/كروم فيعرض بدله حروفاً).
 */
export default function CountryFlag({
  code,
  size = 20,
  rounded = true,
  title,
}: {
  code: string;
  size?: number;
  rounded?: boolean;
  title?: string;
}) {
  const cc = (currencyFlagCountry(code) || code?.slice(0, 2) || '').toLowerCase();
  // basePath: على معاينة GitHub Pages (/bravo-erp-preview) المسار المطلق /flags/.. يعطي 404
  const base = process.env.NEXT_PUBLIC_BASE_PATH || process.env.__NEXT_ROUTER_BASEPATH || '';
  const src = `${base}/flags/${cc}.svg`;
  return (
    <Img
      src={src}
      alt={title || `${code} flag`}
      title={title || (code ? `عملة ${code}` : undefined)}
      width={size}
      height={size * 0.75}
      loading="lazy"
      onError={(e) => {
        e.currentTarget.style.display = 'none';
      }}
      style={{
        borderRadius: rounded ? '20%' : 'var(--px-2)',
        objectFit: 'cover',
        display: 'inline-block',
        flexShrink: 0,
        boxShadow: '0 var(--px-1) var(--px-3) var(--flg-black-25)',
      }}
    />
  );
}

export { CountryFlag };