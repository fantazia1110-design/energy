'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  PlayCircle,
} from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { Button } from '@/design/primitives/Button';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import type { AcademyLesson } from '@/components/settings/AcademyView';
import { usePermissions } from '@/lib/use-permissions';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CardShell } from '@/design/primitives/Card';

const completedKey = 'bravo_academy_completed_v1';

function readCompleted(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(completedKey) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function AcademyLessonView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id: string;
}) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const perms = usePermissions();
  const manage = perms.can('academy:edit');
  const [lesson, setLesson] = useState<AcademyLesson | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/academy/lessons/${id}${manage ? '?manage=1' : ''}`, { cache: 'no-store' });
        if (res.status === 404 || res.status === 400) { if (alive) setState('missing'); return; }
        const json = await res.json();
        if (!res.ok || !json?.success) throw new Error('bad');
        if (alive) { setLesson(json.data as AcademyLesson); setState('ready'); }
      } catch {
        if (alive) setState('error');
      }
    })();
    return () => { alive = false; };
  }, [id, manage]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCompleted(readCompleted().includes(id));
  }, [id]);

  const markCompleted = () => {
    const list = readCompleted();
    const next = list.includes(id) ? list : [...list, id];
    try {
      window.localStorage.setItem(completedKey, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setCompleted(true);
  };

  const header = (
    <PageHeader
      icon={<BookOpen />}
      title={lesson?.title?.ar || 'الدرس'}
      subtitle={lesson?.categoryName?.ar || 'محتوى الدرس'}
      actions={
        <ButtonLink variant="back" href={`${base}/academy`} >
          <ArrowRight size={18} />
          رجوع للأكاديمية
        </ButtonLink>
      }
    />
  );

  if (state !== 'ready' || !lesson) {
    return (
      <div data-section="academy" style={moduleCssVars('academy')}>
        {header}
        <CardShell className="card-body text-center py-16">
          <p className="text-lg font-extrabold mb-2">
            {state === 'loading' ? 'جارٍ التحميل...' : state === 'error' ? 'تعذّر تحميل الدرس' : 'الدرس غير موجود'}
          </p>
          <ButtonLink variant="primary" href={`${base}/academy`} className="mt-4">
            رجوع للأكاديمية
          </ButtonLink>
        </CardShell>
      </div>
    );
  }

  const sections: { title: string; text?: string }[] = [
    { title: 'عن الدرس', text: lesson.introduction?.ar },
    { title: 'المواد المستخدمة', text: lesson.materialsDescription?.ar },
    { title: 'خطوات التصنيع', text: lesson.manufacturingSteps?.ar },
    { title: 'أخطاء شائعة', text: lesson.commonMistakes?.ar },
    { title: 'نصائح', text: lesson.tips?.ar },
    { title: 'تعليمات السلامة', text: lesson.safetyInstructions?.ar },
  ].filter((x) => x.text);
  const facts = [
    ['درجة الحرارة', lesson.temperature],
    ['زمن الخلط', lesson.mixingTime],
    ['pH المستهدف', lesson.targetPh],
  ].filter((x): x is [string, string] => !!x[1]);

  return (
    <div data-section="academy" style={moduleCssVars('academy')}>
      {header}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <FormCard title="محتوى الدرس" icon={PlayCircle}>
            {lesson.videoUrl && (
              <div className="mb-4">
                <Button variant="secondary" icon={<PlayCircle size={18} />} onClick={() => window.open(lesson.videoUrl as string, '_blank', 'noopener')}>
                  فتح فيديو الدرس
                </Button>
              </div>
            )}
            {sections.length === 0 && (
              <p className="font-bold text-[color:var(--sys-text-2)]">لم يُضف محتوى نصي لهذا الدرس بعد.</p>
            )}
            {sections.map((sec) => (
              <div key={sec.title} className="mt-4 first:mt-0 space-y-2">
                <h3 className="text-lg font-extrabold">{sec.title}</h3>
                <p className="text-[color:var(--sys-text-2)] font-bold leading-7 whitespace-pre-line">{sec.text}</p>
              </div>
            ))}
          </FormCard>
        </div>

        <div className="space-y-5">
          <FormCard title="بيانات الدرس" icon={BookOpen}>
            <div className="space-y-3 text-sm">
              {facts.map(([label, value]) => (
                <div key={label} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[color:var(--sys-text-2)] font-bold">{label}</span>
                  <span className="break-words font-extrabold">{value}</span>
                </div>
              ))}
              <div className="flex items-center justify-between">
                <span className="text-[color:var(--sys-text-2)] font-bold">النوع</span>
                <StatusBadge status="draft" label={lesson.isFree ? 'مجاني' : 'مدفوع'} />
              </div>
              {!lesson.isPublished && (
                <div className="flex items-center justify-between">
                  <span className="text-[color:var(--sys-text-2)] font-bold">النشر</span>
                  <StatusBadge status="draft" label="مسودة" />
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[color:var(--sys-text-2)] font-bold">الحالة</span>
                <StatusBadge status={completed ? 'completed' : 'planned'} />
              </div>
              <Button variant="primary"
                bare
                type="button"
                className="w-full mt-2"
                onClick={markCompleted}
                disabled={completed}
              >
                <CheckCircle2 size={17} />
                {completed ? 'تم إكمال الدرس' : 'تحديد كمكتمل'}
              </Button>
            </div>
          </FormCard>

          <FormCard title="تطبيق عملي" icon={FlaskConical}>
            <p className="text-sm font-bold text-[color:var(--sys-text-2)] mb-3">
              جرّب ما تعلمته داخل البرنامج مباشرة.
            </p>
            <div className="flex flex-col gap-2">
              <ButtonLink variant="secondary" href={`${base}/formulas`} >
                التركيبات
              </ButtonLink>
              <ButtonLink variant="secondary" href={`${base}/raw-materials`} >
                المواد الخام
              </ButtonLink>
              <ButtonLink variant="secondary" href={`${base}/formula-lab`} >
                مختبر التركيبات
              </ButtonLink>
            </div>
          </FormCard>
        </div>
      </div>
    </div>
  );
}
