'use client';

import React, { useMemo, useState } from 'react';
import { Award, Check, Plus, Trash2, X } from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import TextField from '@/design/primitives/field/TextField';
import ColorPickerField from '@/design/primitives/field/ColorPickerField';
import ImageUploadButton from '@/design/primitives/field/ImageUploadButton';
import { MODULE_COLORS } from '@/config/sections';
import { formatPercent } from '@/lib/display-format';
import {
  QualityGoldStar,
  QualityGoldStarDefs,
  qualitiesToMeta,
} from '@/design/quality/quality-meta';
import type { QualityDraft, QualityFamilyProps } from './quality-family.types';
import {
  CANCEL_ACTION,
  DEFAULT_QUALITY_ACCENT,
  DEFAULT_QUALITY_COLOR,
  cardStyle,
  manageButtonStyle as baseManageButtonStyle,
  pillStyle,
  progressStyle,
  qualityChipStyle,
  sectionAccent,
} from './quality-family.palette';
import { FieldLabel } from '@/design/primitives/field/Field';

/**
 * عائلة الجودات — الكتلة المرجعية لنظام القوالب.
 *
 * - الشكل: `cards` (بطاقات المستوى) أو `pills` (أقراص مختصرة).
 * - الإدارة: نافذة إضافة/تعديل/حذف فوق Modal primitive.
 * - البيانات: `value` و`qualities` من المستضيف، والحفظ عبر callbacks.
 * - اللون: `tone="section"` من `--sc`، أو `tone="accent"` بلون الكتلة.
 */

function Stars({ count }: { count: number }) {
  return (
    <span className="quality-btn-stars" aria-label={`المستوى ${count} من 3`}>
      {[1, 2, 3].map((n) => (
        <QualityGoldStar key={n} on={n <= count} size={17} />
      ))}
    </span>
  );
}

export function QualityFamily({
  value,
  onChange,
  qualities,
  onCreateQuality,
  onUpdateQuality,
  onDeleteQuality,
  variant = 'cards',
  readOnly = false,
  label = 'درجة الجودة',
  className,
  tone = 'section',
  accent = DEFAULT_QUALITY_ACCENT,
  managerOpen,
  onManagerOpenChange,
  labelLayout = 'stack',
  labelIcon,
  labelClassName,
  manageButtonClassName,
  manageButtonStyle,
  gridClassName,
  deleteFallbackId,
}: QualityFamilyProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(DEFAULT_QUALITY_COLOR);
  const [image, setImage] = useState('');

  const managerControlled = managerOpen !== undefined;
  const showManager = managerControlled ? managerOpen : internalOpen;
  const setShowManager = (open: boolean) => {
    if (!managerControlled) setInternalOpen(open);
    onManagerOpenChange?.(open);
  };

  const list = useMemo(() => qualitiesToMeta(qualities), [qualities]);

  const canManage = !readOnly && Boolean(onCreateQuality || onUpdateQuality || onDeleteQuality);

  /* اللون: قسم (--sc) أو لون الكتلة الخاص. البطاقات تحمل لون الجودة نفسها دائمًا. */
  const palette = tone === 'accent' ? accent : sectionAccent();

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setColor(DEFAULT_QUALITY_COLOR);
    setImage('');
    setShowManager(true);
  };

  const openEdit = (id: string, currentName: string, currentColor: string, currentImage?: string) => {
    setEditingId(id);
    setName(currentName);
    setColor(currentColor);
    setImage(currentImage || '');
  };

  const saveQuality = () => {
    if (!name.trim()) return;
    const draft: QualityDraft = { name: name.trim(), color, image: image || undefined };
    if (editingId) {
      onUpdateQuality?.(editingId, draft);
    } else {
      const newId = onCreateQuality?.(draft);
      if (newId) onChange(newId);
    }
    setShowManager(false);
  };

  const removeQuality = () => {
    if (!editingId) return;
    const removedId = editingId;
    onDeleteQuality?.(removedId);
    if (value === removedId) {
      const remaining = qualities.filter((q) => q.id !== removedId);
      onChange(deleteFallbackId ?? remaining[0]?.id ?? '');
    }
    setShowManager(false);
  };

  const manager = canManage ? (
    <Modal
      isOpen={showManager}
      onClose={() => setShowManager(false)}
      title={editingId ? 'تعديل درجة الجودة' : 'إضافة درجة جودة'}
      subtitle="درجات الجودة تظهر على كل تركيبة في كل الصفحات"
      icon={Award}
      size="md"
      className="form-tinted"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <HeaderActionButton
            label={editingId ? 'حفظ التعديلات' : 'إضافة الجودة'}
            icon={<Check size={20} />}
            color={MODULE_COLORS.formulas.main}
            colorLight={MODULE_COLORS.formulas.light}
            index={0}
            disabled={!name.trim()}
            onClick={saveQuality}
          />
          <HeaderActionButton
            label="إلغاء"
            icon={<X size={20} />}
            {...CANCEL_ACTION}
            index={1}
            onClick={() => setShowManager(false)}
          />
          {editingId ? (
            <HeaderActionButton
              label="حذف الجودة"
              icon={<Trash2 size={20} />}
              {...CANCEL_ACTION}
              index={2}
              onClick={removeQuality}
            />
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="input-group">
          <FieldLabel plain label={<>{labelIcon}اسم درجة الجودة</>} />
          <TextField bare placeholder="مثال: جودة فاخرة" value={name} onChange={setName} />
        </div>
        <div className="input-group">
          <FieldLabel plain label={<>{labelIcon}لون الجودة</>} />
          <ColorPickerField key={editingId || 'new'} value={color} onChange={setColor} ariaLabel="لون الجودة" id="qf-color-code" />
        </div>
        <div className="input-group">
          <FieldLabel plain label={<>{labelIcon}صورة الجودة</>} />
          <ImageUploadButton
            value={image}
            onChange={setImage}
            label="رفع صورة من الجهاز"
            ariaLabel="رفع صورة الجودة"
            previewAlt="معاينة صورة الجودة"
          />
        </div>
        <div className="input-group">
          <FieldLabel plain label={<>{labelIcon}الجودات الحالية — اضغط للتعديل</>} />
          <div className="flex flex-wrap gap-2">
            {qualities.map((q) => (
              <Button
                bare
                key={q.id}
                type="button"
                onClick={() => openEdit(q.id, q.name, q.c, q.image)}
                className="transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5"
                style={qualityChipStyle(q.c, editingId === q.id)}
              >
                {q.name}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  ) : null;

  const manageButton = canManage ? (
    <Button
      bare
      type="button"
      onClick={openCreate}
      title="إدارة درجات الجودة"
      className={manageButtonClassName}
      style={manageButtonStyle ?? baseManageButtonStyle(palette, tone, accent)}
    >
      <Plus size={15} />
    </Button>
  ) : null;

  if (variant === 'pills') {
    const pills = readOnly ? list.filter((q) => q.id === value) : list;
    return (
      <div className={className}>
        <FieldLabel plain label={label} className="block mb-2 text-[.var(--p-rem-9)] font-black text-[var(--qp-orange-800)]" />
        <div className="flex flex-wrap items-center gap-[.var(--p-rem-45)]">
          {pills.map((q) => {
            const active = value === q.id;
            return (
              <Button
                bare
                key={q.id}
                type="button"
                onClick={readOnly ? undefined : () => onChange(q.id)}
                title={q.desc || q.label}
                ariaPressed={active}
                style={pillStyle(q.c)}
                className={`quality-pill${active ? ' is-on' : ''}`}
              >
                <span>{q.emoji}</span>
                {q.label}
                {active && <Check size={14} strokeWidth={3} />}
              </Button>
            );
          })}
          {canManage && (
            <Button
              bare
              type="button"
              onClick={openCreate}
              className="quality-pill is-manage"
              title="إدارة درجات الجودة"
            >
              <Plus size={15} />
              إدارة
            </Button>
          )}
        </div>
        {manager}
      </div>
    );
  }

  const cards = readOnly ? list.filter((q) => q.id === value) : list;
  const labelBlock =
    labelLayout === 'inline' ? (
      <FieldLabel plain label={<>{labelIcon}{label}{manageButton}</>} className={labelClassName} />
    ) : (
      <div className="mb-[.var(--p-rem-55)] flex items-center gap-[.var(--p-rem-4)]">
        <FieldLabel plain label={<>{labelIcon}{label}</>} className="m-0" />
        {manageButton}
      </div>
    );
  return (
    <div className={className}>
      {labelBlock}
      <div data-quality-readonly={readOnly ? 'true' : undefined} className={`quality-family-grid ${gridClassName ?? `quality-grid grid gap-3 ${readOnly ? 'grid-cols-1' : 'grid-cols-3'}`}`}>
        <QualityGoldStarDefs />
        {cards.map((q) => {
          const active = value === q.id;
          const Icon = q.Icon;
          return (
            <Button
              bare
              key={q.id}
              type="button"
              onClick={readOnly ? undefined : () => onChange(q.id)}
              title={q.desc ? `${q.label} — ${q.desc}` : q.label}
              ariaPressed={active}
              style={cardStyle(q)}
              className={`quality-btn ${active ? 'quality-on' : ''}`}
            >
              {active && <span className="quality-btn-selected">مختارة</span>}
              {q.tier && <span className="quality-btn-head">{q.tier}</span>}
              <span className="quality-btn-medal">
                <Icon size={30} strokeWidth={2.3} />
              </span>
              <span className="quality-btn-name">{q.label}</span>
              {q.tagline ? <span className="quality-btn-tagline">{q.tagline}</span> : null}
              {q.stars ? <Stars count={q.stars} /> : null}
              {q.percent ? (
                <span className="quality-btn-progress">
                  <i style={progressStyle(q.percent)} />
                  <b className="quality-btn-pct num-text">{formatPercent(q.percent, 0)}</b>
                </span>
              ) : null}
            </Button>
          );
        })}
      </div>
      {manager}
    </div>
  );
}

export default QualityFamily;
