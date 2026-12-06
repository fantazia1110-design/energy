'use client';
import { Img } from '@/design/primitives/Image';

import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Upload, X, Loader2 } from 'lucide-react';
import { processImageUpload } from '@/lib/image-upload';
import { useToast } from '@/design/primitives/feedback/Toast';
import { TextField, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { FieldLabel } from './Field';

/**
 * ============================================================
 *  منتقي صورة موحّد (منتج / عبوة / مادة خام …)
 *  ------------------------------------------------------------
 *  - رفع من الجهاز عبر نفس خط معالجة الصور المستخدم في المشروع
 *    (processImageUpload) مع خيار إزالة الخلفية.
 *  - معاينة فورية + إمكانية الحذف.
 *  - اختياري: رابط صورة يدوي (للصور المنشأة مسبقًا).
 * ============================================================
 */

export interface ImagePickerProps {
  /** الصور الحالية (روابط أو data-URL) */
  value: string[];
  onChange: (next: string[]) => void;
  /** الحد الأقصى للصور */
  max?: number;
  label?: string;
  hint?: string;
  /** نسبة الأبعاد المعروضة في المعاينة */
  aspect?: 'square' | 'wide' | 'portrait';
  disabled?: boolean;
}

const ASPECT: Record<NonNullable<ImagePickerProps['aspect']>, string> = {
  square: '1 / 1',
  wide: '16 / 9',
  portrait: '4 / 5',
};

export default function ImagePicker({
  value,
  onChange,
  max = 3,
  label = 'رفع صورة',
  hint = 'حتى 5 ميجابايت للصورة — تظهر في القوائم والتفاصيل والمستندات',
  aspect = 'square',
  disabled = false,
}: ImagePickerProps) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');

  const images = Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v.trim()) : [];

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (images.length >= max) {
      toast.warning('الحد الأقصى', `يمكن رفع ${max} صور فقط`);
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await processImageUpload(file, undefined, (msg) => toast.warning('صورة كبيرة', msg));
      if (dataUrl) onChange([...images, dataUrl]);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const addUrl = () => {
    const url = urlDraft.trim();
    if (!url) return;
    if (images.length >= max) {
      toast.warning('الحد الأقصى', `يمكن رفع ${max} صور فقط`);
      return;
    }
    onChange([...images, url]);
    setUrlDraft('');
    setShowUrl(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel plain label={label} icon={ImageIcon} />

      {/* المعاينات */}
      {images.length > 0 && (
        <div
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${Math.min(images.length, 4)}, minmax(0, 1fr))` }}
        >
          {images.map((src, i) => (
            <div
              key={`${src.slice(0, 40)}-${i}`}
              className="relative overflow-hidden dsr-control"
              style={{
                aspectRatio: ASPECT[aspect],
                border: 'var(--px-1-5) solid var(--border)',
                background: 'var(--sc-light, var(--imp-slate-100))',
              }}
            >
              <Img src={src} alt="" className="w-full h-full object-cover" />
              {!disabled && (
                <Button
                  bare
                  type="button"
                  onClick={() => removeAt(i)}
                  ariaLabel="حذف الصورة"
                  title="حذف الصورة"
                  className="absolute top-1 left-1 inline-flex items-center justify-center dsr-pill"
                  style={{
                    width: 'var(--rem-1-6)',
                    height: 'var(--rem-1-6)',
                    background: 'var(--imp-slate-900-72)',
                    color: 'var(--imp-white)',
                    cursor: 'pointer',
                  }}
                >
                  <X size={13} strokeWidth={2.6} />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* أزرار الإضافة */}
      <div className="flex flex-wrap gap-2">
        <label
          className="btn btn-outline cursor-pointer"
          style={{ opacity: disabled || busy || images.length >= max ? 0.55 : 1 }}
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          رفع صورة من الجهاز
          <FileInput
            inputRef={inputRef}
            ariaLabel="اختيار صورة"
            accept="image/*"
            disabled={disabled || busy}
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
        </label>

        <Button
          bare
          type="button"
          className="btn btn-outline"
          disabled={disabled || images.length >= max}
          onClick={() => setShowUrl((v) => !v)}
        >
          <ImageIcon size={16} />
          رابط صورة
        </Button>

        {images.length > 0 && !disabled && (
          <Button bare type="button" className="btn btn-cancel" onClick={() => onChange([])}>
            <X size={16} />
            مسح كل الصور
          </Button>
        )}
      </div>

      {showUrl && (
        <div className="flex gap-2">
          <TextField
            bare
            dir="ltr"
            placeholder="https://…/image.jpg"
            value={urlDraft}
            onChange={setUrlDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addUrl();
              }
            }}
          />
          <Button bare type="button" className="btn btn-primary" onClick={addUrl}>
            إضافة
          </Button>
        </div>
      )}

      <span className="text-xs" style={{ color: 'var(--text-muted, var(--imp-slate-500))' }}>
        {hint} · {images.length}/{max}
      </span>
    </div>
  );
}
