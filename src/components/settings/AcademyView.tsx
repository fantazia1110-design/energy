'use client';
import StatRow from '@/design/primitives/StatRow';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { moduleCssVars, getSectionFromPathname } from '@/config/sections';
import { Search, GraduationCap, PlayCircle, BookOpen, CheckCircle, Pencil, Plus, Trash2, Check, X, ChevronLeft } from 'lucide-react';
import { t } from '@/lib/localization';
import { useFormat } from '@/lib/use-format';
import { usePermissions } from '@/lib/use-permissions';
import { StatusBadge } from '@/design/primitives/Badge';
import { TextField, Textarea } from '@/design/primitives/Field';
import Select from '@/design/primitives/field/Select';
import { Switch } from '@/design/primitives/field/ChoiceFields';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import PageHeader from '@/components/shell/PageHeader';
import Modal from '@/design/primitives/overlay/Modal';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import { useToast } from '@/design/primitives/feedback/Toast';
import { BKV_COLORS } from '@/design/palette/screens/settings';
import { createTopic, sendJson, useApiRows, useTopics, type LocalizedText } from '@/lib/use-academy-data';
import { CardShell, StatCard } from '@/design/primitives/Card';
import EmptyState from '@/design/primitives/feedback/EmptyState';

export interface AcademyLesson {
  id: string;
  categoryId: string | null;
  categoryName: LocalizedText | null;
  title: LocalizedText;
  introduction: LocalizedText | null;
  materialsDescription: LocalizedText | null;
  manufacturingSteps: LocalizedText | null;
  temperature: string | null;
  mixingTime: string | null;
  targetPh: string | null;
  commonMistakes: LocalizedText | null;
  tips: LocalizedText | null;
  safetyInstructions: LocalizedText | null;
  videoUrl: string | null;
  isPublished: boolean;
  isFree: boolean;
}

const COMPLETED_KEY = 'bravo_academy_completed_v1';
function readCompleted(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(COMPLETED_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface Draft {
  title: string; categoryId: string; newTopic: string; introduction: string; materialsDescription: string;
  manufacturingSteps: string; temperature: string; mixingTime: string; targetPh: string;
  commonMistakes: string; tips: string; safetyInstructions: string; videoUrl: string;
  isFree: boolean; isPublished: boolean;
}
const emptyDraft = (): Draft => ({
  title: '', categoryId: '', newTopic: '', introduction: '', materialsDescription: '', manufacturingSteps: '',
  temperature: '', mixingTime: '', targetPh: '', commonMistakes: '', tips: '', safetyInstructions: '',
  videoUrl: '', isFree: true, isPublished: false,
});
const draftFrom = (l: AcademyLesson): Draft => ({
  title: l.title?.ar ?? '', categoryId: l.categoryId ?? '', newTopic: '',
  introduction: l.introduction?.ar ?? '', materialsDescription: l.materialsDescription?.ar ?? '',
  manufacturingSteps: l.manufacturingSteps?.ar ?? '', temperature: l.temperature ?? '',
  mixingTime: l.mixingTime ?? '', targetPh: l.targetPh ?? '', commonMistakes: l.commonMistakes?.ar ?? '',
  tips: l.tips?.ar ?? '', safetyInstructions: l.safetyInstructions?.ar ?? '', videoUrl: l.videoUrl ?? '',
  isFree: l.isFree, isPublished: l.isPublished,
});

export default function AcademyView() {
  const pathname = usePathname();
  const section = getSectionFromPathname(pathname);
  const basePath = section ? section.basePath : '';
  const toast = useToast();
  const fmt = useFormat();
  const perms = usePermissions();
  const canCreate = perms.can('academy:create');
  const canEdit = perms.can('academy:edit');
  const canDelete = perms.can('academy:delete');
  const manage = canEdit;

  const { rows: lessons, loading, error, refresh } = useApiRows<AcademyLesson>(
    `/api/academy/lessons${manage ? '?manage=1' : ''}`,
  );
  const { topics, refresh: refreshTopics } = useTopics();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Draft>(emptyDraft());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AcademyLesson | null>(null);
  const [completed] = useState<string[]>(() => readCompleted());

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setForm((f) => ({ ...f, [k]: v }));

  const usedTopics = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const l of lessons) {
      if (!l.categoryId || !l.categoryName?.ar) continue;
      const cur = map.get(l.categoryId) ?? { id: l.categoryId, name: l.categoryName.ar, count: 0 };
      cur.count += 1;
      map.set(l.categoryId, cur);
    }
    return [...map.values()];
  }, [lessons]);

  const filtered = lessons.filter((l) => {
    if (selectedCategory && l.categoryId !== selectedCategory) return false;
    const q = searchQuery.trim();
    if (!q) return true;
    return (l.title?.ar ?? '').includes(q) || (l.introduction?.ar ?? '').includes(q);
  });

  const openAdd = () => { setForm(emptyDraft()); setEditingId(null); setModalOpen(true); };
  const openEdit = (l: AcademyLesson) => { setForm(draftFrom(l)); setEditingId(l.id); setModalOpen(true); };

  const save = async () => {
    if (!form.title.trim()) { toast.error('عنوان الدرس مطلوب'); return; }
    setSaving(true);
    let categoryId = form.categoryId || null;
    if (form.newTopic.trim()) {
      categoryId = await createTopic(form.newTopic);
      if (!categoryId) { setSaving(false); toast.error('تعذّر إضافة التصنيف'); return; }
      refreshTopics();
    }
    const { newTopic: _n, ...rest } = form;
    void _n;
    const res = await sendJson(
      editingId ? `/api/academy/lessons/${editingId}` : '/api/academy/lessons',
      editingId ? 'PUT' : 'POST',
      { ...rest, categoryId },
    );
    setSaving(false);
    if (!res.ok) { toast.error('تعذّر الحفظ', res.error); return; }
    toast.success(editingId ? 'تم تعديل الدرس' : 'تمت إضافة الدرس');
    setModalOpen(false);
    refresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await sendJson(`/api/academy/lessons/${deleteTarget.id}`, 'DELETE');
    if (!res.ok) { toast.error('تعذّر الحذف', res.error); return; }
    toast.success('تم حذف الدرس');
    setDeleteTarget(null);
    refresh();
  };

  const togglePublish = async (l: AcademyLesson) => {
    const res = await sendJson(`/api/academy/lessons/${l.id}`, 'PUT', {
      ...draftFrom(l), categoryId: l.categoryId, isPublished: !l.isPublished,
    });
    if (!res.ok) { toast.error('تعذّر التحديث', res.error); return; }
    toast.success(l.isPublished ? 'الدرس رجع مسودة' : 'تم نشر الدرس');
    refresh();
  };

  const stats = [
    { label: 'درس متاح', value: lessons.filter((l) => l.isPublished).length, cls: 'text-[var(--sc)]' },
    { label: 'درس مكتمل', value: lessons.filter((l) => completed.includes(l.id)).length, cls: 'text-[color:var(--sys-success-text)]' },
    { label: 'درس مجاني', value: lessons.filter((l) => l.isFree).length, cls: 'text-[color:var(--sys-info-text)]' },
    { label: 'تصنيف', value: usedTopics.length, cls: 'text-[color:var(--sys-brand)]' },
  ];

  return (
    <div data-section="academy" style={moduleCssVars('academy')}>
      <PageHeader
        icon={<GraduationCap />}
        title={t('academy.title')}
        subtitle="تعلم صناعة المنظفات ومستحضرات التجميل والعطور والصابون خطوة بخطوة"
        actions={canCreate ? (
          <HeaderActionButton label="إضافة درس" icon={<Plus size={20} />} color={BKV_COLORS.violet600} colorLight={BKV_COLORS.violet400} index={0} onClick={openAdd} />
        ) : undefined}
      />

      <StatRow>
        {stats.map((s, i) => {
          const tone = [
            { c: BKV_COLORS.violet600, l: BKV_COLORS.violet400, icon: <PlayCircle size={20} /> },
            { c: BKV_COLORS.green600, l: BKV_COLORS.green400, icon: <CheckCircle size={20} /> },
            { c: BKV_COLORS.violet600, l: BKV_COLORS.violet400, icon: <BookOpen size={20} /> },
            { c: BKV_COLORS.amber600, l: BKV_COLORS.amber400, icon: <GraduationCap size={20} /> },
          ][i];
          return <StatCard key={s.label} label={s.label} value={fmt.number(s.value, 0)} icon={tone.icon} index={i} />;
        })}
      </StatRow>

      {usedTopics.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">التصنيفات</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {usedTopics.map((c) => (
              <Button
                bare
                key={c.id}
                className={`card card-body text-center flex flex-col items-center transition-all ${selectedCategory === c.id ? 'ring-2 ring-[var(--sc)] bg-[color:var(--sys-info-soft)]' : 'hover:shadow-md'}`}
                onClick={() => setSelectedCategory(selectedCategory === c.id ? null : c.id)}
              >
                <p className="font-medium">{c.name}</p>
                <p className="text-sm text-[var(--text-muted)]">{fmt.number(c.count, 0)} درس</p>
              </Button>
            ))}
          </div>
        </div>
      )}

      <CardShell className="mb-6">
        <div className="card-body">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={20} />
              <TextField bare placeholder="ابحث عن درس..." className="pr-10" value={searchQuery} onChange={setSearchQuery} />
            </div>
            {selectedCategory && (
              <Button variant="outline" bare onClick={() => setSelectedCategory(null)}>إظهار الكل</Button>
            )}
          </div>
        </div>
      </CardShell>

      <div data-tabs-slot className="tabs-slot" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((lesson) => (
          <div key={lesson.id} className="card group overflow-hidden hover:shadow-lg transition-shadow">
            <Link href={`${basePath}/academy/${lesson.id}`} className="block">
              <div className="h-40 bg-gradient-to-br from-[color:var(--sys-info)] to-[color:var(--sys-brand)] flex items-center justify-center relative">
                <GraduationCap size={64} className="text-[color:var(--sys-surface)] opacity-30" />
                <div className="absolute top-3 left-3 flex gap-2">
                  {lesson.isFree ? <StatusBadge label="مجاني" tone="green" /> : <StatusBadge label="مدفوع" tone="indigo" />}
                  {!lesson.isPublished && <StatusBadge label="مسودة" tone="amber" />}
                </div>
                {completed.includes(lesson.id) && (
                  <div className="absolute top-3 right-3"><CheckCircle className="text-[color:var(--sys-success-text)]" size={24} /></div>
                )}
                <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-[color:color-mix(in_srgb,var(--sys-text)_30%,transparent)] transition-opacity pointer-events-none" aria-hidden="true">
                  <PlayCircle className="text-[color:var(--sys-surface)]" size={48} aria-hidden />
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-lg leading-tight mb-2">{lesson.title?.ar}</h3>
                {lesson.categoryName?.ar && <StatusBadge label={lesson.categoryName.ar} tone="blue" />}
                {lesson.introduction?.ar && (
                  <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">{lesson.introduction.ar}</p>
                )}
                <div className="flex items-center justify-end mt-3 pt-3 border-t border-[var(--border)]">
                  <span className="flex items-center gap-1 text-[var(--sc)]">عرض الدرس<ChevronLeft size={16} /></span>
                </div>
              </div>
            </Link>
            {(canEdit || canDelete) && (
              <div className="flex gap-2 px-4 pb-4">
                {canEdit && (
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(lesson)}><Pencil size={16} />تعديل</Button>
                )}
                {canEdit && (
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => void togglePublish(lesson)}>
                    {lesson.isPublished ? 'إلغاء النشر' : 'نشر'}
                  </Button>
                )}
                {canDelete && (
                  <Button variant="outline" size="sm" ariaLabel="حذف الدرس" onClick={() => setDeleteTarget(lesson)}><Trash2 size={16} /></Button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {error && (
        <EmptyState
          className="py-12"
          icon={null}
          title="تعذّر تحميل الدروس"
          description="تأكد من اتصال قاعدة البيانات ثم أعد المحاولة"
          descriptionVariant="spaced"
        />
      )}
      {!error && !loading && filtered.length === 0 && (
        <EmptyState
          className="py-12"
          icon={<BookOpen />}
          title={lessons.length === 0 ? 'لا توجد دروس بعد' : 'لا توجد دروس مطابقة'}
          description={
            lessons.length === 0
              ? canCreate ? 'اضغط «إضافة درس» لإضافة أول درس' : 'لم تُضف دروس حتى الآن'
              : 'جرب البحث بكلمات مختلفة أو اختر تصنيف آخر'
          }
          descriptionVariant="spaced"
        />
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'تعديل درس' : 'إضافة درس'}
        subtitle="العنوان والمحتوى وحالة النشر"
        icon={GraduationCap}
        size="full"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton label={saving ? 'جارٍ الحفظ...' : 'حفظ الدرس'} icon={<Check size={20} />} color={BKV_COLORS.violet600} colorLight={BKV_COLORS.violet400} index={0} onClick={() => void save()} disabled={saving} />
            <HeaderActionButton label="إلغاء" icon={<X size={20} />} color={BKV_COLORS.red600} colorLight={BKV_COLORS.red100} index={1} onClick={() => setModalOpen(false)} />
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          <div className="sm:col-span-2"><TextField label="عنوان الدرس" required value={form.title} onChange={(v) => set('title', v)} /></div>
          <Select
            label="التصنيف"
            placeholder="بدون تصنيف"
            options={[{ value: '', label: 'بدون تصنيف' }, ...topics.map((x) => ({ value: x.id, label: x.name }))]}
            value={form.categoryId}
            onChange={(v) => set('categoryId', v)}
          />
          <TextField label="أو أضف تصنيفاً جديداً" value={form.newTopic} onChange={(v) => set('newTopic', v)} />
          <div className="sm:col-span-2"><Textarea label="مقدمة الدرس" rows={3} value={form.introduction} onChange={(v) => set('introduction', v)} /></div>
          <div className="sm:col-span-2"><Textarea label="المواد المستخدمة" rows={3} value={form.materialsDescription} onChange={(v) => set('materialsDescription', v)} /></div>
          <div className="sm:col-span-2"><Textarea label="خطوات التصنيع" rows={5} value={form.manufacturingSteps} onChange={(v) => set('manufacturingSteps', v)} /></div>
          <TextField label="درجة الحرارة" value={form.temperature} onChange={(v) => set('temperature', v)} />
          <TextField label="زمن الخلط" value={form.mixingTime} onChange={(v) => set('mixingTime', v)} />
          <TextField label="الأس الهيدروجيني المستهدف (pH)" value={form.targetPh} onChange={(v) => set('targetPh', v)} />
          <TextField label="رابط الفيديو" value={form.videoUrl} onChange={(v) => set('videoUrl', v)} />
          <Textarea label="أخطاء شائعة" rows={3} value={form.commonMistakes} onChange={(v) => set('commonMistakes', v)} />
          <Textarea label="نصائح" rows={3} value={form.tips} onChange={(v) => set('tips', v)} />
          <div className="sm:col-span-2"><Textarea label="تعليمات السلامة" rows={3} value={form.safetyInstructions} onChange={(v) => set('safetyInstructions', v)} /></div>
          <Switch label="درس مجاني" checked={form.isFree} onChange={(v) => set('isFree', v)} />
          <Switch label="منشور (يظهر لكل المستخدمين)" checked={form.isPublished} onChange={(v) => set('isPublished', v)} />
        </div>
      </Modal>

      <DeleteConfirm
        isOpen={!!deleteTarget}
        title="حذف درس"
        headline={`«${deleteTarget?.title?.ar ?? ''}»`}
        effect="الدرس هيتحذف من الأكاديمية نهائياً."
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
