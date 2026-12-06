'use client';

import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { Img } from '@/design/primitives/Image';

const MAX_BYTES = 800 * 1024;

export interface ImageUploadButtonProps {
  value?: string;
  onChange: (dataUrl: string) => void;
  label?: string;
  ariaLabel?: string;
  previewAlt?: string;
}

/** زر رفع صورة من الجهاز — أيقونته بلون الفورم (--sc) زي أيقونة هيدر النافذة.
 *  الصورة تُقرأ كـ data URL عشان تُحفظ مع تعريف القسم/الجودة. */
export default function ImageUploadButton({
  value,
  onChange,
  label = 'رفع صورة',
  ariaLabel = 'رفع صورة',
  previewAlt = '',
}: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('الملف مش صورة — اختار ملف صورة صالح');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('الصورة أكبر من 800 كيلوبايت — اختار صورة أصغر');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChange(reader.result);
    };
    reader.onerror = () => setError('ما اقرأناش الصورة — جرّب مرة تانية');
    reader.readAsDataURL(file);
  };

  return (
    <div className="bravo-image-upload">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" aria-label={ariaLabel} onChange={onFile} />
      <Button bare type="button" className="bravo-image-upload-btn" onClick={() => inputRef.current?.click()}>
        <span className="bravo-image-upload-icon"><Upload size={18} /></span>
        <span>{label}</span>
      </Button>
      {value ? <Img src={value} alt={previewAlt} className="bravo-image-upload-preview" /> : null}
      {error ? <span className="bravo-image-upload-error" role="alert">{error}</span> : null}
    </div>
  );
}
