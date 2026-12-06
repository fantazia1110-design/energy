'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ShieldPlus, UserPlus } from 'lucide-react';
import {
  PERMISSION_ACTIONS,
  PERMISSION_ACTION_LABELS,
  PERMISSION_MODULES,
  type Permission,
  type PermissionAction,
} from '@/lib/permissions';

/**
 * BRAVO — إنشاء دور جديد من التحكم المركزي.
 *
 * يستهلك `POST /api/v1/settings { action: 'create_role' }` بصلاحية users:create.
 * الصلاحيات تُختار من نفس كتالوج `src/lib/permissions.ts` (مصدر واحد للواجهة
 * والـ API)، والدور يُخزَّن في جدول `roles` ويُربط بالمستخدم عبر `users.role_key`.
 */

function slugFromName(name: string): string {
  const latin = name
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return latin.length >= 3 ? latin.slice(0, 40) : `role_${Date.now().toString(36)}`;
}

export default function RoleComposer() {
  const [nameAr, setNameAr] = useState('');
  const [key, setKey] = useState('');
  const [keyTouched, setKeyTouched] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const toggle = useCallback((permission: Permission) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  }, []);

  const toggleModule = useCallback((moduleKey: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      const all = PERMISSION_ACTIONS.map((a) => `${moduleKey}:${a}`);
      const hasAll = all.every((p) => next.has(p));
      for (const p of all) {
        if (hasAll) next.delete(p);
        else next.add(p);
      }
      return next;
    });
  }, []);

  const selected = useMemo(() => [...picked] as Permission[], [picked]);

  const submit = useCallback(async () => {
    setMessage(null);
    const finalKey = (keyTouched ? key : slugFromName(nameAr)).trim().toLowerCase();
    if (!nameAr.trim()) {
      setMessage({ tone: 'error', text: 'اكتب اسم الدور بالعربي.' });
      return;
    }
    if (selected.length === 0) {
      setMessage({ tone: 'error', text: 'اختر صلاحية واحدة على الأقل.' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/v1/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_role', key: finalKey, name: { ar: nameAr.trim() }, permissions: selected }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string; key?: string; permissions?: string[] };
      if (!res.ok || !json.success) throw new Error(json.error || 'تعذر إنشاء الدور');
      setMessage({
        tone: 'ok',
        text: `تم إنشاء الدور «${nameAr.trim()}» (${json.key ?? finalKey}) بـ ${json.permissions?.length ?? selected.length} صلاحية.`,
      });
      setNameAr('');
      setKey('');
      setKeyTouched(false);
      setPicked(new Set());
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : 'تعذر إنشاء الدور' });
    } finally {
      setSaving(false);
    }
  }, [key, keyTouched, nameAr, selected]);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <ShieldPlus size={16} aria-hidden /> إنشاء دور جديد (RBAC)
      </h2>
      <p className="cc-card-sub">
        الدور يُخزَّن في جدول <code>roles</code> ويُربط بالمستخدم عبر <code>users.role_key</code>؛ صلاحياته تُضاف فوق
        صلاحيات المستخدم عند كل تحقق في الـ API.
      </p>

      <div className="cc-fx-convert">
        <label className="cc-fx-field">
          <span className="cc-row-label">اسم الدور (عربي)</span>
          <input
            className="cc-number"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder="مثال: مسؤول مخازن الفرع"
            aria-label="اسم الدور بالعربي"
          />
        </label>
        <label className="cc-fx-field">
          <span className="cc-row-label">مفتاح الدور (لاتيني)</span>
          <input
            className="cc-number"
            dir="ltr"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setKeyTouched(true);
            }}
            placeholder={slugFromName(nameAr || 'role')}
            aria-label="مفتاح الدور"
          />
        </label>
      </div>

      <div className="cc-role-grid">
        {PERMISSION_MODULES.map((mod) => (
          <div className="cc-role-module" key={mod.key}>
            <button type="button" className="cc-role-head" onClick={() => toggleModule(mod.key)}>
              {mod.label}
            </button>
            <div className="cc-role-perms">
              {PERMISSION_ACTIONS.map((action: PermissionAction) => {
                const permission = `${mod.key}:${action}` as Permission;
                const on = picked.has(permission);
                return (
                  <button
                    type="button"
                    key={permission}
                    className="cc-role-perm"
                    data-on={on ? 'true' : 'false'}
                    aria-pressed={on}
                    onClick={() => toggle(permission)}
                    title={permission}
                  >
                    {PERMISSION_ACTION_LABELS[action]}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="cc-fx-actions">
        <span className="cc-chip">{selected.length} صلاحية مختارة</span>
        <button type="button" className="cc-btn" data-tone="primary" onClick={() => void submit()} disabled={saving}>
          <UserPlus size={15} aria-hidden /> {saving ? 'جارٍ الإنشاء…' : 'إنشاء الدور'}
        </button>
      </div>

      {message ? <div className={message.tone === 'ok' ? 'cc-note cc-fx-ok' : 'cc-note cc-fx-error'}>{message.text}</div> : null}
    </section>
  );
}
