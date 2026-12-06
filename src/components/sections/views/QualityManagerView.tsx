'use client';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useEffect, useState } from 'react';
import type { SectionId } from '@/config/sections';
import { MODULE_COLORS, moduleCssVars } from '@/config/sections';
import { sectionHref } from '@/lib/section-api';
import { loadQualities, upsertQuality, deleteQuality, type QualityDef } from '@/lib/quality-store';
import { qualitiesToMeta } from '@/design/quality/quality-meta';
import { Plus, Trash2, Award, Edit, ArrowRight, Save, X } from 'lucide-react';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Modal from '@/design/primitives/overlay/Modal';
import StandardTemplate from '@/components/templates/FormTemplates';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField, Textarea, ColorPickerField, ImageUploadButton } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { Img } from '@/design/primitives/Image';
import { useToast } from '@/design/primitives/feedback/Toast';
import '@/design/screens/category-manager.css';
import '@/design/screens/quality-manager.css';

const PURPLE = MODULE_COLORS.formulas.main;
const PURPLE_LIGHT = MODULE_COLORS.formulas.light;
const DANGER = 'var(--qm-danger)';
const DANGER_LIGHT = 'var(--qm-danger-soft)';

function lightenColor(hex: string, amount = 0.38): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const lr = Math.min(255, Math.round(r + (255 - r) * amount));
  const lg = Math.min(255, Math.round(g + (255 - g) * amount));
  const lb = Math.min(255, Math.round(b + (255 - b) * amount));
  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function QualityManagerView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [qualities, setQualities] = useState<QualityDef[]>([]);

  useEffect(() => {
    Promise.resolve().then(() => setQualities(loadQualities()));
  }, []);
  const [editing, setEditing] = useState<QualityDef | null>(null);
  const [qName, setQName] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qColor, setQColor] = useState(PURPLE);
  const [qImage, setQImage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<QualityDef | null>(null);
  const toast = useToast();

  const sectionLabel = sectionId === 'cosmetics' ? 'مستحضرات التجميل' : sectionId === 'detergents' ? 'المنظفات' : sectionId === 'perfumes' ? 'العطور' : 'عام';

  // الأيقونات/Aliases من المصدر الموحّد للجودات (نفس الشارة في كل مكان)
  const metaById = new Map(qualitiesToMeta(qualities).map((m) => [m.id, m]));
  const previewMeta = metaById.get(editing?.id || '');

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
  };
  const openNew = () => {
    setEditing(null);
    setQName('');
    setQDesc('');
    setQColor(PURPLE);
    setQImage('');
    setShowModal(true);
  };
  const openEdit = (q: QualityDef) => {
    setEditing(q);
    setQName(q.name);
    setQDesc(q.desc || '');
    setQColor(q.c);
    setQImage(q.image || '');
    setShowModal(true);
  };
  const saveQuality = () => {
    if (!qName.trim()) { toast.warning('إدارة الجودات', 'أدخل اسم الجودة'); return; }
    const updated: QualityDef = {
      id: editing?.id || '',
      name: qName.trim(),
      c: qColor,
      cl: lightenColor(qColor),
      desc: qDesc.trim() || undefined,
      image: qImage || undefined,
    };
    setQualities(upsertQuality(updated));
    setShowModal(false);
    setEditing(null);
    setQName('');
    setQDesc('');
    setQColor(PURPLE);
    setQImage('');
    toast.success('إدارة الجودات', editing ? `تم تعديل الجودة «${updated.name}» بنجاح` : `تمت إضافة الجودة «${updated.name}» بنجاح`);
  };
  const confirmDelete = () => {
    if (!deleteTarget) return;
    setQualities(deleteQuality(deleteTarget.id));
    toast.success('تم الحذف', `تم حذف الجودة «${deleteTarget.name}» نهائياً`);
    setDeleteTarget(null);
  };

  return (
    <div className="qm-root space-y-6" style={moduleCssVars('formulas')}>
      <StandardTemplate
        icon={<Award />}
        title="إدارة الجودات"
        subtitle={`قسم: ${sectionLabel} — أضف وعدّل واحذف درجات جودة التركيبات`}
        color={PURPLE}
        colorLight={PURPLE_LIGHT}
        actions={
          <>
            <HeaderActionButton
              label="رجوع"
              icon={<ArrowRight size={18} />}
              color={PURPLE}
              colorLight={PURPLE_LIGHT}
              index={0}
              href={`${base}/formulas`}
            />
            <HeaderActionButton label="إضافة جودة" icon={<Plus size={18} />} color={PURPLE} colorLight={PURPLE_LIGHT} index={1} onClick={openNew} />
          </>
        }
      />

      {/* قائمة الجودات بنفس شكل كروت أقسام التركيبات */}
      <CardShell className="qm-panel">
        <div className="qm-panel-head">
          <div className="flex items-center gap-2">
            <span className="qm-head-icon">
              <Award size={18} />
            </span>
            <h3 className="text-lg font-extrabold qm-panel-title">درجات الجودة</h3>
          </div>
          <StatusBadge label={`${qualities.length} جودة`} tone="indigo" />
        </div>

        {qualities.length === 0 ? (
          <p className="qm-empty">لا توجد جودات بعد — اضغط «إضافة جودة» للبدء.</p>
        ) : (
          <div className="bravo-cat-grid">
            {qualities.map((q) => {
              const m = metaById.get(q.id);
              const cc = q.c;
              const cl2 = q.cl || q.c;
              return (
                <div
                  key={q.id}
                  className="bravo-cat-card"
                  style={moduleCssVars(null, {
                    '--cat-c': cc,
                    '--cat-cl': cl2,
                    '--cat-glow': hexToRgba(cc, 0.5),
                  })}
                >
                  <div className="bravo-cat-card__cover" aria-hidden="true" />
                  <div className="bravo-cat-card__body">
                    <span className="bravo-cat-card__avatar qm-avatar" aria-hidden="true">
                      {q.image ? <Img src={q.image} alt="" className="qm-avatar__img" /> : (m?.emoji || '⭐')}
                    </span>
                    <h4 className="bravo-cat-card__name" title={q.name}>{q.name}</h4>
                    <div className="bravo-cat-card__meta">
                      <span className="bravo-cat-card__swatch" aria-hidden="true" />
                      <span>{cc.toUpperCase()}</span>
                    </div>
                    <p className="qm-desc">{q.desc || '—'}</p>
                  </div>
                  <div className="bravo-cat-card__actions">
                    <Button variant="row" bare type="button" title="تعديل الجودة" className="qm-btn-edit !flex-row gap-1" onClick={() => openEdit(q)}><Edit size={15} /> <span>تعديل</span></Button>
                    <Button variant="row" bare type="button" title="حذف الجودة" className="qm-btn-delete !flex-row gap-1" onClick={() => setDeleteTarget(q)}><Trash2 size={15} /> <span>حذف</span></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardShell>

      {/* نافذة إضافة/تعديل الجودة */}
      <Modal
        isOpen={showModal}
        onClose={closeModal}
        title={editing ? 'تعديل الجودة' : 'إضافة جودة جديدة'}
        subtitle="اسم الجودة وشرحها ولونها وصورتها في مكان واحد"
        icon={Award}
        size="lg"
        headerVariant="card"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label={editing ? 'حفظ التعديلات' : 'إضافة الجودة'}
              icon={<Save size={20} />}
              color={PURPLE}
              colorLight={PURPLE_LIGHT}
              index={0}
              onClick={saveQuality}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={DANGER}
              colorLight={DANGER_LIGHT}
              index={1}
              onClick={closeModal}
            />
          </>
        }
      >
        <div className="space-y-4">
          <Field label={<>اسم الجودة</>} required htmlFor="qlt-name">
            <TextField bare id="qlt-name" value={qName} onChange={setQName} placeholder="مثال: جودة ممتازة" />
          </Field>

          <Field label={<>شرح الجودة</>} hint="وصف قصير يظهر تحت اسم الجودة في كل مكان">
            <Textarea bare id="qlt-desc" rows={2} value={qDesc} onChange={setQDesc} placeholder="مثال: خامات مختارة بأعلى تركيز" />
          </Field>

          <Field label={<>لون الجودة</>} hint="افتح لوحة الألوان أو اكتب كود اللون — اللون ده بيظهر في شارة الجودة في كل الصفحات">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <ColorPickerField key={editing?.id || 'new'} id="qlt-color-code" ariaLabel="لون الجودة" value={qColor} onChange={setQColor} />
              <span className="quality-badge qm-preview" style={moduleCssVars(null, { '--qc': qColor })}>
                <span className="quality-badge-icon" aria-hidden="true">{previewMeta?.emoji || '⭐'}</span>
                {qName.trim() || 'اسم الجودة'}
              </span>
            </div>
          </Field>

          <Field label={<>صورة الجودة</>} hint="كل جودة ليها صورتها الخاصة — ارفع صورة من جهازك أو احتفظ بالإيموجي الافتراضي، والصورة دي اللي هتظهر على كارت الجودة">
            <ImageUploadButton
              value={qImage}
              onChange={setQImage}
              label="رفع صورة من الجهاز"
              ariaLabel="رفع صورة الجودة"
              previewAlt="معاينة صورة الجودة"
            />
          </Field>
        </div>
      </Modal>

      {/* مودال تأكيد حذف الجودة */}
      <DeleteConfirm
        isOpen={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={"تأكيد حذف الجودة"}
        headline={`«${deleteTarget?.name}»`}
        effect={"هيختفي نهائيًا من درجات جودة التركيبات."}
        warning={"الإجراء ده ما بيتترجعش."}
      />
    </div>
  );
}
import { CardShell } from '@/design/primitives/Card';
