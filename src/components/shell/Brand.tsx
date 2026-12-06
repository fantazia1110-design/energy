'use client';

import Link from 'next/link';
import React from 'react';

/**
 * الشعار الموحّد للسايدبارات الثلاثة.
 * البنية واحدة (هيدر → مارك → عنوان/عنوان فرعي)، وكل ما يختلف بين
 * السايدبارات يُمرَّر كـ props حتى يبقى الـDOM والأنماط كما هي حرفيًا.
 */
export interface BrandProps {
  /** className للحاوية الخارجية (.sidebar-header في الحالات الثلاث) */
  headerClassName?: string;
  headerStyle?: React.CSSProperties;
  /** غيابه يعني <div> بدل <Link> — حالة TemplatesSidebar */
  href?: string;
  linkClassName?: string;
  markClassName?: string;
  markStyle?: React.CSSProperties;
  mark: React.ReactNode;
  /** SectionSidebar يخفي النص أثناء الطي */
  showCopy?: boolean;
  copyClassName?: string;
  titleClassName?: string;
  subtitleClassName?: string;
  /** لغة عنوان/العنوان الفرعي — يُمرَّر 'en' أو 'fr' للنصوص الإنجليزية/الفرنسية */
  lang?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** محتوى إضافي بعد الشعار داخل الهيدر (شارة القسم في SectionSidebar) */
  children?: React.ReactNode;
}

export function Brand({
  headerClassName = 'sidebar-header',
  headerStyle,
  href,
  linkClassName,
  markClassName,
  markStyle,
  mark,
  showCopy = true,
  copyClassName,
  titleClassName,
  subtitleClassName,
  lang,
  title = 'BRAVO',
  subtitle = 'Formula & Factory',
  children,
}: BrandProps) {
  const brand = (
    <>
      <div className={markClassName} style={markStyle}>{mark}</div>
      {showCopy && (
        <div className={copyClassName}>
          <h1 className={titleClassName} lang={lang}>{title}</h1>
          {subtitle && <p className={subtitleClassName} lang={lang}>{subtitle}</p>}
        </div>
      )}
    </>
  );

  return (
    <div className={headerClassName} style={headerStyle}>
      {href ? (
        <Link href={href} className={linkClassName}>{brand}</Link>
      ) : (
        <div className={linkClassName}>{brand}</div>
      )}
      {children}
    </div>
  );
}
