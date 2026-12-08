'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeDollarSign,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Factory,
  FlaskConical,
  Info,
  LockKeyhole,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { RMStatusPill } from '@/design/primitives/Badge';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { Button } from '@/design/primitives/Button';
import { LW_COLORS } from '@/design/palette/screens/formulas';

export type LabStepId = 1 | 2 | 3 | 4 | 5;

export interface LabStepMeta {
  id: LabStepId;
  title: string;
  short: string;
  guide: string;
  lockedDescription?: string;
  icon: LucideIcon;
}

export interface LabRequirement {
  label: string;
  met: boolean;
}

export const LAB_STEPS: LabStepMeta[] = [
  {
    id: 1,
    title: 'معلومات التركيبة',
    short: 'الاسم وحجم الطلبية وصورة المنتج',
    guide: 'ابدأ باسم التركيبة وحجم الطلبية ووحدتها. الصورة اختيارية، لكن الاسم والحجم والوحدة هما اللي بيفتحوا خطوة المكونات.',
    icon: FlaskConical,
  },
  {
    id: 2,
    title: 'المكونات والكميات',
    short: 'الخامات والنسب والكميات والتكلفة',
    guide: 'أضف الخامات من المخزن، واضبط النسب بحيث يكون مجموعها 100% بالظبط. لازم يكون عندك مكوّن واحد على الأقل قبل تكاليف التشغيل.',
    lockedDescription: 'أضف الخامات، واضبط النسب والكميات، وراجع تكلفة المكونات وتكلفة الكيلو.',
    icon: FlaskConical,
  },
  {
    id: 3,
    title: 'تكاليف التشغيل',
    short: 'تعبئة وعمالة وكهرباء ومصاريف أخرى',
    guide: 'سجّل أي بنود تشغيل بتتحملها على الطلبية، واختار إدخال التكلفة للطلبية كلها أو لكل قطعة. الخطوة دي اختيارية وبتتخطى تلقائيًا: لو مفيش بنود، التسعير بيتفتح على طول.',
    lockedDescription: 'سجّل التعبئة والعمالة والكهرباء وأي مصاريف تشغيل — الخطوة اختيارية وبتتخطى تلقائيًا.',
    icon: Factory,
  },
  {
    id: 4,
    title: 'تسعير المنتج',
    short: 'وزن القطعة وعدد القطع وسعر البيع',
    guide: 'حدد وزن القطعة وعدد القطع وسعر البيع. النظام هيحسب تكلفة القطعة والطلبية وسعر التعادل والربح قبل ما تنتقل للمخرجات.',
    lockedDescription: 'حدد وزن القطعة وعدد القطع وسعر البيع، وراجع تكلفة القطعة والربح المتوقع.',
    icon: BadgeDollarSign,
  },
  {
    id: 5,
    title: 'المخرجات والملخص',
    short: 'الربح والتعادل وملخص الطلبية والتصدير',
    guide: 'راجع صافي الربح وتكلفة القطعة والطلبية وأقل كمية تغطي التكاليف الثابتة، ثم احفظ التركيبة أو صدّرها PDF.',
    lockedDescription: 'راجع صافي الربح ونقطة التعادل وملخص الطلبية، وصدّر النتيجة بصيغة PDF.',
    icon: ChartNoAxesCombined,
  },
];

const STATUS_LABEL: Record<'current' | 'done' | 'open' | 'locked', string> = {
  current: 'الخطوة الحالية',
  done: 'مكتملة',
  open: 'مفتوحة',
  locked: 'مقفولة',
};

export function LabStepper({
  steps,
  current,
  done,
  unlocked,
  onSelect,
}: {
  steps: LabStepMeta[];
  current: LabStepId;
  done: Record<LabStepId, boolean>;
  unlocked: (id: LabStepId) => boolean;
  onSelect: (id: LabStepId) => void;
}) {
  const completed = steps.filter((step) => done[step.id]).length;
  const pct = Math.round((completed / steps.length) * 100);
  const linePct = steps.length > 1 ? Math.min(100, Math.round((completed / (steps.length - 1)) * 100)) : 0;

  return (
    <nav className="lab-wizard-stepper" aria-label="خطوات إنشاء التركيبة">
      <div className="lab-wizard-stepper-head">
        <div>
          <span className="lab-wizard-eyebrow">
            <Sparkles size={14} />
            خطوات إنشاء التركيبة
          </span>
          <p className="lab-wizard-stepper-copy">كمّل كل خطوة عشان اللي بعدها تتفتح، وأي خطوة خلصتها تفضل ظاهرة وتقدر ترجع تعدّلها.</p>
        </div>
        <span className="lab-wizard-count" aria-live="polite">
          {completed} / {steps.length} مكتملة
        </span>
      </div>

      <div className="lab-wizard-progress" aria-hidden="true">
        <span   className="lw-auto-1" style={{ ['--lw-dyn-1' as string]: `${pct}%` }} />
      </div>

      <ol className="lab-wizard-steps" style={{ '--lab-progress': `${linePct}%` } as React.CSSProperties}>
        {steps.map((step, index) => {
          const isCurrent = current === step.id;
          const isDone = done[step.id];
          const isOpen = unlocked(step.id);
          const status: 'current' | 'done' | 'open' | 'locked' = isCurrent
            ? 'current'
            : isDone
              ? 'done'
              : isOpen
                ? 'open'
                : 'locked';
          const isCompleted = isDone && !isCurrent;
          const buttonRgb = isCompleted ? '22, 163, 74' : '217, 119, 6';

          return (
            <li key={step.id} className={`lab-wizard-step-item is-${status}${step.id === 5 ? ' is-final-summary' : ''}`}>
              <Button
                bare
                type="button"
                className={`lab-wizard-step-btn bravo-lab-step-btn is-${status}${step.id === 5 ? ' is-final-summary' : ''} lw-auto-2`}
                onClick={() => onSelect(step.id)}
                disabled={!isOpen}
                ariaCurrent={isCurrent ? 'step' : undefined}
                title={!isOpen ? 'كمّل الخطوة السابقة الأول' : step.title}
                
               style={{ ['--lw-dyn-2' as string]: isCurrent ? 'var(--lwz-white)' : undefined, ['--bravo-lab-step-rgb' as string]: buttonRgb, ['--bravo-lab-step-hover-solid' as string]: isCompleted ? 'var(--lwz-green-700)' : 'var(--lwz-amber-700)' }}>
                <span
                  className="lab-wizard-step-dot lw-auto-3"
                  
                >
                  {isDone ? <Check size={17} strokeWidth={3.2} className="lab-wizard-check" aria-hidden="true" /> : !isOpen ? <LockKeyhole size={14} strokeWidth={2.6} /> : step.id}
                </span>
                <span
                  className="lab-wizard-step-text lw-auto-4"
                  
                 style={{ ['--lw-dyn-2' as string]: isCurrent ? 'var(--lwz-white)' : undefined }}>
                  <b>{step.title}</b>
                  <small style={isCurrent ? { color: 'var(--lwz-white)' } : undefined}>
                    {step.short}
                  </small>
                </span>
                <span
                  className="lab-wizard-step-status lw-auto-5"
                  
                 style={{ ['--lw-dyn-3' as string]: isCurrent || isCompleted ? 'var(--lwz-white)' : undefined }}>
                  {STATUS_LABEL[status]}
                </span>
              </Button>
              {index < steps.length - 1 && (
                <span className={`lab-wizard-connector${isDone ? ' is-done' : ''}`} aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function LabStepShell({
  id,
  meta,
  current,
  done,
  unlocked,
  requirements,
  lockedRequirements,
  integrated = false,
  children,
}: {
  id: string;
  meta: LabStepMeta;
  current: boolean;
  done: boolean;
  unlocked: boolean;
  requirements: LabRequirement[];
  lockedRequirements: LabRequirement[];
  integrated?: boolean;
  children: ReactNode | ((parts: { actions: ReactNode; guide: ReactNode }) => ReactNode);
}) {
  const [guideOverride, setGuideOverride] = useState<{ step: LabStepId; open: boolean } | null>(null);
  const guideOpen = guideOverride?.step === meta.id ? guideOverride.open : false;
  const status: 'current' | 'done' | 'open' | 'locked' = current
    ? 'current'
    : done
      ? 'done'
      : unlocked
        ? 'open'
        : 'locked';
  const visibleRequirements = unlocked ? requirements : lockedRequirements;
  const pendingLockedRequirements = lockedRequirements.filter((requirement) => !requirement.met);
  const statusLabel = done ? 'مكتملة' : current ? 'الخطوة الحالية' : unlocked ? 'متاحة' : 'مقفولة';
  const badgeStatus = done ? 'done' : status;
  const StepIcon = meta.icon;
  const actions = (
    <div className="lab-step-form-actions">
      {done ? (
        <RMStatusPill bg={LW_COLORS.green600} border={LW_COLORS.green700}>
          <Check size={15} strokeWidth={3} aria-hidden="true" />
          {statusLabel}
        </RMStatusPill>
      ) : status === 'locked' ? (
        <RMStatusPill bg={LW_COLORS.red600} border={LW_COLORS.red900}>
          <LockKeyhole size={14} strokeWidth={2.8} aria-hidden="true" />
          {statusLabel}
        </RMStatusPill>
      ) : (
        <span className={`lab-step-card-status is-${badgeStatus}`}>{statusLabel}</span>
      )}
      <HeaderActionButton
        label={guideOpen ? 'إخفاء الشرح' : 'شرح الخطوة'}
        icon={<Info size={18} strokeWidth={2.4} />}
        color={meta.id === 2 ? LW_COLORS.violet600 : meta.id === 5 ? LW_COLORS.emerald400 : LW_COLORS.amber600}
        colorLight={meta.id === 2 ? LW_COLORS.violet400 : meta.id === 5 ? LW_COLORS.cb7ebcc : LW_COLORS.amber400}
        variant="ghost"
        gradient={true}
        index={0}
        onClick={() => setGuideOverride({ step: meta.id, open: !guideOpen })}
        ariaExpanded={guideOpen}
        ariaControls={`${id}-guide`}
        ariaLabel={`${guideOpen ? 'إخفاء' : 'عرض'} شرح ${meta.title}`}
      />
    </div>
  );
  const guide = (
    <div className="lab-step-guide-body" id={`${id}-guide`} hidden={!guideOpen}>
      <p className="lab-step-guide-copy">
        {unlocked ? meta.guide : 'أكمل متطلبات الخطوة السابقة لفتح هذه الخطوة.'}
      </p>
      <ul>
        {visibleRequirements.map((requirement) => (
          <li key={requirement.label} className={requirement.met ? 'is-met' : 'is-missing'}>
            <span>{requirement.met ? <Check size={15} strokeWidth={3} /> : <X size={15} strokeWidth={3} />}</span>
            {requirement.label}
          </li>
        ))}
      </ul>
    </div>
  );
  const content = typeof children === 'function' ? children({ actions, guide }) : children;
  const lockedBlock = (
    <div
      className="lab-step-locked"
      data-step={meta.id}
      role="group"
      tabIndex={0}
      aria-label={`${meta.title} — الخطوة ${meta.id}، مقفولة مؤقتًا.${pendingLockedRequirements.length > 0 ? ` تفتح بعد: ${pendingLockedRequirements.map((requirement) => requirement.label).join('، ')}.` : ''}`}
    >
      <span className="lab-step-locked-orb" aria-hidden="true">
        <span className="lab-step-locked-orb-glow" />
        <span className="lab-step-locked-orb-tilt">
          <span className="lab-step-locked-orb-inner">
            <StepIcon size={34} strokeWidth={2.2} />
          </span>
        </span>
        <span className="lab-step-locked-orb-lock">
          <LockKeyhole size={14} strokeWidth={2.8} />
        </span>
      </span>
      <span className="lab-step-locked-tag">
        <span className="lab-step-locked-tag-label">الخطوة</span>
        <span className="lab-step-locked-tag-num">{meta.id}</span>
        <span className="lab-step-locked-tag-sep" aria-hidden="true" />
        <LockKeyhole size={12} strokeWidth={2.8} aria-hidden="true" />
        مقفولة مؤقتًا
      </span>
      <strong>{meta.title}</strong>
      <p className="lab-step-locked-desc">{meta.lockedDescription ?? meta.short}</p>
      {lockedRequirements.length > 0 && (
        <div className="lab-step-locked-gate">
          <span className="lab-step-locked-gate-label">هتفتح تلقائيًا بعد</span>
          <ul className="lab-step-locked-gate-list" aria-label="شروط فتح الخطوة وحالتها">
            {lockedRequirements.map((requirement, index) => (
              <li
                key={`${requirement.label}-${index}`}
                className={requirement.met ? 'is-met' : 'is-missing'}
              >
                {requirement.met
                  ? <Check size={12} strokeWidth={3} aria-hidden="true" />
                  : <X size={12} strokeWidth={3} aria-hidden="true" />}
                {requirement.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  return (
    <section id={id} className={`lab-step is-${status}${integrated ? ' is-integrated' : ''}`} aria-label={`${meta.title} — الخطوة ${meta.id}`}>
      <div className="lab-step-card">
        {!integrated && <header className="lab-step-card-head">
          <span className="lab-step-card-index" aria-hidden="true">
            {done ? <Check size={17} strokeWidth={3} /> : meta.id}
          </span>
          <span className="lab-step-card-title">
            <strong>{meta.title}</strong>
            <small>{meta.short}</small>
          </span>
          {status === 'locked' ? (
            <RMStatusPill bg={LW_COLORS.red600} border={LW_COLORS.red900}>
              <LockKeyhole size={14} strokeWidth={2.8} aria-hidden="true" />
              {statusLabel}
            </RMStatusPill>
          ) : (
            <span className={`lab-step-card-status is-${status}`}>{statusLabel}</span>
          )}
          <Button
            bare
            type="button"
            className="lab-step-guide-toggle"
            onClick={() => setGuideOverride({ step: meta.id, open: !guideOpen })}
            ariaExpanded={guideOpen}
            ariaControls={`${id}-guide`}
            ariaLabel={`${guideOpen ? 'إخفاء' : 'عرض'} شرح ${meta.title}`}
          >
            <Info size={17} strokeWidth={2.4} />
            <span>{guideOpen ? 'إخفاء الإرشادات' : 'شرح الخطوة'}</span>
            {guideOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </Button>
        </header>}

        {!integrated && guide}

        <div className={`lab-step-content${integrated && !unlocked ? ' has-card' : ''}`}>
          {unlocked ? (
            content
          ) : integrated ? (
            <FormCard
              className="lab-locked-card"
              title={meta.title}
              subtitle={meta.short}
              icon={StepIcon}
              actions={actions}
            >
              {guide}
              {lockedBlock}
            </FormCard>
          ) : (
            lockedBlock
          )}
        </div>
      </div>
    </section>
  );
}

export function LabWizardNav({
  current,
  total,
  currentTitle,
  hint,
  canNext,
  nextLabel,
  onPrev,
  onNext,
  onSave,
  onExport,
}: {
  current: LabStepId;
  total: number;
  currentTitle: string;
  hint: string;
  canNext: boolean;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
  onSave: () => void;
  onExport: () => void;
}) {
  const isFinal = current === total;

  return (
    <div className="lab-wizard-nav">
      <div className="lab-wizard-nav-info">
        <span className="lab-wizard-nav-step">
          الخطوة {current} من {total}
        </span>
        <strong>{currentTitle}</strong>
        <small>{hint}</small>
      </div>
      <div className="lab-wizard-nav-actions">
        <HeaderActionButton
          label="السابق"
          icon={<ArrowRight size={18} />}
          color={LW_COLORS.amber600}
          colorLight={LW_COLORS.amber400}
          index={0}
          variant="ghost"
          onClick={onPrev}
          disabled={current === 1}
        />
        {isFinal ? (
          <>
            <HeaderActionButton label="حفظ التركيبة" icon={<Save size={18} />} color={LW_COLORS.amber600} colorLight={LW_COLORS.amber400} gradient index={1} onClick={onSave} />
            <HeaderActionButton label="تصدير PDF" icon={<Download size={18} />} color={LW_COLORS.amber600} colorLight={LW_COLORS.amber400} gradient index={2} onClick={onExport} />
          </>
        ) : (
          <HeaderActionButton
            label={nextLabel}
            icon={<ArrowLeft size={18} />}
            color={LW_COLORS.amber600}
            colorLight={LW_COLORS.amber400}
            gradient
            index={1}
            onClick={onNext}
            disabled={!canNext}
          />
        )}
      </div>
    </div>
  );
}
