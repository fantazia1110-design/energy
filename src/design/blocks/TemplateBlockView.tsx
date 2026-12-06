'use client';
import { P } from '../system/palette';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import FormTabs from '@/design/primitives/FormTabs';
import type { FormTab } from '@/design/primitives/FormTabs';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  CheckSquare,
  FileText,
  Filter,
  LayoutGrid,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import HeaderImportExport from '@/design/primitives/HeaderImportExport';
import { FormCard } from '@/design/primitives/Card';
import { FormFooter } from '@/design/primitives/Card';
import { Field as Field, FieldLabel } from '@/design/primitives/field/Field';
import { FieldAddon as FieldAddon } from '@/design/primitives/field/FieldAddon';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import Select from '@/design/primitives/field/Select';
import UnitSelect from '@/design/primitives/field/UnitSelect';
import DataTable from '@/design/primitives/table/DataTable';
import ActionMenu from '@/design/primitives/overlay/ActionMenu';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { ActionButton as ActionButton } from '@/design/primitives/Button';
import Modal from '@/design/primitives/overlay/Modal';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import { RMCode } from '@/design/primitives/Table';
import { RMMoney } from '@/design/primitives/Text';
import { RMStatusPill } from '@/design/primitives/Badge';
import { RMTableCard } from '@/design/primitives/Card';
import type { SectionTemplate, TemplateBlock } from '@/config/templates';
import { COMPONENT_REGISTRY } from '@/config/component-registry';
import MethodStepsCard from '@/components/formula/MethodStepsCard';
import LinesNoteCard from '@/components/formula/LinesNoteCard';
import { MaterialPickerModal, MaterialCreatorModal } from '@/components/formula/MaterialPickerModal';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import AutoGrowTextarea from '@/design/primitives/field/AutoGrowTextarea';
import { formatNumber } from '@/lib/number-format';
import { sectionColor, sectionStyleVars, SECTION_IDS, SECTIONS, type SectionId } from '@/config/sections';
import RawMaterialForm from '@/components/sections/views/RawMaterialForm';
import { SECTION_STATS, StatIcon } from '@/config/section-stats';
import FormulaFormView from '@/components/sections/views/FormulaFormView';
import { DEMO_TABLES, DEFAULT_TABLE, type DemoRow } from '@/config/demoTables';
import { SupplierCard, SUPPLIER_GRID, PREVIEW_SUPPLIERS } from '@/design/primitives/card/SupplierCard';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import MeasureField from '@/design/primitives/field/MeasureField';
import { useAllUnits } from '@/lib/units';
import { CardShell } from '@/design/primitives/Card';

/** بيانات عرض للجداول — بتتولّد من القسم عشان كل واحد يبان مختلف */
const STATUSES = ['available', 'low_stock', 'out_of_stock', 'draft', 'paid', 'planned'];

/** تسمية الشارة الصغيرة جنب الاسم الرئيسي في كل قسم */
const SUB_LABELS: Record<string, string> = {
  en: 'EN',
  inci: 'INCI',
  phone: 'تليفون',
  contact: 'جهة اتصال',
  sku: 'SKU',
  unit: 'الوحدة',
  desc: 'الوصف',
  note: 'ملاحظة',
  cat: 'التصنيف',
  formula: 'التركيبة',
  author: 'المؤلف',
  teacher: 'المحاضر',
};

/** بلوك واحد */
export default function TemplateBlockView({
  section,
  block,
}: {
  section: SectionTemplate;
  block: TemplateBlock;
}) {
  /* نفس دالة الألوان المستخدمة في القائمة الجانبية */
  const { sc, scLight } = sectionColor(section.key);

  if (block.kind === 'header') return <HeaderBlock section={section} sc={sc} scLight={scLight} />;
  if (block.kind === 'material-form') return <MaterialFormBlock section={section} />;
  if (block.kind === 'formula-form') return <FormulaFormBlock section={section} />;
  if (block.kind === 'form-parts') return <FormPartsBlock section={section} />;
  if (block.kind === 'form-card') return <FormCardBlock section={section} />;
  if (block.kind === 'table-kit') return <TableKitBlock section={section} />;
  if (block.kind === 'select-kit') return <SelectKitBlock section={section} />;
  if (block.kind === 'form-kit') return <FormKitBlock section={section} />;
  if (block.kind === 'material-picker') return <MaterialModalsBlock section={section} mode="picker" />;
  if (block.kind === 'material-creator') return <MaterialModalsBlock section={section} mode="creator" />;
  if (block.kind === 'method-card') return <MethodCardBlock section={section} />;
  if (block.kind === 'warning-card') return <NoteCardBlock section={section} variant="warning" />;
  if (block.kind === 'tip-card') return <NoteCardBlock section={section} variant="tip" />;
  if (block.kind === 'inventory') return <InventoryBlock section={section} />;
  if (block.kind === 'supplier-cards') return <SupplierCardsBlock section={section} sc={sc} />;
  if (block.kind === 'badges') return <BadgesBlock section={section} sc={sc} />;
  if (block.kind === 'stats') return <StatsBlock section={section} sc={sc} scLight={scLight} />;
  if (block.kind === 'modal') return <ModalBlock section={section} />;
  return null;
}

/* ------------------------------- الترويسة ------------------------------- */
function HeaderBlock({
  section,
  sc,
  scLight,
}: {
  section: SectionTemplate;
  sc: string;
  scLight: string;
}) {
const Icon = section.icon;
  const isFormulaLab = section.key === 'formula-lab';
  const color = isFormulaLab ? P['d97706'] : sc;
  const colorLight = isFormulaLab ? P['fbbf24'] : scLight;
  /* الترويسة controlled بالكامل — الحالة عند المستخدم */
  const [q, setQ] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [showStats, setShowStats] = useState(false);
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      {/* نفس ترويسة القسم الحقيقية — مش نسخة تانية */}
      <SectionHeaderBar
        title={section.label}
        subtitle={section.sub}
        icon={Icon}
        primary={section.primary || undefined}
        searchPlaceholder={section.search}
        search={{ value: q, onChange: setQ }}
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen((v) => !v)}
        selectionActive={selecting}
        onToggleSelect={() => setSelecting((v) => !v)}
        statsActive={showStats}
        onToggleStats={() => setShowStats((v) => !v)}
        hideImportExport
        color={color}
        colorLight={colorLight}
      />
    </div>
  );
}

/* --------------------- تبويبات وعنوان الفورم --------------------- */
/** نفس المكوّنات الحقيقية المستخدمة في كل فورمات البرنامج */
function FormPartsBlock({ section }: { section: SectionTemplate }) {
  const [active, setActive] = useState('basic');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('');

  const tabs: FormTab[] = [
    { id: 'basic', label: 'البيانات الأساسية', icon: FileText, required: [!!name.trim()] },
    { id: 'details', label: 'التفاصيل', icon: FileText, required: [] },
    { id: 'stock', label: 'المخزون والسعر', icon: Boxes, required: [!!price.trim(), !!qty.trim()] },
    { id: 'safety', label: 'السلامة والتخزين', icon: FileText, required: [] },
  ];


  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
<FormTabs tabs={tabs} active={active} onChange={setActive} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-10 gap-y-8 items-start">
        <Field label="اسم العنصر" hint="اكتب حاجة عشان تشوف علامة الصح تتفعّل">
          <TextField bare value={name} onChange={setName} placeholder="مثال: تكسابون" />
        </Field>
        <Field label="السعر" hint="حقل بعلامة عملة">
          <FieldAddon addon={<span className="currency-badge currency-badge-xs">ج.م</span>}>
            <TextField plain className="fa-input" value={price} onChange={setPrice} placeholder="0.00" />
          </FieldAddon>
        </Field>
        <Field label="الكمية" hint="حقل بعلامة وحدة">
          <FieldAddon addon={<span className="unit-badge unit-badge-xs">جم</span>}>
            <TextField plain className="fa-input" value={qty} onChange={setQty} placeholder="0" />
          </FieldAddon>
        </Field>
      </div>
    </div>
  );
}

/* ---------------------------- فورم إضافة مادة ---------------------------- */
/* الفورم الحقيقي نفسه — مش نسخة مكتوبة بإيد، عشان يفضل مطابق للصفحة في أي تعديل */
function MaterialFormBlock({ section }: { section: SectionTemplate }) {
  const [sectionId, setSectionId] = useState<SectionId>('detergents');

  return (
    <div data-section={section.key}>
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        <FieldLabel plain className="si-tbv-1" label="قسم المواد الخامة" />
        {SECTION_IDS.map((sid) => (
          <Button
            bare
            key={sid}
            type="button"
            className={`tab ${sectionId === sid ? 'active' : ''}`}
            onClick={() => setSectionId(sid)}
          >
            {SECTIONS[sid].name}
          </Button>
        ))}
      </div>

      <RawMaterialForm key={sectionId} sectionId={sectionId} />
    </div>
  );
}

/* ---------------------- كروت الموردين (نفس كارت الصفحة) ---------------------- */
/** نفس كارت المورد اللي في صفحة الموردين الحقيقية بالحرف */
function SupplierCardsBlock({ section, sc }: { section: SectionTemplate; sc: string }) {
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <div className={SUPPLIER_GRID}>
        {PREVIEW_SUPPLIERS.map((supplier, index) => (
          <SupplierCard
            key={supplier.id}
            supplier={supplier}
            index={index}
            sectionColor={sc}
            preview
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- الشارات ------------------------------- */
function BadgesBlock({ section, sc }: { section: SectionTemplate; sc: string }) {
  const groups: { t: string; items: React.ReactNode }[] = [
    {
      t: 'الحالة',
      items: (
        <>
          <StatusBadge label="متوفر" tone="green" />
          <StatusBadge label="مخزون منخفض" tone="amber" />
          <StatusBadge label="نفذ المخزون" tone="red" />
          <StatusBadge label="مسودة" tone="neutral" />
          <StatusBadge label="مؤكدة" tone="blue" />
          <StatusBadge label="مدفوعة" tone="green" />
        </>
      ),
    },
    {
      t: 'التصنيف',
      items: (
        <>
          <RMStatusPill bg={sc} border={`color-mix(in srgb, ${sc} 72%, var(--p-000))`}>التصنيف الأول</RMStatusPill>
          <RMStatusPill bg={P['0d9488']} border={`color-mix(in srgb, var(--p-0d9488) 72%, var(--p-000))`}>التصنيف التاني</RMStatusPill>
          <RMStatusPill bg={P['b91c1c']} border={`color-mix(in srgb, var(--p-b91c1c) 72%, var(--p-000))`}>التصنيف التالت</RMStatusPill>
        </>
      ),
    },
    {
      t: 'العملة والوحدة',
      items: (
        <span className="flex items-center gap-3">
          <span className="currency-badge currency-badge-xs">ج.م</span>
          <span className="currency-badge currency-badge-xs">$</span>
          <span className="unit-badge unit-badge-xs">جم</span>
          <span className="unit-badge unit-badge-xs">لتر</span>
          <span className="unit-badge unit-badge-xs">%</span>
        </span>
      ),
    },
  ];
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <div className="flex flex-col gap-6">
        {groups.map((g) => (
          <div key={g.t}>
            <p className="si-tbv-2 mb-3" >
              {g.t}
            </p>
            <div className="flex items-center flex-wrap gap-3">{g.items}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ الإحصائيات ------------------------------ */
/** كرة الإحصائيات الحقيقي: التعريفات والألوان والتنيسيق من SECTION_STATS */
function StatsBlock({
  section,
  sc,
  scLight,
}: {
  section: SectionTemplate;
  sc: string;
  scLight: string;
}) {
  const defs = SECTION_STATS[section.key];
  if (!defs?.length) return null;

  const cols = defs.length >= 5 ? 'grid-cols-5 gap-4' : 'grid-cols-4 gap-3';

  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <div className={`grid ${cols} mb-5`}>
        {defs.map((d, i) => (
          <StatCard
            key={d.label}
            label={d.label}
            value={d.value ?? '0'}
            icon={<StatIcon def={d} />}
            color={d.color || sc}
            colorLight={d.colorLight || scLight}
            index={i}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------------------------- فورم إضافة تركيبة ---------------------------- */
/** نفس فورم التركيبات الحقيقي — زي فورم المواد الخام */
function FormulaFormBlock({ section }: { section: SectionTemplate }) {
  const [sectionId, setSectionId] = useState<SectionId>('detergents');

  return (
    <div data-section={section.key}>
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        <FieldLabel plain className="si-tbv-1" label="قسم التركيبات" />
        {SECTION_IDS.map((sid) => (
          <Button
            bare
            key={sid}
            type="button"
            className={`tab ${sectionId === sid ? 'active' : ''}`}
            onClick={() => setSectionId(sid)}
          >
            {SECTIONS[sid].name}
          </Button>
        ))}
      </div>

      <FormulaFormView key={sectionId} sectionId={sectionId} />
    </div>
  );
}

/* -------------------------------- النوافذ -------------------------------- */
/** نفس النافذة اللي في كل البرنامج — نفس المكوّنات ونوافذ الحذف بالصورة والجماعي */
function ModalBlock({ section }: { section: SectionTemplate }) {
  const [open, setOpen] = useState(false);
  const [single, setSingle] = useState(false);
  const [bulk, setBulk] = useState(false);
  const noun = section.label;
  const count = 3;

  return (
    <div data-section={section.key}>
      <div className="flex items-center gap-2 flex-wrap">
        <ActionButton tone="primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> افتح نافذة
        </ActionButton>
        <ActionButton tone="danger" onClick={() => setSingle(true)}>
          <Trash2 size={16} /> حذف عنصر واحد
        </ActionButton>
        <ActionButton tone="danger" onClick={() => setBulk(true)}>
          <Trash2 size={16} /> حذف جماعي
        </ActionButton>
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title={`نافذة — ${section.label}`} subtitle="نافذة موحّذة لكل البرنامج" icon={LayoutGrid}>
        <p className="si-tbv-3 mb-0" >
          نفس قالب النافذة في كل البرنامج: خلفية معتمة، عنوان، محتوى، وأزرار في الأسفل.
        </p>
      </Modal>

      <DeleteConfirm
        isOpen={single}
        title={`تأكيد حذف العنصر`}
        headline={`«${noun}»`}
        effect={
          <>
            هيختفي نهائيًا من <b>قائمة {section.label}</b> مع كل بياناته.
          </>
        }
        warning="الإجراء نهائي ولا يمكن التراجع عنه!"
        onCancel={() => setSingle(false)}
        onConfirm={() => setSingle(false)}
      />

      <DeleteConfirm
        isOpen={bulk}
        title={`حذف ${count} ${noun}`}
        headline={`${count} ${noun}`}
        effect={
          <>
            هؤلاء العناصر المحددة سيتم حذفها نهائيًا.
          </>
        }
        warning="الإجراء ده ما بيتترجعش."
        confirmLabel={`حذف نهائي (${count})`}
        onCancel={() => setBulk(false)}
        onConfirm={() => setBulk(false)}
      />

    </div>
  );
}

/* --------------------- كارت الفورم الموحّد (نفس المكوّن نفسه) --------------------- */
function FormCardBlock({ section }: { section: SectionTemplate }) {
  const [code, setCode] = useState('');
  const [unit, setUnit] = useState('');

  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <FormCard
        title="بيانات الحفظ"
        subtitle={`كارت موحّد لكل فورم في ${section.label} — هيدر ملوّن بالكامل ولمعة وأيقونة`}
        icon={Boxes}
        footer={
          <FormFooter>
            <Button bare type="button" className="btn btn-primary btn-save">حفظ</Button>
            <Button bare type="button" className="btn btn-outline btn-cancel">إلغاء</Button>
          </FormFooter>
        }
      >
        <div className="form-grid-2">
          <Field label="الكود" hint="اكتب الكود عشان تخلص الشارة">
            <TextField bare value={code} onChange={setCode} placeholder="مثال: RM-1001" />
          </Field>
          <Field label="وحدة القياس" hint="دوّر على الحقل ده الأول">
            <TextField bare value={unit} onChange={setUnit} placeholder="مثال: كجم" />
          </Field>
        </div>
      </FormCard>
    </div>
  );
}


/* ---------------- سجل مكونات القسم (متولّد من الكود) ---------------- */
function InventoryBlock({ section }: { section: SectionTemplate }) {
  const inv = COMPONENT_REGISTRY[section.key];

  if (!inv) {
    return (
      <p className="si-tbv-4 text-sm" >
        القسم ده لسه مالهوش ملف عرض مسجّل — سيبته فاضي لحد ما يتعمل.
      </p>
    );
  }

  const has = (name: string) => inv.components.some((c) => c.name === name);

  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'ملفات العرض', value: inv.views.length, tone: 'var(--sc, var(--p-2563eb))' },
          { label: 'مكوّنات مستخدمة', value: inv.components.length, tone: 'var(--sc, var(--p-2563eb))' },
          { label: 'مشتركة', value: inv.components.filter((c) => c.shared).length, tone: P['16a34a'] },
          { label: 'مالهاش قالب', value: inv.noTemplate.length, tone: inv.noTemplate.length ? P['dc2626'] : P['16a34a'] },
        ].map((s) => (
          <div key={s.label} className="dsr-control p-3 text-center" style={{ border: `var(--px-1-5) solid ${s.tone}33`, background: `${s.tone}0d` }}>
            <p className="text-2xl font-black m-0 num-text" style={{ color: s.tone }}>{s.value}</p>
            <p className="si-tbv-4 text-xs font-bold m-0" >{s.label}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="جدول المكوّنات القابل للتمرير">
        <Table className="w-full" style={{ fontSize: 'var(--rem-0-85)', borderCollapse: 'collapse' }}>
          <THead>
            <TR style={{ background: 'var(--sc, var(--tbv-blue-600))', color: 'var(--tbv-white)' }}>
              {['المكوّن', 'الملف', 'مشترك؟', 'له قالب؟'].map((h) => (
                <TH key={h} className="text-start p-2 font-black" style={{ padding: 'var(--rem-0-5) var(--rem-0-75)' }}>{h}</TH>
              ))}
            </TR>
          </THead>
          <TBody>
            {inv.components.map((c) => {
              const templated = !inv.noTemplate.includes(c.name);
              return (
                <TR key={c.name} style={{ borderBottom: 'var(--px-1) solid var(--border)' }}>
                  <TD className="font-black" style={{ padding: 'var(--rem-0-5) var(--rem-0-75)' }}>{`<${c.name} />`}</TD>
                  <TD className="si-tbv-4" style={{ padding: 'var(--rem-0-5) var(--rem-0-75)', direction: 'ltr', textAlign: 'left' }}>{c.file}</TD>
                  <TD style={{ padding: 'var(--rem-0-5) var(--rem-0-75)' }}>
                    <span className="rm-status-pill" style={{ ['--pill-bg' as string]: c.shared ? 'var(--tbv-green-600)' : 'var(--tbv-red-600)', ['--pill-border' as string]: c.shared ? 'var(--tbv-green-900)' : 'var(--tbv-red-900)' }}>
                      {c.shared ? 'مشترك' : 'مش مشترك'}
                    </span>
                  </TD>
                  <TD style={{ padding: 'var(--rem-0-5) var(--rem-0-75)' }}>
                    <span className="rm-status-pill" style={{ ['--pill-bg' as string]: templated ? 'var(--tbv-green-600)' : 'var(--tbv-red-600)', ['--pill-border' as string]: templated ? 'var(--tbv-green-900)' : 'var(--tbv-red-900)' }}>
                      {templated ? 'أيوه' : 'لأ'}
                    </span>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </div>

      {inv.noTemplate.length > 0 && (
        <p className="si-tbv-5 text-sm mt-4 mb-0" >
          ⚠ مش معروض في التمبليت: <b>{inv.noTemplate.join(' · ')}</b>
        </p>
      )}
      {inv.orphanTemplate.length > 0 && (
        <p className="si-tbv-6 text-sm mt-2 mb-0" >
          ⚠ مكتوب في التمبليت بس مش مستخدم في القسم: <b>{inv.orphanTemplate.join(' · ')}</b>
        </p>
      )}
      <p className="si-tbv-4 text-xs mt-3 mb-0" >
        السجل متولّد آليًا من الكود نفسه بمخرجات <code>scripts/gen_registry.py</code> — مش مكتوب بإيد.
      </p>
    </div>
  );
}
/** المكوّنات المستخدمة فعلاً في القسم — من السجل المتولّد */
function usesIn(sectionKey: string, name: string): boolean {
  return !!COMPONENT_REGISTRY[sectionKey]?.components.some((c) => c.name === name);
}

/* ---------------- هيكل الجدول ---------------- */
type KitRow = { id: string; code: string; name: string; qty: number; price: number };

const KIT_ROWS: KitRow[] = [
  { id: '1', code: 'RM-1001', name: 'سلفات', qty: 250, price: 42.5 },
  { id: '2', code: 'RM-1002', name: 'كوكاميد', qty: 120, price: 58 },
  { id: '3', code: 'RM-1003', name: 'حمض السيتريك', qty: 80, price: 30.75 },
];

function TableKitBlock({ section }: { section: SectionTemplate }) {
  const k = section.key;
  const { sc } = sectionColor(k);
  const useCode = usesIn(k, 'RMCode');
  const useMoney = usesIn(k, 'RMMoney');
  const useAmount = usesIn(k, 'MoneyAmount');
  const useTable = usesIn(k, 'DataTable');
  const useCard = usesIn(k, 'RMTableCard');

  /* لو القسم بيستخدم DataTable فهو بطبيعة الحالة بيستخدم كارت الجدول */
  const cols = [
    ...(useCode ? [{ key: 'code', header: 'الكود', render: (r: KitRow) => <RMCode>{r.code}</RMCode> }] : []),
    { key: 'name', header: 'الاسم', render: (r: KitRow) => <span className="font-bold">{r.name}</span> },
    ...(useAmount
      ? [{ key: 'price', header: 'السعر', render: (r: KitRow) => <MoneyAmount value={r.price} accent={sc} /> }]
      : []),
  ];

  const body = useTable ? (
    <DataTable columns={cols} data={KIT_ROWS} keyExtractor={(r) => r.id} emptyMessage="لا توجد بيانات" emptyIcon={<LayoutGrid />} />
  ) : (
    <div className="card-body flex flex-wrap items-center gap-3">
      {useCode && <RMCode>RM-1001</RMCode>}
      {useMoney && <RMMoney value={1250.5} />}
      {useAmount && <MoneyAmount value={42.5} accent={sc} />}
    </div>
  );

  const inner = (
    <>
      <div className="card-header flex items-center justify-between gap-3">
        <h3 className="font-black text-lg">جدول القسم</h3>
        <div className="flex items-center gap-2">
          {useCode && <RMCode>RM-1001</RMCode>}
          {useMoney && <RMMoney value={1250.5} />}
          {useAmount && <MoneyAmount value={42.5} accent={sc} />}
        </div>
      </div>
      {body}
    </>
  );

  return (
    <div data-section={k} style={sectionStyleVars(k) as React.CSSProperties}>
      {useCard ? <RMTableCard>{inner}</RMTableCard> : <CardShell>{inner}</CardShell>}
    </div>
  );
}

/* ---------------- هيكل القوائم المنسدلة ---------------- */
function SelectKitBlock({ section }: { section: SectionTemplate }) {
  const k = section.key;
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const { sc } = sectionColor(k);
  const useSelect = usesIn(k, 'Select');
  const useUnit = usesIn(k, 'UnitSelect');
  const { units: settingsUnits } = useAllUnits();
  const units = settingsUnits.map((u) => ({ value: u.id, label: u.symbol }));

  if (!useSelect && !useUnit) return null;
  return (
    <div data-section={k} style={sectionStyleVars(k) as React.CSSProperties}>
      <div className="form-grid-2">
        {useSelect && (
          <Field label="قائمة عامة">
            <Select placeholder="اختر عنصرًا" options={units} value={a} onChange={setA} />
          </Field>
        )}
        {useUnit && (
          <Field label="قائمة الوحدات">
            <UnitSelect value={b} onChange={setB} options={units} placeholder="اختر الوحدة" />
          </Field>
        )}
      </div>
      <p className="si-tbv-4 text-xs mt-4 mb-0" >
        القوائم بتاخد لون القسم من <code>--sc</code> — دلوقتي <code>{sc}</code>.
      </p>
    </div>
  );
}

/* ---------------- هيكل الحقول وكارت الفورم ---------------- */
function FormKitBlock({ section }: { section: SectionTemplate }) {
  const k = section.key;
  const [tab, setTab] = useState('a');
  const [v, setV] = useState('');
  const [grow, setGrow] = useState('');
  const useTabs = usesIn(k, 'FormTabs');
  const useCard = usesIn(k, 'FormCard');
  const useField = usesIn(k, 'Field');
  const useGrow = usesIn(k, 'AutoGrowTextarea');
  const tabs: FormTab[] = [
    { id: 'a', label: 'أساسي', icon: FileText, required: [!!v.trim()] },
    { id: 'b', label: 'تفاصيل', icon: FileText, required: [] },
  ];

  const fields = (
    <div className="form-grid-2">
      {useField && (
        <Field label="حقل نصّي" hint="اكتب حاجة">
          <TextField bare value={v} onChange={setV} placeholder="مثال: تكسابون" />
        </Field>
      )}
      {useGrow && (
        <Field label="حقل بياخد التلقائي">
          <AutoGrowTextarea
            rows={1}
            className="input w-full resize-none overflow-hidden"
            value={grow}
            onChange={(e) => setGrow(e.target.value)}
            placeholder="يكبر مع المحتوى"
          />
        </Field>
      )}
    </div>
  );

  return (
    <div data-section={k} style={sectionStyleVars(k) as React.CSSProperties}>
      {useTabs && <FormTabs tabs={tabs} active={tab} onChange={setTab} />}
      {useCard ? (
        <FormCard
          title="كارت موحّد"
          subtitle="نفس الكارت المستخدم في كل فورم في البرنامج"
          icon={FileText}
          footer={<FormFooter><Button bare type="button" className="btn btn-primary btn-save">حفظ</Button></FormFooter>}
        >
          {fields}
        </FormCard>
      ) : (
        fields
      )}
    </div>
  );
}

/* ---------------- نوافذ الخامات — نفس المكوّنات الحقيقية ---------------- */
function MaterialModalsBlock({ section, mode }: { section: SectionTemplate; mode: 'picker' | 'creator' }) {
  const [open, setOpen] = useState(false);
  const { sc } = sectionColor(section.key);
  const { units: settingsUnits } = useAllUnits();
  const units = settingsUnits.map((u) => ({ value: u.id, label: u.symbol }));

  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      {!open ? (
        <Button bare type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          <Plus size={16} /> {mode === 'picker' ? 'افتح نافذة اختيار خامة' : 'افتح نافذة خامة جديدة'}
        </Button>
      ) : (
        <>
          {mode === 'picker' ? (
            <MaterialPickerModal
              accent={{ main: sc }}
              unitOptions={units}
              materials={[
                { id: 'm1', name: 'سلفات', unit: 'kg', price: 42, category: 'مواد فعالة سطحياً' },
                { id: 'm2', name: 'كوكاميد', unit: 'kg', price: 58, category: 'مرطبات' },
                { id: 'm3', name: 'حمض الس citric', unit: 'kg', price: 30, category: 'منظمات pH' },
                { id: 'm4', name: 'زيوت عطرية', unit: 'l', price: 210, category: 'مكثفات' },
              ]}
              onClose={() => setOpen(false)}
              onConfirm={() => setOpen(false)}
            />
          ) : (
            <MaterialCreatorModal
              accent={{ main: sc }}
              unitOptions={units}
              onClose={() => setOpen(false)}
              onSave={() => setOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ---------------- كارت التحذيرات/النصائح — نفس المكوّن الحقيقي ---------------- */
function NoteCardBlock({ section, variant }: { section: SectionTemplate; variant: 'warning' | 'tip' }) {
  const [lines, setLines] = useState<string[]>(
    variant === 'warning'
      ? ['يُحفظ في مكان بارد', 'الابتعاد عن الحرارة والأشعة المباشرة']
      : ['ابدأ بكمية صغيرة وجرّب على عينة', 'سجّل كل تعديل بتعمله'],
  );
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <LinesNoteCard
        variant={variant}
        lines={lines}
        onChangeLine={(i, v) => setLines((prev) => prev.map((x, k) => (k === i ? v : x)))}
        placeholder={variant === 'warning' ? 'اكتب التحذيرات هنا... (كل سطر = تحذير)' : 'اكتب النصائح هنا... (كل سطر = نصيحة)'}
      />
    </div>
  );
}

/* ---------------- كارت طريقة العمل — نفس المكوّن الحقيقي ---------------- */
function MethodCardBlock({ section }: { section: SectionTemplate }) {
  const [methodText, setMethodText] = useState(
    'تحضير الكحول — اترك الكحول العطري ليتعادل حرارته مع حرارة الغرفة\n' +
    'الخلط — أضف المكونات بالتدريج مع التحريك المستمر\n' +
    'ضبط الحموضة — راجع آخر قراءة من PH أثناء التطبيق\n' +
    'التحقق — خد عينة وراجع الثبات واللون والرائحة',
  );
  const { sc, scLight } = sectionColor(section.key);
  return (
    <div data-section={section.key} style={sectionStyleVars(section.key) as React.CSSProperties}>
      <MethodStepsCard value={methodText} onChange={setMethodText} accent={sc} accentLight={scLight} />
    </div>
  );
}

/* ---------------- سجل مكونات القسم (متولّد من الكود) ---------------- */
