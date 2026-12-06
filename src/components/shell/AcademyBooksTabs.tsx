'use client';

import { usePathname } from 'next/navigation';
import React from 'react';
import PageTabs from '@/design/primitives/PageTabs';
import { GraduationCap, BookOpen } from 'lucide-react';

/** تبويبات «الكورسات والكتب»: صفحتين تحت مدخل واحد في القائمة، نفس المسارات القديمة. */
export default function AcademyBooksTabs() {
  const pathname = usePathname() || '';
  const m = pathname.match(/^(.*?)\/(academy|books)(?:\/|$)/);
  const base = m ? m[1] : '';
  const current = m ? m[2] : 'academy';
  return (
    <PageTabs
      active={current}
      ariaLabel="الكورسات والكتب"
      tabs={[
        { key: 'academy', label: 'الكورسات', href: `${base}/academy`, icon: <GraduationCap size={18} /> },
        { key: 'books', label: 'الكتب الرقمية', href: `${base}/books`, icon: <BookOpen size={18} /> },
      ]}
    />
  );
}
