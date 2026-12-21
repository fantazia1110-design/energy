'use client';

import { useNotificationColorMode } from '@/lib/notification-style';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_PREFS_KEY,
  normalizeNotificationPrefs,
  type NotificationPrefs,
} from '@/lib/notification-prefs';
import { CardShell } from '@/design/primitives/Card';

interface Item {
  id: string;
  kind: 'low_stock' | 'overdue_debt';
  title: string;
  body: string;
  href: string;
}

const POLL_MS = 60_000;
const SEEN_KEY = 'bravo_notifications_seen_v1';

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
    osc.onended = () => void ctx.close();
  } catch {
    /* المتصفح منع الصوت قبل أي تفاعل — يتجاهل */
  }
}

function readSeen(): Set<string> {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(SEEN_KEY) || '[]') as string[]);
  } catch {
    return new Set();
  }
}

/**
 * جرس الإشعارات للشريط العلوي: عدّاد + قائمة + صوت (يُضبط من الإعدادات).
 * لا يظهر لو مفيش جلسة. التركيب: `<NotificationBell />` في الهيدر.
 */
export default function NotificationBell({ className, color }: { className?: string; color?: string }) {
  const colorMode = useNotificationColorMode();
  const [items, setItems] = useState<Item[]>([]);
  const [signedIn, setSignedIn] = useState(true);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(() => (typeof window === 'undefined' ? new Set() : readSeen()));
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const prevIds = useRef<Set<string> | null>(null);
  const prefsRef = useRef(prefs);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  const loadPrefs = useCallback(() => {
    void fetch(`/api/settings?key=${NOTIFICATION_PREFS_KEY}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { values?: Record<string, unknown> }) => setPrefs(normalizeNotificationPrefs(j?.values?.[NOTIFICATION_PREFS_KEY])))
      .catch(() => undefined);
  }, []);

  const poll = useCallback(() => {
    void fetch('/api/notifications', { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) {
          setSignedIn(false);
          return;
        }
        setSignedIn(true);
        const j = (await r.json()) as { data?: Item[] };
        const p = prefsRef.current;
        const next = (j.data ?? []).filter((i) => (i.kind === 'low_stock' ? p.lowStock : p.overdueDebts));
        setItems(next);
        const prev = prevIds.current;
        const known = readSeen();
        const fresh = next.filter((i) => !known.has(i.id) && (!prev || !prev.has(i.id)));
        if (prev && fresh.length > 0 && p.sound) beep();
        prevIds.current = new Set(next.map((i) => i.id));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadPrefs();
    const onPrefs = () => {
      loadPrefs();
      poll();
    };
    window.addEventListener('bravo-notification-prefs-changed', onPrefs);
    const first = window.setTimeout(poll, 400);
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      window.removeEventListener('bravo-notification-prefs-changed', onPrefs);
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [loadPrefs, poll]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const unread = signedIn ? items.filter((i) => !seen.has(i.id)).length : 0;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (!next) return;
    const all = new Set([...seen, ...items.map((i) => i.id)]);
    setSeen(all);
    try {
      window.localStorage.setItem(SEEN_KEY, JSON.stringify([...all].slice(-300)));
    } catch {
      /* لا يهم */
    }
  };

  return (
    <div ref={box} className={className} style={{ position: 'relative', display: 'inline-block', ...(color ? { ['--bell-color' as string]: color } : null) }}>
      <Button type="button" variant="secondary" className="notification-bell-btn" ariaLabel="الإشعارات" ariaExpanded={open} onClick={toggle} style={{ position: 'relative' }}>
        <Bell size={18} />
        {unread > 0 && (
          <span
            className="notification-bell-count"
            aria-label={`${unread} إشعار جديد`}
            style={{
              position: 'absolute',
              top: -6,
              insetInlineStart: -6,
              minWidth: 18,
              height: 18,
              padding: '0 var(--px-4)',
              borderRadius: 9,
              background: colorMode === 'section' ? 'var(--bell-color, var(--section-color, var(--ds-color-blue-600)))' : 'var(--danger, var(--ds-color-red-600))',
              color: 'var(--ds-color-white)',
              fontSize: "var(--type-caption)",
              lineHeight: 'var(--px-18)',
              textAlign: 'center',
            }}
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </Button>
      {open && (
        <CardShell role="dialog"
          style={{ position: 'absolute', insetInlineEnd: 0, top: '110%', width: 320, maxHeight: 380, overflowY: 'auto', zIndex: 60 }}>
          <div className="card-body" style={{ padding: 8 }}>
            {!signedIn ? (
              <div style={{ padding: 12, textAlign: 'center', opacity: 0.7 }}>سجّل الدخول لعرض الإشعارات</div>
            ) : items.length === 0 ? (
              <div style={{ padding: 12, textAlign: 'center', opacity: 0.7 }}>لا توجد إشعارات</div>
            ) : (
              items.map((i) => (
                <Link key={i.id} href={i.href} onClick={() => setOpen(false)} style={{ display: 'block', padding: 'var(--px-8) var(--px-10)', borderBottom: 'var(--px-1) solid var(--ds-color-black-06)' }}>
                  <div style={{ fontWeight: 600, fontSize: "var(--type-body)" }}>{i.title}</div>
                  <div style={{ fontSize: "var(--type-caption)", opacity: 0.75 }}>{i.body}</div>
                </Link>
              ))
            )}
          </div>
        </CardShell>
      )}
    </div>
  );
}
