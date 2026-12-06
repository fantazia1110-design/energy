'use client';

import React from 'react';

/** حلّ ألوان --sc / --sc-light كما في PageHeader الأصلي — مصدر واحد للهيدر. */
export function resolveHeaderColors(color?: string, colorLight?: string): { sc: string; scLight: string } {
  const sc = color || 'var(--sc, var(--primary))';
  const scLight = colorLight || (color ? color : 'color-mix(in srgb, var(--sc, var(--primary)) 38%, white)');
  return { sc, scLight };
}

/** تدرّج الهيدر الموحّد (فاتح ← غامق). */
export function headerGradient(light: string, dark: string): string {
  return `linear-gradient(145deg, ${light}, ${dark})`;
}

export interface PageHeaderChromeProps {
  icon: React.ReactNode;
  sc: string;
  scLight: string;
  className?: string;
}

/** مربع أيقونة الهيدر — الـclassName نفسه يمرّره كل مستهلك. */
export function PageHeaderChrome({ icon, sc, scLight, className }: PageHeaderChromeProps) {
  /* قيمة مبنية على --sc نفسه (var(--sc, ...)) لا تُكتب inline على نفس العنصر:
     تعريف --sc بدلالة --sc يصنع دورة فيبطل المتغير ويضيع لون الوحدة الموروث
     (كان يطلّع مربع الأيقونة باهتًا في صفحات النماذج). نتركه يرث من الأب. */
  const selfRef = (v: string) => v.includes('var(--sc,') || v.includes('var(--sc)');
  const style = {
    ...(selfRef(sc) ? null : { '--sc': sc }),
    ...(selfRef(scLight) ? null : { '--sc-light': scLight }),
  } as React.CSSProperties;
  return (
    <div className={`${className} phc-auto-1`} style={style}>
      {icon}
    </div>
  );
}
