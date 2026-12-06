'use client';
import StatRow from '@/design/primitives/StatRow';

import React, { useState } from 'react';
import { moduleCssVars } from '@/config/sections';
import { BookOpen, Download, Eye, Search, Star, Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { useFormat } from '@/lib/use-format';
import { usePermissions } from '@/lib/use-permissions';
import { StatCard } from '@/design/primitives/Card';
import { StatusBadge } from '@/design/primitives/Badge';
import { MoneyAmount } from '@/design/primitives/Text';
import Modal from '@/design/primitives/overlay/Modal';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import { useToast } from '@/design/primitives/feedback/Toast';
import { TextField, Textarea } from '@/design/primitives/Field';
import Select from '@/design/primitives/field/Select';
import { Switch } from '@/design/primitives/field/ChoiceFields';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import PageHeader from '@/components/shell/PageHeader';
import { BKV_COLORS } from '@/design/bkv-palette';
import { createTopic, sendJson, useApiRows, useTopics, type LocalizedText } from '@/lib/use-academy-data';
import { CardShell } from '@/design/primitives/Card';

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

interface Draft {
  title: string; author: string; description: string; categoryId: string; newTopic: string;
  pageCount: string; price: string; pdfUrl: string; isFree: boolean; isPublished: boolean;
}
const emptyDraft = (): Draft => ({
  title: '', author: '', description: '', categoryId: '', newTopic: '', pageCount: '', price: '', pdfUrl: '', isFree: true, isPublished: false,
});
const draftFrom = (b: Book): Draft => ({
  title: b.title?.ar ?? '', author: b.author ?? '', description: b.description?.ar ?? '', categoryId: b.categoryId ?? '', newTopic: '',
  pageCount: b.pageCount ? String(b.pageCount) : '', price: b.isFree ? '' : String(Number(b.price ?? 0)),
  pdfUrl: b.pdfUrl ?? '', isFree: b.isFree, isPublished: b.isPublished,
});

export default function BooksView() {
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
  const [form, setForm] = useState<Draft>(emptyDraft());
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setForm((f) => ({ ...f, [k]: v }));

  const usedTopics = Array.from(
    new Map(books.filter((b) => b.categoryId && b.categoryName?.ar).map((b) => [b.categoryId as string, b.categoryName!.ar as string])).entries(),
  );

  const filteredBooks = books.filter((b) => {
    if (selectedCategory !== 'all' && b.categoryId !== selectedCategory) return false;
    const q = searchQuery.trim().toLowerCase();
    return !q || (b.title?.ar ?? '').toLowerCase().includes(q) || (b.author ?? '').toLowerCase().includes(q);
  });

  const openAdd = () => { setForm(emptyDraft()); setEditingId(null); setModalOpen(true); };
  const openEdit = (b: Book) => { setForm(draftFrom(b)); setEditingId(b.id); setModalOpen(true); };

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
    const res = await sendJson(`/api/books/${b.id}`, 'PUT', { ...draftFrom(b), categoryId: b.categoryId, pageCount: b.pageCount, price: b.isFree ? 0 : Number(b.price ?? 0), isPublished: !b.isPublished });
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
          { label: 'كتاب متاح', value: fmt.number(published.length, 0), icon: <BookOpen size={20} />, color: BKV_COLORS.violet600, colorLight: BKV_COLORS.violet400 },
          { label: 'كتاب مجاني', value: fmt.number(published.filter((b) => b.isFree).length, 0), icon: <Download size={20} />, color: BKV_COLORS.green600, colorLight: BKV_COLORS.green400 },
          { label: 'عملية تحميل', value: fmt.number(books.reduce((s, b) => s + (b.downloadCount ?? 0), 0), 0), icon: <Download size={20} />, color: BKV_COLORS.violet600, colorLight: BKV_COLORS.violet400 },
          { label: 'تصنيف', value: fmt.number(usedTopics.length, 0), icon: <Star size={20} />, color: BKV_COLORS.amber600, colorLight: BKV_COLORS.amber400 },
        ].map((c, i) => (
          <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} color={c.color} colorLight={c.colorLight} index={i} />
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

      <div className="grid grid-cols-3 gap-6">
        {filteredBooks.map((book) => (
          <div key={book.id} className="card hover:shadow-xl transition-all overflow-hidden">
            <div className="h-48 bg-gradient-to-br from-[color:var(--sys-brand)] to-[color:var(--sys-brand)] flex items-center justify-center relative">
              <BookOpen size={72} className="text-[color:var(--sys-brand)]" />
              <div className="absolute top-3 right-3 flex gap-2">
                {book.isFree ? <StatusBadge label="مجاني" tone="green" /> : <MoneyAmount plain value={book.price} size="sm" />}
                {!book.isPublished && <StatusBadge label="مسودة" tone="amber" />}
              </div>
            </div>
            <div className="p-5">
              {book.categoryName?.ar && <StatusBadge label={book.categoryName.ar} tone="blue" />}
              <h2 className="text-lg font-extrabold mt-2 mb-1">{book.title?.ar}</h2>
              {book.author && <p className="text-sm text-[var(--text-muted)] font-semibold mb-2">{book.author}</p>}
              {book.description?.ar && <p className="text-sm text-[var(--text-secondary)] mb-3 line-clamp-2">{book.description.ar}</p>}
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
        <div className="empty-state py-12">
          <p className="empty-state-title">تعذّر تحميل الكتب</p>
          <p className="empty-state-description">تأكد من اتصال قاعدة البيانات ثم أعد المحاولة</p>
        </div>
      )}
      {!error && !loading && filteredBooks.length === 0 && (
        <div className="empty-state py-12">
          <div className="empty-state-icon"><BookOpen /></div>
          <p className="empty-state-title">{books.length === 0 ? 'لا توجد كتب بعد' : 'لا توجد كتب مطابقة'}</p>
          <p className="empty-state-description">
            {books.length === 0 ? (canCreate ? 'اضغط «إضافة كتاب» لإضافة أول كتاب' : 'لم تُضف كتب حتى الآن') : 'جرب البحث بكلمات مختلفة أو اختر تصنيف آخر'}
          </p>
        </div>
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
