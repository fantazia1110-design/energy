'use client';
import { Img } from '@/design/primitives/Image';
import React from 'react';
import { Button } from '@/design/primitives/Button';
import { TablePagination } from '@/design/primitives/Pagination';
import { CountText } from '@/design/primitives/Text';
import { useFocusTrap } from '@/design/primitives/overlay/useFocusTrap';
/** Display مركزي: Avatar/Tooltip/Popover/Progress/Skeleton/Spinner/Divider/Breadcrumb/Pagination/Accordion/Stepper. */
export function Avatar({ src, name, size = 40, status }: { src?: string; name?: string; size?: number; status?: 'online' | 'away' | 'offline' }) {
  const initials = (name || '?').trim().slice(0, 2);
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      {/* Avatar: img بلاسـ Next Image (نفس نمط CountryFlag) — مصدر خارجي بلا hostname مسجل */}
      {src ? <Img src={src} alt={name} className="w-full h-full dsr-pill object-cover" /> :
        <span className="w-full h-full dsr-pill inline-flex items-center justify-center font-bold" style={{ background: 'var(--sc, var(--dsp-violet-700))', color: 'var(--dsp-white)', fontSize: size * 0.4 }}>{initials}</span>}
      {status && <span className="absolute dsr-pill border-2 border-[color:var(--sys-surface)]" style={{ width: size * 0.28, height: size * 0.28, insetInlineEnd: 0, bottom: 0, background: status === 'online' ? 'var(--dsp-green-600)' : status === 'away' ? 'var(--dsp-amber-600)' : 'var(--dsp-slate-400)' }} />}
    </span>
  );
}
/** Compatibility re-export — canonical implementation lives in src/design/primitives/Tooltip. */
export { default as Tooltip } from '@/design/primitives/Tooltip';
export function Popover({ children, content }: { children: React.ReactNode; content: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const popupId = React.useId();
  /* نفس سلوك بقية الطبقات المنبثقة: تركيز عند الفتح، Escape، واستعادة عند الإغلاق. */
  useFocusTrap(open, ref, () => setOpen(false));
  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);
  return (
    <span ref={ref} className="relative inline-flex">
      <span
        role="button"
        tabIndex={0}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? popupId : undefined}
      >
        {children}
      </span>
      {open && (
        <span id={popupId} className="select-popup tinted-popup absolute z-50 top-full mt-1 p-3 text-sm min-w-52" role="dialog">
          {content}
        </span>
      )}
    </span>
  );
}
export function Progress({ value, tone = 'var(--sc, var(--p-6d28d9))' }: { value: number; tone?: string }) {
  return <div className="progress-bar"><div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: tone }} /></div>;
}
export function Skeleton({ width = '100%', height = 16 }: { width?: string; height?: number }) {
  return <div className="skeleton" style={{ width, height }} aria-hidden />;
}
/** Compatibility re-export — canonical implementation lives in src/design/primitives/feedback/Spinner. */
export { Spinner } from '@/design/primitives/feedback/Spinner';
export function Divider({ label, vertical }: { label?: string; vertical?: boolean }) {
  if (vertical) return <span className="mx-2 inline-block w-px self-stretch" style={{ background: 'var(--border)' }} aria-hidden />;
  if (!label) return <hr className="my-4" style={{ borderColor: 'var(--border)' }} />;
  return <div className="flex items-center gap-3 my-4"><span className="flex-1 h-px" style={{ background: 'var(--border)' }} /><span className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</span><span className="flex-1 h-px" style={{ background: 'var(--border)' }} /></div>;
}
export function Breadcrumb({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-sm">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-2">
          {i > 0 && <span aria-hidden>/</span>}
          {it.href ? <a className="underline" href={it.href}>{it.label}</a> : <span aria-current="page" className="font-bold">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}
export function Pagination({ current, total, onChange }: { current: number; total: number; onChange: (p: number) => void }) {
  return <TablePagination currentPage={current} totalPages={total} onPageChange={onChange} />;
}
export function Accordion({ items, allowMultiple = false }: { items: Array<{ title: React.ReactNode; content: React.ReactNode }>; allowMultiple?: boolean }) {
  const [open, setOpen] = React.useState<Set<number>>(new Set([0]));
  return (
    <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
      {items.map((it, i) => {
        const isOpen = open.has(i);
        return (
          <div key={i}>
            <Button bare type="button" ariaExpanded={isOpen} className="w-full flex items-center justify-between py-3 font-bold" onClick={() => { const n = new Set(open); if (isOpen) { n.delete(i); } else { if (!allowMultiple) n.clear(); n.add(i); } setOpen(n); }}>
              <span>{it.title}</span><span aria-hidden>{isOpen ? '−' : '+'}</span>
            </Button>
            {isOpen && <div className="pb-3">{it.content}</div>}
          </div>
        );
      })}
    </div>
  );
}
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2">
      {steps.map((s, i) => (
        <li key={i} className="flex items-center gap-2" aria-current={i === current ? 'step' : undefined}>
          <span className="w-7 h-7 dsr-pill inline-flex items-center justify-center text-xs font-bold text-[color:var(--sys-surface)]" style={{ background: i < current ? 'var(--dsp-green-600)' : i === current ? 'var(--sc, var(--dsp-violet-700))' : 'var(--border, var(--dsp-slate-300))' }}><CountText value={i + 1} /></span>
          <span className={i === current ? 'font-bold' : ''}>{s}</span>
          {i < steps.length - 1 && <span className="w-6 h-px mx-1" style={{ background: 'var(--border)' }} aria-hidden />}
        </li>
      ))}
    </ol>
  );
}
