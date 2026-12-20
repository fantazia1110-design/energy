'use client';

import React from 'react';

/**
 * Img — الذرّة الموحّدة لكل الصور في البرنامج.
 *
 * غلاف رفيع فوق `<img>` بلا أي تغيير في الـDOM: كل الخصائص (src/alt/className/
 * style/draggable/width/height/onError/...) تمر كما هي، والـref يُمرَّر للعنصر.
 * لذلك يبقى الشكل الناتج مطابقًا تمامًا للوسم المكتوب يدويًا (0 بكسل).
 *
 * لماذا `<img>` وليس `next/image`: أغلب الصور مخزّنة كـdata URL أو blob أو مسار
 * خارجي غير مسجّل في hostname، فتحويلها لـNext Image يغيّر السلوك والشكل.
 *
 * أي تحسين لاحق (lazy/decoding موحّد، fallback للصورة المكسورة، object-fit
 * افتراضي…) يُضاف **هنا مرة واحدة** فيعمّ على كل الصور في كل الأقسام.
 */
export type ImgProps = React.ImgHTMLAttributes<HTMLImageElement>;

/** بادئة البناء (basePath) — تتحدد وقت البناء من BASE_PATH في next.config */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** أي مسار محلي يبدأ بـ / لازم ياخد بادئة البناء، وإلا الصورة 404 على أي نشر تحت مسار */
function withBasePath(src?: string | Blob): string | Blob | undefined {
  if (typeof src !== 'string' || !src.startsWith('/') || src.startsWith('//')) return src;
  return `${BASE_PATH}${src}`;
}

export const Img = React.forwardRef<HTMLImageElement, ImgProps>(function Img(
  { src, alt = '', className, style, onError, decoding = 'async', ...props },
  ref,
) {
  const [failed, setFailed] = React.useState(false);
  const [retry, setRetry] = React.useState(0);
  React.useEffect(() => { setFailed(false); setRetry(0); }, [src]);
  const resolvedSrc = withBasePath(src);
  const displaySrc = retry > 0 && typeof resolvedSrc === 'string' && !resolvedSrc.startsWith('data:') && !resolvedSrc.startsWith('blob:')
    ? `${resolvedSrc}${resolvedSrc.includes('?') ? '&' : '?'}bravo_retry=${retry}`
    : resolvedSrc;
  /* alt افتراضي = '' (صورة زخرفية) — يمنع تحذير a11y ويسمح بالتمرير الصريح فوقه.
     صورة مكسورة/مفقودة: خلفية فاتحة وcontain بدل أيقونة مكسورة أو خلفية سوداء. */
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={failed ? undefined : displaySrc}
      decoding={decoding}
      alt={alt}
      className={`${className ?? ''}${failed ? ' bravo-img-fallback' : ''}`.trim() || undefined}
      style={failed ? { background: 'var(--surface-muted, #f1f5f9)', objectFit: 'contain', ...style } : style}
      onError={(event) => {
        /* خطأ تحميل عابر ما يخفيش الصورة نهائيًا: محاولة تانية واحدة من الشبكة/الكاش */
        if (!failed && retry === 0 && typeof src === 'string' && !src.startsWith('data:') && !src.startsWith('blob:')) {
          setRetry(1);
          return;
        }
        if (!failed) setFailed(true);
        onError?.(event);
      }}
      {...props}
    />
  );
});

export default Img;
