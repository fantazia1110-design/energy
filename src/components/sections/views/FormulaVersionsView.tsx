'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  FlaskConical,
  History,
  Pencil,
  RotateCcw,
  Save,
} from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { TransactionTable } from '@/components/templates/TablePresets';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { getFormula, updateFormula, type Formula } from '@/lib/formula-store';
import { CardShell } from '@/design/primitives/Card';

interface FormulaSnapshot {
  id: string;
  version: number;
  savedAt: string;
  note: string;
  baseBatchSize: string;
  ingredientsCount: number;
  formula: Formula;
}

const storageKey = (formulaId: string) => `bravo_formula_versions_v1:${formulaId}`;

function readSnapshots(formulaId: string): FormulaSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(formulaId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FormulaSnapshot[];
    return Array.isArray(parsed)
      ? parsed.slice().sort((a, b) => b.version - a.version)
      : [];
  } catch {
    return [];
  }
}

function writeSnapshots(formulaId: string, snapshots: FormulaSnapshot[]) {
  window.localStorage.setItem(storageKey(formulaId), JSON.stringify(snapshots));
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export default function FormulaVersionsView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id: string;
}) {
  const toast = useToast();
  const [formula, setFormula] = useState<Formula | null>(null);
  const [snapshots, setSnapshots] = useState<FormulaSnapshot[]>([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormula(getFormula(id) || null);
    setSnapshots(readSnapshots(id));
  }, [id]);

  const currentSection = sectionId || formula?.section || 'perfumes';
  const base = sectionHref(currentSection as SectionId, '');

  const stats = useMemo(() => {
    if (!formula) return { ingredients: 0, steps: 0, products: 0 };
    return {
      ingredients: formula.ingredients.length,
      steps: formula.steps?.length || 0,
      products: 0,
    };
  }, [formula]);

  const saveSnapshot = () => {
    if (!formula) return;
    setSaving(true);
    try {
      const filtered = snapshots.filter((snapshot) => snapshot.version !== formula.currentVersion);
      const snapshot: FormulaSnapshot = {
        id: `${formula.id}-${formula.currentVersion}-${Date.now()}`,
        version: formula.currentVersion,
        savedAt: new Date().toISOString(),
        note: note.trim() || 'نسخة محفوظة من التركيبة',
        baseBatchSize: formula.baseBatchSize,
        ingredientsCount: formula.ingredients.length,
        formula: clone(formula),
      };
      const next = [snapshot, ...filtered].sort((a, b) => b.version - a.version);
      writeSnapshots(formula.id, next);
      const updated = updateFormula(formula.id, {
        currentVersion: formula.currentVersion + 1,
      });
      setSnapshots(next);
      setFormula(updated || formula);
      setNote('');
      toast.success('تم حفظ الإصدار', `تم أرشفة الإصدار ${snapshot.version} وبدء إصدار جديد`);
    } catch {
      toast.error('فشل الحفظ', 'تعذر حفظ نسخة التركيبة');
    } finally {
      setSaving(false);
    }
  };

  const restoreSnapshot = (snapshot: FormulaSnapshot) => {
    if (!formula) return;
    try {
      const updated = updateFormula(formula.id, {
        ...snapshot.formula,
        id: formula.id,
        currentVersion: snapshot.version,
        updatedAt: new Date().toISOString(),
      });
      if (updated) {
        setFormula(updated);
        toast.success('تم الاسترجاع', `تم استرجاع إصدار ${snapshot.version}`);
      }
    } catch {
      toast.error('فشل الاسترجاع', 'تعذر استرجاع نسخة التركيبة');
    }
  };

  const header = (
    <PageHeader
      icon={<History />}
      title={formula ? `إصدارات ${getLocalizedName(formula.name)}` : 'إصدارات التركيبة'}
      subtitle={
        formula
          ? `الإصدار الحالي ${formula.currentVersion} — ${formatNumber(stats.ingredients)} مكون`
          : 'سجل نسخ التركيبة وإمكانية الاسترجاع'
      }
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <ButtonLink variant="back" href={`${base}/formulas/${id}`} >
            <ArrowRight size={18} />
            تفاصيل التركيبة
          </ButtonLink>
          <ButtonLink variant="secondary" href={`${base}/formulas/${id}/edit`} >
            <Pencil size={17} />
            تعديل التركيبة
          </ButtonLink>
        </div>
      }
    />
  );

  if (!formula) {
    return (
      <div data-section="formulas" style={moduleCssVars('formulas')}>
        {header}
        <CardShell className="card-body text-center py-16">
          <p className="text-lg font-extrabold mb-2">التركيبة غير موجودة</p>
          <ButtonLink variant="primary" href={`${base}/formulas`} className="mt-4">
            رجوع للتركيبات
          </ButtonLink>
        </CardShell>
      </div>
    );
  }

  return (
    <div data-section="formulas" style={moduleCssVars('formulas')}>
      {header}

      <FormCard
        title={`الإصدار الحالي — ${formula.currentVersion}`}
        subtitle="احفظ نسخة قبل إجراء تعديلات كبيرة حتى تستطيع الرجوع إليها"
        icon={FlaskConical}
        className="mb-5"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <TextField
              bare
              className="max-w-[var(--p-px-260)]"
              placeholder="سبب الحفظ (اختياري)"
              value={note}
              onChange={setNote}
            />
            <Button variant="primary" bare type="button" onClick={saveSnapshot} disabled={saving}>
              <Save size={17} />
              {saving ? 'جاري الحفظ...' : 'أرشفة الإصدار الحالي'}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-[color:var(--c-slate-500)] font-bold">الإصدار</div>
            <div className="font-extrabold text-lg">{formula.currentVersion}</div>
          </div>
          <div>
            <div className="text-[color:var(--c-slate-500)] font-bold">عدد المكونات</div>
            <div className="font-extrabold text-lg num-text">{formatNumber(stats.ingredients)}</div>
          </div>
          <div>
            <div className="text-[color:var(--c-slate-500)] font-bold">عدد الخطوات</div>
            <div className="font-extrabold text-lg num-text">{formatNumber(stats.steps)}</div>
          </div>
          <div>
            <div className="text-[color:var(--c-slate-500)] font-bold">حجم الدفعة</div>
            <div className="font-extrabold text-lg">
              {formula.baseBatchSize} {formula.batchUnit || ''}
            </div>
          </div>
        </div>
      </FormCard>

      <FormCard title="سجل الإصدارات" subtitle="كل نسخة محفوظة يمكن استرجاعها" icon={History}>
        <TransactionTable
          data={snapshots}
          keyExtractor={(snapshot) => snapshot.id}
          emptyMessage="لا توجد إصدارات محفوظة بعد — احفظ نسخة من الإصدار الحالي"
          columns={[
            {
              key: 'version',
              header: 'الإصدار',
              render: (snapshot) => (
                <span className="font-extrabold font-mono">v{snapshot.version}</span>
              ),
            },
            {
              key: 'date',
              header: 'تاريخ الحفظ',
              render: (snapshot) => formatDate(snapshot.savedAt),
            },
            {
              key: 'note',
              header: 'السبب / الوصف',
              render: (snapshot) => snapshot.note || '—',
            },
            {
              key: 'ingredients',
              header: 'المكونات',
              render: (snapshot) => formatNumber(snapshot.ingredientsCount, 0),
            },
            {
              key: 'batch',
              header: 'حجم الدفعة',
              render: (snapshot) => snapshot.baseBatchSize,
            },
            {
              key: 'actions',
              header: 'إجراء',
              render: (snapshot) => (
                <Button variant="secondary" size="sm" bare
                  type="button"
                  
                  onClick={() => restoreSnapshot(snapshot)}
                >
                  <RotateCcw size={15} />
                  استرجاع
                </Button>
              ),
            },
          ]}
        />
      </FormCard>
    </div>
  );
}
