'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Layers, Pencil, Plus, Trash2, X } from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { useToast } from '@/design/primitives/feedback/Toast';
import { CardShell } from '@/design/primitives/Card';

import SettingsCardHead from './SettingsCardHead';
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
  cosmetics: 'التجميل',
  perfumes: 'العطور',
};

interface Draft {
  name: string;
  type: CategoryType;
  section: string;
}
const EMPTY_DRAFT: Draft = { name: '', type: 'raw_material', section: '' };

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
export default function CategoriesManagerView() {
  const toast = useToast();
  const [rows, setRows] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<CategoryType>('raw_material');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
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
