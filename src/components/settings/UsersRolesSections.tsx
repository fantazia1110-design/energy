'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, Shield, UserPlus, Users, X } from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { Checkbox } from '@/design/primitives/field/ChoiceFields';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getCsrfToken, putSetting } from '@/lib/client-csrf';
import {
  PERMISSION_ACTIONS,
  PERMISSION_ACTION_LABELS,
  PERMISSION_MODULES,
  ROLE_LABELS,
  ROLE_PRESETS,
  type Permission,
} from '@/lib/permissions';
import { CardShell } from '@/design/primitives/Card';

import SettingsCardHead from './SettingsCardHead';
interface UserRow {
  id: string;
  email: string;
  name: { ar?: string } | string | null;
  phone: string | null;
  role: string;
  permissions: string[] | null;
  isActive: boolean;
  lastLogin: string | null;
}

const nameOf = (u: UserRow) => (typeof u.name === 'string' ? u.name : u.name?.ar || u.email);

interface Draft {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: string;
  isActive: boolean;
  extra: Permission[];
}
const EMPTY: Draft = { name: '', email: '', phone: '', password: '', role: 'user', isActive: true, extra: [] };

async function call(url: string, method: string, body?: unknown) {
  const csrf = await getCsrfToken();
  if (!csrf) return { ok: false, error: 'سجّل الدخول أولاً من صفحة /login' } as const;
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
  return res.ok && json?.success ? ({ ok: true } as const) : ({ ok: false, error: json?.error || 'حدث خطأ' } as const);
}

async function fetchUsers(): Promise<{ rows: UserRow[]; denied: string | null }> {
  const res = await fetch('/api/users', { cache: 'no-store' });
  const json = (await res.json().catch(() => null)) as { data?: UserRow[]; error?: string } | null;
  if (!res.ok) return { rows: [], denied: json?.error || 'تعذر تحميل المستخدمين' };
  return { rows: json?.data ?? [], denied: null };
}

export function UsersSection() {
  const toast = useToast();
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [denied, setDenied] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saving, setSaving] = useState(false);

  const [tick, setTick] = useState(0);
  const load = useCallback(async () => {
    setTick((n) => n + 1);
  }, []);

  useEffect(() => {
    void fetchUsers().then((r) => {
      setDenied(r.denied);
      setRows(r.rows);
    });
  }, [tick]);

  const openCreate = () => {
    setEditingId(null);
    setDraft(EMPTY);
    setOpen(true);
  };
  const openEdit = (u: UserRow) => {
    setEditingId(u.id);
    setDraft({
      name: nameOf(u),
      email: u.email,
      phone: u.phone ?? '',
      password: '',
      role: u.role,
      isActive: u.isActive,
      extra: (u.permissions ?? []) as Permission[],
    });
    setOpen(true);
  };

  const save = async () => {
    if (!draft.name.trim() || (!editingId && !draft.email.trim())) {
      toast.warning('بيانات ناقصة', 'الاسم والبريد مطلوبان.');
      return;
    }
    setSaving(true);
    const payload = {
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone: draft.phone,
      role: draft.role,
      isActive: draft.isActive,
      permissions: draft.extra,
      ...(draft.password ? { password: draft.password } : {}),
    };
    const r = editingId ? await call(`/api/users/${editingId}`, 'PUT', payload) : await call('/api/users', 'POST', payload);
    setSaving(false);
    if (!r.ok) {
      toast.error('تعذر الحفظ', r.error);
      return;
    }
    toast.success(editingId ? 'تم تحديث المستخدم' : 'تمت إضافة المستخدم', draft.name);
    setOpen(false);
    await load();
  };

  const toggleExtra = (p: Permission, on: boolean) =>
    setDraft((d) => ({ ...d, extra: on ? Array.from(new Set([...d.extra, p])) : d.extra.filter((x) => x !== p) }));

  return (
    <CardShell>
      <SettingsCardHead icon={Users} title="المستخدمون" subtitle="حسابات المستخدمين وأدوارهم" actions={<HeaderActionButton label="مستخدم جديد" icon={<UserPlus size={20} />} color="var(--sc)" colorLight="var(--sc)" index={0} onClick={openCreate} />} />
      <div className="card-body">
        {denied ? (
          <EmptyState icon={<Shield size={32} />} title="لا يمكن عرض المستخدمين" description={`${denied}. سجّل الدخول بحساب مدير من صفحة /login.`} />
        ) : rows && rows.length === 0 ? (
          <EmptyState icon={<Users size={32} />} title="لا يوجد مستخدمون" description="أضف أول مستخدم." />
        ) : (
          <div className="overflow-x-auto">
            <Table className="table">
              <THead>
                <TR>
                  <TH>الاسم</TH>
                  <TH>البريد</TH>
                  <TH>الدور</TH>
                  <TH>الحالة</TH>
                  <TH className="rm-col-actions">الإجراءات</TH>
                </TR>
              </THead>
              <TBody>
                {(rows ?? []).map((u) => (
                  <TR key={u.id}>
                    <TD className="break-words">{nameOf(u)}</TD>
                    <TD className="break-all" dir="ltr">{u.email}</TD>
                    <TD>{ROLE_LABELS[u.role] ?? u.role}</TD>
                    <TD>{u.isActive ? 'فعّال' : 'معطّل'}</TD>
                    <TD className="rm-col-actions">
                      <Button type="button" variant="secondary" size="sm" onClick={() => openEdit(u)}>
                        <Pencil size={14} /> تعديل
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </div>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={editingId ? 'تعديل مستخدم' : 'إضافة مستخدم'}
        subtitle="البيانات والدور والصلاحيات الإضافية"
        icon={Users}
        size="lg"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton label={saving ? 'جاري الحفظ...' : 'حفظ'} icon={<Check size={20} />} color="var(--sc)" colorLight="var(--sc)" index={0} onClick={() => void save()} />
            <HeaderActionButton label="إلغاء" icon={<X size={20} />} color="var(--sc)" colorLight="var(--sc)" index={1} onClick={() => setOpen(false)} />
          </>
        }
      >
        <div className="space-y-4">
          <TextField label="الاسم" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
          <TextField label="البريد الإلكتروني" value={draft.email} onChange={(v) => setDraft({ ...draft, email: v })} disabled={!!editingId} />
          <TextField label="الهاتف" value={draft.phone} onChange={(v) => setDraft({ ...draft, phone: v })} />
          <TextField
            label={editingId ? 'كلمة سر جديدة (اتركها فارغة لعدم التغيير)' : 'كلمة السر (8 أحرف على الأقل)'}
            type="password"
            value={draft.password}
            onChange={(v) => setDraft({ ...draft, password: v })}
          />
          <Select
            label="الدور"
            options={Object.keys(ROLE_PRESETS).map((r) => ({ value: r, label: ROLE_LABELS[r] ?? r }))}
            value={draft.role}
            onChange={(v) => setDraft({ ...draft, role: v })}
          />
          <Checkbox label="الحساب فعّال" checked={draft.isActive} onChange={(v) => setDraft({ ...draft, isActive: v })} />
          {draft.role !== 'admin' && (
            <div>
              <div className="font-semibold mb-2">صلاحيات إضافية فوق الدور</div>
              <div className="space-y-2">
                {PERMISSION_MODULES.map((m) => (
                  <div key={m.key} className="flex flex-wrap items-center gap-3">
                    <span className="w-full font-semibold sm:w-40">{m.label}</span>
                    {PERMISSION_ACTIONS.map((a) => {
                      const p = `${m.key}:${a}` as Permission;
                      const fromRole = ROLE_PRESETS[draft.role]?.includes(p);
                      return (
                        <Checkbox
                          key={p}
                          label={PERMISSION_ACTION_LABELS[a]}
                          checked={fromRole || draft.extra.includes(p)}
                          disabled={fromRole}
                          onChange={(v) => toggleExtra(p, v)}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </CardShell>
  );
}

/** الأدوار الجاهزة: عرض للقراءة (الإضافات تُضبط لكل مستخدم من شاشة المستخدمين). */
export function RolesSection() {
  const toast = useToast();
  const [enforce, setEnforce] = useState(false);
  /* التبديل مقفول حتى تنجح القراءة: الافتراضي المعروض (مطفأ) عكس
     الافتراضي الفعلي (مفعّل ما لم يُحفظ false)، والضغط قبل التحميل
     كان يكتب قيمة لم يخترها المستخدم فوق المحفوظة. */
  const [enforceLoaded, setEnforceLoaded] = useState(false);

  useEffect(() => {
    void fetch('/api/settings?key=security.enforce', { cache: 'no-store' })
      .then(async (r) => {
        const j = (await r.json().catch(() => null)) as
          | { success?: boolean; values?: Record<string, unknown> }
          | null;
        if (!r.ok || !j?.success) return;
        setEnforce(j.values?.['security.enforce'] !== false);
        setEnforceLoaded(true);
      })
      .catch(() => undefined);
  }, []);

  const toggleEnforce = async (on: boolean) => {
    if (!enforceLoaded) return;
    const res = await putSetting('security.enforce', on);
    const json = res ? ((await res.json().catch(() => null)) as { success?: boolean; error?: string } | null) : null;
    if (!res || !res.ok || !json?.success) {
      toast.error('تعذر الحفظ', json?.error || 'سجّل الدخول كمدير أولاً');
      return;
    }
    setEnforce(on);
    toast.success(on ? 'تم تفعيل فرض الصلاحيات' : 'تم إيقاف فرض الصلاحيات', on ? 'تُطبَّق خلال ثوانٍ على كل الصفحات والـ API.' : 'الجميع يرى كل الصفحات كما كان.');
  };

  return (
    <CardShell>
      <SettingsCardHead icon={Shield} title="الأدوار والصلاحيات" subtitle="صلاحيات كل دور على وحدات البرنامج" />
      <div className="card-body overflow-x-auto">
        <div className="mb-4">
          <Checkbox
            label="فرض الصلاحيات على كل الصفحات والـ API (المدير لا يتأثر ويقدر يوقفه)"
            checked={enforce}
            disabled={!enforceLoaded}
            onChange={(v) => void toggleEnforce(v)}
          />
        </div>
        <Table className="table">
          <THead>
            <TR>
              <TH>الوحدة</TH>
              {Object.keys(ROLE_PRESETS).map((r) => (
                <TH key={r}>{ROLE_LABELS[r] ?? r}</TH>
              ))}
            </TR>
          </THead>
          <TBody>
            {PERMISSION_MODULES.map((m) => (
              <TR key={m.key}>
                <TD>{m.label}</TD>
                {Object.keys(ROLE_PRESETS).map((r) => {
                  const acts = PERMISSION_ACTIONS.filter((a) => ROLE_PRESETS[r].includes(`${m.key}:${a}` as Permission));
                  return <TD key={r}>{acts.length === 0 ? '—' : acts.length === 4 ? 'كامل' : acts.map((a) => PERMISSION_ACTION_LABELS[a]).join('، ')}</TD>;
                })}
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
    </CardShell>
  );
}
