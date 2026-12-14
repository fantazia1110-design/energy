'use client';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useEffect, useState } from 'react';
import type { SectionId } from '@/config/sections';
import { sectionHref } from '@/lib/section-api';
import {
  loadCategories, categoriesForSection, upsertCategory, deleteCategory, useCategoriesVersion,
  categoryImage, CATEGORY_IMAGE_CHOICES, DEFAULT_CATEGORY_IMAGE, type CategoryDef,
} from '@/lib/category-store';
import { Plus, Trash2, Layers, Edit, ArrowRight, Save, X } from 'lucide-react';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Modal from '@/design/primitives/overlay/Modal';
import StandardTemplate from '@/components/templates/FormTemplates';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField, ColorPickerField, ImageUploadButton } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { Img } from '@/design/primitives/Image';
import { useToast } from '@/design/primitives/feedback/Toast';
import '@/design/screens/views.css';
import { CMR_COLORS } from '@/design/palette/screens/formulas';

// اللون الثابت لقسم التركيبات (الموف) — يُستخدم للنموذج والعناصر لا يتغيّر مع لون التصنيف
const FORM_PURPLE = CMR_COLORS.violet600;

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

export default function CategoryManagerView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [catDefs, setCatDefs] = useState<CategoryDef[]>([]);
  const catVersion = useCategoriesVersion();

  useEffect(() => {
    Promise.resolve().then(() => {
      setCatDefs(sectionId ? categoriesForSection(sectionId) : loadCategories());
    });
  }, [sectionId, catVersion]);
  const [editingCat, setEditingCat] = useState<CategoryDef | null>(null);
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState<string>(CMR_COLORS.violet600);
  const [catImage, setCatImage] = useState<string>(DEFAULT_CATEGORY_IMAGE);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CategoryDef | null>(null);
  const toast = useToast();

  const sectionLabel = sectionId === 'cosmetics' ? 'مستحضرات التجميل' : sectionId === 'detergents' ? 'المنظفات' : 'العطور';

  const closeCategoryModal = () => {
    setShowCategoryModal(false);
    setEditingCat(null);
  };
  const openNewCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatColor(CMR_COLORS.violet600);
    setCatImage(DEFAULT_CATEGORY_IMAGE);
    setShowCategoryModal(true);
  };
  const openEditCategory = (cat: CategoryDef) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatColor(cat.c);
    setCatImage(categoryImage(cat));
    setShowCategoryModal(true);
  };
  const saveCategoryFn = () => {
    if (!catName.trim()) { toast.warning('إدارة التصنيفات', 'أدخل اسم القسم'); return; }
    const targetSection = (sectionId && ['detergents', 'cosmetics', 'perfumes'].includes(sectionId) ? sectionId : 'detergents') as string;
    const finalId = editingCat?.id || catName.trim();
    const updated: CategoryDef = {
      id: finalId,
      name: catName.trim(),
      c: catColor,
      cl: lightenColor(catColor),
      section: editingCat?.section || targetSection,
      image: catImage,
    };
    const list = upsertCategory(updated);
    setCatDefs(sectionId ? list.filter((c) => c.section === sectionId) : list);
    setShowCategoryModal(false);
    setEditingCat(null);
    setCatName('');
    setCatColor(CMR_COLORS.violet600);
    setCatImage(DEFAULT_CATEGORY_IMAGE);
    toast.success('إدارة التصنيفات', editingCat ? `تم تعديل القسم «${updated.name}» بنجاح` : `تمت إضافة القسم «${updated.name}» بنجاح`);
  };
  const confirmDeleteCat = () => {
    if (!deleteTarget) return;
    const list = deleteCategory(deleteTarget.id);
    setCatDefs(sectionId ? list.filter((c) => c.section === sectionId) : list);
    toast.success('تم الحذف', `تم حذف القسم «${deleteTarget.name}» نهائياً`);
    setDeleteTarget(null);
  };

  return (
    <div
      className="space-y-6"
      style={{
        ['--sc' as string]: FORM_PURPLE,
        ['--badge-indigo-bg' as string]: FORM_PURPLE,
        ['--badge-indigo-border' as string]: CMR_COLORS.violet700,
      } as React.CSSProperties}
    >
      <StandardTemplate
        icon={<Layers />}
        title="إدارة التصنيفات"
        subtitle={`قسم: ${sectionLabel} — أضف وعدّل واحذف أقسام التركيبات`}
        color={FORM_PURPLE}
        colorLight={CMR_COLORS.violet400}
        actions={
          <>
            <HeaderActionButton
              label="رجوع"
              icon={<ArrowRight size={18} />}
              color={FORM_PURPLE}
              colorLight={CMR_COLORS.violet400}
              index={0}
              href={`${base}/formulas`}
            />
            <HeaderActionButton label="إضافة قسم" icon={<Plus size={18} />} color={CMR_COLORS.violet600} colorLight={CMR_COLORS.violet400} index={1} onClick={openNewCategory} />
          </>
        }
      />

      {/* قائمة الأقسام بنفس شكل قسم التركيبات */}
      <CardShell className="cmr-auto-31" style={{ ['--cmr-dyn-1' as string]: 'var(--cmv-white)', ['--cmr-dyn-2' as string]: 'visible' }}>
        <div className="flex items-center justify-between mb-4 cmr-auto-32"  style={{ ['--cmr-dyn-3' as string]: 'var(--px-1) solid var(--cmv-surface-tint)' }}>
          <div className="flex items-center gap-2">
            <span  className="cmr-auto-33" style={{ ['--cmr-dyn-4' as string]: `linear-gradient(135deg, ${FORM_PURPLE}, ${FORM_PURPLE}cc)` }}>
              <Layers size={18} color={CMR_COLORS.white} />
            </span>
            <h3 className="text-lg font-extrabold cmr-auto-34"  style={{ ['--cmr-dyn-5' as string]: FORM_PURPLE }}>أقسام التركيبات</h3>
          </div>
          <StatusBadge label={`${catDefs.length} قسم`} tone="indigo" />
        </div>

        {catDefs.length === 0 ? (
          <p className="text-sm text-[color:var(--c-slate-500)] py-6 text-center">لا توجد تصنيفات بعد — اضغط «إضافة قسم» للبدء.</p>
        ) : (
          <div className="bravo-cat-grid">
            {catDefs.map((cat) => {
              const cc = cat.c;
              const cl2 = cat.cl || cat.c;
              const img = categoryImage(cat);
              return (
                <div
                  key={cat.id}
                  className="bravo-cat-card"
                  style={{
                    ['--cat-c' as string]: cc,
                    ['--cat-cl' as string]: cl2,
                    ['--cat-glow' as string]: hexToRgba(cc, 0.5),
                  } as React.CSSProperties}
                >
                  <div className="bravo-cat-card__cover" aria-hidden="true" />
                  <div className="bravo-cat-card__body">
                    <Img src={img} alt="" className="bravo-cat-card__avatar" />
                    <h4 className="bravo-cat-card__name" title={cat.name}>{cat.name}</h4>
                    <div className="bravo-cat-card__meta">
                      <span className="bravo-cat-card__swatch" aria-hidden="true" />
                      <span>{cc.toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="bravo-cat-card__actions">
                    <Button variant="row" bare type="button" title="تعديل القسم" className="!flex-row gap-1 cmr-auto-35"  onClick={() => openEditCategory(cat)} style={{ ['--cmr-dyn-6' as string]: cc, ['--btn-c' as string]: cc }}><Edit size={15} /> <span>تعديل</span></Button>
                    <Button variant="row" bare type="button" title="حذف التصنيف" className="!flex-row gap-1 cmr-auto-36"  onClick={() => setDeleteTarget(cat)} style={{ ['--cmr-dyn-7' as string]: CMR_COLORS.red600, ['--btn-c' as string]: CMR_COLORS.red600 }}><Trash2 size={15} /> <span>حذف</span></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardShell>

      {/* نافذة إضافة/تعديل التصنيف */}
      <Modal
        isOpen={showCategoryModal}
        onClose={closeCategoryModal}
        title={editingCat ? 'تعديل القسم' : 'إضافة قسم جديد'}
        subtitle="اختر اسم القسم ولونه وصورته في مكان واحد"
        icon={Layers}
        size="lg"
        headerVariant="card"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label={editingCat ? 'حفظ التعديلات' : 'إضافة القسم'}
              icon={<Save size={20} />}
              color={FORM_PURPLE}
              colorLight={CMR_COLORS.violet400}
              index={0}
              onClick={saveCategoryFn}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={CMR_COLORS.red600}
              colorLight={CMR_COLORS.red100}
              index={1}
              onClick={closeCategoryModal}
            />
          </>
        }
      >
        <div className="space-y-4">
          <Field label={<>اسم القسم</>} required htmlFor="cat-name">
            <TextField bare id="cat-name" value={catName} onChange={setCatName} placeholder="مثال: عطر شرقي" />
          </Field>

          <Field label={<>لون القسم</>} hint={`افتح لوحة الألوان أو اكتب كود اللون مباشرة (مثال: ${CMR_COLORS.amber600})`}>
            <ColorPickerField key={editingCat?.id || 'new'} id="cat-color-code" ariaLabel="لون القسم" value={catColor} onChange={setCatColor} />
          </Field>

          <Field label={<>صورة القسم</>} hint="كل قسم له صورته الخاصة — اختر صورة جاهزة من القائمة أو ارفع صورة من جهازك، والصورة دي اللي هتظهر على كارت القسم">
            <ImageUploadButton
              value={catImage}
              onChange={setCatImage}
              label="رفع صورة من الجهاز"
              ariaLabel="رفع صورة القسم"
              previewAlt="معاينة صورة القسم"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {CATEGORY_IMAGE_CHOICES.map((choice) => (
                <Button
                  bare
                  key={choice.image}
                  type="button"
                  title={choice.name}
                  ariaLabel={`صورة ${choice.name}`}
                  onClick={() => setCatImage(choice.image)}
                  className="w-14 h-14 p-0 dsr-control border-2 overflow-hidden transition-transform duration-[var(--ds-t-0p2)] hover:scale-105 cmr-auto-37"
                  
                 style={{ ['--cmr-dyn-8' as string]: catImage === choice.image ? catColor : 'transparent' }}>
                  <Img src={choice.image} alt="" className="w-full h-full object-cover" />
                </Button>
              ))}
            </div>
          </Field>
        </div>
      </Modal>

      {/* مودال تأكيد حذف القسم */}
            <DeleteConfirm
        isOpen={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteCat}
        title={"تأكيد حذف القسم"}
        headline={`«{deleteTarget?.name}»`}
        effect={"هيختفي نهائيًا من أقسام التركيبات."}
        warning={"الإجراء ده ما بيتترجعش."}
      />
    </div>
  );
}
import { CardShell } from '@/design/primitives/Card';
