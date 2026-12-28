'use client';
import Link from 'next/link';
import React from 'react';
/* ═══ settings المركزي — ملفات مدموجة في settings.tsx (بانر باسم كل ملف أصلي). ═══ */

import { AlertTriangle, Archive, Bell, BookOpen, Boxes, Building, Building2, Calculator, Check, CheckCircle, CheckCircle2, ChevronDown, ChevronLeft, Coins, Database, Download, Droplets, Eye, FileMinus2, FilePen, FileSymlink, FlaskConical, GitCommitHorizontal, Globe, Globe2, GraduationCap, GripVertical, HardDrive, Hash, History, Image as ImageIcon, Info, Layers, ListTree, Loader2, type LucideIcon, Mail, MapPin, MonitorSmartphone, Package, Palette, Pencil, Percent, Phone, PlayCircle, Plus, Receipt, RefreshCw, RotateCcw, Ruler, Save, Search, Settings, Shield, ShieldCheck, Smartphone, Star, Trash2, TrendingDown, TrendingUp, UserPlus, Users, Weight, X, XCircle } from 'lucide-react';
import { useDesign, useSettings } from '@/components/providers';
import { PageHeader } from '@/components/shell';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSectionFromPathname, moduleCssVars } from '@/config/sections';
import { ControlCenter } from '@/design/control';
import { BKV_COLORS } from '@/design/palette/screens/core';
import { Button, CardShell, Checkbox, ColorInput, ColorPickerField, CountryFlag, DateTimePicker, DeleteConfirm, EmptyState, FileInput, HeaderActionButton, Img, Modal, MoneyAmount, NumberField, RangeInput, SearchField, Select, StatCard, StatRow, StatusBadge, Switch, TBody, TD, TH, THead, TR, Table, TablePagination, TextField, Textarea, Icon3DGlyph, useFocusTrap, useToast } from '@/design/primitives';
import { Field, FieldIcon, P, PALETTE_USAGE, type PaletteKey } from '@/design/system';
import { type ButtonScale, applyButtonScale, saveButtonScale, formatFactor__currencies } from '@/lib/core';
import { getCsrfToken, putSetting } from '@/lib/core';
import { type ColorSourceOverrides, applyColorSource, clearColorSource, loadColorSource, saveColorSource } from '@/lib/core';
import { type CurrencyOption, DEFAULT_CURRENCIES, DEFAULT_CURRENCY_SYMBOL, baseCurrencyOf, currencyById, formatFactor, getProgramCurrencyCode, refresh, saveCurrencies, setBaseCurrency, setProgramCurrencyCode, syncCurrenciesToDb } from '@/lib/core';
import { setCurrencyStyle, useCurrencyStyle } from '@/lib/core';
import { applyDensity, loadDensity, saveDensity } from '@/lib/core';
import { DEFAULT_THEME } from '@/lib/core';
import { type DateFormatId, formatDateTime, formatNumber, setDateFormat as setGlobalDateFormat } from '@/lib/core';
import { type DisplayMode, useDisplayMode } from '@/lib/core';
import { applyFontScale, loadFontScale, saveFontScale } from '@/lib/core';
import { type LocalizedText, createTopic, sendJson, useApiRows, useFormat, usePermissions, useTopics } from '@/lib/hooks';
import { DEFAULT_INVOICE_PRINT_SETTINGS, INVOICE_PRINT_SETTING_KEY, type InvoicePrintSettings, normalizeInvoicePrintSettings } from '@/lib/core';
import { t } from '@/lib/core';
import { MATERIAL_NAME_FIELDS, MATERIAL_NAME_LABELS, MATERIAL_NAME_PRESETS, type MaterialNameField, matchedPreset } from '@/lib/core';
import { DEFAULT_UNITS, type MeasurementUnit, UNIT_CATEGORY_LABELS, UNIT_CATEGORY_ORDER, type UnitCategory, baseUnitOf, effectiveFactor, formatFactor as formatFactor__UnitsManagerView, getUnits, initUnits, saveUnits, syncUnitsToDb, unitById } from '@/lib/core';
import { DEFAULT_NOTIFICATION_PREFS, NOTIFICATION_PREFS_KEY, type NotificationPrefs, normalizeNotificationPrefs } from '@/lib/core';
import { formatNumber as formatNumber__CurrenciesManagerView, parseLocalizedNumber } from '@/lib/core';
import { PERMISSION_ACTIONS, PERMISSION_ACTION_LABELS, PERMISSION_MODULES, type Permission, ROLE_LABELS, ROLE_PRESETS } from '@/lib/core';
import { SHADOW_LEVELS, type ShadowLevel, applyShadowLevel, loadShadowLevel, saveShadowLevel } from '@/lib/core';
import { DEFAULT_STYLE_CONTROLS, type StyleControls, applyStyleControls, clampStyleControls, loadStyleControls, saveStyleControls } from '@/lib/core';

/* ═════════ src/components/settings/AcademyView.tsx (مدمج) ═════════ */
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

export function AcademyView() {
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

/* ═════════ src/components/settings/AccountingModeSection.tsx (مدمج) ═════════ */
/**
 * مفتاح «وضع مبسط / محاسبي» في الإعدادات.
 * التخزين في settings بمفتاح accounting_mode عبر putSetting (جلسة + CSRF)،
 * والافتراضي 'simple'. الترحيل المحاسبي شغال في الوضعين — المفتاح بيخفي الشاشات بس.
 */






type Mode = 'simple' | 'full';

const OPTIONS: Array<{ key: Mode; title: string; description: string }> = [
  {
    key: 'simple',
    title: 'وضع مبسط',
    description: 'حسابات العملاء والموردين وكشوف الحساب والتحصيل من غير مصطلحات محاسبية.',
  },
  {
    key: 'full',
    title: 'وضع محاسبي',
    description: 'شجرة حسابات وقيود مزدوجة وميزان مراجعة وقوائم مالية، مع كل شاشات الوضع المبسط.',
  },
];

export function AccountingModeSection() {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>('simple');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Mode | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/settings?key=accounting_mode', { cache: 'no-store' });
        const json = (await res.json().catch(() => null)) as
          | { success?: boolean; values?: Record<string, unknown> }
          | null;
        /* فشل القراءة لا يعني «مبسط»: الاختيار يفضل مقفولًا بدل كتابة
           وضع لم يُقرأ فوق المحفوظ. */
        if (!res.ok || !json?.success) return;
        if (alive) setMode(json.values?.accounting_mode === 'full' ? 'full' : 'simple');
      } catch {
        return;
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const choose = async (next: Mode) => {
    if (next === mode || saving) return;
    setSaving(next);
    try {
      const res = await putSetting('accounting_mode', next);
      const json = res ? ((await res.json().catch(() => null)) as { success?: boolean } | null) : null;
      if (!res || !res.ok || !json?.success) throw new Error('فشل الحفظ');
      setMode(next);
      window.location.reload();
      toast.success?.(next === 'full' ? 'تم تفعيل الوضع المحاسبي' : 'تم الرجوع للوضع المبسط');
    } catch {
      toast.error?.('تعذر حفظ الوضع — حاول مرة أخرى');
    } finally {
      setSaving(null);
    }
  };

  return (
    <div dir="rtl">
      <div className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-[var(--r-control)] bg-[color:var(--sys-surface-3)] text-[color:var(--sys-text-2)]">
          <Calculator size={20} />
        </span>
        <div>
          <h3 className="text-sm font-bold text-[color:var(--sys-text)]">الوضع المحاسبي</h3>
          <p className="mt-1 text-xs leading-6 text-[color:var(--sys-text-2)]">
            الترحيل المحاسبي شغال في الوضعين، والوضع المبسط بيخفي شاشات الحسابات والقيود والتقارير بس — مفيش أي بيانات بتتمسح.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {OPTIONS.map((opt) => {
          const active = mode === opt.key;
          return (
            <Button
              bare
              key={opt.key}
              type="button"
              onClick={() => choose(opt.key)}
              disabled={loading || saving !== null}
              className={`relative flex flex-col items-start gap-2 rounded-[var(--r-card)] border p-4 text-right transition ${
                active ? 'border-[color:var(--sys-text-3)] bg-[color:var(--sys-surface-2)]' : 'border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] hover:border-[color:var(--sys-border-strong)]'
              }`}
            >
              <span className="flex w-full items-center justify-between">
                <span className="text-sm font-bold text-[color:var(--sys-text)]">{opt.title}</span>
                {saving === opt.key ? (
                  <Loader2 size={16} className="animate-spin text-[color:var(--sys-text-3)]" />
                ) : active ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-[var(--p-px-999)] bg-[color:var(--sys-text-2)] text-[color:var(--sys-surface)]">
                    <Check size={12} />
                  </span>
                ) : null}
              </span>
              <span className="text-xs leading-6 text-[color:var(--sys-text-2)]">{opt.description}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}

/* ═════════ src/components/settings/AuditLogsView.tsx (مدمج) ═════════ */
interface AuditRow {
  id: string;
  userId: string | null;
  userName: string | { ar?: string; en?: string } | null;
  action: string;
  entityType: string;
  entityId: string | null;
  oldData: unknown;
  newData: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const ACTION_LABELS: Record<string, string> = {
  create: 'إنشاء',
  update: 'تعديل',
  delete: 'حذف',
  archive: 'أرشفة',
  approve: 'اعتماد',
  cancel: 'إلغاء',
  complete: 'إكمال',
  start: 'بدء',
  post: 'ترحيل',
  transfer: 'تحويل',
  pay: 'دفع',
  receive: 'استلام',
  sell: 'بيع',
  return: 'مرتجع',
  login: 'دخول',
  logout: 'خروج',
};

const ENTITY_LABELS: Record<string, string> = {
  raw_material: 'مادة خام',
  packaging: 'صنف تعبئة',
  formula: 'تركيبة',
  production_batch: 'أمر تصنيع',
  invoice: 'فاتورة',
  sales_return: 'مرتجع بيع',
  warehouse: 'مستودع',
  warehouse_stock: 'رصيد مستودع',
  stock_transfer: 'تحويل مخزني',
  stocktake: 'جرد',
  purchase_order: 'أمر شراء',
  goods_receipt: 'إذن استلام',
  supplier_payment: 'دفعة مورد',
  user: 'مستخدم',
};

export function AuditLogsView() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (entityType) params.set('entityType', entityType);
      if (action) params.set('action', action);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      params.set('page', String(page));
      params.set('limit', '50');

      const res = await fetch(`/api/audit-logs?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || 'تعذّر جلب سجل التدقيق');
      }
      setRows(Array.isArray(json.data) ? json.data : []);
      if (json.pagination) setPagination(json.pagination);
    } catch (e) {
      setRows([]);
      setError(e instanceof Error ? e.message : 'تعذّر جلب سجل التدقيق');
    } finally {
      setLoading(false);
    }
  }, [entityType, action, from, to, page]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const entityOptions = useMemo(
    () => Object.entries(ENTITY_LABELS).map(([value, label]) => ({ value, label })),
    []
  );
  const actionOptions = useMemo(
    () => Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label })),
    []
  );

  const formatDate = (value: string) => formatDateTime(value);

  // أسماء المستخدمين تُخزَّن أحيانًا ككائن مترجم {ar, en} — لا يُرسل كائن إلى React كطفل.
  const displayUser = (row: AuditRow) => {
    const name = row.userName;
    if (typeof name === 'string' && name.trim()) return name;
    if (name && typeof name === 'object') {
      const localized = name.ar?.trim() || name.en?.trim();
      if (localized) return localized;
    }
    return row.userId ? row.userId.slice(0, 8) : 'النظام';
  };

  const summarize = (row: AuditRow) => {
    const data = row.newData ?? row.oldData;
    if (!data || typeof data !== 'object') return '—';
    const entries = Object.entries(data as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .slice(0, 3)
      .map(([k, v]) => {
        const text = v && typeof v === 'object' ? JSON.stringify(v) : String(v);
        return `${k}: ${text.length > 70 ? `${text.slice(0, 70)}…` : text}`;
      });
    return entries.length ? entries.join(' • ') : '—';
  };

  return (
    <div data-section="settings" className="form-tinted" style={moduleCssVars('settings')}>
      <CardShell>
        <div className="card-header form-card-head flex items-center justify-between gap-4">
          <div className="form-card-head-text flex items-center gap-3 min-w-0">
            <div className="form-card-head-icon"><History size={20} strokeWidth={2.3} className="text-[color:var(--sys-surface)]" /></div>
            <div className="min-w-0">
              <h2 className="form-card-head-title break-words leading-snug">سجل التدقيق</h2>
              <p className="form-card-head-sub break-words leading-relaxed">سجل عمليات النظام وتغييرات البيانات</p>
            </div>
          </div>
        </div>

        <div className="card-body space-y-4">
          <div className="form-grid-2">
            <Field label="نوع الكيان">
              <Select
                value={entityType}
                onChange={(value) => { setPage(1); setEntityType(value); }}
                options={[{ value: '', label: 'الكل' }, ...entityOptions]}
                placeholder="الكل"
              />
            </Field>
            <Field label="العملية">
              <Select
                value={action}
                onChange={(value) => { setPage(1); setAction(value); }}
                options={[{ value: '', label: 'الكل' }, ...actionOptions]}
                placeholder="الكل"
              />
            </Field>
            <Field label="من تاريخ">
              <DateTimePicker value={from} onChange={(v) => { setPage(1); setFrom(v); }} ariaLabel="من تاريخ" />
            </Field>
            <Field label="إلى تاريخ">
              <DateTimePicker value={to} onChange={(v) => { setPage(1); setTo(v); }} ariaLabel="إلى تاريخ" />
            </Field>
          </div>

          {loading && (
            <p className="text-sm text-[var(--text-secondary)] py-6 text-center">جارٍ التحميل…</p>
          )}

          {!loading && error && (
            <div className="text-center py-8">
              <Search size={32} className="mx-auto text-[var(--text-muted)] mb-3" />
              <p className="text-sm font-bold alv-auto-1" >{error}</p>
            </div>
          )}

          {!loading && !error && rows.length === 0 && (
            <div className="text-center py-8">
              <History size={32} className="mx-auto text-[var(--text-muted)] mb-3" />
              <p className="text-sm text-[var(--text-secondary)]">لا توجد عمليات مسجّلة مطابقة للفلترة.</p>
            </div>
          )}

          {!loading && !error && rows.length > 0 && (
            <div className="overflow-x-auto">
              <Table className="data-table w-full text-sm">
                <THead>
                  <TR>
                    <TH>التاريخ</TH>
                    <TH>العملية</TH>
                    <TH>الكيان</TH>
                    <TH>المستخدم</TH>
                    <TH>التفاصيل</TH>
                    <TH>IP</TH>
                  </TR>
                </THead>
                <TBody>
                  {rows.map((row) => (
                    <TR key={row.id}>
                      <TD className="whitespace-nowrap">{formatDate(row.createdAt)}</TD>
                      <TD>
                        <span className="badge">{ACTION_LABELS[row.action] || row.action}</span>
                      </TD>
                      <TD>{ENTITY_LABELS[row.entityType] || row.entityType}</TD>
                      <TD>{displayUser(row)}</TD>
                      <TD className="max-w-[var(--p-px-320)] break-words" title={summarize(row)}>{summarize(row)}</TD>
                      <TD className="whitespace-nowrap text-xs" dir="ltr">{row.ipAddress || '—'}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </div>

        {!loading && !error ? (
          <TablePagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        ) : null}
      </CardShell>
    </div>
  );
}

/* ═════════ src/components/settings/BackupHistoryView.tsx (مدمج) ═════════ */
type LogEntry = {
  ts: string;
  op?: string;
  path?: string;
  shaBefore?: string | null;
  shaAfter?: string | null;
  task?: string | null;
  commit?: string | null;
  testStatus?: string;
  bytesBefore?: number | null;
  bytesAfter?: number | null;
  sizeDelta?: number | null;
  id?: string;
};

type SnapshotEntry = { id: string; createdAt: string; branch: string | null; commit: string | null; files: number; dir: string };
type Stats = { blobs: number; blobBytes: number; logBytes: number; logLines: number; root: string };

type DeltaFile = {
  path: string;
  label: string | null;
  area: string;
  bytes: number;
  bytesBefore: number | null;
  mtime: string | null;
  mtimeNote?: 'changed-after-snapshot' | 'missing' | null;
  gitStatus: 'matches' | 'differs' | 'untracked' | 'in-tree-deleted' | 'unknown';
  otherPath?: string;
};

type Analysis = {
  id: string;
  createdAt: string | null;
  branch: string | null;
  commit: string | null;
  task: string | null;
  filesCount: number;
  totalBytes: number;
  previous: { id: string; createdAt: string | null; files: number } | null;
  isFirst: boolean;
  delta: {
    added: DeltaFile[];
    modified: DeltaFile[];
    deleted: DeltaFile[];
    renamed: DeltaFile[];
    counts: { added: number; modified: number; deleted: number; renamed: number; changed: number };
    bytesAdded: number;
    bytesRemoved: number;
    lastKnownModified: string | null;
  } | null;
  lastKnownModified: string | null;
  git: {
    commit: string | null;
    commitInfo: { sha: string; short: string; subject: string; author: string; date: string } | null;
    shallow: boolean;
    comparable: boolean;
    matches: number | null;
    differs: string[];
    differsTotal: number | null;
    untracked: string[];
    untrackedTotal: number | null;
  };
  test: { status: 'passed' | 'failed' | 'unknown'; detail: string };
  summary: string[];
  reason: string;
};

const OP_LABELS: Record<string, string> = {
  create: 'إنشاء',
  modify: 'تعديل',
  delete: 'حذف',
  rename: 'إعادة تسمية',
  test: 'اختبار',
  skip: 'تخطي',
};

const TEST_STATUS: Record<string, string> = {
  unverified: 'غير مفحوص',
  passed: 'ناجح',
  failed: 'فشل',
};

function formatBytes(n: number) {
  if (!Number.isFinite(n)) return '—';
  if (n < 1024) return n + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n / 1024, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return formatNumber(v, v >= 100 ? 0 : 1) + ' ' + units[i];
}

/** تاريخ ووقت بالعربية الكاملة (اسم اليوم والشهر بالعربي). */
const arFullFmt = new Intl.DateTimeFormat('ar', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const arShortFmt = new Intl.DateTimeFormat('ar', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatDateTimeAr(value: string | null | undefined, full = false): string {
  if (!value) return 'غير معروف';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'غير معروف';
  try {
    return (full ? arFullFmt : arShortFmt).format(d);
  } catch {
    return formatDateTime(d);
  }
}

type GitChipKind = 'matches' | 'differs' | 'untracked' | 'in-tree-deleted' | 'unknown';

const GIT_CHIP: Record<GitChipKind, { text: string; bg: string; fg: string }> = {
  matches: { text: 'يطابق الالتزام', bg: 'var(--bhv-green-100)', fg: 'var(--bhv-c-166534)' },
  differs: { text: 'يختلف عن الالتزام', bg: 'var(--bhv-amber-100)', fg: 'var(--bhv-amber-800)' },
  untracked: { text: 'غير متعقب في Git', bg: 'var(--bhv-slate-100)', fg: 'var(--bhv-slate-600)' },
  'in-tree-deleted': { text: 'محذوفة — كانت موجودة في الالتزام', bg: 'var(--bhv-red-100)', fg: 'var(--bhv-red-800)' },
  unknown: { text: 'غير متاح', bg: 'var(--bhv-slate-100)', fg: 'var(--bhv-slate-600)' },
};

function GitChip({ kind }: { kind: GitChipKind }) {
  const c = GIT_CHIP[kind] || GIT_CHIP.unknown;
  return (
    <span className="badge whitespace-nowrap bh-auto-1" style={{ ['--bh-dyn-1' as string]: c.bg, ['--bh-dyn-2' as string]: c.fg }}>{c.text}</span>
  );
}

function TestChip({ status, detail }: { status: Analysis['test']['status']; detail?: string }) {
  const map = {
    passed: { text: 'الاختبار: ناجح', bg: 'var(--bhv-green-100)', fg: 'var(--bhv-c-166534)', Icon: CheckCircle2 },
    failed: { text: 'الاختبار: فشل', bg: 'var(--bhv-red-100)', fg: 'var(--bhv-red-800)', Icon: XCircle },
    unknown: { text: 'غير مختبر', bg: 'var(--bhv-amber-100)', fg: 'var(--bhv-amber-800)', Icon: FlaskConical },
  } as const;
  const c = map[status] || map.unknown;
  return (
    <span className="badge inline-flex items-center gap-1 whitespace-nowrap bh-auto-1" title={detail || ''} style={{ ['--bh-dyn-1' as string]: c.bg, ['--bh-dyn-2' as string]: c.fg }}>
      <c.Icon size={12} />
      {c.text}
    </span>
  );
}

function CommitChip({ analysis }: { analysis: Analysis }) {
  const { commitInfo, commit } = analysis.git;
  if (!commit) {
    return <span className="badge whitespace-nowrap bh-auto-2" style={{ ['--bh-dyn-3' as string]: 'var(--bhv-slate-100)', ['--bh-dyn-4' as string]: 'var(--bhv-slate-600)' }}>تعديل غير موصوف</span>;
  }
  if (commitInfo) {
    return (
      <span className="badge inline-flex items-center gap-1 whitespace-nowrap bh-auto-3"  title={commitInfo.subject} style={{ ['--bh-dyn-5' as string]: 'var(--bhv-green-100)', ['--bh-dyn-6' as string]: 'var(--bhv-c-166534)' }}>
        <GitCommitHorizontal size={12} />
        مرتبط بالالتزام {commitInfo.short}
      </span>
    );
  }
  return (
    <span className="badge whitespace-nowrap bh-auto-4"  title="الالتزام المرتبط غير موجود في المستودع المحلي — تعذر التحقق" style={{ ['--bh-dyn-7' as string]: 'var(--bhv-amber-100)', ['--bh-dyn-8' as string]: 'var(--bhv-amber-800)' }}>
      الالتزام {commit.slice(0, 8)} غير موجود محليًا
    </span>
  );
}

export function BackupHistoryView() {
  const [rows, setRows] = useState<LogEntry[]>([]);
  const [snapshots, setSnapshots] = useState<SnapshotEntry[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [op, setOp] = useState('');
  const [pathQ, setPathQ] = useState('');
  const [restoreResult, setRestoreResult] = useState<{ written: string[]; failed: { path: string; error: string }[]; safety: string } | null>(null);
  const [confirm, setConfirm] = useState<SnapshotEntry | null>(null);

  // تحليلات ضحلة (سريعة) للبطاقات — تُجلب مرة واحدة وتُخزّن محليًا لأن اللقطات غير متغيرة
  const analysisCache = useRef(new Map<string, Analysis>());
  const [analyses, setAnalyses] = useState<Record<string, { status: 'loading' | 'ok' | 'error'; data?: Analysis; error?: string }>>({});

  // نافذة التفاصيل (عميقة — تشمل مقارنة شجرة Git)
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const detailsDialogRef = useRef<HTMLDivElement>(null);
  /* التركيز/Escape/الاستعادة من المصدر المشترك — لا مستمع يدوي هنا. */
  useFocusTrap(Boolean(detailsId), detailsDialogRef, () => setDetailsId(null));
  const [deep, setDeep] = useState<Record<string, Analysis | 'loading' | 'error'>>({});
  const [deltaTab, setDeltaTab] = useState<'all' | 'added' | 'modified' | 'deleted' | 'renamed'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (pathQ.trim()) params.set('path', pathQ.trim());
      params.set('limit', '200');
      const [logRes, snapRes, statsRes] = await Promise.all([
        fetch(`/api/backups/log?${params.toString()}`, { cache: 'no-store' }),
        fetch('/api/backups/snapshots?kind=snapshots&limit=30', { cache: 'no-store' }),
        fetch('/api/backups/stats', { cache: 'no-store' }),
      ]);
      const logJson = await logRes.json();
      const snapJson = await snapRes.json();
      const statsJson = await statsRes.json();
      if (!logRes.ok || !logJson?.success) throw new Error(logJson?.error || 'تعذر قراءة السجل');
      setRows(Array.isArray(logJson.entries) ? logJson.entries : []);
      const snaps: SnapshotEntry[] = snapJson?.success && Array.isArray(snapJson.entries) ? snapJson.entries : [];
      setSnapshots(snaps);
      if (statsJson?.success) setStats(statsJson.stats);
      // أجلب التحليلات الضحلة (سريعة ~100ms) للبطاقات — بحد أقصى طلبين بالتوازي
      const queue = snaps.map((s) => s.id).filter((id) => !analysisCache.current.has(id) && analyses[id]?.status !== 'loading');
      if (queue.length) {
        const next: Record<string, { status: 'loading' | 'ok' | 'error'; data?: Analysis; error?: string }> = {};
        for (const id of queue) next[id] = { status: 'loading' };
        setAnalyses((prev) => ({ ...prev, ...next }));
        const run = async (id: string) => {
          try {
            const res = await fetch(`/api/backups/analysis?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
            const json = await res.json().catch(() => null);
            if (!res.ok || !json?.success || !json?.analysis) throw new Error(json?.error || 'تعذر تحليل النسخة');
            analysisCache.current.set(id, json.analysis as Analysis);
            setAnalyses((prev) => ({ ...prev, [id]: { status: 'ok', data: json.analysis as Analysis } }));
          } catch (e) {
            setAnalyses((prev) => ({ ...prev, [id]: { status: 'error', error: e instanceof Error ? e.message : 'تعذر التحليل' } }));
          }
        };
        const POOL = 2;
        const pool = Array.from({ length: POOL }, async () => {
          while (queue.length) {
            const id = queue.shift();
            if (id) await run(id);
          }
        });
        await Promise.all(pool);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر قراءة السجلات');
      setRows([]);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathQ]);

  useEffect(() => { void load(); }, [load]);

  // أغلق النافذة بمفتاح Escape
  useEffect(() => {
    if (!detailsId) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDetailsId(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailsId]);

  // اجلب التحليل العميق عند فتح التفاصيل
  useEffect(() => {
    if (!detailsId) return;
    if (deep[detailsId]) return;
    setDeep((prev) => ({ ...prev, [detailsId]: 'loading' }));
    (async () => {
      try {
        const res = await fetch(`/api/backups/analysis?id=${encodeURIComponent(detailsId)}&deep=1`, { cache: 'no-store' });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success || !json?.analysis) throw new Error(json?.error || 'تعذر تحليل النسخة');
        setDeep((prev) => ({ ...prev, [detailsId]: json.analysis as Analysis }));
      } catch {
        setDeep((prev) => ({ ...prev, [detailsId]: 'error' }));
      }
    })();
  }, [detailsId, deep]);

  const filtered = useMemo(() => {
    if (!op) return rows;
    return rows.filter((r) => String(r.op || '').toLowerCase() === op);
  }, [rows, op]);

  const onRestore = useCallback(async (snap: SnapshotEntry) => {
    setBusy(true);
    setRestoreResult(null);
    try {
      const csrf = await getCsrfToken();
      if (!csrf) {
        setRestoreResult({ written: [], failed: [{ path: '(csrf)', error: 'تعذر استرجاع رمز التحقق — تحقق من تسجيل الدخول بصلاحية admin' }], safety: '' });
        return;
      }
      const res = await fetch('/api/backups/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': String(csrf) },
        body: JSON.stringify({ snapshotId: snap.id, tag: 'ui-restore' }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setRestoreResult({ written: [], failed: [{ path: '(request)', error: json?.error || 'restore failed' }], safety: json?.safety || '' });
      } else {
        setRestoreResult({ written: json.written || [], failed: json.failed || [], safety: json.safety || '' });
      }
    } catch (e) {
      setRestoreResult({ written: [], failed: [{ path: '(request)', error: e instanceof Error ? e.message : 'restore failed' }], safety: '' });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }, []);

  const opOptions = Object.entries(OP_LABELS).map(([value, label]) => ({ value, label }));

  const deepData: Analysis | null = detailsId && deep[detailsId] && typeof deep[detailsId] === 'object' ? (deep[detailsId] as Analysis) : null;
  const shallowData: Analysis | null = detailsId ? analyses[detailsId]?.data ?? null : null;
  const viewData: Analysis | null = deepData ?? shallowData; // العرض العميق إن وُجد، وإلا الضحل

  const deltaLists = viewData?.delta
    ? ([
        ['all', 'الكل', [...viewData.delta.renamed, ...viewData.delta.modified, ...viewData.delta.added, ...viewData.delta.deleted]],
        ['added', `أُضيفت (${viewData.delta.counts.added})`, viewData.delta.added],
        ['modified', `عُدّلت (${viewData.delta.counts.modified})`, viewData.delta.modified],
        ['deleted', `حُذفت (${viewData.delta.counts.deleted})`, viewData.delta.deleted],
        ['renamed', `أُعيدت تسميتها (${viewData.delta.counts.renamed})`, viewData.delta.renamed],
      ] as const)
    : [];
  const activeList: DeltaFile[] = deltaLists.length
    ? (deltaLists.find(([k]) => k === deltaTab)?.[2] as DeltaFile[]) || []
    : [];

  return (
    <div data-section="settings" className="form-tinted" style={moduleCssVars('settings')}>
      <CardShell className="bh-auto-5">
      <div className="card-header form-card-head flex items-center justify-between gap-4">
        <div className="form-card-head-text flex items-center gap-3 min-w-0">
          <div className="form-card-head-icon"><Archive size={20} strokeWidth={2.3} className="text-[color:var(--sys-surface)]" /></div>
          <div className="min-w-0">
            <h2 className="form-card-head-title break-words leading-snug">سجل التعديلات والنسخ الاحتياطية</h2>
            <p className="form-card-head-sub break-words leading-relaxed">مساحة التخزين والسجل ونقاط الاستعادة</p>
          </div>
        </div>
      </div>

      <div className="card-body space-y-5">
        {/* ── Storage health ─────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">المحتوى المخزن</span>
              <HardDrive size={18} className="text-[var(--text-secondary)]" />
            </div>
            <p className="text-2xl font-black mt-2">{stats ? formatBytes(stats.blobBytes) : '—'}</p>
            <p className="text-xs text-[var(--text-primary)] mt-1">{stats ? `${stats.blobs} ملف blob` : '—'}</p>
          </div>
          <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">أسطر السجل</span>
              <ListTree size={18} className="text-[var(--text-secondary)]" />
            </div>
            <p className="text-2xl font-black mt-2">{stats ? formatBytes(stats.logBytes) : '—'}</p>
            <p className="text-xs text-[var(--text-primary)] mt-1">{stats ? `${stats.logLines} تعديل مسجل` : '—'}</p>
          </div>
          <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">الميزانية المستهدفة</span>
              <Database size={18} className="text-[var(--text-secondary)]" />
            </div>
            <p className="text-2xl font-black mt-2">500 MB</p>
            <p className="text-xs text-[var(--text-primary)] mt-1">سقف قابل للتعديل</p>
          </div>
          <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">سلامة الاسترجاع</span>
              <ShieldCheck size={18} className="text-[var(--text-secondary)]" />
            </div>
            <p className="text-2xl font-black mt-2">محفوظة</p>
            <p className="text-xs text-[var(--text-primary)] mt-1">نسخة حماية قبل كل استرجاع</p>
          </div>
        </div>

        <div className="form-grid-2">
          <Field label="نوع العملية">
            <Select value={op} onChange={setOp} options={[{ value: '', label: 'الكل' }, ...opOptions]} placeholder="الكل" />
          </Field>
          <Field label="ابحث بمسار الملف" className="sm:col-span-2">
            <div className="flex items-center gap-2 input bh-auto-7" >
              <Search size={16} className="ms-2 text-[var(--text-secondary)]" />
              <TextField plain type="text" value={pathQ} onChange={setPathQ} placeholder="مثال: src/app/globals.css" className="flex-1 border-none bg-transparent outline-none p-2 text-sm" />
            </div>
          </Field>
        </div>

        {loading && (
          <p className="text-sm text-[var(--text-primary)] py-6 text-center">جاري تحميل السجل…</p>
        )}
        {!loading && error && (
          <div className="text-center py-8">
            <AlertTriangle size={32} className="mx-auto text-[var(--bhv-red-600)] mb-3" />
            <p className="text-sm font-bold bh-auto-8" style={{ ['--bh-dyn-10' as string]: 'var(--danger, var(--bhv-red-600))' }}>{error}</p>
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-8">
            <History size={32} className="mx-auto text-[var(--text-secondary)] mb-3" />
            <p className="text-sm text-[var(--text-primary)]">لا توجد تعديلات مطابقة.</p>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <Table className="data-table w-full text-sm">
              <THead>
                <TR>
                  <TH>التاريخ</TH>
                  <TH>العملية</TH>
                  <TH>المسار</TH>
                  <TH>حجم الفارق</TH>
                  <TH>الالتزام</TH>
                  <TH>الاختبار</TH>
                </TR>
              </THead>
              <TBody>
                {filtered.map((r) => {
                  const ts = r.ts ? formatDateTime(r.ts) : '—';
                  const delta = typeof r.sizeDelta === 'number' ? r.sizeDelta : null;
                  const opLabel = OP_LABELS[String(r.op || '')] || String(r.op || '');
                  const status = TEST_STATUS[String(r.testStatus || '')] || String(r.testStatus || '');
                  return (
                    <TR key={r.id || r.ts + (r.path ?? '')} className="hover:bg-[var(--surface)]">
                      <TD className="whitespace-nowrap">{ts}</TD>
                      <TD><span className="badge">{opLabel}</span></TD>
                      <TD className="max-w-[var(--p-px-360)] break-all" title={r.path}><code dir="ltr">{r.path}</code></TD>
                      <TD dir="ltr">{typeof delta === 'number' ? (delta >= 0 ? '+' : '') + formatBytes(Math.abs(delta)) : '—'}</TD>
                      <TD className="text-xs" dir="ltr">{r.commit ? String(r.commit).slice(0, 8) : '—'}</TD>
                      <TD>
                        <span className="badge bh-auto-9" style={{ ['--bh-dyn-11' as string]: r.testStatus === 'passed' ? 'var(--bhv-green-100)' : r.testStatus === 'failed' ? 'var(--bhv-red-100)' : 'var(--bhv-amber-100)', ['--bh-dyn-12' as string]: r.testStatus === 'passed' ? 'var(--bhv-c-166534)' : r.testStatus === 'failed' ? 'var(--bhv-red-800)' : 'var(--bhv-amber-800)' }}>{status}</span>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </div>
        )}

        {/* ── Snapshots / Restore ───────────────────────────── */}
        <div className="dsr-control border border-[var(--border)] p-4 bh-auto-6" style={{ ['--bh-dyn-9' as string]: 'var(--surface)' }}>
          <h3 className="text-sm font-black flex items-center justify-center gap-2 mb-1 text-center">
            <RotateCcw size={16} />
            نقاط الاستعادة والاسترجاع
          </h3>
          <p className="text-xs font-bold text-[var(--text-primary)] mb-3">
            وقت حفظ النسخة ليس بالضرورة وقت آخر تعديل — التحليل يقارن محتوى كل نسخة بما قبلها ويعرض ما تغيّر تحديدًا.
          </p>

          {restoreResult && (
            <div className="mb-3 rounded border p-3 text-xs bh-auto-10" style={{ ['--bh-dyn-13' as string]: restoreResult.failed.length === 0 ? 'var(--bhv-c-ecfdf5)' : 'var(--bhv-red-50)', ['--bh-dyn-14' as string]: restoreResult.failed.length === 0 ? 'var(--bhv-green-200)' : 'var(--bhv-red-200)' }}>
              <p className="font-bold flex items-center gap-2">
                {restoreResult.failed.length === 0 ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                {restoreResult.failed.length === 0 ? 'اكتمل الاسترجاع' : 'فشل الاسترجاع جزئياً'}
              </p>
              <p className="mt-1">عدد الملفات: {restoreResult.written.length}</p>
              {restoreResult.safety && <p dir="ltr" className="break-all mt-1">نسخة حماية: {restoreResult.safety}</p>}
              {restoreResult.failed.length > 0 && (
                <ul className="mt-1 list-disc pr-5">
                  {restoreResult.failed.map((f) => (
                    <li key={f.path}><code dir="ltr">{f.path}</code>: {f.error}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {snapshots.length === 0 ? (
            <p className="text-sm text-[var(--text-primary)]">لا توجد نقاط استعادة بعد. شغّل <code>npm run backup:watch</code> أولًا أو نفذ <code>node scripts/backup-link-commit.mjs</code> بعد أول commit.</p>
          ) : (
            <ul className="space-y-2">
              {snapshots.map((s) => {
                const a = analyses[s.id];
                const data = a?.status === 'ok' ? a.data ?? null : null;
                const counts = data?.delta?.counts ?? null;
                const lastKnown = data?.lastKnownModified ?? null;
                return (
                  <li key={s.id} className="border border-[var(--border)] dsr-chip p-4 bg-[var(--surface)]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold break-all" dir="ltr" title={s.id}>{s.id}</p>
                          {data?.git ? <CommitChip analysis={data} /> : <span className="badge bh-auto-2" style={{ ['--bh-dyn-3' as string]: 'var(--bhv-slate-100)', ['--bh-dyn-4' as string]: 'var(--bhv-slate-600)' }}>جاري التحليل…</span>}
                          {data?.test && <TestChip status={data.test.status} detail={data.test.detail} />}
                        </div>
                        <p className="text-xs text-[var(--text-primary)]">
                          <span className="font-bold text-[var(--text-primary)]">حُفظت في:</span> {formatDateTimeAr(s.createdAt)}
                          {' · '}الفرع: {s.branch || 'غير معروف'}
                          {' · '}{s.files} ملف
                          {data ? ` · الحجم: ${formatBytes(data.totalBytes)}` : ''}
                        </p>
                        <p className="text-xs text-[var(--text-primary)]">
                          <span className="font-bold text-[var(--text-primary)]">آخر تعديل معروف:</span>{' '}
                          {a?.status === 'loading'
                            ? 'جاري التحليل…'
                            : lastKnown
                              ? formatDateTimeAr(lastKnown)
                              : 'غير معروف'}
                          {data && !data.isFirst && <span className="text-[var(--text-secondary)]"> (للمقارنة مع النسخة السابقة)</span>}
                        </p>
                        {data && !data.isFirst && counts && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-xs font-bold text-[var(--text-primary)]">التغييرات منذ السابقة:</span>
                            <span className="badge bh-auto-11" style={{ ['--bh-dyn-15' as string]: 'var(--bhv-c-ecfdf5)', ['--bh-dyn-6' as string]: 'var(--bhv-c-166534)' }}><Plus size={11} className="inline" /> {counts.added} أُضيفت</span>
                            <span className="badge bh-auto-12" style={{ ['--bh-dyn-16' as string]: 'var(--bhv-blue-50)', ['--bh-dyn-17' as string]: 'var(--bhv-blue-700)' }}><FilePen size={11} className="inline" /> {counts.modified} عُدّلت</span>
                            <span className="badge bh-auto-13" style={{ ['--bh-dyn-18' as string]: 'var(--bhv-red-50)', ['--bh-dyn-19' as string]: 'var(--bhv-red-700)' }}><FileMinus2 size={11} className="inline" /> {counts.deleted} حُذفت</span>
                            <span className="badge bh-auto-14" style={{ ['--bh-dyn-20' as string]: 'var(--bhv-violet-50)', ['--bh-dyn-21' as string]: 'var(--bhv-violet-700)' }}><FileSymlink size={11} className="inline" /> {counts.renamed} أُعيدت تسميتها</span>
                            <span className="text-xs text-[var(--text-secondary)]">({counts.changed} ملفًا إجمالًا)</span>
                          </div>
                        )}
                        {data?.isFirst && (
                          <p className="text-xs text-[var(--text-secondary)]">هذه أول نقطة استعادة — لا توجد نسخة سابقة للمقارنة.</p>
                        )}
                        <p className="text-xs text-[var(--text-secondary)]">{data ? data.reason : '—'}</p>
                        {a?.status === 'error' && (
                          <p className="text-xs bh-auto-15" style={{ ['--bh-dyn-22' as string]: 'var(--danger,var(--bhv-red-600))' }}>تعذر التحليل: {a.error}</p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <Button variant="secondary" bare type="button" onClick={() => setDetailsId(s.id)} title="تفاصيل النسخة ومقارنتها بالسابقة">
                          <Eye size={14} />
                          تفاصيل
                        </Button>
                        <Button variant="secondary" bare type="button" onClick={() => setConfirm(s)} disabled={busy}>
                          <RotateCcw size={14} />
                          استرجاع
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Inline confirmation */}
          {confirm && (
            <div className="mt-3 rounded border border-[var(--bhv-amber-200)] bg-[var(--bhv-amber-50)] p-3 text-xs">
              <p className="font-bold flex items-center gap-2"><AlertTriangle size={16} />تأكيد الاسترجاع</p>
              <p className="mt-1">سيتم إنشاء نسخة حماية (safety snapshot) قبل الكتابة فوق أي ملف. ستستبدل هذه العملية محتوى الملفات بمحتوى اللقطة المحددة.</p>
              <p className="mt-1"><strong>اللقطة:</strong> <code dir="ltr">{confirm.id}</code></p>
              <div className="mt-2 flex gap-2">
                <Button variant="primary" bare type="button" disabled={busy} onClick={() => void onRestore(confirm)}>
                  {busy ? 'جاري الاسترجاع…' : 'تأكيد الاسترجاع'}
                </Button>
                <Button variant="ghost" bare type="button" disabled={busy} onClick={() => setConfirm(null)}>إلغاء</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── نافذة تفاصيل النسخة ─────────────────────────────── */}
      {detailsId && (
        <div
 className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 overflow-y-auto bh-auto-16"
          
          ref={detailsDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="تفاصيل النسخة الاحتياطية"
          onClick={() => setDetailsId(null)}
 style={{ ['--bh-dyn-23' as string]: 'var(--bhv-slate-900-45)' }}>
          <CardShell className="w-full max-w-4xl my-4" onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <span aria-hidden="true" />
              <h3 className="text-base font-black flex items-center justify-center gap-2 min-w-0 text-center">
                <Archive size={18} className="shrink-0" />
                <span className="break-all" dir="ltr">{detailsId}</span>
              </h3>
              <Button variant="ghost" bare type="button" className="justify-self-end" onClick={() => setDetailsId(null)} ariaLabel="إغلاق">
                <X size={18} />
              </Button>
            </div>
            <div className="card-body space-y-4 text-sm">
              {!viewData && (
                <p className="text-sm text-[var(--text-primary)] py-6 text-center">جاري تحليل النسخة…</p>
              )}

              {viewData && (
                <>
                  {/* البيانات الأساسية */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><ChevronDown size={12} />البيانات الأساسية</h4>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">حُفظت في</dt><dd className="font-bold">{formatDateTimeAr(viewData.createdAt, true)}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">الفرع</dt><dd className="font-bold" dir="ltr">{viewData.branch || 'غير معروف'}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">عدد الملفات</dt><dd className="font-bold">{viewData.filesCount}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">الحجم الإجمالي</dt><dd className="font-bold">{formatBytes(viewData.totalBytes)}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1"><dt className="text-[var(--text-primary)]">نوع العملية</dt><dd className="font-bold">{viewData.task || 'غير معروف'}</dd></div>
                      <div className="flex justify-between gap-3 border-b border-[var(--border)] pb-1">
                        <dt className="text-[var(--text-primary)]">آخر تعديل معروف</dt>
                        <dd className="font-bold">{viewData.lastKnownModified ? formatDateTimeAr(viewData.lastKnownModified, true) : 'غير معروف'}</dd>
                      </div>
                    </dl>
                    {viewData.isFirst && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">هذه أول نقطة استعادة مسجلة — لا توجد نسخة سابقة للمقارنة أو حساب «آخر تعديل».</p>
                    )}
                    {!viewData.isFirst && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">أوقات تعديل الملفات تُقرأ من نظام الملفات الآن وتقتصر على الملفات التي يطابق محتواها الحالي محتوى اللقطة — أما ما تغيّر بعد الحفظ فيظهر «غير معروف».</p>
                    )}
                  </section>

                  {/* الالتزام المرتبط (Git) */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><GitCommitHorizontal size={12} />الارتباط بـ Git</h4>
                    {viewData.git.commit ? (
                      <div className="space-y-1.5 text-xs">
                        <p className="flex flex-wrap items-center gap-2">
                          <CommitChip analysis={viewData} />
                          {viewData.git.commitInfo && (
                            <span className="text-[var(--text-primary)]">بواسطة {viewData.git.commitInfo.author} — {formatDateTimeAr(viewData.git.commitInfo.date)}</span>
                          )}
                        </p>
                        {viewData.git.commitInfo && (
                          <p className="dsr-chip border border-[var(--border)] bg-[var(--surface)] p-2 font-mono text-xs" dir="ltr">{viewData.git.commitInfo.subject}</p>
                        )}
                        {detailsId && deep[detailsId] === 'loading' && (
                          <p className="text-xs text-[var(--text-secondary)]">جاري مقارنة محتوى اللقطة بشجرة الالتزام (SHA-256)…</p>
                        )}
                        {viewData.git.shallow ? (
                          <p className="text-xs text-[var(--text-secondary)]">المقارنة التفصيلية مع شجرة الالتزام تُحسب عند فتح هذه النافذة.</p>
                        ) : viewData.git.comparable ? (
                          <p className="text-xs text-[var(--text-primary)]">
                            مطابقة شجرة الالتزام <code dir="ltr">{viewData.git.commit?.slice(0, 8)}</code>:{' '}
                            <strong>تطابق {viewData.git.matches} ملفًا</strong> · تختلف <strong>{viewData.git.differsTotal}</strong> · غير متعقب <strong>{viewData.git.untrackedTotal}</strong>.
                            المقارنة ببصمة SHA-256 بعد توحيد نهايات الأسطر (Git يخزّن النصوص بأسطر LF).
                          </p>
                        ) : (
                          <p className="text-xs text-[var(--text-secondary)]">تعذرت مقارنة اللقطة بشجرة الالتزام (Git غير متاح أو تعذر قراءته).</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs"><span className="badge bh-auto-2" style={{ ['--bh-dyn-3' as string]: 'var(--bhv-slate-100)', ['--bh-dyn-4' as string]: 'var(--bhv-slate-600)' }}>تعديل غير موصوف</span> <span className="text-[var(--text-primary)]">— لا توجد رسالة التزام تربط هذه اللقطة بتعديل بعينه.</span></p>
                    )}
                  </section>

                  {/* حالة الاختبار */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><FlaskConical size={12} />حالة الاختبار</h4>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <TestChip status={viewData.test.status} detail={viewData.test.detail} />
                      <span className="text-[var(--text-primary)]">{viewData.test.detail}</span>
                    </div>
                    {viewData.test.status === 'unknown' && (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">لا نفترض نجاح اختبار لم يُسجّل. لتسجيل نتيجة، اربط الاختبار بالالتزام المحدد في السجل (op=test).</p>
                    )}
                  </section>

                  {/* الملخص */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><ListTree size={12} />ملخص التعديلات</h4>
                    <ul className="list-disc pr-5 space-y-1 text-xs leading-6">
                      {viewData.summary.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-[var(--text-secondary)]">رسالة الالتزام إن وُجدت هي وصف التعديل كما كُتبت — أما عند غيابها فالتعديل «غير موصوف» ولم يُستنتج من أسماء الملفات.</p>
                  </section>

                  {/* المقارنة بالسابقة */}
                  <section className="dsr-control border border-[var(--border)] p-3">
                    <h4 className="text-xs font-black text-[var(--text-primary)] mb-2 flex items-center gap-1"><History size={12} />مقارنة بالنسخة السابقة{viewData.previous ? ` — ${viewData.previous.id}` : ''}</h4>
                    {!viewData.delta ? (
                      <p className="text-xs text-[var(--text-primary)]">هذه أول نقطة استعادة — لا توجد نسخة سابقة للمقارنة.</p>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs mb-2">
                          <div className="dsr-chip border border-[var(--border)] p-2"><p className="text-lg font-black num-text text-[var(--bhv-c-166534)]">{viewData.delta.counts.added}</p><p className="text-xs">أُضيفت</p></div>
                          <div className="dsr-chip border border-[var(--border)] p-2"><p className="text-lg font-black num-text text-[var(--bhv-blue-700)]">{viewData.delta.counts.modified}</p><p className="text-xs">عُدّلت</p></div>
                          <div className="dsr-chip border border-[var(--border)] p-2"><p className="text-lg font-black num-text text-[var(--bhv-red-700)]">{viewData.delta.counts.deleted}</p><p className="text-xs">حُذفت</p></div>
                          <div className="dsr-chip border border-[var(--border)] p-2"><p className="text-lg font-black num-text text-[var(--bhv-violet-700)]">{viewData.delta.counts.renamed}</p><p className="text-xs">أُعيدت تسميتها</p></div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 mb-2">
                          {(deltaLists as ReadonlyArray<readonly [string, string, readonly DeltaFile[]]>).map(([key, label]) => (
                            <Button
                              bare
                              key={key}
                              type="button"
 className={`btn btn-ghost ${deltaTab === key ? 'ring-2 ring-[var(--sc)]' : ''} bh-auto-17`}
                              
                              onClick={() => setDeltaTab(key as typeof deltaTab)}
                            >
                              {label}
                            </Button>
                          ))}
                        </div>

                        {activeList.length === 0 ? (
                          <p className="text-xs text-[var(--text-secondary)] py-3 text-center">لا توجد ملفات في هذه الفئة.</p>
                        ) : (
                          <ul className="max-h-72 overflow-y-auto divide-y divide-[var(--border)] border border-[var(--border)] dsr-chip">
                            {activeList.map((f) => (
                              <li key={(f.otherPath || '') + f.path} className="p-2 hover:bg-[var(--surface)] text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-bold leading-5">
                                      {f.label ? <>{f.label} <span className="font-bold text-[var(--text-secondary)]">({f.area})</span></> : <span className="text-[var(--text-primary)]">{f.area}</span>}
                                    </p>
                                    {f.otherPath && (
                                      <p className="text-xs text-[var(--text-secondary)]" dir="ltr">من: {f.otherPath}</p>
                                    )}
                                    <p className="font-mono text-xs text-[var(--text-primary)] break-all" dir="ltr" title={f.path}>{f.path}</p>
                                  </div>
                                  <div className="text-left shrink-0 space-y-0.5">
                                    <p dir="ltr" className="font-mono text-xs">{formatBytes(f.bytes)}</p>
                                    <p className="text-xs text-[var(--text-primary)] whitespace-nowrap">
                                      {f.mtime
                                        ? formatDateTimeAr(f.mtime)
                                        : f.mtimeNote === 'changed-after-snapshot'
                                          ? 'تغيّر بعد الحفظ'
                                          : '—'}
                                    </p>
                                    <GitChip kind={f.gitStatus} />
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                  </section>
                </>
              )}
            </div>
            <div className="card-footer flex items-center justify-between gap-2 flex-wrap">
              <p className="text-xs text-[var(--text-secondary)]">لا تُعدّل هذه النافذة محتويات النسخ القديمة — التحليل قراءة فقط وSHA-256 لكل ملف.</p>
              <Button variant="secondary" bare type="button" onClick={() => setDetailsId(null)}>إغلاق</Button>
            </div>
          </CardShell>
        </div>
      )}
      </CardShell>
    </div>
  );
}

/* ═════════ src/components/settings/SettingsCardHead.tsx (مدمج) ═════════ */
/**
 * رأس بطاقات الإعدادات الموحّد: نفس رأس FormCard (مربع أيقونة بلون القسم + عنوان + وصف + أزرار).
 * يُستخدم داخل <CardShell> بدل رؤوس card-header المكتوبة يدويًا.
 */
export function SettingsCardHead({
  icon,
  title,
  subtitle,
  actions,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const Icon = icon ?? Palette;
  return (
    <div className="card-header form-card-head flex items-center justify-between gap-4">
      <div className="form-card-head-text flex items-center gap-3 min-w-0">
        <div className="form-card-head-icon">
          <Icon size={20} strokeWidth={2.3} className="text-[color:var(--sys-surface)]" />
        </div>
        <div className="min-w-0">
          <h2 className="form-card-head-title break-words leading-snug">{title}</h2>
          {subtitle && <p className="form-card-head-sub break-words leading-relaxed">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="form-card-head-actions">{actions}</div>}
    </div>
  );
}

/* ═════════ src/components/settings/BadgeSection.tsx (مدمج) ═════════ */
/**
 * قسم «الشارات»: حجم الشارة (حشو + خط + ارتفاع معًا) واستدارتها.
 * الحجم يمر عبر --ds-badge-size-scale على مقاسات الشارة الموحّدة في tokens.css.
 * الاستدارة تكتب --ds-badge-radius مباشرة (توكن غير متنازع عليه)، والافتراضي يرجّعه لـ--ds-shape-radius.
 */
const SHAPES: { id: string; label: string; value: string }[] = [
  { id: 'default', label: 'افتراضي (يتبع استدارة العناصر)', value: '' },
  { id: 'soft', label: 'ناعم var(--p-px-10)', value: 'var(--p-px-10)' },
  { id: 'square', label: 'مربع', value: 'var(--p-px-4)' },
  { id: 'pill', label: 'بيضاوي كامل', value: 'var(--p-px-999)' },
];

export function BadgeSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const pct = Math.round(Number(effects.badgeSizeScale ?? '1') * 100);
  const currentShape = SHAPES.find((s) => s.value === (effects.badgeRadius ?? ''))?.id ?? 'default';

  const setSize = (v: number) => updateActive({ effects: { ...effects, badgeSizeScale: String(v / 100) } });
  const setShape = (id: string) => {
    const s = SHAPES.find((x) => x.id === id);
    updateActive({ effects: { ...effects, badgeRadius: s ? s.value : '' } });
  };

  return (
    <CardShell data-testid="badge-section">
      <SettingsCardHead title="التصميم — الشارات" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">حجم الشارة</span>
          <RangeInput min={70} max={150} step={5} value={pct}
            onChange={(v) => setSize(Number(v))} ariaLabel="حجم الشارة" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">100% = المظهر الحالي. يغيّر الحشو وحجم الخط والارتفاع معًا على كل الشارات.</p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">استدارة الشارة</span>
          <Select
            value={currentShape}
            onChange={setShape}
            ariaLabel="استدارة الشارة"
            options={SHAPES.map((s) => ({ value: s.id, label: s.label }))}
          />
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <span className="badge badge-success">مدفوع</span>
          <span className="badge badge-warning">معلّق</span>
          <span className="badge badge-error">متأخر</span>
          <span className="badge badge-info">جديد</span>
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, badgeSizeScale: '1', badgeRadius: '' } })}>إرجاع الشارات للأصل</Button>
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/BooksView.tsx (مدمج) ═════════ */
interface Book {
  id: string;
  categoryId: string | null;
  categoryName: LocalizedText | null;
  title: LocalizedText;
  description: LocalizedText | null;
  author: string | null;
  pdfUrl: string | null;
  pageCount: number | null;
  isFree: boolean;
  price: string | null;
  downloadCount: number | null;
  isPublished: boolean;
}

interface Draft__BooksView {
  title: string; author: string; description: string; categoryId: string; newTopic: string;
  pageCount: string; price: string; pdfUrl: string; isFree: boolean; isPublished: boolean;
}
const emptyDraft__BooksView = (): Draft__BooksView => ({
  title: '', author: '', description: '', categoryId: '', newTopic: '', pageCount: '', price: '', pdfUrl: '', isFree: true, isPublished: false,
});
const draftFrom__BooksView = (b: Book): Draft__BooksView => ({
  title: b.title?.ar ?? '', author: b.author ?? '', description: b.description?.ar ?? '', categoryId: b.categoryId ?? '', newTopic: '',
  pageCount: b.pageCount ? String(b.pageCount) : '', price: b.isFree ? '' : String(Number(b.price ?? 0)),
  pdfUrl: b.pdfUrl ?? '', isFree: b.isFree, isPublished: b.isPublished,
});

export function BooksView() {
  const toast = useToast();
  const fmt = useFormat();
  const perms = usePermissions();
  const canCreate = perms.can('academy:create');
  const canEdit = perms.can('academy:edit');
  const canDelete = perms.can('academy:delete');
  const manage = canEdit;

  const { rows: books, loading, error, refresh } = useApiRows<Book>(`/api/books${manage ? '?manage=1' : ''}`);
  const { topics, refresh: refreshTopics } = useTopics();
  const [previewBook, setPreviewBook] = useState<Book | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Draft__BooksView>(emptyDraft__BooksView());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null);
  const set = <K extends keyof Draft__BooksView>(k: K, v: Draft__BooksView[K]) => setForm((f) => ({ ...f, [k]: v }));

  const usedTopics = Array.from(
    new Map(books.filter((b) => b.categoryId && b.categoryName?.ar).map((b) => [b.categoryId as string, b.categoryName!.ar as string])).entries(),
  );

  const filteredBooks = books.filter((b) => {
    if (selectedCategory !== 'all' && b.categoryId !== selectedCategory) return false;
    const q = searchQuery.trim().toLowerCase();
    return !q || (b.title?.ar ?? '').toLowerCase().includes(q) || (b.author ?? '').toLowerCase().includes(q);
  });

  const openAdd = () => { setForm(emptyDraft__BooksView()); setEditingId(null); setModalOpen(true); };
  const openEdit = (b: Book) => { setForm(draftFrom__BooksView(b)); setEditingId(b.id); setModalOpen(true); };

  const save = async () => {
    if (!form.title.trim()) { toast.error('عنوان الكتاب مطلوب'); return; }
    setSaving(true);
    let categoryId = form.categoryId || null;
    if (form.newTopic.trim()) {
      categoryId = await createTopic(form.newTopic);
      if (!categoryId) { setSaving(false); toast.error('تعذّر إضافة التصنيف'); return; }
      refreshTopics();
    }
    const res = await sendJson(editingId ? `/api/books/${editingId}` : '/api/books', editingId ? 'PUT' : 'POST', {
      title: form.title, author: form.author, description: form.description, categoryId,
      pageCount: form.pageCount ? Number(form.pageCount) : null,
      price: form.isFree ? 0 : Number(form.price), isFree: form.isFree, pdfUrl: form.pdfUrl, isPublished: form.isPublished,
    });
    setSaving(false);
    if (!res.ok) { toast.error('تعذّر الحفظ', res.error); return; }
    toast.success(editingId ? 'تم تعديل الكتاب' : 'تمت إضافة الكتاب');
    setModalOpen(false);
    refresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await sendJson(`/api/books/${deleteTarget.id}`, 'DELETE');
    if (!res.ok) { toast.error('تعذّر الحذف', res.error); return; }
    toast.success('تم حذف الكتاب');
    setDeleteTarget(null);
    refresh();
  };

  const togglePublish = async (b: Book) => {
    const res = await sendJson(`/api/books/${b.id}`, 'PUT', { ...draftFrom__BooksView(b), categoryId: b.categoryId, pageCount: b.pageCount, price: b.isFree ? 0 : Number(b.price ?? 0), isPublished: !b.isPublished });
    if (!res.ok) { toast.error('تعذّر التحديث', res.error); return; }
    toast.success(b.isPublished ? 'الكتاب رجع مسودة' : 'تم نشر الكتاب');
    refresh();
  };

  const downloadBook = (b: Book) => {
    window.open(`/api/books/${b.id}/download`, '_blank', 'noopener');
    window.setTimeout(refresh, 1500);
  };

  const published = books.filter((b) => b.isPublished);

  return (
    <div data-section="books" style={moduleCssVars('books')}>
      <PageHeader
        icon={<BookOpen />}
        title="الكتب الرقمية"
        subtitle="مكتبة الكتب في صناعة المنظفات ومستحضرات التجميل"
        actions={canCreate ? (
          <HeaderActionButton label="إضافة كتاب" icon={<Plus size={20} />} color={BKV_COLORS.violet600} colorLight={BKV_COLORS.violet400} index={0} onClick={openAdd} />
        ) : undefined}
      />

      <StatRow>
        {[
          { label: 'كتاب متاح', value: fmt.number(published.length, 0), icon: <BookOpen size={20} /> },
          { label: 'كتاب مجاني', value: fmt.number(published.filter((b) => b.isFree).length, 0), icon: <Download size={20} /> },
          { label: 'عملية تحميل', value: fmt.number(books.reduce((s, b) => s + (b.downloadCount ?? 0), 0), 0), icon: <Download size={20} /> },
          { label: 'تصنيف', value: fmt.number(usedTopics.length, 0), icon: <Star size={20} /> },
        ].map((c, i) => (
          <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} index={i} />
        ))}
      </StatRow>

      {usedTopics.length > 0 && (
        <div className="mb-6">
          <div className="flex flex-wrap gap-3">
            {[['all', 'الكل'] as [string, string], ...usedTopics].map(([id, name]) => (
              <Button
                bare
                key={id}
                onClick={() => setSelectedCategory(id)}
                className={`px-4 py-2 dsr-control font-bold transition-all ${selectedCategory === id ? 'books-category-active shadow-lg' : 'bg-[color:var(--sys-surface-3)] text-[color:var(--sys-text-2)] hover:scale-105'}`}
              >
                {name}
              </Button>
            ))}
          </div>
        </div>
      )}

      <CardShell className="mb-6">
        <div className="card-body">
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={22} />
            <TextField bare placeholder="ابحث عن كتاب..." className="pr-12 text-lg" value={searchQuery} onChange={setSearchQuery} />
          </div>
        </div>
      </CardShell>

      <div data-tabs-slot className="tabs-slot" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBooks.map((book) => (
          <div key={book.id} className="card hover:shadow-xl transition-all overflow-hidden">
            <div className="h-48 bg-gradient-to-br from-[color:var(--sys-brand)] to-[color:var(--sys-info)] flex items-center justify-center relative">
              <BookOpen size={72} className="text-[color:var(--sys-surface)] opacity-30" />
              <div className="absolute top-3 right-3 flex gap-2">
                {book.isFree ? <StatusBadge label="مجاني" tone="green" /> : <MoneyAmount plain value={book.price} size="sm" />}
                {!book.isPublished && <StatusBadge label="مسودة" tone="amber" />}
              </div>
            </div>
            <div className="p-5">
              {book.categoryName?.ar && <StatusBadge label={book.categoryName.ar} tone="blue" />}
              <h2 className="text-lg font-extrabold mt-2 mb-1">{book.title?.ar}</h2>
              {book.author && <p className="text-sm text-[var(--text-muted)] font-semibold mb-2">{book.author}</p>}
              {book.description?.ar && <p className="text-sm text-[var(--text-secondary)] mb-3 leading-relaxed">{book.description.ar}</p>}
              <div className="flex items-center justify-between text-sm mb-4">
                {book.pageCount ? <span className="font-semibold text-[var(--text-muted)]">{fmt.number(book.pageCount, 0)} صفحة</span> : <span />}
                <span className="font-semibold text-[var(--text-muted)]">{fmt.number(book.downloadCount ?? 0, 0)} تحميل</span>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setPreviewBook(book)}><Eye size={16} />معاينة</Button>
                {book.pdfUrl && book.isPublished && (
                  <Button variant="primary" size="sm" className="flex-1" onClick={() => downloadBook(book)}><Download size={16} />تحميل</Button>
                )}
              </div>
              {(canEdit || canDelete) && (
                <div className="flex gap-2 mt-2">
                  {canEdit && <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(book)}><Pencil size={16} />تعديل</Button>}
                  {canEdit && <Button variant="outline" size="sm" className="flex-1" onClick={() => void togglePublish(book)}>{book.isPublished ? 'إلغاء النشر' : 'نشر'}</Button>}
                  {canDelete && <Button variant="outline" size="sm" ariaLabel="حذف الكتاب" onClick={() => setDeleteTarget(book)}><Trash2 size={16} /></Button>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <EmptyState
          className="py-12"
          icon={null}
          title="تعذّر تحميل الكتب"
          description="تأكد من اتصال قاعدة البيانات ثم أعد المحاولة"
          descriptionVariant="spaced"
        />
      )}
      {!error && !loading && filteredBooks.length === 0 && (
        <EmptyState
          className="py-12"
          icon={<BookOpen />}
          title={books.length === 0 ? 'لا توجد كتب بعد' : 'لا توجد كتب مطابقة'}
          description={
            books.length === 0 ? (canCreate ? 'اضغط «إضافة كتاب» لإضافة أول كتاب' : 'لم تُضف كتب حتى الآن') : 'جرب البحث بكلمات مختلفة أو اختر تصنيف آخر'
          }
          descriptionVariant="spaced"
        />
      )}

      <Modal
        isOpen={!!previewBook}
        onClose={() => setPreviewBook(null)}
        title={previewBook?.title?.ar ?? ''}
        subtitle={previewBook ? [previewBook.author, previewBook.categoryName?.ar].filter(Boolean).join(' • ') : ''}
        icon={BookOpen}
        size="lg"
        className="form-tinted"
        footer={<Button variant="secondary" onClick={() => setPreviewBook(null)}>إغلاق</Button>}
      >
        <p className="text-[var(--text-secondary)]">{previewBook?.description?.ar || 'لا يوجد وصف لهذا الكتاب'}</p>
        {previewBook?.pageCount ? <p className="mt-3 text-sm text-[var(--text-muted)]">{fmt.number(previewBook.pageCount, 0)} صفحة</p> : null}
      </Modal>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'تعديل كتاب' : 'إضافة كتاب'}
        subtitle="البيانات والسعر وحالة النشر"
        icon={BookOpen}
        size="full"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton label={saving ? 'جارٍ الحفظ...' : 'حفظ الكتاب'} icon={<Check size={20} />} color={BKV_COLORS.violet600} colorLight={BKV_COLORS.violet400} index={0} onClick={() => void save()} disabled={saving} />
            <HeaderActionButton label="إلغاء" icon={<X size={20} />} color={BKV_COLORS.red600} colorLight={BKV_COLORS.red100} index={1} onClick={() => setModalOpen(false)} />
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          <div className="sm:col-span-2"><TextField label="عنوان الكتاب" required value={form.title} onChange={(v) => set('title', v)} /></div>
          <TextField label="المؤلف" value={form.author} onChange={(v) => set('author', v)} />
          <TextField label="عدد الصفحات" type="number" value={form.pageCount} onChange={(v) => set('pageCount', v)} />
          <Select
            label="التصنيف"
            placeholder="بدون تصنيف"
            options={[{ value: '', label: 'بدون تصنيف' }, ...topics.map((x) => ({ value: x.id, label: x.name }))]}
            value={form.categoryId}
            onChange={(v) => set('categoryId', v)}
          />
          <TextField label="أو أضف تصنيفاً جديداً" value={form.newTopic} onChange={(v) => set('newTopic', v)} />
          <div className="sm:col-span-2"><Textarea label="الوصف" rows={4} value={form.description} onChange={(v) => set('description', v)} /></div>
          <div className="sm:col-span-2"><TextField label="رابط ملف الكتاب (PDF)" value={form.pdfUrl} onChange={(v) => set('pdfUrl', v)} /></div>
          <Switch label="كتاب مجاني" checked={form.isFree} onChange={(v) => set('isFree', v)} />
          {!form.isFree && <TextField label="السعر" type="number" value={form.price} onChange={(v) => set('price', v)} />}
          <Switch label="منشور (يظهر لكل المستخدمين)" checked={form.isPublished} onChange={(v) => set('isPublished', v)} />
        </div>
      </Modal>

      <DeleteConfirm
        isOpen={!!deleteTarget}
        title="حذف كتاب"
        headline={`«${deleteTarget?.title?.ar ?? ''}»`}
        effect="الكتاب هيتحذف من المكتبة نهائياً."
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

/* ═════════ src/components/settings/CategoriesManagerView.tsx (مدمج) ═════════ */
type CategoryType = 'raw_material' | 'product' | 'formula' | 'lesson' | 'expense';

interface CategoryRow {
  id: string;
  name: { ar: string };
  type: CategoryType;
  section: string | null;
  sortOrder: number | null;
}

const TYPE_LABELS: Record<CategoryType, string> = {
  raw_material: 'مواد خام',
  product: 'منتجات',
  formula: 'تركيبات',
  lesson: 'دروس الأكاديمية',
  expense: 'مصروفات',
};
const TYPE_ORDER: CategoryType[] = ['raw_material', 'product', 'formula', 'lesson', 'expense'];

const SECTION_LABELS: Record<string, string> = {
  detergents: 'المنظفات',
};

interface Draft__CategoriesManagerView {
  name: string;
  type: CategoryType;
  section: string;
}
const EMPTY_DRAFT: Draft__CategoriesManagerView = { name: '', type: 'raw_material', section: '' };

async function fetchCategories(): Promise<CategoryRow[] | null> {
  try {
    const res = await fetch('/api/categories', { cache: 'no-store' });
    const json = (await res.json().catch(() => null)) as { success?: boolean; data?: CategoryRow[] } | null;
    return res.ok && json?.success ? (json.data ?? []) : null;
  } catch {
    return null;
  }
}

/** إدارة التصنيفات من الإعدادات — تستخدم /api/categories الموجود (إضافة/تعديل/حذف ناعم). */
export function CategoriesManagerView() {
  const toast = useToast();
  const [rows, setRows] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<CategoryType>('raw_material');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft__CategoriesManagerView>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);

  const applyResult = useCallback(
    (data: CategoryRow[] | null) => {
      if (data) setRows(data);
      else toast.error('تعذر تحميل التصنيفات', 'تأكد من الاتصال وحاول مرة أخرى.');
      setLoading(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const load = useCallback(async () => applyResult(await fetchCategories()), [applyResult]);

  useEffect(() => {
    void fetchCategories().then(applyResult);
  }, [applyResult]);

  const visible = useMemo(
    () =>
      rows
        .filter((r) => r.type === typeFilter)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.ar.localeCompare(b.name.ar, 'ar')),
    [rows, typeFilter],
  );

  const openCreate = () => {
    setEditingId(null);
    setDraft({ ...EMPTY_DRAFT, type: typeFilter });
    setModalOpen(true);
  };

  const openEdit = (row: CategoryRow) => {
    setEditingId(row.id);
    setDraft({ name: row.name.ar, type: row.type, section: row.section ?? '' });
    setModalOpen(true);
  };

  const save = async () => {
    const name = draft.name.trim();
    if (!name) {
      toast.warning('اسم مطلوب', 'أدخل اسم التصنيف.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(editingId ? `/api/categories/${editingId}` : '/api/categories', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: { ar: name },
          type: draft.type,
          section: draft.section || undefined,
        }),
      });
      const json = (await res.json().catch(() => null)) as
        | { success?: boolean; error?: string; existed?: boolean }
        | null;
      if (!res.ok || !json?.success) {
        toast.error('تعذر الحفظ', json?.error || 'حدث خطأ أثناء حفظ التصنيف.');
        return;
      }
      if (json.existed) toast.info('التصنيف موجود', `«${name}» موجود بالفعل.`);
      else toast.success(editingId ? 'تم التحديث' : 'تمت الإضافة', `«${name}»`);
      setModalOpen(false);
      await load();
    } catch {
      toast.error('تعذر الاتصال', 'تعذر الاتصال بالخادم.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const target = deleteTarget;
    if (!target) return;
    setDeleteTarget(null);
    try {
      const res = await fetch(`/api/categories/${target.id}`, { method: 'DELETE' });
      const json = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (!res.ok || !json?.success) {
        toast.error('تعذر الحذف', json?.error || 'حدث خطأ أثناء الحذف.');
        return;
      }
      toast.success('تم الحذف', `«${target.name.ar}»`);
      await load();
    } catch {
      toast.error('تعذر الاتصال', 'تعذر الاتصال بالخادم.');
    }
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Layers} title="التصنيفات" subtitle="تصنيفات المواد والمنتجات والتراكيب" actions={<HeaderActionButton label="تصنيف جديد" icon={<Plus size={20} />} color="var(--sc)" colorLight="var(--sc)" index={0} onClick={openCreate} />} />
      <div className="card-body space-y-5">
        <div className="flex flex-wrap gap-2">
          {TYPE_ORDER.map((type) => (
            <Button
              key={type}
              type="button"
              variant={type === typeFilter ? 'primary' : 'secondary'}
              onClick={() => setTypeFilter(type)}
            >
              {TYPE_LABELS[type]} ({rows.filter((r) => r.type === type).length})
            </Button>
          ))}
        </div>

        {loading ? null : visible.length === 0 ? (
          <EmptyState
            title="لا توجد تصنيفات"
            description={`لم تُضف تصنيفات ${TYPE_LABELS[typeFilter]} بعد.`}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table className="table">
              <THead>
                <TR>
                  <TH>الاسم</TH>
                  <TH>القسم</TH>
                  <TH className="rm-col-actions">الإجراءات</TH>
                </TR>
              </THead>
              <TBody>
                {visible.map((row) => (
                  <TR key={row.id}>
                    <TD>{row.name.ar}</TD>
                    <TD>{row.section ? SECTION_LABELS[row.section] ?? row.section : 'كل الأقسام'}</TD>
                    <TD className="rm-col-actions">
                      <div className="flex items-center gap-2">
                        <Button type="button" variant="secondary" size="sm" onClick={() => openEdit(row)}>
                          <Pencil size={16} />
                          تعديل
                        </Button>
                        <Button type="button" variant="danger" size="sm" onClick={() => setDeleteTarget(row)}>
                          <Trash2 size={16} />
                          حذف
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'تعديل تصنيف' : 'إضافة تصنيف'}
        subtitle="الاسم والنوع والقسم"
        icon={Layers}
        size="md"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label={saving ? 'جاري الحفظ...' : 'حفظ التصنيف'}
              icon={<Check size={20} />}
              color="var(--sc)" colorLight="var(--sc)" index={0}
              onClick={() => void save()}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color="var(--sc)" colorLight="var(--sc)" index={1}
              onClick={() => setModalOpen(false)}
            />
          </>
        }
      >
        <div className="space-y-4">
          <TextField
            label="اسم التصنيف"
            value={draft.name}
            onChange={(v) => setDraft({ ...draft, name: v })}
            placeholder="مثال: زيوت"
          />
          <Select
            label="النوع"
            options={TYPE_ORDER.map((t) => ({ value: t, label: TYPE_LABELS[t] }))}
            value={draft.type}
            onChange={(v) => setDraft({ ...draft, type: v as CategoryType })}
            disabled={!!editingId}
          />
          <Select
            label="القسم"
            options={[
              { value: '', label: 'كل الأقسام' },
              ...Object.entries(SECTION_LABELS).map(([value, label]) => ({ value, label })),
            ]}
            value={draft.section}
            onChange={(v) => setDraft({ ...draft, section: v })}
          />
        </div>
      </Modal>

      <DeleteConfirm
        isOpen={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void remove()}
        title="حذف تصنيف"
        headline={`«${deleteTarget?.name.ar ?? ''}»`}
        effect="سيختفي التصنيف من القوائم، وتُفصل عنه المواد والمنتجات والتركيبات المرتبطة به دون حذفها."
        warning="الإجراء ده ما بيتترجعش."
      />
    </CardShell>
  );
}

/* ═════════ src/components/settings/ColorSourceSection.tsx (مدمج) ═════════ */
/** بيحوّل قيمة اللوحة لصيغة منتقي اللون (ست خانات) أو null لو فيها شفافية. */
function hexOf(value: string | undefined): string | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  if (/^#[0-9a-f]{3}$/.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  return null;
}

/**
 * قسم «مصدر اللون» في الإعدادات.
 * بيقرأ من اللوحة الوحيدة (palette.css) مباشرة، وبيكتب على نفس التوكنات،
 * فأي تغيير هنا بينزل على كل الأقسام اللي بتستهلك التوكن ده.
 */
export function ColorSourceSection() {
  const [overrides, setOverrides] = useState<ColorSourceOverrides>({});
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>(PALETTE_USAGE[0]?.key ?? '');
  const [msg, setMsg] = useState('');
  const [themeOwned, setThemeOwned] = useState<string[]>([]);

  useEffect(() => {
    /* قراءة التخزين المحلي وتطبيق التوكنات تتم بعد أول رسم (ميكروتاسك) حتى يطابق
       السيرفر والعميل، وبلا كتابة حالة متزامنة داخل الـeffect. */
    queueMicrotask(() => {
      const stored = loadColorSource();
      setOverrides(stored);
      applyColorSource(stored);
    });
  }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PALETTE_USAGE;
    return PALETTE_USAGE.filter((u) => u.key.includes(q) || u.semantics.some((s) => s.includes(q)));
  }, [query]);

  const row = PALETTE_USAGE.find((u) => u.key === selected) ?? PALETTE_USAGE[0];

  /* أسماء دلالية بيكتبها محرك الثيم على :root بقيمة مباشرة، فبتتغلّب على اللوحة
     لحد ما الثيم نفسه يتغيّر. بنقولها للمستخدم بدل ما نفاجئه. */
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let alive = true;
    /* قراءة ما كتبه محرك الثيم على :root بعد الرسم — ميكروتاسك، ومفيش setState متزامن */
    queueMicrotask(() => {
      if (!alive) return;
      const target = PALETTE_USAGE.find((u) => u.key === selected) ?? PALETTE_USAGE[0];
      if (!target) return;
      const root = document.documentElement;
      const owned = target.semantics.filter((name) => root.style.getPropertyValue(name).trim() !== '');
      setThemeOwned((prev) => (prev.join('|') === owned.join('|') ? prev : owned));
    });
    return () => {
      alive = false;
    };
  }, [selected, overrides]);
  const base = row ? hexOf(P[row.key as PaletteKey]) : null;
  const current = row ? overrides[row.key] ?? base ?? '' : '';
  const changed = Object.keys(overrides).length;

  const setToken = (key: string, value: string) => {
    const next = { ...overrides, [key]: value };
    setOverrides(next);
    applyColorSource(next);
    setMsg(saveColorSource(next) ? 'اتحفظ واتطبق على كل الأقسام' : 'مقدرتش أحفظ محليًا');
  };

  const resetToken = (key: string) => {
    const next = { ...overrides };
    delete next[key];
    setOverrides(next);
    applyColorSource(next);
    saveColorSource(next);
    setMsg('رجع لأصل اللوحة');
  };

  const resetAll = () => {
    clearColorSource();
    setOverrides({});
    setMsg('كل الألوان رجعت للوحة الأصلية');
  };

  return (
    <CardShell data-testid="color-source-section">
      <SettingsCardHead title="مصدر اللون الواحد" />
      <div className="card-body space-y-4">
        <p className="text-sm opacity-80">
          كل لون في البرنامج بيخرج من لوحة واحدة. التوكنات اللي تحت هي اللي الطبقات الدلالية بتشاور عليها،
          وتغيير أي واحدة هنا بينزل فورًا على كل الأقسام اللي بتستخدمها.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <SearchField value={query} onChange={setQuery} placeholder="دوّر بتوكن أو باسم دلالي…" />
          <span className="text-xs opacity-70">{rows.length} من {PALETTE_USAGE.length} توكن · متغيّر: {changed}</span>
          <Button variant="outline" onClick={resetAll}>إرجاع الكل للوحة</Button>
          {msg ? <span className="text-xs font-bold">{msg}</span> : null}
        </div>

        {row ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm" dir="ltr">{`--p-${row.key}`}</span>
              <span className="text-xs opacity-70" dir="ltr">{overrides[row.key] ?? P[row.key as PaletteKey]}</span>
              <Button variant="outline" onClick={() => resetToken(row.key)}>إرجاع التوكن</Button>
            </div>
            {base ? (
              <ColorPickerField
                key={row.key}
                value={current}
                onChange={(v) => setToken(row.key, v)}
                ariaLabel={`لون التوكن ${row.key}`}
              />
            ) : (
              <p className="text-xs opacity-70">التوكن ده فيه شفافية، فتعديله محتاج قيمة rgba كاملة — من اللوحة مباشرة.</p>
            )}
            <p className="text-xs opacity-70" dir="ltr">{row.semantics.join(' · ')}</p>
            {themeOwned.length > 0 ? (
              <p className="text-xs opacity-80">
                الأسماء دي بيغطيها الثيم النشط دلوقتي ({themeOwned.join(' · ')})، فتغيير التوكن مش هيظهر فيها لحد ما الثيم يتغيّر.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((u) => (
            <Button
              key={u.key}
              variant={u.key === row?.key ? 'primary' : 'outline'}
              onClick={() => setSelected(u.key)}
            >
              <span className="font-mono text-xs" dir="ltr">{`--p-${u.key}`}</span>
            </Button>
          ))}
        </div>
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/ColorsSection.tsx (مدمج) ═════════ */
/**
 * قسم «الألوان» في الإعدادات: يعرض الثيمات الجاهزة ويسمح بتعديل ألوان الثيم النشط.
 * كل القيم تذهب إلى نظام الثيمات المركزي (DesignProvider → applyThemeTokens)
 * فتسري على كل الصفحات، والافتراضي هو الشكل الحالي بالحرف.
 */
const FIELDS: { key: keyof ReturnType<typeof useDesign>['active']['colors']; label: string }[] = [
  { key: 'primary', label: 'اللون الأساسي' },
  { key: 'primaryLight', label: 'الأساسي الفاتح' },
  { key: 'primaryDark', label: 'الأساسي الغامق' },
  { key: 'secondary', label: 'اللون الثانوي' },
  { key: 'accent', label: 'لون التمييز' },
  { key: 'background', label: 'خلفية الصفحة' },
  { key: 'surface', label: 'خلفية الأسطح (البطاقات)' },
  { key: 'border', label: 'لون الحدود' },
  { key: 'textPrimary', label: 'لون النص الأساسي' },
  { key: 'tableHeadBg', label: 'خلفية رأس الجدول' },
  { key: 'modalBg', label: 'خلفية النوافذ' },
  { key: 'navBg', label: 'خلفية الشريط الجانبي' },
];

export function ColorsSection() {
  const { themes, activeId, active, setActive, updateActive, usingServerCopy, addTheme, resetActive } = useDesign();

  const setColor = (key: string, value: string) => {
    updateActive({ colors: { ...active.colors, [key]: value } });
  };

  return (
    <CardShell data-testid="colors-section">
      <SettingsCardHead title="التصميم — الألوان" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">الثيم</span>
          <Select
            value={activeId}
            onChange={setActive}
            ariaLabel="الثيم"
            options={themes.map((t) => ({ value: t.id, label: t.name }))}
          />
          <span className="text-xs font-normal">{usingServerCopy ? 'محفوظ في القاعدة' : 'محفوظ محليًا'}</span>
        </label>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map((f) => (
            <label key={f.key} className="flex items-center gap-3 text-sm font-bold">
              <ColorInput
                value={String(active.colors[f.key] ?? P['000000'])}
                onChange={(v) => setColor(String(f.key), v)}
                ariaLabel={f.label}
              />
              <span className="flex-1">{f.label}</span>
              <code className="text-xs opacity-70">{String(active.colors[f.key] ?? '')}</code>
            </label>
          ))}
        </div>
      </div>
      <div className="card-footer flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => addTheme('تصميم مخصص')}>نسخة مخصصة</Button>
        <Button variant="outline" onClick={resetActive}>إرجاع الثيم للأصل</Button>
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/FeaturedCurrenciesCard.tsx (مدمج) ═════════ */
/* هوية القسم — ذهبي (مطابق لعملة البرنامج) */
const SC__FeaturedCurrenciesCard = {
  main: 'var(--fcc-amber-600)',
  deep: 'var(--fcc-amber-800)',
  bright: 'var(--fcc-amber-500)',
  light: 'var(--fcc-amber-50)',
  soft: 'var(--fcc-amber-200)',
  softer: 'var(--fcc-amber-100)',
  pale: 'var(--fcc-amber-400)',
};

/* منطقة العملة — تستخدم في حبة «القسم» كأنها قسم التركيبات */
const REGION: Record<string, string> = {
  EGP: 'مصر',
  SAR: 'الخليج',
  AED: 'الخليج',
  KWD: 'الخليج',
  BHD: 'الخليج',
  OMR: 'الخليج',
  QAR: 'الخليج',
  JOD: 'الأردن',
  TND: 'تونس',
  LYD: 'ليبيا',
  DZD: 'الجزائر',
  MAD: 'المغرب',
  LBP: 'لبنان',
  USD: 'أمريكا',
  EUR: 'أوروبا',
  GBP: 'بريطانيا',
  TRY: 'تركيا',
  CNY: 'الصين',
  JPY: 'اليابان',
  INR: 'الهند',
};

/* ألوان أساسية لكل عملة مستوحاة من علم البلد — تُستخدم في حبة «الكود» أعلى البطاقة */
const FLAG_COLORS: Record<string, { main: string; deep: string }> = {
  EGP: { main: 'var(--fcc-egp-main)', deep: 'var(--fcc-egp-deep)' },
  SAR: { main: 'var(--fcc-sar-main)', deep: 'var(--fcc-sar-deep)' },
  AED: { main: 'var(--fcc-aed-main)', deep: 'var(--fcc-aed-deep)' },
  KWD: { main: 'var(--fcc-kwd-main)', deep: 'var(--fcc-kwd-deep)' },
  BHD: { main: 'var(--fcc-egp-main)', deep: 'var(--fcc-egp-deep)' },
  OMR: { main: 'var(--fcc-omr-main)', deep: 'var(--fcc-omr-deep)' },
  QAR: { main: 'var(--fcc-qar-main)', deep: 'var(--fcc-qar-deep)' },
  JOD: { main: 'var(--fcc-jod-main)', deep: 'var(--fcc-jod-deep)' },
  TND: { main: 'var(--fcc-tnd-main)', deep: 'var(--fcc-tnd-deep)' },
  LYD: { main: 'var(--fcc-lyd-main)', deep: 'var(--fcc-lyd-deep)' },
  DZD: { main: 'var(--fcc-dzd-main)', deep: 'var(--fcc-dzd-deep)' },
  MAD: { main: 'var(--fcc-mad-main)', deep: 'var(--fcc-mad-deep)' },
  LBP: { main: 'var(--fcc-lbp-main)', deep: 'var(--fcc-lbp-deep)' },
  TRY: { main: 'var(--fcc-try-main)', deep: 'var(--fcc-try-deep)' },
  USD: { main: 'var(--fcc-usd-main)', deep: 'var(--fcc-usd-deep)' },
  EUR: { main: 'var(--fcc-eur-main)', deep: 'var(--fcc-eur-deep)' },
  GBP: { main: 'var(--fcc-gbp-main)', deep: 'var(--fcc-gbp-deep)' },
  CNY: { main: 'var(--fcc-cny-main)', deep: 'var(--fcc-cny-deep)' },
  JPY: { main: 'var(--fcc-jpy-main)', deep: 'var(--fcc-jpy-deep)' },
  INR: { main: 'var(--fcc-inr-main)', deep: 'var(--fcc-inr-deep)' },
};

export function FeaturedCurrenciesCard({
  currencies,
  baseCode,
  onSelectCode,
  onReorder,
}: {
  currencies: CurrencyOption[];
  baseCode: string;
  onSelectCode?: (code: string) => void;
  onReorder?: (next: CurrencyOption[]) => void;
}) {
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, code: string) => {
    e.dataTransfer.setData('text/plain', code);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetCode: string) => {
    e.preventDefault();
    const draggedCode = e.dataTransfer.getData('text/plain');
    if (!draggedCode || draggedCode === targetCode || !onReorder) return;
    const oldIdx = currencies.findIndex(c => c.code.toUpperCase() === draggedCode.toUpperCase());
    const newIdx = currencies.findIndex(c => c.code.toUpperCase() === targetCode.toUpperCase());
    if (oldIdx < 0 || newIdx < 0) return;
    const next = [...currencies];
    const [removed] = next.splice(oldIdx, 1);
    next.splice(newIdx, 0, removed);
    onReorder(next);
  };
  const secondary = useMemo(
    () => currencies.filter((c) => !c.isDefault && c.isActive !== false),
    [currencies],
  );
  const usd = useMemo(
    () => currencies.find((c) => c.code.toUpperCase() === 'USD'),
    [currencies],
  );
  const base = useMemo(
    () => currencies.find((c) => c.isDefault) || currencies[0],
    [currencies],
  );
  const top = useMemo(() => {
    return secondary.reduce<CurrencyOption | null>((best, c) => {
      const r = parseLocalizedNumber(c.rate || '1');
      if (!Number.isFinite(r) || r <= 0) return best;
      if (!best) return c;
      return r> parseLocalizedNumber(best.rate || '1') ? c : best;
    }, null);
  }, [secondary]);

  /* العملة المميزة = عملة البرنامج المختارة من الجدول (prop مباشر → يتحدث فورًا)،
     ومتوافقة مع أول رندر على السيرفر والعميل */
  const featured = useMemo(() => {
    const pc = (baseCode || '').toUpperCase();
    return (
      currencies.find((c) => c.code.toUpperCase() === pc) ||
      base ||
      top ||
      secondary[0] ||
      currencies[0]
    );
  }, [currencies, baseCode, base, top, secondary]);

  if (!featured) return null;

  const code = featured.code.toUpperCase();
  const activeBaseCode = (base?.code || baseCode).toUpperCase();
  const rate = parseLocalizedNumber(featured.rate || '1');
  const usdRate = usd ? parseLocalizedNumber(usd.rate || '1') : 0;
  const isUsd = code === 'USD';
  const isEgp = code === 'EGP';
  const isBase = activeBaseCode === code;

  /* السعر المخزّن دائمًا «قيمة 1 وحدة مقابل عملة البرنامج» مهما كانت
     الأساسية (تُعاد معايرته عند تغييرها) — لا قلب خاص للجنيه. */
  const displayRate = isBase ? 1 : rate;

  /* سعر الدولار أمام العملة المختارة */
  const dollarVsCurrency = isUsd || rate <= 0 || usdRate <= 0 ? null : usdRate / rate;

  return (
    <div className="mb-5 cursor-text select-text fcc-auto-1">
      {/* بطاقة العملة المميزة — بنفس تصميم بطاقة التركيبات (FRM-002) */}
      <div className="group relative dsr-control overflow-hidden flex flex-col transition-all duration-[var(--ds-t-0p3)] fcc-card-hover-shadow fcc-auto-2"

 style={{ ['--fcc-dyn-3' as string]: `linear-gradient(135deg, ${FLAG_COLORS[code]?.main || SC__FeaturedCurrenciesCard.main}, ${FLAG_COLORS[code]?.deep || SC__FeaturedCurrenciesCard.deep})` }}>
        <div className="fcc-auto-3" />
        <div className="fcc-auto-4" />

        <div className="relative z-10 w-full flex flex-wrap items-center gap-5 text-[color:var(--sys-surface)] hover:brightness-110 transition-all duration-[var(--ds-t-0p2)] [*]:cursor-text [*]:transition-all [*]:duration-[var(--ds-t-0p2)] [*]:hover:brightness-[1.08] fcc-auto-1">
          {/* العلم الكبير */}
          <div className="relative flex-shrink-0 transition-transform duration-[var(--ds-t-0p5)] group-hover:scale-110">
            <div className="flex items-center justify-center fcc-auto-5">
              <CountryFlag code={code} size={92} rounded={false} title={code} />
            </div>
            {!isUsd && (
              <span
 className="absolute -bottom-2.5 -start-2 inline-flex items-center px-4 py-2 dsr-pill text-sm font-black cursor-text fcc-auto-6"

 style={{ ['--fcc-dyn-4' as string]: SC__FeaturedCurrenciesCard.main, ['--fcc-dyn-5' as string]: `var(--px-2) solid ${SC__FeaturedCurrenciesCard.main}` }}>
                <span lang="en" dir="ltr" className="font-black">
                  {dollarVsCurrency !== null ? `${formatFactor__currencies(dollarVsCurrency)} ${code}` : '—'}
                </span>
              </span>
            )}
          </div>

          <div className="flex-1 min-w-[var(--p-px-220)]">
            {/* حبوب علوية: الكود + القسم + الحالة */}
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span
 className="bravo-badge inline-block cursor-text text-[color:var(--sys-surface)] py-1.5 hover:scale-110 hover:brightness-110 fcc-auto-7"

 style={{ ['--fcc-dyn-6' as string]: `linear-gradient(135deg, ${FLAG_COLORS[code]?.main || SC__FeaturedCurrenciesCard.deep}, ${FLAG_COLORS[code]?.deep || 'var(--fcc-c-78350f)'})` }}>
                <span lang="en" dir="ltr">{code}</span>
              </span>
              <span
 className="bravo-badge inline-block cursor-text text-[color:var(--sys-surface)] py-1.5 hover:scale-110 hover:brightness-110 fcc-auto-8"

 style={{ ['--fcc-dyn-7' as string]: `linear-gradient(135deg, var(--fcc-amber-500), ${SC__FeaturedCurrenciesCard.main})` }}>
                القسم: {REGION[code] || 'دولية'}
              </span>
              <span
 className="bravo-badge inline-flex items-center gap-1.5 cursor-text py-1.5 text-[color:var(--sys-surface)] hover:scale-110 hover:brightness-110 fcc-auto-9">
                ✓ نشطة
              </span>
            </div>

            {/* الاسم */}
            <h1
 className="inline-block text-2xl md:text-4xl font-extrabold drop-shadow transition-all duration-[var(--ds-t-0p3)] origin-right hover:-translate-y-1 hover:scale-[1.04] fcc-title-hover-shadow fcc-auto-10">
              {featured.name?.ar || code}
            </h1>
            {featured.name?.en ? (
              <div lang="en" dir="ltr" className="text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-sm md:text-base font-bold mt-0.5 drop-shadow">
                {featured.name.en} — {featured.symbol}
              </div>
            ) : null}

            {/* الوصف: سعر العملة + سعرها أمام الدولار */}
            <p className="text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-base md:text-lg font-semibold mt-2 leading-relaxed drop-shadow space-y-1 transition-all duration-[var(--ds-t-0p3)] hover:brightness-125 group [&>span]:transition-all [&>span]:duration-[var(--ds-t-0p2)] [&>span:hover]:brightness-110">
              <span className="block">
                1&nbsp;
                <span lang="en" dir="ltr" className="font-black">{code}</span>
                {isBase ? (
                  ` — عملة البرنامج الأساسية (ثابتة = 1.00)`
                ) : (
                  <>
                    {' '}= {formatFactor__currencies(displayRate)}&nbsp;
                    <span lang="en" dir="ltr" className="font-black">{activeBaseCode}</span>
                  </>
                )}
              </span>
              {activeBaseCode === 'EGP' && isUsd ? (
                <span className="block">
                  العملة الأساسية EGP: كل الحسابات تُعرض بالجنيه المصري.
                </span>
              ) : activeBaseCode === 'EGP' ? (
                <span className="block">
                  1 دولار&nbsp;
                  <span lang="en" dir="ltr" className="font-black">(USD)</span>
                  {' '}= {formatFactor__currencies(usdRate)}&nbsp;
                  <span lang="en" dir="ltr" className="font-black">EGP</span>
                </span>
              ) : (
                <span className="block">
                  1 دولار&nbsp;
                  <span lang="en" dir="ltr" className="font-black">(USD)</span>
                  {' '}= {formatFactor__currencies(code === 'USD' ? 1 : (usdRate> 0 ? usdRate / rate : 0))}&nbsp;
                  <span lang="en" dir="ltr" className="font-black">{code}</span>
                </span>
              )}
            </p>

            {/* شارات التفاصيل */}
            <div className="flex flex-wrap gap-2 mt-3">
              {[
                { icon: <Coins size={14} />, label: 'الرمز', value: featured.symbol || '—', ltr: true },
                { icon: <Globe2 size={14} />, label: 'دولة العلم', value: REGION[code] || code, ltr: false },
                { icon: <Star size={14} />, label: 'النوع', value: isBase ? 'عملة البرنامج' : 'عملة ثانوية', ltr: false },
                {
                  icon: <TrendingUp size={14} />,
                  label: activeBaseCode === 'EGP' ? 'السعر (ج.م)' : `السعر (${activeBaseCode})`,
                  value: formatFactor__currencies(displayRate),
                  ltr: true,
                },
                {
                  icon: <CheckCircle2 size={14} />,
                  label: 'قيمة الدولار الواحد',
                  value: activeBaseCode === 'EGP' ? `${formatFactor__currencies(usdRate)} EGP` : `${code === 'USD' ? '1.00' : formatFactor__currencies(dollarVsCurrency ?? 0)} ${code}`,
                  ltr: true,
                },
              ].map((chip) => (
                <span
                  key={chip.label}
 className="bravo-badge inline-flex items-center gap-1.5 py-1.5 hover:scale-105 cursor-text fcc-auto-11">
                  <span className="text-[color:var(--c-amber-200)]">{chip.icon}</span>
                  <span className="text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)]">{chip.label}:</span>
                  <span lang="en" dir={chip.ltr ? 'ltr' : 'rtl'} className="font-extrabold text-[color:var(--sys-surface)]">{chip.value}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

/* ═════════ src/components/settings/CurrenciesManagerView.tsx (مدمج) ═════════ */
/* هوية القسم — ذهبي (مطابق لشريحة عملة البرنامج في الشاشات).
   القيم كلها في tokens.css؛ هنا مجرد أسماء مركزية تُستخدم في الربط الديناميكي. */
const SC = {
  main: 'var(--cmr-main)',
  deep: 'var(--cmr-deep)',
  bright: 'var(--cmr-bright)',
  light: 'var(--cmr-light)',
  soft: 'var(--cmr-soft)',
  softer: 'var(--cmr-softer)',
  pale: 'var(--cmr-pale)',
};

interface CurrencyDraft {
  code: string;
  nameAr: string;
  nameEn: string;
  symbol: string;
  rate: string;
  isDefault: boolean;
  isActive: boolean;
}

function emptyDraft__CurrenciesManagerView(): CurrencyDraft {
  return { code: '', nameAr: '', nameEn: '', symbol: '', rate: '', isDefault: false, isActive: true };
}

/* القيمة المعروضة هي السعر المخزّن نفسه دائمًا: «قيمة 1 وحدة مقابل عملة
   البرنامج» — تُعاد معايرته عند تغيير الأساسية، فلا قلب إضافي عند العرض
   (كان الجدول يعرض مقلوب السعر لو الأساسية غير الجنيه، فيختلف عن حقل
   التعديل وبطاقة العملة المميزة ويُفسد أي تصحيح يدوي). */
function displayedRate(c: CurrencyOption, _list?: CurrencyOption[]): number {
  if (c.isDefault) return 1;
  const cRate = parseLocalizedNumber(c.rate || '1');
  return Number.isFinite(cRate) && cRate > 0 ? cRate : NaN;
}

function draftFromCurrency(c: CurrencyOption): CurrencyDraft {
  return {
    code: c.code,
    nameAr: c.name?.ar ?? '',
    nameEn: c.name?.en ?? '',
    symbol: c.symbol,
    rate: String(c.rate ?? ''),
    isDefault: Boolean(c.isDefault),
    isActive: c.isActive !== false,
  };
}

function Chips({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string; icon?: React.ReactNode }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Button
            bare
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`bravo-cm-cat-btn flex items-center gap-2 px-5 py-2.5 dsr-control font-bold border-2 transition-all duration-[var(--ds-t-0p2)] cursor-pointer${
              active ? ' bravo-cm-cat-btn--active' : ''
            }`}
          >
            {o.icon}
            {o.label}
          </Button>
        );
      })}
    </div>
  );
}

export function CurrenciesManagerView() {
  const toast = useToast();
  const [currencies, setCurrencies] = useState<CurrencyOption[]>(DEFAULT_CURRENCIES);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CurrencyDraft>(emptyDraft__CurrenciesManagerView());
  const [deleteTarget, setDeleteTarget] = useState<CurrencyOption | null>(null);
  const [programCode, setProgramCode] = useState('EGP');
  const [typeFilter, setTypeFilter] = useState<'all' | 'default' | 'secondary'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'highest' | 'lowest' | 'az'>('default');
  const [confirmReset, setConfirmReset] = useState(false);
  const [updatingRates, setUpdatingRates] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragPointer, setDragPointer] = useState<number | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const overRef = useRef<{ id: string; lower: boolean } | null>(null);
  const updatingRatesRef = useRef(false);
  /* لا حفظ/حذف/ترتيب قبل تحميل القائمة المحفوظة — القائمة الابتدائية
     افتراضية، والحفظ بها يمسح عملات المستخدم المحفوظة. */
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const guardLoaded = (): boolean => {
    if (loadedRef.current) return true;
    toast.warning('جارٍ التحميل', 'انتظر تحميل العملات المحفوظة قبل التعديل.');
    return false;
  };
  /* مزامنة الخادم: الفشل يُنبَّه ولا يمر صامتًا خلف رسالة نجاح */
  const syncOrWarn = (list: CurrencyOption[], deleteMissing = false) => {
    void syncCurrenciesToDb(list, deleteMissing).then((ok) => {
      if (!ok) {
        toast.warning(
          'حُفظ محليًا فقط',
          'تعذّرت مزامنة العملات مع الخادم — تحقق من الاتصال وتسجيل الدخول، وستبقى القيم على هذا الجهاز.',
        );
      }
    });
  };

  const reorder = (drag: string, target: string, after: boolean) => {
    if (!guardLoaded() || drag === target) return;
    const di = currencies.findIndex((c) => c.id === drag);
    const ti = currencies.findIndex((c) => c.id === target);
    if (di < 0 || ti < 0) return;
    const next = [...currencies];
    const [it] = next.splice(di, 1);
    const ni = next.findIndex((c) => c.id === target);
    next.splice(ni + (after ? 1 : 0), 0, it);
    const resourced = next.map((c, i) => ({ ...c, sortOrder: i }));
    saveCurrencies(resourced);
    setCurrencies(resourced);
    syncOrWarn(resourced);
  };

  const startDrag = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    overRef.current = null;
    setDragId(id);
    setDragPointer(e.pointerId);
    setOverId(null);
  };

  useEffect(() => {
    if (dragPointer === null) return;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== dragPointer) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const row = el?.closest?.('[data-currency-row]') as HTMLElement | null;
      const id = row?.dataset.currencyRow ?? null;
      if (!row) {
        overRef.current = null;
        setOverId(null);
        return;
      }
      const rect = row.getBoundingClientRect();
      const lower = rect.height > 0 && e.clientY > rect.top + rect.height / 2;
      overRef.current = { id: id!, lower };
      setOverId((prev) => (prev === id ? prev : id));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== dragPointer) return;
      const target = overRef.current;
      if (target && target.id !== dragId) reorder(dragId as string, target.id, target.lower);
      setDragId(null);
      setDragPointer(null);
      setOverId(null);
      overRef.current = null;
    };
    const cancel = () => {
      setDragId(null);
      setDragPointer(null);
      setOverId(null);
      overRef.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragPointer, dragId, currencies]);

  useEffect(() => {
    const list = refresh();
    const pc = getProgramCurrencyCode();
    Promise.resolve().then(() => {
      setCurrencies(list);
      setProgramCode(pc);
      loadedRef.current = true;
      setLoaded(true);
      void updateRates(true, list, pc);
    });
    /* تحديث تلقائي فوري لحظة فتح الشاشة + تجديد دوري كل دقيقة */
    const timer = window.setInterval(() => {
      const l = refresh();
      void updateRates(true, l, getProgramCurrencyCode());
    }, 60000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const total = currencies.length;
    const active = currencies.filter((c) => c.isActive !== false).length;
    const defaults = currencies.filter((c) => c.isDefault).length;
    const secondary = total - defaults;
    const top = currencies.reduce<CurrencyOption | null>((best, c) => {
      const r = displayedRate(c, currencies);
      if (!Number.isFinite(r) || r <= 0) return best;
      if (!best) return c;
      const br = displayedRate(best, currencies);
      return r > br ? c : best;
    }, null);
    const lowest = currencies.reduce<CurrencyOption | null>((best, c) => {
      const r = displayedRate(c, currencies);
      if (!Number.isFinite(r) || r <= 0) return best;
      if (!best) return c;
      const br = displayedRate(best, currencies);
      return r < br ? c : best;
    }, null);
    return { total, active, defaults, secondary, top, lowest };
  }, [currencies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = currencies.filter((c) => {
      if (typeFilter === 'default' && !c.isDefault) return false;
      if (typeFilter === 'secondary' && c.isDefault) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        (c.name?.ar ?? '').toLowerCase().includes(q) ||
        (c.name?.en ?? '').toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (sortBy === 'highest') {
        const ra = displayedRate(a, currencies);
        const rb = displayedRate(b, currencies);
        return (Number.isFinite(rb) ? rb : 0) - (Number.isFinite(ra) ? ra : 0);
      }
      if (sortBy === 'lowest') {
        const ra = displayedRate(a, currencies);
        const rb = displayedRate(b, currencies);
        return (Number.isFinite(ra) ? ra : 0) - (Number.isFinite(rb) ? rb : 0);
      }
      if (sortBy === 'az') {
        return (a.name?.ar || a.code).localeCompare(b.name?.ar || b.code, 'ar');
      }
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
  }, [currencies, search, typeFilter, sortBy]);

  const openAdd = () => {
    if (!guardLoaded()) return;
    setForm(emptyDraft__CurrenciesManagerView());
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (c: CurrencyOption) => {
    if (!guardLoaded()) return;
    setForm(draftFromCurrency(c));
    setEditingId(c.id);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
  };

  const save = () => {
    if (!guardLoaded()) return;
    const code = form.code.trim().toUpperCase();
    if (!code) {
      toast.warning('الكود مطلوب', 'أدخل كود العملة (مثال: EGP).');
      return;
    }
    if (!form.nameAr.trim()) {
      toast.warning('الاسم مطلوب', 'أدخل اسم العملة بالعربية.');
      return;
    }
    if (!form.symbol.trim()) {
      toast.warning('الرمز مطلوب', 'أدخل رمز/اختصار العملة.');
      return;
    }
    if (!form.isDefault) {
      const rate = parseLocalizedNumber(form.rate);
      if (!Number.isFinite(rate) || rate <= 0) {
        toast.warning('سعر صرف غير صحيح', 'أدخل سعر صرف أكبر من صفر مقابل عملة البرنامج.');
        return;
      }
    }
    const rateValue = form.isDefault ? '1' : String(parseLocalizedNumber(form.rate));

    const codeDup = currencies.find(
      (c) => c.code.trim().toLowerCase() === code.toLowerCase() && c.id !== editingId
    );
    if (codeDup) {
      toast.warning('رمز مكرر', `يوجد عملة بنفس الكود «${code}» مسبقاً.`);
      return;
    }

    const editingCurrent = editingId ? currencies.find((c) => c.id === editingId) : undefined;
    if (editingCurrent?.isDefault && !form.isDefault) {
      toast.warning('عملة البرنامج مطلوبة', 'لا يمكن إلغاء الأساسية الحالية — عيّن عملة أخرى كأساسية أولاً.');
      return;
    }
    /* سعر العملة الجديدة/المعدّلة مقابل الأساسية الحالية — به تُعاد معايرة
       بقية الأسعار لو أصبحت هي الأساسية، وإلا تبقى الأسعار على أساس قديم. */
    const becomingDefault = form.isDefault && !editingCurrent?.isDefault;
    const divisor = becomingDefault
      ? parseLocalizedNumber(form.rate || editingCurrent?.rate || '')
      : NaN;
    if (becomingDefault && (!Number.isFinite(divisor) || divisor <= 0)) {
      toast.warning('سعر صرف مطلوب', 'أدخل سعر هذه العملة مقابل عملة البرنامج الحالية قبل تعيينها أساسية.');
      return;
    }

    const cleaned: CurrencyOption[] = currencies.map((c) => ({ ...c }));

    if (editingId) {
      const idx = cleaned.findIndex((c) => c.id === editingId);
      if (idx >= 0) {
        cleaned[idx] = {
          ...cleaned[idx],
          code,
          name: { ar: form.nameAr, en: form.nameEn || undefined },
          symbol: form.symbol,
          rate: rateValue,
          isDefault: form.isDefault,
          isActive: form.isActive,
        };
        if (form.isDefault) {
          cleaned.forEach((c) => (c.isDefault = c.id === editingId));
          setProgramCurrencyCode(code);
        }
      }
    } else {
      const newC: CurrencyOption = {
        id: `c-${Date.now()}`,
        code,
        name: { ar: form.nameAr, en: form.nameEn || undefined },
        symbol: form.symbol,
        rate: rateValue,
        isDefault: form.isDefault,
        isActive: form.isActive,
      };
      cleaned.push(newC);
      if (form.isDefault) {
        cleaned.forEach((c) => (c.isDefault = c.id === newC.id));
        setProgramCurrencyCode(code);
      }
    }

    if (becomingDefault) {
      for (const c of cleaned) {
        if (c.isDefault) continue;
        const r = parseLocalizedNumber(c.rate || '1');
        if (Number.isFinite(r) && r > 0) c.rate = String(r / divisor);
      }
    }
    saveCurrencies(cleaned);
    setCurrencies(refresh());
    syncOrWarn(cleaned);
    closeModal();
    toast.success(editingId ? 'تم تعديل العملة' : 'تمت إضافة العملة', `${code} (${form.symbol})`);
  };

  const remove = () => {
    if (!deleteTarget || !guardLoaded()) return;
    if (deleteTarget.isDefault) {
      toast.warning('لا يمكن الحذف', 'لا يمكن حذف عملة البرنامج الأساسية. اختر عملة أخرى كأساسية أولاً.');
      setDeleteTarget(null);
      return;
    }
    const next = currencies.filter((c) => c.id !== deleteTarget.id);
    saveCurrencies(next);
    setCurrencies(refresh());
    syncOrWarn(next, true);
    setDeleteTarget(null);
    toast.success('تم حذف العملة', `حُذفت عملة «${deleteTarget.code}» بنجاح.`);
  };

  const makeDefault = (c: CurrencyOption) => {
    if (c.isDefault || !guardLoaded()) return;
    /* مسار مركزي واحد: إعادة معايرة الأسعار على أساس العملة المختارة + حفظ + مزامنة */
    const next = setBaseCurrency(c.code, (ok) => {
      if (!ok) {
        toast.warning(
          'حُفظ محليًا فقط',
          'تعذّرت مزامنة العملات مع الخادم — تحقق من الاتصال وتسجيل الدخول، وستبقى القيم على هذا الجهاز.',
        );
      }
    });
    if (!next) {
      toast.warning('تعذر التعيين', 'سعر صرف هذه العملة غير صالح — حدّث الأسعار أولاً.');
      return;
    }
    setProgramCode(c.code);
    setCurrencies(next);
    toast.success('تم التعيين', `${c.code} أصبحت عملة البرنامج.`);
    /* إعادة حساب حقيقية فورية للأسعار على أساس العملة المختارة */
    void updateRates(true, next, c.code);
  };

  const resetAll = () => {
    if (!guardLoaded()) return;
    const next = DEFAULT_CURRENCIES.map((c) => ({ ...c }));
    saveCurrencies(next);
    setProgramCurrencyCode('EGP');
    setProgramCode('EGP');
    setCurrencies([...next]);
    syncOrWarn(next, true);
    setConfirmReset(false);
    toast.success('تمت الاستعادة', 'عادت العملات إلى القيم الافتراضية.');
  };

async function updateRates(silent = false, srcList?: CurrencyOption[], srcBase?: string) {
    if (updatingRatesRef.current) {
      if (!silent) toast.info('جارٍ التحديث', 'التحديث قيد التنفيذ — انتظر لحظات وأعد المحاولة.');
      return;
    }
    const list = srcList ?? currencies;
    const base = srcBase ?? programCode;
    updatingRatesRef.current = true;
    setUpdatingRates(true);

    /* الخطوة الوحيدة القابلة للفشل: جلب الأسعار من الخادم */
    let rateMap: Record<string, number> | null = null;
    let reason = '';
    try {
      const res = await fetch(`/api/rates?base=${base}`);
      if (!res.ok) reason = `HTTP ${res.status}`;
      else {
        const data = await res.json();
        if (data?.rates && typeof data.rates === 'object') rateMap = data.rates;
        else reason = 'empty';
      }
    } catch (e) {
      reason = e instanceof Error ? e.message : 'unknown';
    }
    if (!rateMap) {
      updatingRatesRef.current = false;
      setUpdatingRates(false);
      if (!silent) {
        toast.error('تعذّر التحديث', `فشل الاتصال بمزود الأسعار (${reason}). تحقق من الاتصال وحاول مجدداً.`);
      }
      return;
    }

    /* ادمج في القائمة الحالية لحظة التطبيق حتى لا تُدهس تعديلات أثناء الجلب،
       ولا تُطبَّق أسعار محسوبة على أساس تغيّر أثناء الجلب. */
    if (getProgramCurrencyCode() !== base) {
      updatingRatesRef.current = false;
      setUpdatingRates(false);
      return;
    }
    const next = refresh().map((c) => {
      if (c.isDefault) return { ...c, rate: '1' };
      const factor = rateMap![c.code];
      if (typeof factor !== 'number' || !Number.isFinite(factor) || factor <= 0) return c;
      return { ...c, rate: String(1 / factor) };
    });
    saveCurrencies(next);
    setProgramCurrencyCode(base);
    setProgramCode(base);
    setCurrencies([...next]);
    syncOrWarn(next);

    const now = formatDateTime(new Date());
    setLastUpdated(now);

    /* إشعار منظم: سعر الصرف (بالجنيه المصري) قبل ← بعد لكل عملة */
    if (!silent) {
      const rows = next.map((c) => {
        const before = displayedRate(c, list);
        const afterN = displayedRate(c, next);
        if (!Number.isFinite(before) || !Number.isFinite(afterN)) return null;
        const same = Math.abs(before - afterN) < 1e-9;
        return (
          <div key={c.id} className="cmr-rate-row">
            <span  className="cmr-auto-1">
              <CountryFlag code={c.code} size={16} title={c.code} />
              <span lang="en" dir="ltr"  className="cmr-auto-2">{c.code}</span>
            </span>
            <span lang="en" dir="ltr" className={`cmr-rate-old${same ? ' is-same' : ''}`}>
              {formatFactor__currencies(before)}
              <span  className="cmr-auto-3">←</span>
              <span  className="cmr-auto-2">{formatFactor__currencies(afterN)}</span>
            </span>
          </div>
        );
      });
      toast.toast({
        type: 'success',
        title: 'تم تحديث أسعار الصرف',
        duration: 15000,
        message: (
          <div  className="cmr-auto-4">
            <div className="cmr-rate-head">
              <span>سعر الصرف (1 دائمًا بالعملات)</span>
              <span lang="en" dir="ltr"  className="cmr-auto-2">{base}</span>
            </div>
            {rows}
            <div className="cmr-rate-foot">
              <span>آخر تحديث</span>
              <span lang="en" dir="ltr"  className="cmr-auto-5">{now}</span>
            </div>
          </div>
        ),
      });
    }

    updatingRatesRef.current = false;
    setUpdatingRates(false);
  };

  return (
    <div className="cmr-root">
      {/* بطاقة العملة الثانوية المميزة — بنفس تصميم بطاقة التركيبات (FRM-002) */}

{/* بطاقات إحصائيات سريعة — مطابقة لشكل قسم وحدات القياس */}
      {currencies.length > 1 && <FeaturedCurrenciesCard currencies={currencies} baseCode={programCode || 'EGP'} onSelectCode={setProgramCode} onReorder={(next) => { if (!guardLoaded()) return; saveCurrencies(next); setCurrencies(refresh()); syncOrWarn(next); }} />}

            <StatRow>
        <StatCard label="إجمالي العملات" value={stats.total} icon={<Coins size={20} />} index={0} />
        <StatCard
          label="أعلى سعر صرف"
          value={stats.top ? (
            <span  className="cmr-auto-6">
              <CountryFlag code={stats.top.code} size={22} />
              <span dir="ltr" lang="en">{stats.top.code}</span>
            </span>
          ) : '—'}
          subtitle={stats.top ? formatFactor__currencies(displayedRate(stats.top, currencies)) : undefined}
          icon={<TrendingUp size={20} />}
         
         
          index={1}
        />
        <StatCard
          label="أقل سعر صرف"
          value={stats.lowest ? (
            <span  className="cmr-auto-6">
              <CountryFlag code={stats.lowest.code} size={22} />
              <span dir="ltr" lang="en">{stats.lowest.code}</span>
            </span>
          ) : '—'}
          subtitle={stats.lowest ? formatFactor__currencies(displayedRate(stats.lowest, currencies)) : undefined}
          icon={<TrendingDown size={20} />}
         
         
          index={2}
        />
        <StatCard label="عملة البرنامج" value={<span  className="cmr-auto-6"><CountryFlag code={programCode} size={22} /><span dir="ltr" lang="en">{programCode}</span></span>} icon={<Star size={20} />} index={3} />
      </StatRow>


      <CardShell>
        <SettingsCardHead icon={Coins} title={<>العملات <span>({formatNumber__CurrenciesManagerView(stats.total, 0)} عملة)</span></>} subtitle={<>إدارة عملات البرنامج وأسعار الصرف • العملة الأساسية تظهر أولاً{lastUpdated ? <> • آخر تحديث: <span lang="en" dir="ltr">{lastUpdated}</span></> : null}</>} actions={<>
            <Button variant="outline"
              bare
              className="cmr-auto-14"
              
              onClick={() => setConfirmReset(true)}
              disabled={!loaded}
            >
              <RotateCcw size={15} />
              استعادة الافتراضية
            </Button>
            <Button variant="outline"
              bare
              className="cmr-auto-14"
              
              onClick={() => updateRates()}
              disabled={updatingRates || !loaded}
            >
              <RefreshCw size={15} className={updatingRates ? 'animate-spin' : ''} />
              تحديث الأسعار الآن
            </Button>
            <Button variant="primary"
              bare
              className="cmr-auto-15"
              onClick={openAdd}
              disabled={!loaded}
              
            >
              <Plus size={15} />
              إضافة عملة
            </Button>
        </>} />

        {/* شريط البحث والفلاتر */}
        <div className="card-body flex flex-wrap items-center justify-between gap-3 border-b cmr-auto-16" >
          <div className="relative flex-1 min-w-[var(--p-px-240)]">
            <Search
              size={16}
              className="absolute top-1/2 -translate-y-1/2 cmr-auto-17"
              
            />
            <TextField
              bare
              type="text"
              
              placeholder="ابحث عن عملة بالكود أو الاسم..."
              value={search}
              onChange={setSearch}
              className="cmr-auto-18"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Chips
              options={[
                { value: 'all', label: `الكل (${stats.total})`, icon: <Boxes size={15} /> },
                { value: 'default', label: `عملة البرنامج (${stats.defaults})`, icon: <Star size={15} /> },
                { value: 'secondary', label: `ثانوية (${stats.secondary})`, icon: <Percent size={15} /> },
              ]}
              value={typeFilter}
              onChange={(v) => setTypeFilter(v as 'all' | 'default' | 'secondary')}
            />
            <Select
              value={sortBy}
              onChange={(v) => setSortBy(v as any)}
              options={[
                { value: 'default', label: 'الترتيب الافتراضي' },
                { value: 'highest', label: 'السعر: الأعلى إلى الأقل' },
                { value: 'lowest', label: 'السعر: الأقل إلى الأعلى' },
                { value: 'az', label: 'ترتيب أبجدي (أ-ي)' },
              ]}
            />
          </div>
        </div>

        <div className="card-body p-0">
          {filtered.length ? (
            <div className="overflow-x-auto">
              <Table className="table units-table cmr-auto-19" >
                <THead>
                  <TR>
                    <TH  className="cmr-auto-20">الترتيب</TH>
                    <TH  className="cmr-auto-21">الكود</TH>
                    <TH  className="cmr-auto-21">الاسم</TH>
                    <TH  className="cmr-auto-21">الرمز</TH>
                    <TH  className="cmr-auto-21">
                      <span className="inline-flex items-center gap-1.5">
                        <span>سعر الصرف (1 دائمًا بالعملات)</span>
                        <span lang="en" dir="ltr" className="text-xs font-bold px-2 py-0.5 dsr-pill cmr-auto-22" >
                          {programCode}
                        </span>
                      </span>
                    </TH>
                    <TH  className="cmr-auto-21">النوع</TH>
                    <TH  className="rm-col-actions cmr-auto-21">الإجراءات</TH>
                  </TR>
                </THead>
                <TBody>
                  {filtered.map((c, idx) => (
                    <TR
                      key={c.id}
                      data-currency-row={c.id}
                      className={`bravo-cm-row cmr-currency-row transition-colors duration-[var(--ds-t-0p15)]${
                        dragId ? ' bravo-cm-row--dragging' : ''
                      }${dragId === c.id ? ' is-dragging' : ''}${
                        overId === c.id && dragId && overId !== dragId ? ' is-drop-target' : ''
                      }${overId === c.id && dragId && overId === dragId ? ' is-drop-self' : ''}${
                        idx % 2 === 1 ? ' is-odd' : ''
                      }`}
                    >
                      <TD  className="cmr-auto-21">
                        <div className="flex items-center justify-center">
                          <Button
                            bare
                            type="button"
                            title="اسحب لإعادة الترتيب"
                            ariaLabel="اسحب لإعادة الترتيب"
                            onPointerDown={(e) => startDrag(e, c.id)}
                            className={`cmr-drag-handle w-9 h-9 dsr-chip border-2 flex items-center justify-center transition-all duration-[var(--ds-t-0p15)] ${
                              dragId === c.id ? 'is-dragging cursor-grabbing' : 'cursor-grab'
                            }`}
                          >
                            <GripVertical size={18} />
                          </Button>
                        </div>
                      </TD>
                      <TD  className="cmr-auto-21">
                        <span className="inline-flex items-center justify-center gap-1.5">
                          <CountryFlag code={c.code} size={18} />
                          <span lang="en" dir="ltr" className="font-black cmr-auto-8" >
                            {c.code}
                          </span>
                        </span>
                      </TD>
                      <TD  className="cmr-auto-21">
                        <span className="inline-flex items-center justify-center gap-2">
                          <CountryFlag code={c.code} size={22} title={c.code} />
                          <span className="font-black cmr-auto-8" >
                            {c.name?.ar}
                          </span>
                        </span>
                        {c.name?.en ? (
                          <span lang="en" dir="ltr" className="block text-xs font-bold cmr-auto-23" >
                            {c.name.en}
                          </span>
                        ) : null}
                      </TD>
                      <TD  className="cmr-auto-21">
                        <span lang="en" dir="ltr" className="font-black cmr-auto-24" >
                          {c.symbol}
                        </span>
                      </TD>
                      <TD  className="cmr-auto-21">
                        <span lang="en" dir="ltr" className="font-black cmr-auto-8" >
                          {formatFactor__currencies(displayedRate(c, currencies))}
                        </span>
                      </TD>
                      <TD  className="cmr-auto-21">
                        {c.isDefault ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 dsr-control text-sm font-black cmr-auto-25"
                            
                          >
                            <Star size={15} />
                            عملة البرنامج
                          </span>
                        ) : (
                          <Button variant="row"
                            bare
                            type="button"
                            className="bravo-cm-default-btn cmr-set-default-btn units-action-btn"
                            dataAttrs={{ 'data-tooltip': 'تعيين كعملة البرنامج' }}
                            onClick={() => makeDefault(c)}
                          >
                            <Star size={15} />
                            <span>تعيين</span>
                          </Button>
                        )}
                      </TD>
                      <TD  className="rm-col-actions cmr-auto-21">
                        <div className="flex items-center justify-center gap-2">
                          <Button variant="row"
                            bare
                            type="button"
                            className="units-action-btn cmr-btn-edit"
                            dataAttrs={{ 'data-tooltip': 'تعديل العملة' }}
                            onClick={() => openEdit(c)}
                          >
                            <Pencil size={17} />
                            <span>تعديل</span>
                          </Button>
                          <Button variant="row"
                            bare
                            type="button"
                            className="units-action-btn cmr-btn-delete"
                            dataAttrs={{ 'data-tooltip': 'حذف العملة' }}
                            onClick={() => setDeleteTarget(c)}
                          >
                            <Trash2 size={17} />
                            <span>حذف</span>
                          </Button>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-16">
              <span
                className="w-16 h-16 dsr-card flex items-center justify-center mx-auto mb-4 cmr-auto-26"
                
              >
                <Coins size={30} />
              </span>
              <p className="font-extrabold cmr-auto-8" >
                {search ? 'لا توجد عملات مطابقة للبحث' : 'لا توجد عملات. أضف أول عملة.'}
              </p>
            </div>
          )}
        </div>

        <div
          className="card-footer flex flex-wrap items-center gap-2 text-xs font-bold cmr-auto-27"
          
        >
          <Info size={15} className="cmr-auto-24" />
          <span>
            العملة الأساسية (عملة البرنامج) تُستخدم في التنسيق والعرض في كل شاشات البرنامج، وأسعار الصرف تُحسب
            مقابلها. كل التغييرات تُحفظ فوراً.
          </span>
        </div>
      </CardShell>

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingId ? 'تعديل عملة' : 'إضافة عملة'}
  subtitle="الاسم والرمز والتحويل"
        icon={Coins}
        size="sm"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="حفظ العملة"
              icon={<Check size={20} />}
              color={SC.main}
              colorLight={SC.softer}
              index={0}
              onClick={save}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color="var(--cmr-red-600)"
              colorLight="var(--cmr-red-100)"
              index={1}
              onClick={closeModal}
            />
          </>
        }
      >
        <div className="form-grid-2">
          <Field label="كود العملة (ISO)" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              lang="en"
              dir="ltr"
              className="cmr-auto-28"
              placeholder="EGP"
              value={form.code}
              onChange={(v) => setForm({ ...form, code: v.toUpperCase() })}
            />
          </Field>
          <Field label="الرمز / الاختصار" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              lang="en"
              dir="ltr"
              className="cmr-auto-21"
              placeholder={DEFAULT_CURRENCY_SYMBOL}
              value={form.symbol}
              onChange={(v) => setForm({ ...form, symbol: v })}
            />
          </Field>

          <div className="sm:col-span-2 form-group-divider" />

          <Field label="الاسم بالعربية" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              className="cmr-auto-21"
              placeholder="جنيه مصري"
              value={form.nameAr}
              onChange={(v) => setForm({ ...form, nameAr: v })}
            />
          </Field>
          <Field label="الاسم بالإنجليزية" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              lang="en"
              dir="ltr"
              className="cmr-auto-21"
              placeholder="Egyptian Pound"
              value={form.nameEn}
              onChange={(v) => setForm({ ...form, nameEn: v })}
            />
          </Field>

          <div className="sm:col-span-2 form-group-divider" />

          <Field label="سعر الصرف مقابل عملة البرنامج" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              inputMode="decimal"
              lang="en"
              dir="ltr"
              className="cmr-auto-29"
              placeholder="1"
              value={form.isDefault && editingId && currencies.find((c) => c.id === editingId)?.isDefault ? '1' : form.rate}
              disabled={form.isDefault && !!editingId && !!currencies.find((c) => c.id === editingId)?.isDefault}
              onChange={(v) => setForm({ ...form, rate: v })}
            />
            {form.isDefault && (
              <p className="text-xs font-bold text-center mt-1 cmr-auto-24" >
                {editingId && currencies.find((c) => c.id === editingId)?.isDefault
                  ? 'سعر عملة البرنامج ثابت = 1'
                  : 'أدخل سعرها مقابل عملة البرنامج الحالية — به تُعاد معايرة بقية الأسعار'}
              </p>
            )}
          </Field>
          <Field label="نوع العملة" className="flex flex-col gap-2 justify-end items-center pb-1 block mb-1">
            <Button
              bare
              type="button"
              onClick={() => setForm({ ...form, isDefault: !form.isDefault })}
              className={`cmr-default-toggle inline-flex items-center gap-2 px-4 py-2 dsr-control font-black border-2 transition-all ${
                form.isDefault ? 'is-default text-[color:var(--sys-surface)]' : 'text-[color:var(--c-stone-600)]'
              }`}
            >
              <Star size={16} />
              {form.isDefault ? 'عملة البرنامج' : 'عملة ثانوية'}
            </Button>
          </Field>

          <p
            className="sm:col-span-2 font-bold text-center cmr-auto-30"
            
          >
            عند تعيين عملة «عملة البرنامج»، تُستخدم في كل شاشات البرنامج (التنسيق، التقارير، والطباعة) وتُحفظ
            تفضيلاتك محلياً لتبقى كما هي في زيارتك القادمة.
          </p>
        </div>
      </Modal>

      <DeleteConfirm
        isOpen={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="حذف عملة"
        headline={`«${deleteTarget?.name?.ar}» (${deleteTarget?.code})`}
        effect="لن تظهر العملة في أي شاشة بعد الحذف، ولن تتأثر المعاملات المسجلة سابقاً بها."
        warning="الإجراء ده ما بيتترجعش."
      />

      {/* تأكيد استعادة الافتراضي */}
      <DeleteConfirm
        isOpen={confirmReset}
        onCancel={() => setConfirmReset(false)}
        onConfirm={resetAll}
        title="استعادة العملات الافتراضية"
        headline="كل العملات الحالية"
        effect="ستُحذف نهائيًا وترجع العملات الافتراضية: جنيه مصري، ريال سعودي، درهم إماراتي، دولار أمريكي، يورو."
        warning="الإجراء ده ما بيتترجعش."
        confirmLabel="استعادة"
      />
    </div>
  );
}

/* ═════════ src/components/settings/GlowSection.tsx (مدمج) ═════════ */
/**
 * قسم «التوهج»: حجم توهج الشارات والأزرار والحدود المضيئة.
 * يمر عبر --ds-glow-scale (افتراضي 1 = المظهر الحالي بالحرف).
 * لا يغيّر سلّم الظلال (له تحكمه الخاص)، فقط أطوال ظلال الشارات والتوهجات.
 */
export function GlowSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const pct = Math.round(Number(effects.glowScale ?? '1') * 100);
  const setGlow = (value: number) => updateActive({ effects: { ...effects, glowScale: String(value / 100) } });

  return (
    <CardShell data-testid="glow-section">
      <SettingsCardHead title="التصميم — التوهج" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">حجم التوهج</span>
          <RangeInput min={0} max={200} step={5} value={pct}
            onChange={(v) => setGlow(Number(v))}
            ariaLabel="حجم التوهج" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">0% = بلا توهج، 100% = المظهر الحالي، 200% = توهج أوسع.</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <span className="badge badge-green">شارة خضراء</span>
          <span className="badge badge-blue">شارة زرقاء</span>
          <span className="badge badge-amber">شارة صفراء</span>
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, glowScale: '1' } })}>إرجاع التوهج للأصل</Button>
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/HoverSection.tsx (مدمج) ═════════ */
/**
 * قسم «الهوفر» في الإعدادات: قوة حركة الهوفر، سرعة الاستجابة، ولون خلفية الهوفر.
 * كل القيم تذهب إلى نظام الثيمات المركزي (DesignProvider → applyThemeTokens).
 * الافتراضي = المظهر الحالي بالحرف: معامل الحركة 1، والسرعات 0.18s / 0.28s.
 */
const SPEEDS: { id: string; label: string; fast: string; normal: string }[] = [
  { id: 'fast', label: 'سريع', fast: '0.10s cubic-bezier(0.4, 0, 0.2, 1)', normal: '0.16s cubic-bezier(0.4, 0, 0.2, 1)' },
  { id: 'normal', label: 'عادي (افتراضي)', fast: '0.18s cubic-bezier(0.4, 0, 0.2, 1)', normal: '0.28s cubic-bezier(0.4, 0, 0.2, 1)' },
  { id: 'slow', label: 'بطيء', fast: '0.30s cubic-bezier(0.4, 0, 0.2, 1)', normal: '0.45s cubic-bezier(0.4, 0, 0.2, 1)' },
];

export function HoverSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const scale = Number(effects.hoverScale ?? '1');
  const pct = Math.round(scale * 100);
  const currentSpeed = SPEEDS.find((s) => s.fast === effects.transitionFast)?.id ?? 'custom';

  const setScale = (value: number) => {
    updateActive({ effects: { ...effects, hoverScale: String(value / 100) } });
  };
  const setSpeed = (id: string) => {
    const s = SPEEDS.find((x) => x.id === id);
    if (!s) return;
    updateActive({ effects: { ...effects, transitionFast: s.fast, transitionNormal: s.normal } });
  };
  const setHoverBg = (value: string) => {
    updateActive({ colors: { ...active.colors, surfaceHover: value } });
  };

  return (
    <CardShell data-testid="hover-section">
      <SettingsCardHead title="التصميم — الهوفر" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">قوة حركة الهوفر</span>
          <RangeInput min={0} max={200} step={5} value={pct}
            onChange={(v) => setScale(Number(v))}
            ariaLabel="قوة حركة الهوفر"
            className="flex-1"
          />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">0% = بدون ارتفاع، 100% = المظهر الحالي، 200% = ضعف الحركة.</p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">سرعة الاستجابة</span>
          <Select
            value={currentSpeed}
            onChange={setSpeed}
            ariaLabel="سرعة الاستجابة"
            options={[
              ...(currentSpeed === 'custom'
                ? [{ value: 'custom', label: `مخصص (${(effects.transitionFast || '').split(' ')[0]})` }]
                : []),
              ...SPEEDS.map((s) => ({ value: s.id, label: s.label })),
            ]}
          />
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">لون خلفية الهوفر</span>
          <ColorInput
            value={String(active.colors.surfaceHover ?? P['f8fafc'])}
            onChange={(v) => setHoverBg(v)}
            ariaLabel="لون خلفية الهوفر"
          />
          <code className="text-xs opacity-70">{String(active.colors.surfaceHover ?? '')}</code>
        </label>

        <div className="flex items-center gap-3 dsr-control border p-3" style={{ borderColor: 'var(--border)' }}>
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <Button type="button" variant="primary" size="sm" style={{ background: 'var(--btn-primary)' }}>زر</Button>
          <CardShell style={{ padding: 'var(--px-10) var(--px-16)' }}>بطاقة</CardShell>
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, hoverScale: '1', transitionFast: SPEEDS[1].fast, transitionNormal: SPEEDS[1].normal } })}>
          إرجاع الهوفر للأصل
        </Button>
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/NavSection.tsx (مدمج) ═════════ */
/**
 * قسم «القوائم»: لون العنصر النشط، خلفية الهوفر، واستدارة عناصر القائمة الجانبية.
 * الاستدارة والهوفر مقيّدان بـ data-ds-nav-* فلا يتغير شيء قبل أن يختار المستخدم.
 * لون العنصر النشط مقيّد بـ data-ds-nav-active، لأن القاعدة الغالبة اليوم
 * (.sidebar .nav-item في 13-pricing-result-sidebar.css) تفرض أبيض بـ!important.
 */
export function NavSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;

  const setActiveColor = (v: string) => updateActive({ colors: { ...active.colors, navActive: v }, effects: { ...effects, navActiveCustom: true } });
  const setHoverColor = (v: string) => updateActive({ effects: { ...effects, navHoverColor: v, navHoverCustom: true } });
  const setRadius = (v: number) => updateActive({ effects: { ...effects, navRadius: v > 0 ? `${v}px` : '' } });
  const radiusValue = parseInt(String(effects.navRadius || '0'), 10) || 0;

  return (
    <CardShell data-testid="nav-section">
      <SettingsCardHead title="التصميم — القوائم" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">لون العنصر النشط</span>
          <ColorInput value={toHex(active.colors.navActive ?? P['6d28d9'])}
            onChange={(v) => setActiveColor(v)} ariaLabel="لون العنصر النشط" />
          <code className="text-xs opacity-70">{effects.navActiveCustom ? 'مخصص' : 'الأصل'}</code>
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">خلفية عنصر القائمة عند الهوفر</span>
          <ColorInput value={toHex(effects.navHoverColor || P['f1f5f9'])}
            onChange={(v) => setHoverColor(v)} ariaLabel="خلفية الهوفر في القائمة" />
          <code className="text-xs opacity-70">{effects.navHoverCustom ? 'مخصص' : 'الأصل'}</code>
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">استدارة عناصر القائمة</span>
          <RangeInput min={0} max={24} step={2} value={radiusValue}
            onChange={(v) => setRadius(Number(v))} ariaLabel="استدارة عناصر القائمة" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{radiusValue ? `${radiusValue}px` : 'الأصل'}</code>
        </label>
        <p className="text-xs opacity-70">0 = استدارة كل عنصر كما هي اليوم.</p>
      </div>
      <div className="card-footer flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, navRadius: '', navHoverColor: '', navHoverCustom: false, navActiveCustom: false } })}>
          إرجاع القوائم للأصل
        </Button>
      </div>
    </CardShell>
  );
}

function toHex(value: string): string {
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return value.startsWith('#') ? value : P['6d28d9'];
  const [r, g, b] = m[1].split(',').map((n) => Math.round(Number(n.trim())));
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/* ═════════ src/components/settings/NotificationSettingsSection.tsx (مدمج) ═════════ */
export function NotificationSettingsSection() {
  const toast = useToast();
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [saving, setSaving] = useState(false);
  /* الحفظ مقفول حتى تنجح قراءة المحفوظ — الافتراضية فوق المحفوظة تمسحها */
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const dirtyKeysRef = useRef<Set<keyof NotificationPrefs>>(new Set());
  const setField = <K extends keyof NotificationPrefs>(key: K, v: NotificationPrefs[K]) => {
    dirtyKeysRef.current.add(key);
    setPrefs((prev) => ({ ...prev, [key]: v }));
  };

  useEffect(() => {
    void fetch(`/api/settings?key=${NOTIFICATION_PREFS_KEY}`, { cache: 'no-store' })
      .then(async (r) => {
        const j = (await r.json().catch(() => null)) as
          | { success?: boolean; values?: Record<string, unknown> }
          | null;
        if (!r.ok || !j?.success) return; // فشل قراءة: الحفظ يفضل مقفولًا
        const stored = normalizeNotificationPrefs(j.values?.[NOTIFICATION_PREFS_KEY]);
        setPrefs((prev) => {
          const next = { ...stored };
          for (const k of dirtyKeysRef.current) (next as Record<string, unknown>)[k] = prev[k];
          return next;
        });
        loadedRef.current = true;
        setLoaded(true);
      })
      .catch(() => undefined);
  }, []);

  const save = async () => {
    if (!loadedRef.current) {
      toast.warning('جارٍ التحميل', 'انتظر تحميل إعدادات الإشعارات المحفوظة قبل الحفظ حتى لا تُمسح.');
      return;
    }
    setSaving(true);
    try {
      const res = await putSetting(NOTIFICATION_PREFS_KEY, prefs);
      const json = res ? ((await res.json().catch(() => null)) as { success?: boolean; error?: string } | null) : null;
      if (!res || !res.ok || !json?.success) {
        toast.error('تعذر الحفظ', json?.error || 'تحقق من تسجيل الدخول');
        return;
      }
      window.dispatchEvent(new Event('bravo-notification-prefs-changed'));
      toast.success('تم الحفظ', 'تم حفظ إعدادات الإشعارات');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Bell} title="الإشعارات" subtitle="تفضيلات التنبيهات والصوت" />
      <div className="card-body space-y-4">
        <Checkbox label="تشغيل صوت عند وصول إشعار جديد" checked={prefs.sound} onChange={(v) => setField('sound', v)} />
        <Checkbox label="تنبيه المخزون المنخفض (مواد خام، عبوات، منتجات)" checked={prefs.lowStock} onChange={(v) => setField('lowStock', v)} />
        <Checkbox label="تنبيه الديون المتأخرة" checked={prefs.overdueDebts} onChange={(v) => setField('overdueDebts', v)} />
        <HeaderActionButton
          label={saving ? 'جاري الحفظ...' : 'حفظ الإشعارات'}
          icon={<Save size={20} />}
          color="var(--sc)"
          colorLight="var(--sc)"
          index={0}
          disabled={!loaded || saving}
          onClick={() => void save()}
        />
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/PopupSection.tsx (مدمج) ═════════ */
/**
 * قسم «النوافذ والقوائم»: زوايا النوافذ والقوائم المنسدلة، ولون تعتيم الخلفية.
 * القيم تذهب إلى نظام الثيمات المركزي (DesignProvider → applyThemeTokens).
 * الافتراضي = المظهر الحالي بالحرف: معامل الزوايا 1، والتعتيم لا يعمل حتى يُغيّر.
 * ملاحظة: ظل النوافذ يتبع سلّم الظلال الموجود أصلًا (--ds-shadow)، فلا له تحكم منفصل.
 */
export function PopupSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const scale = Number(effects.popupRadiusScale ?? '1');
  const pct = Math.round(scale * 100);

  const setScale = (value: number) => updateActive({ effects: { ...effects, popupRadiusScale: String(value / 100) } });
  const setOverlay = (value: string) => updateActive({
    colors: { ...active.colors, modalOverlay: value },
    effects: { ...effects, overlayCustom: true },
  });
  const resetOverlay = () => updateActive({ effects: { ...effects, overlayCustom: false } });

  return (
    <CardShell data-testid="popup-section">
      <SettingsCardHead title="التصميم — النوافذ والقوائم" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">زوايا النوافذ والقوائم</span>
          <RangeInput min={0} max={200} step={5} value={pct}
            onChange={(v) => setScale(Number(v))}
            ariaLabel="زوايا النوافذ والقوائم" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">0% = زوايا حادة، 100% = المظهر الحالي، 200% = ضعف الاستدارة. تسري على النوافذ المنبثقة والقوائم المنسدلة والتلميحات فقط.</p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">تعتيم خلفية النافذة</span>
          <ColorInput value={toHex__PopupSection(active.colors.modalOverlay ?? P['rgba-2-6-23-0-5'])}
            onChange={(v) => setOverlay(v)} ariaLabel="تعتيم خلفية النافذة" />
          <code className="text-xs opacity-70">{effects.overlayCustom ? 'مخصص' : 'الأصل'}</code>
        </label>

        <div className="flex items-center gap-3 dsr-control border p-3" style={{ borderColor: 'var(--border)' }}>
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <div className="select-menu" style={{ padding: 'var(--px-8) var(--px-14)' }}>قائمة منسدلة</div>
          <div className="tooltip" style={{ padding: 'var(--px-6) var(--px-12)' }}>تلميح</div>
        </div>
      </div>
      <div className="card-footer flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, popupRadiusScale: '1', overlayCustom: false } })}>
          إرجاع النوافذ للأصل
        </Button>
        <Button variant="outline" onClick={resetOverlay}>إلغاء تعتيم مخصص</Button>
      </div>
    </CardShell>
  );
}

/** input[type=color] يحتاج #rrggbb — نحوّل أي rgba إلى أقرب لون صلب للمعاينة فقط. */
function toHex__PopupSection(value: string): string {
  const m = value.match(/rgba?\(([^)]+)\)/);
  if (!m) return value.startsWith('#') ? value : P['020617'];
  const [r, g, b] = m[1].split(',').map((n) => Math.round(Number(n.trim())));
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/* ═════════ src/components/settings/UnitsManagerView.tsx (مدمج) ═════════ */
type RelationMode = 'base' | 'factor' | 'content';

interface UnitDraft {
  name: string;
  symbol: string;
  category: UnitCategory;
  relationMode: RelationMode;
  factor: string;
  contentQuantity: string;
  contentUnitId: string;
  perUnit: boolean;
  perUnitQty: string;
  perUnitUnitId: string;
}

/* هوية القسم — أزرق. القيم كلها في tokens.css؛ هنا أسماء مركزية فقط. */
const SC__UnitsManagerView = {
  main: 'var(--um-main)',
  deep: 'var(--um-deep)',
  bright: 'var(--um-bright)',
  light: 'var(--um-light)',
  softer: 'var(--um-softer)',
  soft: 'var(--um-soft)',
  subtle: 'var(--um-main)',
};

const CATEGORY_META: Record<
  UnitCategory,
  { label: string; icon: React.ReactNode; cls: string }
> = {
  weight: { label: 'وزن', icon: <Weight size={16} />, cls: 'um-cat-weight' },
  volume: { label: 'حجم', icon: <Droplets size={16} />, cls: 'um-cat-volume' },
  count: { label: 'عدد', icon: <Hash size={16} />, cls: 'um-cat-count' },
};

function emptyDraft__UnitsManagerView(): UnitDraft {
  return {
    name: '',
    symbol: '',
    category: 'weight',
    relationMode: 'factor',
    factor: '',
    contentQuantity: '',
    contentUnitId: '',
    perUnit: false,
    perUnitQty: '',
    perUnitUnitId: '',
  };
}

function draftFromUnit(u: MeasurementUnit): UnitDraft {
  return {
    name: u.name,
    symbol: u.symbol,
    category: u.category,
    relationMode: u.isBase ? 'base' : u.hasContent ? 'content' : 'factor',
    factor: u.isBase ? '' : String(u.factor),
    contentQuantity: u.hasContent ? String(u.contentQuantity ?? '') : '',
    contentUnitId: u.hasContent ? u.contentUnitId ?? '' : '',
    perUnit: !!u.unitWeight && !!u.unitWeightUnitId,
    perUnitQty: u.unitWeight != null ? String(u.unitWeight) : '',
    perUnitUnitId: u.unitWeightUnitId ?? '',
  };
}

function Chips__UnitsManagerView({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string; icon?: React.ReactNode }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Button
            bare
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`bravo-um-cat-btn flex items-center gap-2 px-5 py-2.5 dsr-control font-bold border-2 transition-all duration-[var(--ds-t-0p2)] cursor-pointer${ 
              active ? ' bravo-um-cat-btn--active' : ''
            }`}
            dataAttrs={{ 'data-um-active': active ? 'true' : undefined }}
          >
            {o.icon}
            {o.label}
          </Button>
        );
      })}
    </div>
  );
}

export function UnitsManagerView() {
  const toast = useToast();
  const [units, setUnits] = useState<MeasurementUnit[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | UnitCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UnitDraft>(emptyDraft__UnitsManagerView());
  const [deleteTarget, setDeleteTarget] = useState<MeasurementUnit | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [dragPointer, setDragPointer] = useState<number | null>(null);
  const overRef = useRef<{ id: string; lower: boolean } | null>(null);
  /* لا إضافة/حفظ قبل تحميل الوحدات المحفوظة — القائمة تبدأ فارغة،
     وحفظ وحدة واحدة قبل التحميل يمسح كل الوحدات المحفوظة. */
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const guardLoaded = (): boolean => {
    if (loadedRef.current) return true;
    toast.warning('جارٍ التحميل', 'انتظر تحميل الوحدات المحفوظة قبل التعديل.');
    return false;
  };
  /* مزامنة الخادم: الفشل يُنبَّه ولا يمر صامتًا خلف رسالة نجاح */
  const syncOrWarn = (list: MeasurementUnit[], deleteMissing = false) => {
    void syncUnitsToDb(list, deleteMissing).then((res) => {
      if (!res) {
        toast.warning(
          'حُفظ محليًا فقط',
          'تعذّرت مزامنة الوحدات مع الخادم — تحقق من الاتصال وتسجيل الدخول، وستبقى القيم على هذا الجهاز.',
        );
      }
    });
  };

  useEffect(() => {
    const id = window.setTimeout(() => {
      setUnits(initUnits());
      loadedRef.current = true;
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const refresh = () => setUnits([...getUnits()]);

  /** إعادة ترتيب بالسحب — يُدرج قبل/بعد الهدف حسب نصف الصف المخطوف */
  const reorder = (drag: string, target: string, after: boolean) => {
    if (!guardLoaded() || drag === target) return;
    const di = units.findIndex((u) => u.id === drag);
    const ti = units.findIndex((u) => u.id === target);
    if (di < 0 || ti < 0) return;
    const next = [...units];
    const [it] = next.splice(di, 1);
    const ni = next.findIndex((u) => u.id === target);
    next.splice(ni + (after ? 1 : 0), 0, it);
    const saved = saveUnits(next);
    refresh();
    syncOrWarn(saved);
  };

  /** بدء السحب بالفأرة/اللمس عبر Pointer Events (أكثر موثوقية من HTML5 DnD) */
  const startDrag = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* بعض البيئات لا تدعم الالتقاط — المتابعة عبر مستمعات window */
    }
    overRef.current = null;
    setDragId(id);
    setDragPointer(e.pointerId);
    setOverId(null);
  };

  useEffect(() => {
    if (dragPointer === null) return;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== dragPointer) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const row = el?.closest?.('[data-unit-row]') as HTMLElement | null;
      const id = row?.dataset.unitRow ?? null;
      if (!row) {
        overRef.current = null;
        setOverId(null);
        return;
      }
      const rect = row.getBoundingClientRect();
      const lower = rect.height > 0 && e.clientY > rect.top + rect.height / 2;
      overRef.current = { id: id!, lower };
      setOverId((prev) => (prev === id ? prev : id));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== dragPointer) return;
      const target = overRef.current;
      if (target && target.id !== dragId) reorder(dragId as string, target.id, target.lower);
      setDragId(null);
      setDragPointer(null);
      setOverId(null);
      overRef.current = null;
    };
    const cancel = () => {
      setDragId(null);
      setDragPointer(null);
      setOverId(null);
      overRef.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragPointer, dragId]);

  const stats = useMemo(() => {
    const total = units.length;
    const weight = units.filter((u) => u.category === 'weight').length;
    const volume = units.filter((u) => u.category === 'volume').length;
    const count = units.filter((u) => u.category === 'count').length;
    return { total, weight, volume, count };
  }, [units]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter((u) => {
      if (catFilter !== 'all' && u.category !== catFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.symbol.toLowerCase().includes(q);
    });
  }, [units, search, catFilter]);

  const openAdd = () => {
    if (!guardLoaded()) return;
    const d = emptyDraft__UnitsManagerView();
    const base = baseUnitOf('weight');
    d.contentUnitId = base ? base.id : '';
    d.perUnitUnitId = base ? base.id : '';
    d.relationMode = 'factor';
    setForm(d);
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (u: MeasurementUnit) => {
    if (!guardLoaded()) return;
    const d = draftFromUnit(u);
    if (u.hasContent && !u.contentUnitId) d.relationMode = 'factor';
    if (!d.perUnitUnitId) d.perUnitUnitId = baseUnitOf('weight')?.id ?? '';
    // عند المحتوى العددي: المخزَّن هو إجمالي وزن العبوة، فنستعيد وزن القطعة الواحدة = الإجمالي ÷ العدد
    if (d.perUnit && u.hasContent && u.contentQuantity && typeof u.unitWeight === 'number') {
      const cu = unitById(u.contentUnitId ?? '');
      if (cu && cu.category === 'count') {
        d.perUnitQty = String(Math.round((u.unitWeight / u.contentQuantity) * 10000) / 10000);
      }
    }
    setForm(d);
    setEditingId(u.id);
    setModalOpen(true);
  };

  /* تعيين أساسية جديدة (وحدة جديدة، أو نقل لفئة أخرى) يحتاج معاملها مقابل
     الأساسية الحالية في الفئة، وإلا تُعاد معايرة الباقي على معامل 1 خطأً.
     تعديل وحدة قائمة في فئتها معاملها معروف من القائمة المحفوظة. */
  const editingUnit = editingId ? units.find((u) => u.id === editingId) : undefined;
  const currentBase = units.find((u) => u.category === form.category && u.isBase && u.id !== editingId);
  const needsBaseFactor =
    form.relationMode === 'base' &&
    !!currentBase &&
    (!editingUnit || editingUnit.category !== form.category);

  const preview = useMemo(() => {
    const out: { main: string; sub?: string } = { main: '' };
    if (!form.name.trim() && !form.symbol.trim()) return out;
    if (form.relationMode === 'base') {
      const f = parseLocalizedNumber(form.factor);
      out.main =
        needsBaseFactor && Number.isFinite(f) && f > 0 && currentBase
          ? `1 ${form.symbol || form.name} = ${f} ${currentBase.symbol} — وستصبح الأساسية في فئة ${UNIT_CATEGORY_LABELS[form.category]}`
          : `ستصبح الأساسية في فئة ${UNIT_CATEGORY_LABELS[form.category]}`;
      return out;
    }
    if (form.relationMode === 'factor') {
      const f = parseLocalizedNumber(form.factor);
      const base = baseUnitOf(form.category);
      if (!Number.isFinite(f) || f <= 0) {
        out.main = 'أدخل معاملاً أكبر من صفر';
        return out;
      }
      out.main = `1 ${form.symbol || form.name} = ${f} ${base ? base.symbol : 'الأساسية'}`;
    } else {
      const q = parseLocalizedNumber(form.contentQuantity);
      if (!Number.isFinite(q) || q <= 0) {
        out.main = 'أدخل كمية أكبر من صفر';
        return out;
      }
      const c = unitById(form.contentUnitId);
      const verb = /ة$/.test(form.name.trim()) ? 'تحتوي' : 'يحتوي';
      out.main = c
        ? c.symbol !== c.name
          ? `1 ${form.symbol || form.name} ${verb} ${q} ${c.symbol} (${c.name})`
          : `1 ${form.symbol || form.name} ${verb} ${q} ${c.symbol}`
        : `1 ${form.symbol || form.name} ${verb} ${q} —`;
    }
    if (form.perUnit) {
      const w = parseLocalizedNumber(form.perUnitQty);
      const wu = unitById(form.perUnitUnitId);
      const dyn = (n: number) => (Number.isInteger(n) ? formatNumber__CurrenciesManagerView(n, 0) : formatNumber__CurrenciesManagerView(n));
      if (!(Number.isFinite(w) && w > 0 && wu)) return out;
      const c = unitById(form.contentUnitId);
      const q = parseLocalizedNumber(form.contentQuantity);
      if (form.relationMode === 'content' && c && c.category === 'count' && Number.isFinite(q) && q > 0) {
        const total = w * q;
        out.sub = `وزن/حجم العبوة الواحدة = ${dyn(total)} ${wu.symbol}  (${dyn(q)} ${c.symbol} × ${dyn(w)} ${wu.symbol})`;
      } else {
        out.sub = `وزن/حجم العبوة الواحدة = ${dyn(w)} ${wu.symbol}`;
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, units, editingId]);

  const save = () => {
    if (!guardLoaded()) return;
    if (!form.name.trim()) {
      toast.warning('اسم مطلوب', 'أدخل اسم الوحدة.');
      return;
    }
    if (!form.symbol.trim()) {
      toast.warning('رمز مطلوب', 'أدخل رمز الوحدة.');
      return;
    }
    /* الأساسية الحالية لا تُلغى ولا تُنقل لفئة أخرى من هنا — وإلا اختار
       الحفظ أساسية عشوائية من ترتيب القائمة. عيّن أخرى أساسية أولًا. */
    if (editingUnit?.isBase && (form.relationMode !== 'base' || form.category !== editingUnit.category)) {
      toast.warning(
        'الوحدة الأساسية مطلوبة',
        'لا يمكن إلغاء الأساسية الحالية أو نقلها لفئة أخرى — عيّن وحدة أخرى كأساسية في فئتها أولاً.',
      );
      return;
    }
    const symbolDup = units.find((u) => u.symbol.trim() === form.symbol.trim() && u.id !== editingId);
    if (symbolDup) {
      toast.error('رمز مكرر', `الرمز «${form.symbol.trim()}» مستخدم بالفعل لوحدة «${symbolDup.name}».`);
      return;
    }

    let factor = 1;
    let hasContent: boolean | undefined;
    let contentQuantity: number | undefined;
    let contentUnitId: string | undefined;

    if (form.relationMode === 'base') {
      if (needsBaseFactor) {
        const f = parseLocalizedNumber(form.factor);
        if (!Number.isFinite(f) || f <= 0) {
          toast.warning(
            'معامل مطلوب',
            `أدخل معامل هذه الوحدة مقابل الأساسية الحالية (${currentBase?.symbol ?? ''}) قبل تعيينها أساسية.`,
          );
          return;
        }
        /* المعامل الواصل محسوب مقابل الأساسية القديمة — به تُعاد معايرة الباقي */
        factor = f;
      } else {
        factor = 1;
      }
    } else if (form.relationMode === 'factor') {
      const f = parseLocalizedNumber(form.factor);
      if (!Number.isFinite(f) || f <= 0) {
        toast.warning('معامل غير صحيح', 'أدخل معامل تحويل أكبر من صفر.');
        return;
      }
      factor = f;
    } else {
      const q = parseLocalizedNumber(form.contentQuantity);
      if (!Number.isFinite(q) || q <= 0) {
        toast.warning('كمية غير صحيحة', 'أدخل كمية المحتوى أكبر من صفر.');
        return;
      }
      if (!form.contentUnitId) {
        toast.warning('وحدة المحتوى مطلوبة', 'اختر الوحدة التي تحتوي عليها.');
        return;
      }
      if (form.contentUnitId === editingId) {
        toast.warning('علاقة دائرية', 'لا يمكن أن تحتوي الوحدة على نفسها.');
        return;
      }
      hasContent = true;
      contentQuantity = q;
      contentUnitId = form.contentUnitId;
    }

    let unitWeight: number | undefined;
    let unitWeightUnitId: string | undefined;
    if (form.perUnit) {
      const q = parseLocalizedNumber(form.perUnitQty);
      if (form.category !== 'count') {
        toast.warning('وزن العبوة خطأ', 'وزن العبوة الواحدة متاح لوحدات العدد (قطعة/علبة/كرتونة).');
        return;
      }
      if (!Number.isFinite(q) || q <= 0) {
        toast.warning('وزن غير صحيح', 'أدخل وزن العبوة الواحدة أكبر من صفر.');
        return;
      }
      if (!form.perUnitUnitId) {
        toast.warning('وحدة الوزن مطلوبة', 'اختر وحدة وزن/حجم العبوة.');
        return;
      }
      if (form.perUnitUnitId === editingId) {
        toast.warning('قيمة دائرية', 'اختر وحدة وزن/حجم مختلفة.');
        return;
      }
      // عند المحتوى العددي: يُحسب إجمالي وزن العبوة = عدد القطع × وزن القطعة الواحدة
      const cu = unitById(form.contentUnitId);
      unitWeight = form.relationMode === 'content' && cu && cu.category === 'count' ? q * (contentQuantity ?? 1) : q;
      unitWeightUnitId = form.perUnitUnitId;
    }

    const id = editingId ?? (form.category === 'weight' ? 'w' : form.category === 'volume' ? 'v' : 'c') + `-${Date.now()}`;
    const cleaned: MeasurementUnit[] = units.map((u) => ({ ...u }));
    const next: MeasurementUnit = {
      id,
      name: form.name.trim(),
      symbol: form.symbol.trim(),
      category: form.category,
      isBase: form.relationMode === 'base',
      factor,
      hasContent,
      contentQuantity,
      contentUnitId,
      unitWeight,
      unitWeightUnitId,
    };
    if (editingId) {
      const prevIdx = cleaned.findIndex((u) => u.id === editingId);
      if (prevIdx >= 0) cleaned[prevIdx] = next;
      else cleaned.push(next);
    } else {
      cleaned.push(next);
    }
    if (next.isBase) {
      for (const u of cleaned) {
        if (u.id !== next.id && u.category === next.category) u.isBase = false;
      }
    }
    const saved = saveUnits(cleaned);
    refresh();
    syncOrWarn(saved);
    setModalOpen(false);
    toast.success(editingId ? 'تم تعديل الوحدة' : 'تمت إضافة الوحدة', `${next.name} (${next.symbol})`);
  };

  const remove = () => {
    if (!deleteTarget || !guardLoaded()) return;
    const next = units
      .filter((u) => u.id !== deleteTarget.id)
      .map((u) =>
        u.contentUnitId === deleteTarget.id
          ? { ...u, hasContent: false as const, contentUnitId: undefined, contentQuantity: undefined }
          : u,
      );
    const saved = saveUnits(next);
    refresh();
    syncOrWarn(saved, true);
    setDeleteTarget(null);
    toast.success('تم حذف الوحدة', `حُذفت وحدة «${deleteTarget.name}» بنجاح.`);
  };

  const resetAll = () => {
    if (!guardLoaded()) return;
    const next = DEFAULT_UNITS.map((u) => ({ ...u }));
    const saved = saveUnits(next, { rescaleBaseChange: false });
    refresh();
    syncOrWarn(saved, true);
    setConfirmReset(false);
    toast.success('تمت الاستعادة', 'عادت الوحدات إلى القيم الافتراضية.');
  };

  return (
    <div className="um-root">
      {/* بطاقات إحصائيات سريعة — مطابقة لشكل باقي الإحصائيات في البرنامج */}
      <StatRow>
        <StatCard label="إجمالي الوحدات" value={stats.total} icon={<Ruler size={20} />} index={0} />
        <StatCard label="وحدات الوزن" value={stats.weight} icon={<Weight size={20} />} index={1} />
        <StatCard label="وحدات الحجم" value={stats.volume} icon={<Droplets size={20} />} index={2} />
        <StatCard label="وحدات العدد" value={stats.count} icon={<Hash size={20} />} index={3} />
      </StatRow>

      <CardShell>
        <SettingsCardHead icon={Ruler} title={<>وحدات القياس <span>({formatNumber__CurrenciesManagerView(units.length, 0)} وحدة)</span></>} subtitle={'إدارة وحدات القياس والتحويلات وحساب المحتوى • الترتيب بالسحب'} actions={<>
            <Button variant="outline"
              bare
              className="um-auto-6"
              
              onClick={() => setConfirmReset(true)}
              disabled={!loaded}
            >
              <RotateCcw size={16} />
              استعادة الافتراضية
            </Button>
            <Button variant="primary"
              bare
              className="um-auto-7"
              onClick={openAdd}
              disabled={!loaded}
            >
              <Plus size={16} />
              إضافة وحدة
            </Button>
        </>} />

        {/* شريط البحث والفلاتر */}
        <div className="card-body flex flex-wrap items-center gap-3 border-b um-auto-8" >
          <div className="relative flex-1 min-w-[var(--p-px-240)]">
            <Search
              size={16}
              className="absolute top-1/2 -translate-y-1/2 um-auto-9"
              
             />
            <TextField
              bare
              type="text"
              
              placeholder="ابحث عن وحدة بالاسم أو الرمز..."
              value={search}
              onChange={setSearch}
             className="um-auto-10" />
          </div>
          <Chips__UnitsManagerView
            options={[
              { value: 'all', label: `الكل (${stats.total})`, icon: <Boxes size={15} /> },
              ...UNIT_CATEGORY_ORDER.map((c) => ({
                value: c,
                label: `${UNIT_CATEGORY_LABELS[c]} (${stats[c]})`,
                icon: CATEGORY_META[c].icon,
              })),
            ]}
            value={catFilter}
            onChange={(v) => setCatFilter(v as 'all' | UnitCategory)}
          />
        </div>

        <div className="card-body p-0">
          {filtered.length ? (
            <div className="overflow-x-auto">
              <Table className="table units-table um-auto-11" >
                <THead>
                  <TR>
                    <TH  className="um-auto-12">الترتيب</TH>
                    <TH  className="um-auto-13">الوحدة</TH>
                    <TH  className="um-auto-13">علاقتها</TH>
                    <TH  className="um-auto-13">المعامل الفعلي</TH>
                    <TH  className="rm-col-actions um-auto-13">الإجراءات</TH>
                  </TR>
                </THead>
                <TBody>
                  {filtered.map((u, idx) => {
                    const meta = CATEGORY_META[u.category];
                    const isBase = u.isBase;
                    return (
                      <TR
                        key={u.id}
                        data-unit-row={u.id}
                        data-um-drag-active={dragId ? 'true' : undefined}
                        className={`bravo-um-row um-row ${meta.cls} transition-colors duration-[var(--ds-t-0p15)]${ 
                          dragId === u.id ? ' is-dragging' : ''
                        }${ overId === u.id && dragId && overId !== dragId ? ' is-drop-target' : ''}${ 
                          overId === u.id && dragId && overId === dragId ? ' is-drop-self' : ''
                        }${ idx % 2 === 1 ? ' is-odd' : ''}`}
                      >
                        <TD  className="um-auto-13">
                          <div className="flex items-center justify-center">
                            <Button
                              bare
                              type="button"
                              title="اسحب لإعادة الترتيب"
                              ariaLabel="اسحب لإعادة الترتيب"
                              onPointerDown={(e) => startDrag(e, u.id)}
                              className={`um-drag-handle w-9 h-9 dsr-chip border-2 flex items-center justify-center transition-all duration-[var(--ds-t-0p15)] ${
                                dragId === u.id ? 'is-dragging cursor-grabbing' : 'cursor-grab'
                              }`}
                            >
                              <GripVertical size={18} />
                            </Button>
                          </div>
                        </TD>
                        <TD>
                          <div className="flex items-center gap-3 um-auto-14" >
                            <span
                              className="w-11 h-11 dsr-control flex items-center justify-center text-[color:var(--sys-surface)] shrink-0 um-auto-15"
                              
                            >
                              {meta.icon}
                            </span>
                            <div>
                              <p className="font-extrabold text-lg um-auto-16" >
                                {u.name}
                              </p>
                              <span
                                className="inline-block text-[var(--p-px-12)] font-black px-2 py-0.5 dsr-pill mt-0.5 um-auto-17"
                                
                              >
                                الرمز: {u.symbol}
                              </span>
                            </div>
                          </div>
                        </TD>
                        <TD  className="um-auto-13">
                          <div className="flex flex-col items-center gap-1.5">
                            <span
                              className="inline-flex items-center gap-1.5 px-3 py-1 dsr-pill text-sm font-black border-2 um-auto-18"
                              
                            >
                              {meta.icon}
                              {meta.label}
                            </span>
                            <p className="font-bold text-base um-auto-19" >
                              {isBase ? (
                                <span className="inline-flex items-center gap-1.5 text-lg font-black um-auto-2" >
                                  <Check size={16}   className="um-auto-20" />
                                  1 {u.symbol} = 1 {u.symbol}
                                </span>
                              ) : u.hasContent && u.contentUnitId ? (
                                <span>
                                  <span className="font-black um-auto-2" >1 {u.symbol}</span> ={' '}
                                  {formatFactor__UnitsManagerView(u.contentQuantity ?? 0) === '1' ? '1' : formatFactor__UnitsManagerView(u.contentQuantity ?? 0)}{' '}
                                  {unitById(u.contentUnitId)?.symbol ?? u.contentUnitId}
                                </span>
                              ) : (
                                (() => {
                                  const base = baseUnitOf(u.category);
                                  const mult = effectiveFactor(u);
                                  return (
                                    <span>
                                      <span className="font-black um-auto-2" >1 {u.symbol}</span> ={' '}
                                      {formatFactor__UnitsManagerView(mult)} {base ? base.symbol : u.symbol}
                                    </span>
                                  );
                                })()
                              )}
                            </p>
                            {u.unitWeight != null &&
                              u.unitWeightUnitId &&
                              (() => {
                                const wp = unitById(u.unitWeightUnitId);
                                if (!wp) return null;
                                const pkgLabel = wp.category === 'volume' ? 'حجم' : 'وزن';
                                return (
                                  <p
                                    className="inline-flex items-center gap-1 px-2 py-0.5 dsr-pill text-[var(--p-px-12)] font-black um-auto-21"
                                    
                                  >
                                    {wp.category === 'volume' ? <Droplets size={12} /> : <Weight size={12} />}
                                    {pkgLabel} {u.hasContent ? 'العبوة الواحدة' : u.symbol}: {formatFactor__UnitsManagerView(u.unitWeight)}{' '}
                                    {wp.symbol}
                                  </p>
                                );
                              })()}
                          </div>
                        </TD>
                        <TD  className="um-auto-13">
                          <span
                            className="inline-flex items-center justify-center min-w-[var(--p-px-64)] px-3 py-1.5 dsr-control font-black um-auto-22"
                            lang="en"
                            dir="ltr"
                            
                          >
                            {formatFactor__UnitsManagerView(effectiveFactor(u))}
                          </span>
                        </TD>
                <TD  className="rm-col-actions um-auto-13">
                  <div className="flex items-center justify-center gap-2">
                    <Button variant="row"
                      bare
                      type="button"
                      className="units-action-btn bravo-um-edit um-btn-edit"
                      dataAttrs={{ 'data-tooltip': 'تعديل بيانات الوحدة' }}
                      onClick={() => openEdit(u)}
                    >
                      <Pencil size={17} />
                      <span>تعديل</span>
                    </Button>
                    <Button variant="row"
                      bare
                      type="button"
                      className="units-action-btn bravo-um-delete um-btn-delete"
                      dataAttrs={{ 'data-tooltip': 'حذف الوحدة' }}
                      onClick={() => setDeleteTarget(u)}
                    >
                      <Trash2 size={17} />
                      <span>حذف</span>
                    </Button>
                  </div>
                </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-16">
              <span
                className="w-16 h-16 dsr-card flex items-center justify-center mx-auto mb-4 um-auto-23"
                
              >
                <Package size={30} />
              </span>
              <p className="font-extrabold um-auto-24" >
                {search ? 'لا توجد وحدات مطابقة للبحث' : 'لا توجد وحدات. أضف أول وحدة قياس.'}
              </p>
            </div>
          )}
        </div>

        <div
          className="card-footer flex flex-wrap items-center gap-2 text-xs font-bold um-auto-25"
          
        >
          <Info size={15}   className="um-auto-20" />
          <span>
            رتّب الوحدات بسهم الأعلى/الأسفل حسب ما يناسب شاشاتك، والمعامل الفعلي يُحسب حتى حالة الاحتواء — مثال: «علبة تحتوي
            12 قطعة» معاملها 12. كل التغييرات تُحفظ فوراً محلياً وتظهر في كل شاشات البرنامج.
          </span>
        </div>
      </CardShell>

      {/* مودال إضافة/تعديل */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'تعديل وحدة قياس' : 'إضافة وحدة قياس'}
  subtitle="الاسم والرمز والنوع والفئة"
        icon={Package}
        size="full"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="حفظ الوحدة"
              icon={<Check size={20} />}
              color={SC__UnitsManagerView.main}
              colorLight={SC__UnitsManagerView.softer}
              index={0}
              onClick={save}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color="var(--um-red-600)"
              colorLight="var(--um-red-100)"
              index={1}
              onClick={() => setModalOpen(false)}
            />
          </>
        }
      >
        <div className="form-grid-2">
          <Field label="اسم الوحدة" className="block mb-2 um-auto-13">
            <TextField
              bare
              type="text"
              
              placeholder="مثال: كيلوجرام"
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
             className="um-auto-13" />
          </Field>
          <Field label="الرمز المختصر" className="block mb-2 um-auto-13">
            <TextField
              bare
              type="text"
              
              placeholder="مثال: كجم"
              value={form.symbol}
              onChange={(v) => setForm({ ...form, symbol: v })}
             className="um-auto-13" />
          </Field>

          <div className="sm:col-span-2 form-group-divider" />

          <Field label="نوع الوحدة" className="sm:col-span-2 mb-3 block">
            <Chips__UnitsManagerView
              options={UNIT_CATEGORY_ORDER.map((c) => ({
                value: c,
                label: UNIT_CATEGORY_LABELS[c],
                icon: CATEGORY_META[c].icon,
              }))}
              value={form.category}
              onChange={(v) => setForm({ ...form, category: v as UnitCategory })}
            />
          </Field>

          <Field label="علاقة الوحدة" className="sm:col-span-2 mb-3 block">
            <Chips__UnitsManagerView
              options={[
                { value: 'base', label: 'أساسية', icon: <Ruler size={15} /> },
                { value: 'factor', label: 'معامل تحويل', icon: <Boxes size={15} /> },
                { value: 'content', label: 'تحتوي على', icon: <Package size={15} /> },
              ]}
              value={form.relationMode}
              onChange={(v) => setForm({ ...form, relationMode: v as RelationMode })}
            />
          </Field>

          <div className="sm:col-span-2 form-group-divider" />

          {form.relationMode === 'base' && (
            <>
              <div
                className="sm:col-span-2 dsr-control p-5 border-2 flex items-start gap-3 font-bold um-auto-26"
                
              >
                <Ruler size={18} className="shrink-0 mt-0.5" />
                <p>
                  هذه الوحدة ستصبح المرجع الأساسي لفئة «{UNIT_CATEGORY_LABELS[form.category]}»، وسيُحسب الجميع بالنسبة
                  لها. إن وُجدت أساسية أخرى في الفئة نفسها ستتوقف عن كونها أساسية.
                </p>
              </div>
              {needsBaseFactor && currentBase && (
                <>
                  <Field label="معامل التحويل للأساسية الحالية" htmlFor="fld-unitsmanagerview-0">
                    <NumberField id="fld-unitsmanagerview-0" placeholder="مثال: 0.5" value={form.factor} onChange={(v) => setForm({ ...form, factor: v })} />
                  </Field>
                  <p className="text-sm font-bold pb-2 um-auto-27" >
                    1 {form.symbol || 'الوحدة'} ={' '}
                    <span className="font-black um-auto-20" >
                      {form.factor || '…'}
                    </span>{' '}
                    × {currentBase.symbol} — وبه تُعاد معايرة بقية وحدات الفئة
                  </p>
                </>
              )}
            </>
          )}

          {form.relationMode === 'factor' && (
            <>
              <Field label="معامل التحويل للأساسية" htmlFor="fld-unitsmanagerview-1">
                <NumberField id="fld-unitsmanagerview-1" placeholder="مثال: 0.001" value={form.factor} onChange={(v) => setForm({ ...form, factor: v })} />
              </Field>
              <p className="text-sm font-bold pb-2 um-auto-27" >
                1 {form.symbol || 'الوحدة'} ={' '}
                <span className="font-black um-auto-20" >
                  {form.factor || '…'}
                </span>{' '}
                × {baseUnitOf(form.category)?.symbol || 'الأساسية'}
              </p>
            </>
          )}

          {form.relationMode === 'content' && (
            <>
              <Field label="تحتوي على عدد من" htmlFor="fld-unitsmanagerview-2">
                <NumberField id="fld-unitsmanagerview-2" placeholder="مثال: 12" value={form.contentQuantity} onChange={(v) => setForm({ ...form, contentQuantity: v })} />
              </Field>
              <div className="input-group">
                <Select
                  label="نوع المحتوى"
                  placeholder="اختر الوحدة المحتواة..."
                  options={units
                    .filter((u) => u.id !== editingId)
                    .map((u) => ({
                      value: u.id,
                      label: `${u.name} (${u.symbol}) — ${UNIT_CATEGORY_LABELS[u.category]}`,
                    }))}
                  value={form.contentUnitId}
                  onChange={(v) => setForm({ ...form, contentUnitId: v })}
                />
              </div>
              <p
                className="sm:col-span-2 font-bold text-center mt-3 um-auto-28"
                
              >
                مثال: العلبة تحتوي 12 قطعة (عدد)، أو تحتوي 500 جم (وزن/حجم).
              </p>
            </>
          )}

          {form.category === 'count' && (
            <>
              <div className="sm:col-span-2 form-group-divider" />
              <Field label="وزن / حجم العبوة الواحدة" className="sm:col-span-2 dsr-control p-5 border-2 um-auto-29 mb-3 block text-center font-black um-auto-30">
                <div className="flex justify-center">
                  <Chips__UnitsManagerView
                    options={[
                      { value: 'no', label: 'بدون وزن', icon: <Package size={15} /> },
                      { value: 'yes', label: 'له وزن للعبوة الواحدة', icon: <Weight size={15} /> },
                    ]}
                    value={form.perUnit ? 'yes' : 'no'}
                    onChange={(v) => setForm({ ...form, perUnit: v === 'yes' })}
                  />
                </div>
              </Field>

              {form.perUnit && (
                <>
                  <Field label="وزن / حجم كل عبوة أو قطعة" htmlFor="fld-unitsmanagerview-3">
                    <NumberField id="fld-unitsmanagerview-3" placeholder="مثال: 0.25" value={form.perUnitQty} onChange={(v) => setForm({ ...form, perUnitQty: v })} />
                  </Field>
                  <div className="input-group">
                    <Select
                      label="وحدة الوزن / الحجم"
                      placeholder="اختر الوحدة..."
                      options={units
                        .filter((u) => (u.category === 'weight' || u.category === 'volume') && u.id !== editingId)
                        .map((u) => ({
                          value: u.id,
                          label: `${u.name} (${u.symbol})${u.isBase ? ' — أساسية' : ''}`,
                        }))}
                      value={form.perUnitUnitId}
                      onChange={(v) => setForm({ ...form, perUnitUnitId: v })}
                    />
                  </div>
                </>
              )}

              {form.perUnit &&
                (() => {
                  const c = unitById(form.contentUnitId);
                  if (form.relationMode === 'content' && c && c.category === 'count') {
                    return (
                      <p
                        className="sm:col-span-2 font-bold text-center mt-3 um-auto-31"
                        
                      >
                        هو وزن القطعة الواحدة داخل العبوة ({c.name})، ويُحسب إجمالي العبوة = عددها × هذا
                        الوزن.
                      </p>
                    );
                  }
                  return null;
                })()}
            </>
          )}

          {preview.main && (
            <div
              className="sm:col-span-2 dsr-control p-4 border-2 um-auto-32"
              
            >
              <p
                className="flex items-center gap-1.5 text-xs font-black mb-2 um-auto-33"
                
              >
                <Boxes size={16}   className="um-auto-20" />
                المعاينة
              </p>
              <p
                lang="en"
                dir="ltr"
                className="font-black text-center py-3 px-3 dsr-control border-2 um-auto-34"
                
              >
                {preview.main}
              </p>
              {preview.sub && (
                <p
                  lang="en"
                  dir="ltr"
                  className="font-black text-center mt-2.5 um-auto-35"
                  
                >
                  {preview.sub}
                </p>
              )}
            </div>
          )}

          <p className="sm:col-span-2 font-bold um-auto-36" >
            كل وحدة من فئة: وزن (كجم/جم/طن)، حجم (لتر/مل)، أو عدد (قطعة/علبة/كرتونة). وحدة العدد يمكن ربطها بمحتوى
            (مثال: العلبة تحتوي 12 قطعة أو 25 كجم) أو بوزنٍ لكل عبوة، ويُحسب إجمالي الوزن.
          </p>
        </div>
      </Modal>

      {/* تأكيد الحذف */}
      <DeleteConfirm
        isOpen={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="حذف وحدة قياس"
        headline={`«${deleteTarget?.name}» (${deleteTarget?.symbol})`}
        effect={
          deleteTarget?.isBase
            ? 'هيختفي نهائيًا، وسيتم اختيار وحدة أساسية أخرى في فئتها.'
            : 'ستُحذف نهائيًا ولن تظهر في أي شاشة بعد الآن. الوحدات المرتبطة بها كمحتوى ستُفصل.'
        }
        warning="الإجراء ده ما بيتترجعش."
      />

      {/* تأكيد استعادة الافتراضي */}
      <DeleteConfirm
        isOpen={confirmReset}
        onCancel={() => setConfirmReset(false)}
        onConfirm={resetAll}
        title="استعادة الوحدات الافتراضية"
        headline="كل الوحدات الحالية"
        effect="ستُحذف نهائيًا وترجع الوحدات الافتراضية: كجم، جم، طن، لتر، مل، قطعة، علبة، كرتونة."
        warning="الإجراء ده ما بيتترجعش."
        confirmLabel="استعادة"
      />
    </div>
  );
}

/* ═════════ src/components/settings/TaxInvoiceSettingsSections.tsx (مدمج) ═════════ */
/* قراءة تميّز «فشل القراءة» عن «لا قيمة محفوظة»: الحفظ بعد فشل قراءة
   كان يمسح القيمة المحفوظة بالافتراضية المعروضة (ضريبة 0 / ملاحظة فارغة). */
async function readSetting(key: string): Promise<{ ok: boolean; value: unknown }> {
  try {
    const res = await fetch(`/api/settings?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; values?: Record<string, unknown> }
      | null;
    if (!res.ok || !json?.success) return { ok: false, value: null };
    return { ok: true, value: json.values?.[key] ?? null };
  } catch {
    return { ok: false, value: null };
  }
}

function useLoadedGuard(toast: ReturnType<typeof useToast>) {
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const markLoaded = () => { loadedRef.current = true; setLoaded(true); };
  const guard = (): boolean => {
    if (loadedRef.current) return true;
    toast.warning('جارٍ التحميل', 'انتظر تحميل القيمة المحفوظة قبل الحفظ حتى لا تُمسح.');
    return false;
  };
  return { loaded, markLoaded, guard };
}

async function writeSetting(key: string, value: unknown): Promise<string | null> {
  try {
    const res = await putSetting(key, value);
    if (!res) return 'تعذر استرجاع رمز التحقق — تحقق من تسجيل الدخول';
    const json = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
    return res.ok && json?.success ? null : json?.error || 'حدث خطأ أثناء الحفظ';
  } catch {
    return 'تعذر الاتصال بالخادم';
  }
}

/** الضريبة الافتراضية — نفس مفتاح `pos.tax_percentage` الذي يقرؤه الكاشير. */
export function TaxSettingsSection() {
  const toast = useToast();
  const [value, setValue] = useState('0');
  const [saving, setSaving] = useState(false);
  const { loaded, markLoaded, guard } = useLoadedGuard(toast);
  const dirtyRef = useRef(false);

  useEffect(() => {
    void readSetting('pos.tax_percentage').then(({ ok, value: v }) => {
      if (!ok) return; // الحفظ يفضل مقفولًا بدل مسح المحفوظ بالصفر الافتراضي
      if (!dirtyRef.current && (typeof v === 'number' || typeof v === 'string')) setValue(String(v));
      markLoaded();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (!guard()) return;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || n > 100) {
      toast.warning('نسبة غير صحيحة', 'أدخل نسبة بين 0 و 100.');
      return;
    }
    setSaving(true);
    const error = await writeSetting('pos.tax_percentage', n);
    setSaving(false);
    if (error) toast.error('تعذر الحفظ', error);
    else toast.success('تم حفظ الضريبة', `${n}%`);
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Calculator} title="الضرائب" subtitle="نسبة الضريبة الافتراضية" />
      <div className="card-body space-y-5">
        <Field label="نسبة الضريبة الافتراضية (%)" className="max-w-xs mb-2 block">
          <NumberField value={value} onChange={(v) => { dirtyRef.current = true; setValue(v); }} ariaLabel="نسبة الضريبة الافتراضية" />
        </Field>
        <p className="text-xs">تُستخدم كنسبة ابتدائية في شاشة الكاشير، ويمكن تغييرها في كل عملية بيع.</p>
        <HeaderActionButton
          label={saving ? 'جاري الحفظ...' : 'حفظ'}
          icon={<Save size={20} />}
          color="var(--sc)" colorLight="var(--sc)" index={0}
          disabled={!loaded || saving}
          onClick={() => void save()}
        />
      </div>
    </CardShell>
  );
}

/** إعدادات طباعة الفاتورة — تقرأها صفحة /print/invoice/[id]. */
export function InvoiceSettingsSection() {
  const toast = useToast();
  const [form, setForm] = useState<InvoicePrintSettings>(DEFAULT_INVOICE_PRINT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const { loaded, markLoaded, guard } = useLoadedGuard(toast);
  const dirtyKeysRef = useRef<Set<keyof InvoicePrintSettings>>(new Set());
  const setField = <K extends keyof InvoicePrintSettings>(key: K, v: InvoicePrintSettings[K]) => {
    dirtyKeysRef.current.add(key);
    setForm((prev) => ({ ...prev, [key]: v }));
  };

  useEffect(() => {
    void readSetting(INVOICE_PRINT_SETTING_KEY).then(({ ok, value: v }) => {
      if (!ok) return; // لا حفظ فوق المحفوظ بقيم افتراضية بعد فشل قراءة
      const stored = normalizeInvoicePrintSettings(v);
      setForm((prev) => {
        const next = { ...stored };
        for (const k of dirtyKeysRef.current) (next as Record<string, unknown>)[k] = prev[k];
        return next;
      });
      markLoaded();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (!guard()) return;
    setSaving(true);
    const error = await writeSetting(INVOICE_PRINT_SETTING_KEY, form);
    setSaving(false);
    if (error) toast.error('تعذر الحفظ', error);
    else toast.success('تم حفظ إعدادات الفاتورة');
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Receipt} title="إعدادات الفواتير" subtitle="الملاحظات والشروط الافتراضية للفواتير" />
      <div className="card-body space-y-5">
        <TextField
          label="الملاحظة الافتراضية على الفاتورة"
          value={form.defaultNote}
          onChange={(v) => setField('defaultNote', v)}
          maxLength={300}
          hint="تظهر عند عدم وجود ملاحظة على الفاتورة نفسها."
        />
        <div className="space-y-3">
          <Checkbox label="إظهار الشروط والأحكام في الطباعة" checked={form.showTerms} onChange={(v) => setField('showTerms', v)} />
          <Checkbox label="إظهار خانات التوقيع في الطباعة" checked={form.showSignatures} onChange={(v) => setField('showSignatures', v)} />
        </div>
        <HeaderActionButton
          label={saving ? 'جاري الحفظ...' : 'حفظ'}
          icon={<Save size={20} />}
          color="var(--sc)" colorLight="var(--sc)" index={0}
          disabled={!loaded || saving}
          onClick={() => void save()}
        />
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/UsersRolesSections.tsx (مدمج) ═════════ */
interface UserRow {
  id: string;
  email: string;
  name: { ar?: string } | string | null;
  phone: string | null;
  role: string;
  permissions: string[] | null;
  isActive: boolean;
  lastLogin: string | null;
}

const nameOf = (u: UserRow) => (typeof u.name === 'string' ? u.name : u.name?.ar || u.email);

interface Draft__UsersRolesSections {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: string;
  isActive: boolean;
  extra: Permission[];
}
const EMPTY: Draft__UsersRolesSections = { name: '', email: '', phone: '', password: '', role: 'user', isActive: true, extra: [] };

async function call(url: string, method: string, body?: unknown) {
  const csrf = await getCsrfToken();
  if (!csrf) return { ok: false, error: 'سجّل الدخول أولاً من صفحة /login' } as const;
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
  return res.ok && json?.success ? ({ ok: true } as const) : ({ ok: false, error: json?.error || 'حدث خطأ' } as const);
}

async function fetchUsers(): Promise<{ rows: UserRow[]; denied: string | null }> {
  const res = await fetch('/api/users', { cache: 'no-store' });
  const json = (await res.json().catch(() => null)) as { data?: UserRow[]; error?: string } | null;
  if (!res.ok) return { rows: [], denied: json?.error || 'تعذر تحميل المستخدمين' };
  return { rows: json?.data ?? [], denied: null };
}

export function UsersSection() {
  const toast = useToast();
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [denied, setDenied] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft__UsersRolesSections>(EMPTY);
  const [saving, setSaving] = useState(false);

  const [tick, setTick] = useState(0);
  const load = useCallback(async () => {
    setTick((n) => n + 1);
  }, []);

  useEffect(() => {
    void fetchUsers().then((r) => {
      setDenied(r.denied);
      setRows(r.rows);
    });
  }, [tick]);

  const openCreate = () => {
    setEditingId(null);
    setDraft(EMPTY);
    setOpen(true);
  };
  const openEdit = (u: UserRow) => {
    setEditingId(u.id);
    setDraft({
      name: nameOf(u),
      email: u.email,
      phone: u.phone ?? '',
      password: '',
      role: u.role,
      isActive: u.isActive,
      extra: (u.permissions ?? []) as Permission[],
    });
    setOpen(true);
  };

  const save = async () => {
    if (!draft.name.trim() || (!editingId && !draft.email.trim())) {
      toast.warning('بيانات ناقصة', 'الاسم والبريد مطلوبان.');
      return;
    }
    setSaving(true);
    const payload = {
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone: draft.phone,
      role: draft.role,
      isActive: draft.isActive,
      permissions: draft.extra,
      ...(draft.password ? { password: draft.password } : {}),
    };
    const r = editingId ? await call(`/api/users/${editingId}`, 'PUT', payload) : await call('/api/users', 'POST', payload);
    setSaving(false);
    if (!r.ok) {
      toast.error('تعذر الحفظ', r.error);
      return;
    }
    toast.success(editingId ? 'تم تحديث المستخدم' : 'تمت إضافة المستخدم', draft.name);
    setOpen(false);
    await load();
  };

  const toggleExtra = (p: Permission, on: boolean) =>
    setDraft((d) => ({ ...d, extra: on ? Array.from(new Set([...d.extra, p])) : d.extra.filter((x) => x !== p) }));

  return (
    <CardShell>
      <SettingsCardHead icon={Users} title="المستخدمون" subtitle="حسابات المستخدمين وأدوارهم" actions={<HeaderActionButton label="مستخدم جديد" icon={<UserPlus size={20} />} color="var(--sc)" colorLight="var(--sc)" index={0} onClick={openCreate} />} />
      <div className="card-body">
        {denied ? (
          <EmptyState icon={<Shield size={32} />} title="لا يمكن عرض المستخدمين" description={`${denied}. سجّل الدخول بحساب مدير من صفحة /login.`} />
        ) : rows && rows.length === 0 ? (
          <EmptyState icon={<Users size={32} />} title="لا يوجد مستخدمون" description="أضف أول مستخدم." />
        ) : (
          <div className="overflow-x-auto">
            <Table className="table">
              <THead>
                <TR>
                  <TH>الاسم</TH>
                  <TH>البريد</TH>
                  <TH>الدور</TH>
                  <TH>الحالة</TH>
                  <TH className="rm-col-actions">الإجراءات</TH>
                </TR>
              </THead>
              <TBody>
                {(rows ?? []).map((u) => (
                  <TR key={u.id}>
                    <TD className="break-words">{nameOf(u)}</TD>
                    <TD className="break-all" dir="ltr">{u.email}</TD>
                    <TD>{ROLE_LABELS[u.role] ?? u.role}</TD>
                    <TD>{u.isActive ? 'فعّال' : 'معطّل'}</TD>
                    <TD className="rm-col-actions">
                      <Button type="button" variant="secondary" size="sm" onClick={() => openEdit(u)}>
                        <Pencil size={14} /> تعديل
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </div>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={editingId ? 'تعديل مستخدم' : 'إضافة مستخدم'}
        subtitle="البيانات والدور والصلاحيات الإضافية"
        icon={Users}
        size="lg"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton label={saving ? 'جاري الحفظ...' : 'حفظ'} icon={<Check size={20} />} color="var(--sc)" colorLight="var(--sc)" index={0} onClick={() => void save()} />
            <HeaderActionButton label="إلغاء" icon={<X size={20} />} color="var(--sc)" colorLight="var(--sc)" index={1} onClick={() => setOpen(false)} />
          </>
        }
      >
        <div className="space-y-4">
          <TextField label="الاسم" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
          <TextField label="البريد الإلكتروني" value={draft.email} onChange={(v) => setDraft({ ...draft, email: v })} disabled={!!editingId} />
          <TextField label="الهاتف" value={draft.phone} onChange={(v) => setDraft({ ...draft, phone: v })} />
          <TextField
            label={editingId ? 'كلمة سر جديدة (اتركها فارغة لعدم التغيير)' : 'كلمة السر (8 أحرف على الأقل)'}
            type="password"
            value={draft.password}
            onChange={(v) => setDraft({ ...draft, password: v })}
          />
          <Select
            label="الدور"
            options={Object.keys(ROLE_PRESETS).map((r) => ({ value: r, label: ROLE_LABELS[r] ?? r }))}
            value={draft.role}
            onChange={(v) => setDraft({ ...draft, role: v })}
          />
          <Checkbox label="الحساب فعّال" checked={draft.isActive} onChange={(v) => setDraft({ ...draft, isActive: v })} />
          {draft.role !== 'admin' && (
            <div>
              <div className="font-semibold mb-2">صلاحيات إضافية فوق الدور</div>
              <div className="space-y-2">
                {PERMISSION_MODULES.map((m) => (
                  <div key={m.key} className="flex flex-wrap items-center gap-3">
                    <span className="w-full font-semibold sm:w-40">{m.label}</span>
                    {PERMISSION_ACTIONS.map((a) => {
                      const p = `${m.key}:${a}` as Permission;
                      const fromRole = ROLE_PRESETS[draft.role]?.includes(p);
                      return (
                        <Checkbox
                          key={p}
                          label={PERMISSION_ACTION_LABELS[a]}
                          checked={fromRole || draft.extra.includes(p)}
                          disabled={fromRole}
                          onChange={(v) => toggleExtra(p, v)}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </CardShell>
  );
}

/** الأدوار الجاهزة: عرض للقراءة (الإضافات تُضبط لكل مستخدم من شاشة المستخدمين). */
export function RolesSection() {
  const toast = useToast();
  const [enforce, setEnforce] = useState(false);
  /* التبديل مقفول حتى تنجح القراءة: الافتراضي المعروض (مطفأ) عكس
     الافتراضي الفعلي (مفعّل ما لم يُحفظ false)، والضغط قبل التحميل
     كان يكتب قيمة لم يخترها المستخدم فوق المحفوظة. */
  const [enforceLoaded, setEnforceLoaded] = useState(false);

  useEffect(() => {
    void fetch('/api/settings?key=security.enforce', { cache: 'no-store' })
      .then(async (r) => {
        const j = (await r.json().catch(() => null)) as
          | { success?: boolean; values?: Record<string, unknown> }
          | null;
        if (!r.ok || !j?.success) return;
        setEnforce(j.values?.['security.enforce'] !== false);
        setEnforceLoaded(true);
      })
      .catch(() => undefined);
  }, []);

  const toggleEnforce = async (on: boolean) => {
    if (!enforceLoaded) return;
    const res = await putSetting('security.enforce', on);
    const json = res ? ((await res.json().catch(() => null)) as { success?: boolean; error?: string } | null) : null;
    if (!res || !res.ok || !json?.success) {
      toast.error('تعذر الحفظ', json?.error || 'سجّل الدخول كمدير أولاً');
      return;
    }
    setEnforce(on);
    toast.success(on ? 'تم تفعيل فرض الصلاحيات' : 'تم إيقاف فرض الصلاحيات', on ? 'تُطبَّق خلال ثوانٍ على كل الصفحات والـ API.' : 'الجميع يرى كل الصفحات كما كان.');
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Shield} title="الأدوار والصلاحيات" subtitle="صلاحيات كل دور على وحدات البرنامج" />
      <div className="card-body overflow-x-auto">
        <div className="mb-4">
          <Checkbox
            label="فرض الصلاحيات على كل الصفحات والـ API (المدير لا يتأثر ويقدر يوقفه)"
            checked={enforce}
            disabled={!enforceLoaded}
            onChange={(v) => void toggleEnforce(v)}
          />
        </div>
        <Table className="table">
          <THead>
            <TR>
              <TH>الوحدة</TH>
              {Object.keys(ROLE_PRESETS).map((r) => (
                <TH key={r}>{ROLE_LABELS[r] ?? r}</TH>
              ))}
            </TR>
          </THead>
          <TBody>
            {PERMISSION_MODULES.map((m) => (
              <TR key={m.key}>
                <TD>{m.label}</TD>
                {Object.keys(ROLE_PRESETS).map((r) => {
                  const acts = PERMISSION_ACTIONS.filter((a) => ROLE_PRESETS[r].includes(`${m.key}:${a}` as Permission));
                  return <TD key={r}>{acts.length === 0 ? '—' : acts.length === 4 ? 'كامل' : acts.map((a) => PERMISSION_ACTION_LABELS[a]).join('، ')}</TD>;
                })}
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/SettingsView.tsx (مدمج) ═════════ */
interface SettingsSection {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const settingsSections: SettingsSection[] = [
  {
    id: 'control',
    title: 'مركز التحكم',
    description: 'الثيمات والحركة والخطوط وكل التحكم المركزي',
    icon: <Palette size={24} />,
  },
  {
    id: 'organization',
    title: 'بيانات المؤسسة',
    description: 'إعدادات المؤسسة والشعار ومعلومات التواصل',
    icon: <Building size={24} />,
  },
  {
    id: 'users',
    title: 'المستخدمون',
    description: 'إدارة المستخدمين والصلاحيات',
    icon: <Users size={24} />,
  },
  {
    id: 'roles',
    title: 'الأدوار والصلاحيات',
    description: 'تعريف الأدوار وتحديد الصلاحيات',
    icon: <Shield size={24} />,
  },
  {
    id: 'categories',
    title: 'التصنيفات',
    description: 'إدارة تصنيفات المواد والمنتجات',
    icon: <Layers size={24} />,
  },
  {
    id: 'units',
    title: 'وحدات القياس',
    description: 'إدارة وحدات القياس والتحويلات',
    icon: <Ruler size={24} />,
  },
  {
    id: 'currencies',
    title: 'العملات',
    description: 'إدارة عملات البرنامج وأسعار الصرف — العملة الأساسية تُستخدم في كل الشاشات',
    icon: <Coins size={24} />,
  },
  {
    id: 'numbers',
    title: 'شكل الأرقام',
    description: 'التحكم الكامل في ظهور الأرقام والفواصل',
    icon: <Hash size={24} />,
  },
  {
    id: 'raw-materials',
    title: 'أسماء المواد الخام',
    description: 'اختيار الأسماء التي تظهر في جدول المواد الخام',
    icon: <FlaskConical size={24} />,
  },
  {
    id: 'invoice',
    title: 'إعدادات الفواتير',
    description: 'تخصيص شكل الفواتير والأرقام',
    icon: <Receipt size={24} />,
  },
  {
    id: 'tax',
    title: 'الضرائب',
    description: 'إعدادات الضرائب ونسبها',
    icon: <Calculator size={24} />,
  },
  {
    id: 'accounting-mode',
    title: 'الوضع المحاسبي',
    description: 'مبسط أو محاسبي — يحدد الشاشات المحاسبية الظاهرة',
    icon: <Calculator size={24} />,
  },
  {
    id: 'notifications',
    title: 'الإشعارات',
    description: 'إعدادات الإشعارات والتنبيهات',
    icon: <Bell size={24} />,
  },
  {
    id: 'language',
    title: 'اللغة',
    description: 'إعدادات اللغة والمنطقة',
    icon: <Globe size={24} />,
  },
  {
    id: 'audit',
    title: 'سجل التدقيق',
    description: 'عرض كل عمليات النظام (قراءة فقط)',
    icon: <History size={24} />,
  },
];

const DIGIT_OPTIONS: { value: 'western' | 'arabic'; label: string; sample: string }[] = [
  { value: 'western', label: 'أرقام غربية', sample: '0 1 2 3 4 5 6 7 8 9' },
  { value: 'arabic', label: 'أرقام عربية', sample: '٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩' },
];

const DECIMAL_OPTIONS: { value: '.' | ',' | '٫'; label: string }[] = [
  { value: '.', label: 'نقطة ( . )' },
  { value: ',', label: 'فاصلة ( , )' },
  { value: '٫', label: 'فاصلة عربية ( ٫ )' },
];

const THOUSANDS_OPTIONS: { value: '' | ',' | '.' | ' ' | '٬'; label: string }[] = [
  { value: ',', label: 'فاصلة ( , )' },
  { value: '.', label: 'نقطة ( . )' },
  { value: ' ', label: 'مسافة' },
  { value: '', label: 'بدون فاصل' },
];

const DEFAULT_ORG_DATA = {
  name: 'شركة برافو للصناعات الكيميائية',
  address: 'القاهرة - مدينة نصر',
  phone: '01012345678',
  email: 'info@bravo-factory.com',
  taxNumber: '123456789',
  currency: 'EGP',
};
type OrgProfile = typeof DEFAULT_ORG_DATA;

const UI_LANGUAGES = ['ar', 'en', 'fr'] as const;
type UiLanguage = (typeof UI_LANGUAGES)[number];

function isUiLanguage(value: unknown): value is UiLanguage {
  return typeof value === 'string' && (UI_LANGUAGES as readonly string[]).includes(value);
}

const DEFAULT_UI_SETTINGS: { uiLanguage: UiLanguage; dateFormat: string } = {
  uiLanguage: 'ar',
  dateFormat: 'dmy',
};
type UiSettings = typeof DEFAULT_UI_SETTINGS;

/**
 * قراءة إعداد واحد مع تمييز «فشل القراءة» عن «لا قيمة محفوظة»:
 * الحفظ بعد فشل قراءة كان يمسح القيم المحفوظة بالقيم الافتراضية المعروضة.
 */
async function fetchSetting<T>(key: string): Promise<{ ok: boolean; value: T | null }> {
  try {
    const res = await fetch(`/api/settings?key=${encodeURIComponent(key)}`, { cache: 'no-store' });
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; values?: Record<string, unknown> }
      | null;
    if (!res.ok || !json?.success) return { ok: false, value: null };
    return { ok: true, value: (json.values?.[key] ?? null) as T | null };
  } catch {
    return { ok: false, value: null };
  }
}

/** الكتابة المحمية الوحيدة للإعدادات — تُرجع رسالة الخطأ إن وُجدت. */
async function saveSetting(key: string, value: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await putSetting(key, value);
    if (!res) return { ok: false, error: 'تعذر استرجاع رمز التحقق — تحقق من تسجيل الدخول' };
    const json = await res.json().catch(() => null) as { success?: boolean; error?: string } | null;
    if (!res.ok || !json?.success) return { ok: false, error: json?.error || 'حدث خطأ أثناء الحفظ' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بالخادم' };
  }
}

function applyUiLanguage(language: unknown) {
  if (typeof document === 'undefined') return;
  const lang = isUiLanguage(language) ? language : 'ar';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

function OptionChips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <Button
          bare
          key={String(opt.value)}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-4 py-2 dsr-chip text-sm font-bold border-2 transition-all ${
            value === opt.value
              ? 'bg-[var(--sc)] text-[color:var(--sys-surface)] border-[var(--sc)] shadow-md'
              : 'bg-[var(--bg-card,transparent)] text-[var(--text-main,var(--text-secondary))] border-[var(--border)] hover:border-[var(--sc)]'
          }`}
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}

function DisplayModeSection() {
  const [mode, setMode] = useDisplayMode();
  const options: { value: DisplayMode; title: string; desc: string; icon: React.ReactNode }[] = [
    { value: 'phone', title: 'شكل الهاتف', desc: 'التصميم المعتاد للهاتف: أعمدة أساسية وتفاصيل عند الضغط على الصف', icon: <Smartphone size={26} /> },
    { value: 'desktop-phone', title: 'شكل الكمبيوتر بمقاسات الهاتف', desc: 'نفس ترتيب وشكل الكمبيوتر وكل الأعمدة، بمقاسات مريحة للهاتف', icon: <MonitorSmartphone size={26} /> },
  ];
  return (
    <CardShell>
      <SettingsCardHead icon={Smartphone} title="وضع العرض على الهاتف" subtitle="اختر الشكل، ويتطبق فورًا على كل البرنامج ويتحفظ" />
      <div className="card-body">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="وضع العرض على الهاتف">
          {options.map((opt) => {
            const active = mode === opt.value;
            return (
              <button key={opt.value} type="button" role="radio" aria-checked={active}
                onClick={() => setMode(opt.value)}
                className={`relative flex w-full flex-col items-center gap-2 rounded-2xl p-4 text-center border-2 transition-all ${active ? 'border-[var(--sc)] shadow-md' : 'border-[var(--border)] hover:border-[var(--sc)]'}`}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', ...(active ? { background: 'color-mix(in srgb, var(--sc) 12%, transparent)' } : {}) }}>
                {active && <span className="dm-check absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full text-[color:var(--sys-surface)]" style={{ background: 'var(--sc)' }}><Check size={14} /></span>}
                <span className="flex w-full flex-col items-center gap-2">
                  <span style={{ color: 'var(--sc)' }}>{opt.icon}</span>
                  <span className="block w-full text-sm font-extrabold leading-snug">{opt.title}</span>
                  <span className="block w-full text-xs leading-relaxed text-[var(--text-muted)]">{opt.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </CardShell>
  );
}

function NumbersFormatSection() {
  const { numberFormatConfig, updateNumberFormat } = useSettings();
  const cfg = numberFormatConfig;
  const previewNum = formatNumber__CurrenciesManagerView(1234567.891);
  const previewPrice = formatNumber__CurrenciesManagerView(9500);
  const previewInt = formatNumber__CurrenciesManagerView(42, 0);

  return (
    <CardShell>
      <SettingsCardHead icon={Hash} title="شكل الأرقام" subtitle="طريقة عرض الأرقام والكسور في كل البرنامج" />
      <div className="card-body space-y-7">
        {/* معاينة حية */}
        <div
          className="dsr-control p-5 border-2 stv-auto-1"
          
          dir="ltr"
         style={{ ['--stv-dyn-1' as string]: 'var(--sc)', ['--stv-dyn-2' as string]: 'color-mix(in srgb, var(--sc) 6%, transparent)' }}>
          <p className="text-xs font-bold mb-1 stv-auto-2"  dir="rtl" style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
            معاينة مباشرة — تُطبق على كل أرقام البرنامج:
          </p>
          <p className="font-black stv-auto-3"  style={{ ['--stv-dyn-1' as string]: 'var(--sc)' }}>
            {previewNum}
          </p>
          <div className="flex flex-wrap gap-x-8 gap-y-1 mt-2 text-sm font-bold stv-auto-4"  style={{ ['--stv-dyn-4' as string]: 'var(--text-secondary)' }}>
            <span dir="ltr"><MoneyAmount plain value={previewPrice} /></span>
            <span dir="ltr">{previewInt} قطعة</span>
          </div>
        </div>

        {/* شكل الأرقام */}
        <Field label="شكل الأرقام" className="mb-3 block">
          <OptionChips
            options={DIGIT_OPTIONS.map((o) => ({ value: o.value, label: `${o.label} — ${o.sample}` }))}
            value={cfg.digits}
            onChange={(v) => updateNumberFormat({ digits: v })}
          />
        </Field>

        {/* الخانات العشرية */}
          <Field
            className="mb-3 block"
            label={<>
              عدد الخانات العشرية — مثال: {cfg.digits === 'arabic' ? '١٠٠٠' : '1000'} بدون كسور،{' '}
              {cfg.digits === 'arabic' ? '١٫٠' : '1.0'} خانة واحدة، وهكذا
            </>}
          >
          <OptionChips
            options={[0, 1, 2, 3, 4].map((n) => ({
              value: n,
              label:
                n === 0
                  ? 'بدون كسور — 1000'
                  : n === 1
                    ? 'خانة واحدة — 1000.0'
                    : n === 2
                      ? 'خانتان — 1000.00'
                      : `${n} خانات — 1000.${'0'.repeat(n)}`,
            }))}
            value={cfg.decimals}
            onChange={(v) => updateNumberFormat({ decimals: Number(v) })}
          />
        </Field>

        {/* فاصل الكسور */}
        <Field label="فاصل الجزء العشري" className="mb-3 block">
          <OptionChips options={DECIMAL_OPTIONS} value={cfg.decimalSeparator as '.' | ',' | '٫'} onChange={(v) => updateNumberFormat({ decimalSeparator: v })} />
        </Field>

        {/* فاصل الآلاف */}
        <Field label="فاصل آلاف (يوضع بين كل ثلاثة أرقام)" className="mb-3 block">
          <OptionChips options={THOUSANDS_OPTIONS} value={cfg.thousandsSeparator as '' | ',' | '.' | ' ' | '٬'} onChange={(v) => updateNumberFormat({ thousandsSeparator: v })} />
        </Field>

        {/* أمثلة سريعة */}
        <div className="dsr-chip p-4 bg-[var(--surface-hover,var(--border))]">
          <p className="text-sm font-bold mb-2">أمثلة على اختيارك الحالي:</p>
          <ul className="space-y-1 text-sm stv-auto-4"  style={{ ['--stv-dyn-4' as string]: 'var(--text-secondary)' }}>
            <li>• السعر: <span className="font-black" dir="ltr"><MoneyAmount plain value={1250000} /></span></li>
            <li>• الكمية: <span className="font-black num-text" dir="ltr">{formatNumber__CurrenciesManagerView(750.5)}</span></li>
            <li>• رصيد عميل سالب: <span className="font-black" dir="ltr"><MoneyAmount plain value={-3200.75} /></span></li>
          </ul>
        </div>

        <p className="text-xs stv-auto-2"  style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
          يُحفظ الاختيار ويُطبق فوراً في كل الشاشات: الفواتير، المخزون، الأسعار، الديون والإحصائيات.
        </p>
      </div>
    </CardShell>
  );
}
/** عيّنة لمعاينة شكل الخلية حسب الاختيار الحالي */
const NAME_PREVIEW: Record<MaterialNameField, string> = {
  ar: 'تكسابون',
  en: 'Sodium Laureth Sulfate',
  sci: 'Sodium Laureth Sulfate',
  inci: 'Sodium Laureth Sulfate',
};

function MaterialNamesSection() {
  const { materialNameFields, setMaterialNameFields, toggleMaterialNameField } = useSettings();
  const active = matchedPreset(materialNameFields);
  /* الجدول بيعرض اسم واحد فقط = أول اسم مفعّل متوفّر بالترتيب (عربي ← إنجليزي ← علمي ← INCI) */
  const shownField: MaterialNameField | null = materialNameFields[0] ?? null;
  /* نفس شكل الجدول: اسم واحد ← بدون شارة نوع + توسيط */
  const centerStyle = { alignItems: 'center', textAlign: 'center' as const };

  return (
    <CardShell>
      <SettingsCardHead icon={FlaskConical} title="أسماء المواد الخام" subtitle="الأسماء المختصرة للمواد في الجداول" />
      <div className="card-body space-y-7">
        {/* معاينة حية — نفس تنسيق خلية الجدول */}
        <div
          className="dsr-control p-4 border-2 stv-auto-1"
          
         style={{ ['--stv-dyn-1' as string]: 'var(--sc)', ['--stv-dyn-2' as string]: 'color-mix(in srgb, var(--sc) 6%, transparent)' }}>
          <p className="text-xs font-bold mb-2 stv-auto-2"  style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
            معاينة مباشرة — كما سيظهر اسم المادة في الجدول:
          </p>
          <div className="rm-name-cell stv-auto-5"  style={{ ...centerStyle }}>
            {shownField ? (
              <div className="rm-name-row stv-auto-6" >
                <span className="rm-name-main" dir={shownField === 'ar' ? 'rtl' : 'ltr'}>
                  {NAME_PREVIEW[shownField]}
                </span>
              </div>
            ) : (
              <span className="text-sm font-bold stv-auto-2"  style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
                لا يوجد
              </span>
            )}
          </div>
        </div>

        {/* اختصارات جاهزة */}
        <Field label="اختصارات سريعة" className="mb-3 block">
          <OptionChips
            options={MATERIAL_NAME_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            value={active ?? '__custom__'}
            onChange={(id) => {
              const preset = MATERIAL_NAME_PRESETS.find((p) => p.id === id);
              if (preset) setMaterialNameFields([...preset.fields]);
            }}
          />
          {active === null && (
            <p className="text-xs font-bold mt-2 stv-auto-4"  style={{ ['--stv-dyn-4' as string]: 'var(--text-secondary)' }}>
              اختيارك مخصص — اختر كل اسم تريده يدوياً بالأسفل.
            </p>
          )}
        </Field>

        {/* اختيار كل اسم على حدة */}
        <Field label="الأسماء المسموح بها" className="mb-2 block">
          <p className="text-xs font-bold mb-3 stv-auto-4"  style={{ ['--stv-dyn-4' as string]: 'var(--text-secondary)' }}>
            الجدول بيعرض <strong>اسم واحد فقط</strong> لكل مادة، والافتراضي بيتبع لغة البرنامج:
            العربي أولاً في الواجهة العربية، والإنجليزي أولاً في الإنجليزية (ثم العلمي ← INCI).
            والاسم يظهر في الجدول <strong>بدون شارة نوع ومتوسّط</strong> في الخلية.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MATERIAL_NAME_FIELDS.map((f) => {
              const on = materialNameFields.includes(f);
              return (
                <Button
                  bare
                  key={f}
                  type="button"
                  onClick={() => toggleMaterialNameField(f, !on)}
                  ariaPressed={on}
                  className={`flex items-center gap-3 p-3 dsr-chip border-2 text-right transition-all ${
                    on
                      ? 'bg-[var(--sc)] text-[color:var(--sys-surface)] border-[var(--sc)] shadow-md'
                      : 'bg-[var(--bg-card,transparent)] text-[var(--text-main,var(--text-secondary))] border-[var(--border)] hover:border-[var(--sc)]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded flex items-center justify-center text-xs font-black shrink-0 ${
                      on ? 'bg-[color:var(--sys-surface)] text-[var(--sc)]' : 'border-2 border-[var(--border)]'
                    }`}
                  >
                    {on ? '✓' : ''}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-bold">{MATERIAL_NAME_LABELS[f]}</span>
                    <span className="block text-xs font-medium opacity-80" dir={f === 'ar' ? 'rtl' : 'ltr'}>
                      {f === 'ar' ? 'تكسابون' : 'Sodium Laureth Sulfate'}
                    </span>
                  </span>
                </Button>
              );
            })}
          </div>
        </Field>

        <p className="text-xs stv-auto-2"  style={{ ['--stv-dyn-3' as string]: 'var(--text-muted)' }}>
          يُحفظ الاختيار ويُطبق فوراً على جدول المواد الخام في كل الأقسام (منظفات، عطور، تجميل).
        </p>
      </div>
    </CardShell>
  );
}

/* مجموعات تنقّل الإعدادات — ترتيب واحد منطقي لكل الأقسام الخمسة عشر */
const SETTINGS_GROUPS: { title: string; ids: string[] }[] = [
  { title: 'التحكم في الواجهة', ids: ['control', 'numbers', 'raw-materials', 'language'] },
  { title: 'المؤسسة والمستخدمون', ids: ['organization', 'users', 'roles', 'categories'] },
  { title: 'المالية والقياس', ids: ['units', 'currencies', 'invoice', 'tax', 'accounting-mode'] },
  { title: 'النظام والسجل', ids: ['notifications', 'audit'] },
];

export function SettingsView() {
  const toast = useToast();
  const { numberLocale, setNumberLocale } = useSettings();
  // تغيير إعدادات الأرقام يعيد بناء الصفحة (لتحديث كل الأرقام فوراً) —
  // لذلك نحفظ القسم المفتوح حتى لا يرجع المستخدم لأول قسم
  // تهيئة آمنة للسيرفر: نبدأ بالقيمة الافتراضية دائمًا (منع Hydration mismatch)،
  // ثم نقرأ الاستعلام/الجلسة بعد التحميل في useEffect.
  const [activeSection, setActiveSection] = useState('organization');
  useEffect(() => {
    const fromQuery = new URLSearchParams(window.location.search).get('section');
    let target: string | null = null;
    if (fromQuery && settingsSections.some((s) => s.id === fromQuery)) target = fromQuery;
    else {
      const saved = sessionStorage.getItem('bravo_settings_section');
      if (saved && settingsSections.some((s) => s.id === saved)) target = saved;
    }
    // تأخير دقيق للميكروتاسك: يفضّ الـ cascading render ويحافظ على Hydration
    if (target) queueMicrotask(() => setActiveSection(target as string));
  }, []);

  useEffect(() => {
    sessionStorage.setItem('bravo_settings_section', activeSection);
  }, [activeSection]);

  const [uiLanguage, setUiLanguage] = useState<UiLanguage>(DEFAULT_UI_SETTINGS.uiLanguage);
  const [dateFormat, setDateFormat] = useState(DEFAULT_UI_SETTINGS.dateFormat);
  const [orgData, setOrgData] = useState<OrgProfile>(DEFAULT_ORG_DATA);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [savingOrg, setSavingOrg] = useState(false);
  const [savingLanguage, setSavingLanguage] = useState(false);
  const [savingLogo, setSavingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  /* الحفظ مقفول حتى تنتهي قراءة القيم المحفوظة بنجاح — الشاشة تبدأ
     بالقيم الافتراضية، وحفظها قبل التحميل يمسح بيانات المؤسسة/اللغة. */
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settingsLoadFailed, setSettingsLoadFailed] = useState(false);
  const settingsLoadedRef = useRef(false);
  /* حقول عدّلها المستخدم أثناء التحميل لا تدهسها قيم الخادم عند وصولها */
  const dirtyOrgKeysRef = useRef<Set<keyof OrgProfile>>(new Set());
  const dirtyLanguageRef = useRef(false);
  const setOrgField = (key: keyof OrgProfile, value: string) => {
    dirtyOrgKeysRef.current.add(key);
    setOrgData((prev) => ({ ...prev, [key]: value }));
  };
  const guardSettingsLoaded = (): boolean => {
    if (settingsLoadedRef.current) return true;
    toast.warning(
      settingsLoadFailed ? 'تعذّر تحميل الإعدادات' : 'جارٍ التحميل',
      settingsLoadFailed
        ? 'فشلت قراءة الإعدادات المحفوظة — أعد تحميل الصفحة قبل الحفظ حتى لا تُمسح القيم الحالية.'
        : 'انتظر تحميل الإعدادات المحفوظة قبل الحفظ.',
    );
    return false;
  };

  // تحميل صامت للإعدادات المحفوظة — أي فشل يُبقي القيم الافتراضية
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [orgRes, logoRes, uiRes] = await Promise.all([
        fetchSetting<Partial<OrgProfile>>('organization.profile'),
        fetchSetting<string>('organization.logo'),
        fetchSetting<Partial<UiSettings>>('ui.language'),
      ]);
      if (cancelled) return;
      if (!orgRes.ok || !logoRes.ok || !uiRes.ok) {
        /* قراءة فاشلة: لا نعتمد الافتراضية ولا نسمح بالحفظ فوق المحفوظ */
        setSettingsLoadFailed(true);
        return;
      }
      const storedOrg = orgRes.value;
      const storedLogo = logoRes.value;
      const storedUi = uiRes.value;

      if (storedOrg && typeof storedOrg === 'object' && !Array.isArray(storedOrg)) {
        setOrgData((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(next) as (keyof OrgProfile)[]) {
            if (dirtyOrgKeysRef.current.has(key)) continue;
            const value = storedOrg[key];
            if (typeof value === 'string') next[key] = value;
          }
          return next;
        });
      }
      if (typeof storedLogo === 'string' && storedLogo.startsWith('data:image/')) {
        setLogoDataUrl(storedLogo);
      }

      const storedLanguage = storedUi?.uiLanguage;
      const savedLanguage = isUiLanguage(storedLanguage)
        ? storedLanguage
        : DEFAULT_UI_SETTINGS.uiLanguage;
      const legacyDates: Record<string, string> = { 'dd/mm/yyyy': 'dmy', 'yyyy-mm-dd': 'ymd', 'mm/dd/yyyy': 'dmy' };
      const rawDate = typeof storedUi?.dateFormat === 'string' ? storedUi.dateFormat : '';
      const savedDateFormat = ['dmy', 'ymd', 'long'].includes(rawDate)
        ? rawDate
        : legacyDates[rawDate] ?? DEFAULT_UI_SETTINGS.dateFormat;
      if (!dirtyLanguageRef.current) {
        setUiLanguage(savedLanguage);
        setDateFormat(savedDateFormat);
        applyUiLanguage(savedLanguage);
      }
      settingsLoadedRef.current = true;
      setSettingsLoaded(true);
    })();
    return () => { cancelled = true; };
  }, []);

  const saveOrganization = async () => {
    if (savingOrg || !guardSettingsLoaded()) return;
    setSavingOrg(true);
    try {
      const result = await saveSetting('organization.profile', orgData);
      if (!result.ok) {
        toast.error('تعذر الحفظ', result.error || 'تعذر حفظ بيانات المؤسسة');
        return;
      }
      /* عملة المؤسسة هي عملة البرنامج: تطبيقها فعليًا (إعادة معايرة + عرض
         في كل الشاشات) لا مجرد حفظ نص في ملف المؤسسة. */
      if (orgData.currency && orgData.currency.toUpperCase() !== getProgramCurrencyCode().toUpperCase()) {
        const applied = setBaseCurrency(orgData.currency, (ok) => {
          if (!ok) {
            toast.warning(
              'حُفظ محليًا فقط',
              'تعذّرت مزامنة العملات مع الخادم — تحقق من الاتصال وتسجيل الدخول، وستبقى القيم على هذا الجهاز.',
            );
          }
        });
        if (!applied) {
          toast.warning('تعذر تعيين العملة', 'سعر صرف العملة المختارة غير صالح — حدّث أسعار العملات أولاً.');
          return;
        }
      }
      toast.success('تم الحفظ', 'تم حفظ بيانات المؤسسة بنجاح');
    } finally {
      setSavingOrg(false);
    }
  };

  const saveLanguage = async () => {
    if (savingLanguage || !guardSettingsLoaded()) return;
    setSavingLanguage(true);
    try {
      const value: UiSettings = { uiLanguage, dateFormat };
      const result = await saveSetting('ui.language', value);
      if (!result.ok) {
        toast.error('تعذر الحفظ', result.error || 'تعذر حفظ إعدادات اللغة');
        return;
      }
      applyUiLanguage(uiLanguage);
      setGlobalDateFormat(dateFormat as DateFormatId);
      toast.success('تم الحفظ', 'تم حفظ إعدادات اللغة وتنسيق التاريخ');
    } finally {
      setSavingLanguage(false);
    }
  };

  const persistLogo = async (file: File) => {
    if (!guardSettingsLoaded()) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      toast.error('صورة غير صالحة', 'يرجى اختيار ملف PNG أو JPG');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم الصورة كبير', 'الحد الأقصى لشعار المؤسسة هو 2MB');
      return;
    }
    if (savingLogo) return;
    setSavingLogo(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });
      const result = await saveSetting('organization.logo', dataUrl);
      if (!result.ok) {
        toast.error('تعذر حفظ الشعار', result.error || 'تعذر حفظ الشعار');
        return;
      }
      setLogoDataUrl(dataUrl);
      toast.success('تم حفظ الشعار', 'تم تحديث شعار المؤسسة بنجاح');
    } catch {
      toast.error('تعذر قراءة الصورة', 'حاول اختيار صورة أخرى');
    } finally {
      setSavingLogo(false);
    }
  };

  const removeLogo = async () => {
    if (savingLogo || !guardSettingsLoaded()) return;
    setSavingLogo(true);
    try {
      const result = await saveSetting('organization.logo', null);
      if (!result.ok) {
        toast.error('تعذر إزالة الشعار', result.error || 'تعذر إزالة الشعار');
        return;
      }
      setLogoDataUrl(null);
      toast.success('تمت الإزالة', 'تمت إزالة شعار المؤسسة');
    } finally {
      setSavingLogo(false);
    }
  };

  // قائمة العملة تُبنى من قسم العملات — نفس المصدر المستخدم في العرض
  const [currencyChoices, setCurrencyChoices] = useState<{ code: string; name: string }[]>([]);
  useEffect(() => {
    const load = () =>
      setCurrencyChoices(
        refresh().map((c) => ({
          code: c.code,
          name: (c.name && (typeof c.name === 'string' ? c.name : c.name.ar)) || c.code,
        }))
      );
    const t = window.setTimeout(load, 0);
    /* مزامنة الخادم/تعديل قسم العملات يحدّث القائمة فورًا */
    window.addEventListener('bravo:currency-changed', load);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('bravo:currency-changed', load);
    };
  }, []);

  return (
    <div data-section="settings" className="form-tinted" style={moduleCssVars('settings')}>
      <PageHeader icon={<Settings />} title={t('settings.title')} subtitle="إدارة إعدادات النظام" />
      <div className="space-y-6">
        <div className="settings-layout">
          {/* ── تنقّل جانبي مجمّع لكل أقسام الإعدادات ── */}
          <aside className="settings-rail" aria-label="أقسام الإعدادات">
            <CardShell>
              <div className="card-body settings-rail-body">
                {SETTINGS_GROUPS.map((group) => (
                  <div key={group.title} className="settings-nav-group">
                    <div className="settings-nav-group-title">{group.title}</div>
                    {group.ids.map((id) => {
                      const section = settingsSections.find((item) => item.id === id);
                      if (!section) return null;
                      const isActive = activeSection === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          className={isActive ? 'settings-nav-item active' : 'settings-nav-item'}
                          aria-current={isActive ? 'true' : undefined}
                          onClick={() => setActiveSection(id as typeof activeSection)}
                        >
                          <span className="settings-nav-icon" aria-hidden="true">
                            <Icon3DGlyph icon={section.icon} />
                          </span>
                          <span className="settings-nav-label">{section.title}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </CardShell>
          </aside>

          {/* محتوى الإعدادات */}
          <div className="settings-content min-w-0">
          {activeSection === 'control' && (
            <div className="space-y-6">
              <DisplayModeSection />
              <ControlCenter />
            </div>
          )}

          {activeSection === 'organization' && (
            <CardShell>
              <SettingsCardHead icon={Building} title="بيانات المؤسسة" subtitle="اسم المؤسسة وبياناتها وشعارها" />
              <div className="card-body">
                <div className="form-grid-2">
                  <Field label={<><FieldIcon><Building2 size={15} /></FieldIcon>اسم المؤسسة</>} htmlFor="fld-settingsview-1" className="sm:col-span-2">
                    <TextField bare id="fld-settingsview-1"
                      type="text"
                      value={orgData.name}
                      onChange={(v) => setOrgField('name', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><MapPin size={15} /></FieldIcon>العنوان</>} htmlFor="fld-settingsview-2" className="sm:col-span-2">
                    <TextField bare id="fld-settingsview-2"
                      type="text"
                      value={orgData.address}
                      onChange={(v) => setOrgField('address', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><Phone size={15} /></FieldIcon>رقم الهاتف</>} htmlFor="fld-settingsview-3">
                    <TextField bare id="fld-settingsview-3"
                      type="tel"
                      value={orgData.phone}
                      onChange={(v) => setOrgField('phone', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><Mail size={15} /></FieldIcon>البريد الإلكتروني</>} htmlFor="fld-settingsview-4">
                    <TextField bare id="fld-settingsview-4"
                      type="email"
                      value={orgData.email}
                      onChange={(v) => setOrgField('email', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>الرقم الضريبي</>} htmlFor="fld-settingsview-5">
                    <TextField bare id="fld-settingsview-5"
                      type="text"
                      value={orgData.taxNumber}
                      onChange={(v) => setOrgField('taxNumber', v)}
                    />
                  </Field>
                  <Field label={<><FieldIcon><Coins size={15} /></FieldIcon>العملة</>} htmlFor="fld-settingsview-6">
                    <Select
                      value={orgData.currency}
                      onChange={(value) => setOrgField('currency', value)}
                      options={currencyChoices.map((c) => ({ value: c.code, label: `${c.name} (${c.code})` }))}
                      placeholder="اختر العملة"
                    />
                  </Field>
                  <Field label="شعار المؤسسة" icon={ImageIcon} className="sm:col-span-2">
                    <FileInput
                      inputRef={logoInputRef}
                      accept="image/png,image/jpeg"
                      ariaLabel="اختيار شعار المؤسسة"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) void persistLogo(file);
                      }}
                    />
                    <div
                      className="border-2 border-dashed border-[var(--border)] dsr-chip p-8 text-center"
                      role="button"
                      tabIndex={0}
                      aria-label="اسحب شعار المؤسسة هنا أو انقر للاختيار"
                      onClick={() => logoInputRef.current?.click()}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          logoInputRef.current?.click();
                        }
                      }}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const file = event.dataTransfer.files?.[0];
                        if (file) void persistLogo(file);
                      }}
                    >
                      <p className="text-[var(--text-muted)]">
                        اسحب الملف هنا أو انقر للاختيار
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-2">
                        PNG, JPG بحد أقصى 2MB
                      </p>
                    </div>
                    {logoDataUrl && (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <Img src={logoDataUrl} alt="شعار المؤسسة" className="h-16 w-16 dsr-chip object-contain" />
                        <Button variant="danger" size="sm" bare type="button" onClick={removeLogo} disabled={savingLogo || !settingsLoaded}>
                          إزالة الشعار
                        </Button>
                      </div>
                    )}
                  </Field>
                </div>
              </div>
              <div className="card-footer">
                <Button variant="save" bare type="button"  onClick={saveOrganization} disabled={savingOrg || !settingsLoaded}>
                  <Save size={18} />
                  حفظ التغييرات
                </Button>
              </div>
            </CardShell>
          )}

          {activeSection === 'categories' && <CategoriesManagerView />}

          {activeSection === 'accounting-mode' && <AccountingModeSection />}
          {activeSection === 'notifications' && <NotificationSettingsSection />}


          {activeSection === 'users' && <UsersSection />}

          {activeSection === 'roles' && <RolesSection />}

          {activeSection === 'tax' && <TaxSettingsSection />}

          {activeSection === 'invoice' && <InvoiceSettingsSection />}

          {activeSection === 'units' && <UnitsManagerView />}

          {activeSection === 'currencies' && <CurrenciesManagerView />}

          {activeSection === 'language' && (
            <CardShell>
              <SettingsCardHead icon={Globe} title="اللغة" subtitle="لغة الواجهة وتنسيق التاريخ" />
              <div className="card-body space-y-6">
                <Field label="لغة الواجهة">
                  <Select
                    value={uiLanguage}
                    onChange={(v) => { dirtyLanguageRef.current = true; setUiLanguage(isUiLanguage(v) ? v : 'ar'); }}
                    options={[
                      { value: 'ar', label: 'العربية' },
                      { value: 'en', label: 'English' },
                      { value: 'fr', label: 'Français' },
                    ]}
                    placeholder="لغة الواجهة"
                  />
                </Field>

                <Field label="تنسيق التاريخ">
                  <Select
                    value={dateFormat}
                    onChange={(v) => { dirtyLanguageRef.current = true; setDateFormat(v || 'dmy'); }}
                    options={[
                      { value: 'dmy', label: 'يوم/شهر/سنة (DD/MM/YYYY)' },
                      { value: 'ymd', label: 'سنة-شهر-يوم (YYYY-MM-DD)' },
                      { value: 'long', label: 'شهر عربي طويل (5 ديسمبر 2026)' },
                    ]}
                    placeholder="تنسيق التاريخ"
                  />
                </Field>

                <Field label="تنسيق الأرقام">
                  <Select
                    value={numberLocale === 'ar-EG' ? 'ar' : 'en'}
                    onChange={(value) =>
                      setNumberLocale(value === 'ar' ? 'ar-EG' : 'en-US')
                    }
                    options={[
                      { value: 'en', label: 'أرقام إنجليزية / غربية (0123456789)' },
                      { value: 'ar', label: 'أرقام عربية (٠١٢٣٤٥٦٧٨٩)' },
                    ]}
                    placeholder="تنسيق الأرقام"
                  />
                </Field>
              </div>
              <div className="card-footer">
                <Button variant="save" bare type="button"  onClick={saveLanguage} disabled={savingLanguage || !settingsLoaded}>
                  <Save size={18} />
                  حفظ التغييرات
                </Button>
              </div>
            </CardShell>
          )}

          {activeSection === 'numbers' && <NumbersFormatSection />}

          {activeSection === 'raw-materials' && <MaterialNamesSection />}

          {activeSection === 'audit' && <AuditLogsView />}

          {!['organization', 'units', 'currencies', 'language', 'numbers', 'raw-materials', 'audit', 'categories', 'tax', 'invoice', 'users', 'roles', 'accounting-mode', 'notifications', 'control'].includes(activeSection) && (
            <CardShell>
              <div className="card-body text-center py-12">
                <Settings size={48} className="mx-auto text-[var(--text-muted)] mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {settingsSections.find((s) => s.id === activeSection)?.title}
                </h3>
                <p className="text-[var(--text-secondary)]">
                  هذا القسم قيد التطوير وسيكون متاحاً قريباً
                </p>
              </div>
            </CardShell>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═════════ src/components/settings/ShapesSection.tsx (مدمج) ═════════ */
/**
 * قسم «الأشكال»: معامل استدارة المكوّنات (بطاقات، حقول، قوائم) عبر --ds-radius-scale.
 * الافتراضي 1 = المظهر الحالي بالحرف. أزرار لها تحكمها، والنوافذ كذلك.
 */
export function ShapesSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const pct = Math.round(Number((effects as unknown as { radiusScale?: string }).radiusScale ?? '1') * 100);
  const set = (v: number) => updateActive({ effects: { ...effects, radiusScale: String(v / 100) } as typeof effects });

  return (
    <CardShell data-testid="shapes-section">
      <SettingsCardHead title="التصميم — الأشكال" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">استدارة المكوّنات</span>
          <RangeInput min={0} max={200} step={5} value={pct} onChange={(v) => set(Number(v))} ariaLabel="استدارة المكوّنات" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">تسري على البطاقات والحقول والقوائم. الأزرار لها تحكم مستقل، والنوافذ أيضًا. 100% = المظهر الحالي.</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold opacity-70">معاينة:</span>
          <CardShell style={{ padding: 'var(--px-12) var(--px-18)' }}>بطاقة</CardShell>
          <input className="input" style={{ width: 160 }} defaultValue="حقل" />
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => set(100)}>إرجاع الأشكال للأصل</Button>
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/StyleControlsSection.tsx (مدمج) ═════════ */
interface Preset { id: string; label: string; btn: ButtonScale; shadow: ShadowLevel; density: number; font: number; style: StyleControls }
const PRESETS: Preset[] = [
  { id: 'default', label: 'افتراضي (الشكل الحالي)', btn: { sm: 36, md: 48, lg: 56, radius: 10 }, shadow: 3, density: 1, font: 1, style: DEFAULT_STYLE_CONTROLS },
  { id: 'pro', label: 'احترافي', btn: { sm: 34, md: 44, lg: 52, radius: 8 }, shadow: 2, density: 1, font: 1, style: { ...DEFAULT_STYLE_CONTROLS, borderWidth: 1 } },
  { id: 'compact', label: 'مدمج', btn: { sm: 30, md: 38, lg: 46, radius: 8 }, shadow: 2, density: 0.85, font: 0.95, style: { ...DEFAULT_STYLE_CONTROLS, iconScale: 0.9, motionScale: 0.7 } },
  { id: 'luxury', label: 'فاخر', btn: { sm: 38, md: 52, lg: 60, radius: 16 }, shadow: 4, density: 1.1, font: 1.05, style: { ...DEFAULT_STYLE_CONTROLS, fontWeight: 'bold', iconScale: 1.1, motionScale: 1.3 } },
];

/** لوحة التحكم الشاملة: خط/وزن/حدود/أيقونات/حركة + شكل العملة + presets + إعادة ضبط. معاينة فورية وحفظ في الإعدادات. */
export function StyleControlsSection() {
  const [c, setC] = useState<StyleControls>(DEFAULT_STYLE_CONTROLS);
  const [saved, setSaved] = useState<StyleControls>(DEFAULT_STYLE_CONTROLS);
  const [msg, setMsg] = useState('');
  const currency = useCurrencyStyle();
  const { active, updateActive } = useDesign();
  const [shadow, setShadow] = useState<ShadowLevel>(3);
  const [density, setDensity] = useState(1);
  const [font, setFont] = useState(1);
  useEffect(() => { let a = true; void Promise.all([loadShadowLevel(), loadDensity(), loadFontScale()]).then(([sh, de, fo]) => { if (a) { setShadow(sh); setDensity(de); setFont(fo); } }); return () => { a = false; }; }, []);
  const effects = active.effects as unknown as { radiusScale?: string; hoverScale?: string };
  const radiusPct = Math.round(Number(effects.radiusScale ?? '1') * 100);
  const hoverPct = Math.round(Number(effects.hoverScale ?? '1') * 100);
  const setEffect = (patch: Record<string, string>) => updateActive({ effects: { ...active.effects, ...patch } as typeof active.effects });
  const setColor = (key: 'primary' | 'accent', value: string) => updateActive({ colors: { ...active.colors, [key]: value } });

  useEffect(() => { let a = true; void loadStyleControls().then((v) => { if (a) { setC(v); setSaved(v); } }); return () => { a = false; }; }, []);

  const set = (patch: Partial<StyleControls>) => { const n = clampStyleControls({ ...c, ...patch }); setC(n); applyStyleControls(n); setMsg(''); };
  const dirty = JSON.stringify(c) !== JSON.stringify(saved);

  const applyPreset = async (p: Preset) => {
    applyButtonScale(p.btn); applyShadowLevel(p.shadow); applyDensity(p.density); applyFontScale(p.font);
    setC(p.style); applyStyleControls(p.style); setShadow(p.shadow); setDensity(p.density); setFont(p.font);
    updateActive({ effects: { ...active.effects, radiusScale: '1', hoverScale: '1' } as typeof active.effects, colors: { ...active.colors, primary: DEFAULT_THEME.colors.primary, accent: DEFAULT_THEME.colors.accent } });
    const ok = (await Promise.all([saveButtonScale(p.btn), saveShadowLevel(p.shadow), saveDensity(p.density), saveFontScale(p.font), saveStyleControls(p.style)])).every(Boolean);
    setSaved(p.style);
    setMsg(`${ok ? 'تم تطبيق وحفظ' : 'تم التطبيق (حفظ محلي فقط)'}: ${p.label}`);
  };
  const save = async () => { const ok = (await Promise.all([saveStyleControls(c), saveShadowLevel(shadow), saveDensity(density), saveFontScale(font)])).every(Boolean); if (ok) setSaved(c); setMsg(ok ? 'تم الحفظ' : 'تم الحفظ على هذا الجهاز فقط'); };

  return (
    <CardShell data-testid="style-controls-section">
      <SettingsCardHead title="لوحة التحكم الشاملة في الشكل" />
      <div className="card-body space-y-4">
        <div className="flex flex-wrap items-center gap-2" data-testid="style-presets">
          <span className="text-sm font-bold">قوالب جاهزة:</span>
          {PRESETS.map((p) => <Button key={p.id} variant="outline" size="sm" onClick={() => void applyPreset(p)}>{p.label}</Button>)}
        </div>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>عائلة الخط</span>
          <Select
            className="w-full"
            value={c.fontFamily}
            onChange={(v) => set({ fontFamily: v as StyleControls['fontFamily'] })}
            ariaLabel="عائلة الخط"
            options={[
              { value: 'default', label: 'Tajawal (الافتراضي)' },
              { value: 'system', label: 'خط النظام' },
              { value: 'tahoma', label: 'Tahoma' },
            ]}
          />
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>وزن الخط</span>
          <Select
            className="w-full"
            value={c.fontWeight}
            onChange={(v) => set({ fontWeight: v as StyleControls['fontWeight'] })}
            ariaLabel="وزن الخط"
            options={[
              { value: 'default', label: 'افتراضي' },
              { value: 'light', label: 'أخف' },
              { value: 'bold', label: 'أثقل' },
            ]}
          />
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>سُمك الحدود</span>
          <RangeInput min={0} max={3} step={0.5} value={c.borderWidth} onChange={(v) => set({ borderWidth: Number(v) })} ariaLabel="سُمك الحدود" />
          <span className="text-center">{c.borderWidth ? `${c.borderWidth}px` : 'افتراضي'}</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>حجم الأيقونات</span>
          <RangeInput min={70} max={140} value={Math.round(c.iconScale * 100)} onChange={(v) => set({ iconScale: Number(v) / 100 })} ariaLabel="حجم الأيقونات" />
          <span className="text-center">{Math.round(c.iconScale * 100)}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>سرعة الحركات</span>
          <RangeInput min={0} max={200} value={Math.round(c.motionScale * 100)} onChange={(v) => set({ motionScale: Number(v) / 100 })} ariaLabel="سرعة الحركات" />
          <span className="text-center">{c.motionScale === 0 ? 'بدون' : `${Math.round(c.motionScale * 100)}%`}</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>استدارة المكوّنات</span>
          <RangeInput min={0} max={200} step={5} value={radiusPct} onChange={(v) => setEffect({ radiusScale: String(Number(v) / 100) })} ariaLabel="استدارة المكوّنات" />
          <span className="text-center">{radiusPct}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>مستوى الظل</span>
          <RangeInput min={1} max={SHADOW_LEVELS.length} value={shadow} onChange={(v) => { const l = Number(v) as ShadowLevel; setShadow(l); applyShadowLevel(l); }} ariaLabel="مستوى الظل" />
          <span className="text-center">{shadow}</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>التباعد</span>
          <RangeInput min={70} max={140} value={Math.round(density * 100)} onChange={(v) => { setDensity(Number(v) / 100); applyDensity(Number(v) / 100); }} ariaLabel="التباعد" />
          <span className="text-center">{Math.round(density * 100)}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>حجم الخط</span>
          <RangeInput min={80} max={130} value={Math.round(font * 100)} onChange={(v) => { setFont(Number(v) / 100); applyFontScale(Number(v) / 100); }} ariaLabel="حجم الخط" />
          <span className="text-center">{Math.round(font * 100)}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>قوة حركة الهوفر</span>
          <RangeInput min={0} max={200} step={10} value={hoverPct} onChange={(v) => setEffect({ hoverScale: String(Number(v) / 100) })} ariaLabel="قوة حركة الهوفر" />
          <span className="text-center">{hoverPct}%</span>
        </label>
        <label className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr_var(--p-rem-6)] items-center gap-3 text-sm font-bold">
          <span>شفافية العنصر المعطّل</span>
          <RangeInput min={0} max={90} step={5} value={Math.round(c.disabledOpacity * 100)} onChange={(v) => set({ disabledOpacity: Number(v) / 100 })} ariaLabel="شفافية العنصر المعطّل" />
          <span className="text-center">{c.disabledOpacity ? `${Math.round(c.disabledOpacity * 100)}%` : 'افتراضي'}</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr] items-center gap-3 text-sm font-bold">
          <span>الألوان</span>
          <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">الأساسي <ColorInput value={active.colors.primary} onChange={(v) => setColor('primary', v)} ariaLabel="اللون الأساسي" /></label>
          <label className="flex items-center gap-2">المميّز <ColorInput value={active.colors.accent} onChange={(v) => setColor('accent', v)} ariaLabel="اللون المميّز" /></label>
          <label className="flex items-center gap-2">الخطأ <ColorInput value={c.errorColor || P['dc2626']} onChange={(v) => set({ errorColor: v })} ariaLabel="لون الخطأ" /></label>
          <Button variant="outline" size="sm" onClick={() => set({ errorColor: '' })}>الخطأ للأصل</Button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[var(--p-rem-14)_1fr] items-center gap-3 text-sm font-bold">
          <span>شكل رمز العملة</span>
          <div className="flex items-center gap-3">
          <Button variant={currency === 'text' ? 'primary' : 'outline'} size="sm" onClick={() => setCurrencyStyle('text')}>نص صغير</Button>
          <Button variant={currency === 'badge' ? 'primary' : 'outline'} size="sm" onClick={() => setCurrencyStyle('badge')}>شارة</Button>
          </div>
        </div>
        <p className="text-xs opacity-70">الألوان لكل قسم وحالة، الزوايا، الظلال، حجم الخط، التباعد، شكل الأزرار والشارات والجداول في الأقسام تحت.</p>
      </div>
      <div className="card-footer flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={!dirty} onClick={() => void save()}>حفظ</Button>
        <Button variant="outline" onClick={() => void applyPreset(PRESETS[0])}>إعادة ضبط الكل</Button>
        {msg ? <span className="text-sm font-bold">{msg}</span> : null}
      </div>
    </CardShell>
  );
}

/* ═════════ src/components/settings/TableSection.tsx (مدمج) ═════════ */
/**
 * قسم «الجداول»: ارتفاع الصف، وزن خط رأس الجدول، وحدود الصفوف.
 * ارتفاع الصف يمر عبر --sizing-table-cell-py الموجود أصلًا (12 قاعدة تقرأه).
 * وزن الرأس والحدود مقيّدة بـ data-ds-thead / data-ds-table، فلا أثر قبل التغيير.
 */
export function TableSection() {
  const { active, updateActive } = useDesign();
  const effects = active.effects;
  const pct = Math.round(Number(effects.tableRowScale ?? '1') * 100);

  const setRowScale = (value: number) => updateActive({ effects: { ...effects, tableRowScale: String(value / 100) } });
  const setHeadWeight = (value: string) => updateActive({ effects: { ...effects, tableHeadWeight: value } });
  const setBorder = (value: 'default' | 'unified' | 'none') => updateActive({ effects: { ...effects, tableBorder: value } });
  const setBorderColor = (value: string) => updateActive({ effects: { ...effects, tableBorderColor: value, tableBorder: effects.tableBorder === 'none' ? 'unified' : effects.tableBorder } });

  return (
    <CardShell data-testid="table-section">
      <SettingsCardHead title="التصميم — الجداول" />
      <div className="card-body space-y-4">
        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">ارتفاع الصف</span>
          <RangeInput min={70} max={150} step={5} value={pct}
            onChange={(v) => setRowScale(Number(v))}
            ariaLabel="ارتفاع الصف" className="flex-1" />
          <code className="w-14 shrink-0 text-center text-xs font-bold">{pct}%</code>
        </label>
        <p className="text-xs opacity-70">100% = المظهر الحالي (حشو رأسي var(--p-rem-0-75)).</p>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">نمط رأس الجدول</span>
          <Select
            value={effects.tableHeadWeight ?? '900'}
            onChange={setHeadWeight}
            ariaLabel="نمط رأس الجدول"
            options={[
              { value: '900', label: 'عريض جدًا (الحالي)' },
              { value: '700', label: 'عريض' },
              { value: '600', label: 'شبه عريض' },
              { value: '500', label: 'عادي' },
            ]}
          />
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">حدود الصفوف</span>
          <Select
            value={effects.tableBorder ?? 'default'}
            onChange={(v) => setBorder(v as 'default' | 'unified' | 'none')}
            ariaLabel="حدود الصفوف"
            options={[
              { value: 'default', label: 'افتراضي (لكل جدول حدوده)' },
              { value: 'unified', label: 'لون موحّد لكل الجداول' },
              { value: 'none', label: 'بلا حدود' },
            ]}
          />
        </label>

        <label className="flex flex-wrap items-center gap-3 text-sm font-bold">
          <span className="w-full shrink-0 sm:w-56">لون الحدود الموحّد</span>
          <ColorInput value={effects.tableBorderColor ?? P['d6deea']}
            onChange={(v) => setBorderColor(v)} ariaLabel="لون الحدود الموحّد" />
          <code className="text-xs opacity-70">{effects.tableBorderColor ?? ''}</code>
        </label>

        <div className="overflow-x-auto dsr-control border" style={{ borderColor: 'var(--border)' }}>
          <table className="table w-full">
            <thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th></tr></thead>
            <tbody>
              <tr><td>معاينة 1</td><td>12</td><td>150</td></tr>
              <tr><td>معاينة 2</td><td>8</td><td>90</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="card-footer">
        <Button variant="outline" onClick={() => updateActive({ effects: { ...effects, tableRowScale: '1', tableHeadWeight: '900', tableBorder: 'default', tableBorderColor: P['d6deea'] } })}>
          إرجاع الجداول للأصل
        </Button>
      </div>
    </CardShell>
  );
}
