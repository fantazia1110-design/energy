'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, GraduationCap } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { loadSectionLearning, type LearningTab } from '@/lib/section-learning-loader.mjs';
import type { SectionId } from '@/config/sections';
import { AddButton, SectionTableCard, TableRowWithHover } from './SectionPage.parts';

const text = (value: unknown) => {
  if (typeof value === 'string') return value.trim() || '—';
  if (value && typeof value === 'object' && 'ar' in value) return text((value as { ar?: unknown }).ar);
  return '—';
};
export default function SectionLearningTab({ sectionId, color, colorLight, tab }: {
  sectionId: SectionId; color: string; colorLight: string; tab: LearningTab;
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Record<string, any>[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      setRows(null); setError(false);
      const data = await loadSectionLearning(tab, {signal: controller.signal});
      if (!controller.signal.aborted) setRows(data);
    })().catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [tab, attempt]);
  const academy = tab === 'academy', path = `/${sectionId}/${tab}`;
  return <SectionTableCard title={academy ? 'دروس الأكاديمية' : 'المكتبة'}
    subtitle="المحتوى المنشور مشترك بين الأقسام حاليًا، وليس مصنّفًا حسب القسم."
    icon={academy ? GraduationCap : BookOpen} sectionId={sectionId} color={color}
    actions={<AddButton label={academy ? 'فتح الأكاديمية' : 'فتح المكتبة'} href={path} color={color} colorLight={colorLight} />}>
    {error ? <div role="alert"><p>تعذّر تحميل المحتوى. حاول مرة أخرى.</p><Button type="button" onClick={() => setAttempt(n => n + 1)}>إعادة المحاولة</Button></div>
      : rows === null ? <p role="status">جاري تحميل المحتوى…</p>
      : rows.length === 0 ? <p>لا يوجد محتوى منشور حاليًا.</p>
      : <Table className="table"><THead><TR><TH>العنوان</TH><TH>التصنيف</TH><TH>{academy ? 'الوصول' : 'المؤلف'}</TH>{!academy && <TH>عدد الصفحات</TH>}</TR></THead>
        <TBody>{rows.map((row) => <TableRowWithHover key={row.id} color={color}
          {...(academy && typeof row.id === 'string' ? { onOpen: () => router.push(`${path}/${encodeURIComponent(row.id)}`) } : {})}>
          <TD>{text(row.title)}</TD><TD>{text(row.categoryName)}</TD><TD>{academy ? (row.isFree ? 'مجاني' : 'غير مجاني') : text(row.author)}</TD>
          {!academy && <TD>{Number.isFinite(Number(row.pageCount)) && row.pageCount != null ? row.pageCount : '—'}</TD>}
        </TableRowWithHover>)}</TBody></Table>}
  </SectionTableCard>;
}
