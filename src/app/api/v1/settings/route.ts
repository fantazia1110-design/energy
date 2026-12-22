import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import {
  settings,
  auditLogs,
  units,
  currencies,
  users,
  settingsChangelog,
  exchangeRateHistory,
  centralAuditLogs,
  roles,
} from '@/db/schema';
import { and, eq, isNull, or, sql } from 'drizzle-orm';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';
import { requireUserPermission } from '@/lib/user-admin-guard';
import { isPermission, type Permission } from '@/lib/permissions';
import { buildDefaultPolicy } from '@/design/system/control/policy';
import { DEFAULT_CURRENCY_CODE } from '@/lib/currency-code';
import { sanitizeCurrencySymbol } from '@/lib/currency-symbol';

export const dynamic = 'force-dynamic';

/**
 * BRAVO — واجهة سياسة الواجهة المركزية (UiPolicy).
 *
 * GET  /api/v1/settings  → { success, policy }
 * PUT  /api/v1/settings  → يحفظ السياسة كاملة + يسجّل كل مفتاح تغيّر في audit_logs
 *
 * القيمة تُخزَّن في جدول `settings` بالمفتاح `ui.policy` (jsonb) — بلا تغيير مخطط.
 */
const POLICY_SETTING_KEY = 'ui.policy';

interface PolicyCell {
  value: unknown;
  enabled?: boolean;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** مقارنة سياسيتين واستخراج التغييرات (engine.key → قبل/بعد). */
function diffPolicy(before: unknown, after: unknown): Array<{ key: string; oldValue: unknown; newValue: unknown }> {
  if (!isObject(after)) return [];
  const b = isObject(before) ? before : {};
  const out: Array<{ key: string; oldValue: unknown; newValue: unknown }> = [];
  for (const engine of Object.keys(after)) {
    const afterEngine = after[engine];
    if (!isObject(afterEngine)) continue;
    const beforeEngine = isObject(b[engine]) ? (b[engine] as Record<string, unknown>) : {};
    for (const key of Object.keys(afterEngine)) {
      const next = afterEngine[key] as PolicyCell;
      const prev = beforeEngine[key] as PolicyCell | undefined;
      const prevValue = prev?.value ?? null;
      const nextValue = next?.value ?? null;
      if (JSON.stringify(prevValue) !== JSON.stringify(nextValue)) {
        out.push({ key: `${engine}.${key}`, oldValue: prevValue, newValue: nextValue });
      }
    }
  }
  return out;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request.headers);
    const rows = await db
      .select({ value: settings.value, organizationId: settings.organizationId })
      .from(settings)
      .where(
        and(
          eq(settings.key, POLICY_SETTING_KEY),
          session?.organizationId
            ? or(eq(settings.organizationId, session.organizationId), isNull(settings.organizationId))!
            : isNull(settings.organizationId),
        ),
      );
    const row = rows.find((r) => r.organizationId && r.organizationId === session?.organizationId) ?? rows[0];
    return NextResponse.json({ success: true, policy: row?.value ?? null });
  } catch (error) {
    console.error('Error fetching UiPolicy:', error);
    return NextResponse.json({ success: false, error: 'تعذر جلب سياسة الواجهة' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const guard = await requireUserPermission(request, 'settings:edit', { mutation: true });
  if (!guard.ok) return guard.response;
  const session = guard.user.session;

  try {
    const body = (await request.json()) as { policy?: unknown };
    if (!isObject(body.policy)) {
      return NextResponse.json({ success: false, error: 'السياسة غير صالحة' }, { status: 400 });
    }

    const [existing] = await db
      .select({ id: settings.id, value: settings.value })
      .from(settings)
      .where(and(eq(settings.key, POLICY_SETTING_KEY), eq(settings.organizationId, guard.user.organizationId)))
      .limit(1);

    const oldValue = existing?.value ?? null;
    const now = new Date();

    if (existing) {
      await db
        .update(settings)
        .set({ value: body.policy, updatedAt: now })
        .where(eq(settings.id, existing.id));
    } else {
      await db.insert(settings).values({ key: POLICY_SETTING_KEY, organizationId: guard.user.organizationId, value: body.policy, updatedAt: now });
    }

    /* مرآة التدقيق: سطر لكل مفتاح تغيّر (بحد أقصى 50 في الطلب الواحد). */
    const changes = diffPolicy(oldValue, body.policy).slice(0, 50);

    /* سجل تغييرات الإعدادات الدائم (settings_changelog) — «قبل / بعد» لكل مفتاح. */
    if (changes.length) {
      try {
        await db.insert(settingsChangelog).values(
          changes.map((c) => {
            const [engine, ...rest] = c.key.split('.');
            return {
              userId: session.userId,
              engine: engine || 'system',
              settingKey: rest.join('.') || c.key,
              oldValue: { value: c.oldValue } as Record<string, unknown>,
              newValue: { value: c.newValue } as Record<string, unknown>,
              actor: 'policy_api',
            };
          }),
        );
      } catch (error) {
        console.error('settings_changelog insert failed:', error);
      }
    }

    if (changes.length) {
      await db.insert(auditLogs).values(
        changes.map((c) => ({
          userId: session.userId,
          action: 'SETTING_UPDATED',
          entityType: 'ui_policy',
          entityId: null,
          oldData: { key: c.key, value: c.oldValue },
          newData: { key: c.key, value: c.newValue },
          ipAddress: request.headers.get('x-forwarded-for') ?? null,
          userAgent: request.headers.get('user-agent') ?? null,
        })),
      );
    }

    return NextResponse.json({ success: true, updated: changes.length });
  } catch (error) {
    console.error('Error saving UiPolicy:', error);
    return NextResponse.json({ success: false, error: 'تعذر حفظ سياسة الواجهة' }, { status: 500 });
  }
}

/* ============================================================
   POST /api/v1/settings — إجراءات التحكم المركزي (actions)
   ------------------------------------------------------------
   كل إجراء له صلاحية واحدة في خريطة requirePerm، وكل تنفيذ يُسجَّل في
   central_audit_logs. الجسم: { action, ...payload }
   ============================================================ */

type ActionName =
  | 'reset'
  | 'save_view_pref'
  | 'update_fx'
  | 'sync_fx_usd'
  | 'add_unit'
  | 'toggle_seat'
  | 'create_role';

/** خريطة الصلاحيات لكل إجراء — مصدر واحد للواجهة والـ API. */
const ACTION_PERMISSIONS: Record<ActionName, Permission> = {
  reset: 'settings:edit',
  save_view_pref: 'settings:view',
  update_fx: 'settings:edit',
  sync_fx_usd: 'settings:edit',
  add_unit: 'settings:create',
  toggle_seat: 'users:edit',
  create_role: 'users:create',
};

/** سقف المقاعد الصلب (Hard Seat Cap) — يُخزَّن في settings بلا تغيير مخطط. */
const SEAT_CAP_KEY = 'ui.seats.cap';
const DEFAULT_SEAT_CAP = 25;
const VIEW_PREFS_KEY = 'ui.view_prefs';
const RATES_TIMEOUT_MS = 9000;

function clientIp(request: NextRequest): string | null {
  return request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;
}

interface AuditContext {
  userId: string;
  organizationId: string;
  ip: string | null;
  request: NextRequest;
}

async function logCentral(ctx: AuditContext, action: ActionName | 'policy', target: string, detail: unknown): Promise<void> {
  try {
    await db.insert(centralAuditLogs).values({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      action,
      target: target.slice(0, 160),
      detail: { payload: detail, userAgent: ctx.request.headers.get('user-agent') ?? null } as Record<string, unknown>,
      ipAddress: ctx.ip,
    });
  } catch (error) {
    console.error('central_audit_logs insert failed:', error);
  }
}

/* قراءة/كتابة إعداد مقيدة بمؤسسة الجلسة: صف المؤسسة يغلب، والعام القديم
   (بلا مؤسسة) احتياطي قراءة فقط — لا تُكتب مؤسسة فوق إعداد مؤسسة أخرى. */
async function readSetting(key: string, organizationId: string): Promise<unknown> {
  const rows = await db
    .select({ value: settings.value, organizationId: settings.organizationId })
    .from(settings)
    .where(
      and(
        eq(settings.key, key),
        or(eq(settings.organizationId, organizationId), isNull(settings.organizationId)),
      ),
    );
  const row = rows.find((r) => r.organizationId === organizationId) ?? rows[0];
  return row?.value ?? null;
}

async function writeSetting(key: string, value: unknown, organizationId: string): Promise<void> {
  const [row] = await db
    .select({ id: settings.id })
    .from(settings)
    .where(and(eq(settings.key, key), eq(settings.organizationId, organizationId)))
    .limit(1);
  const now = new Date();
  if (row) {
    await db.update(settings).set({ value, updatedAt: now }).where(eq(settings.id, row.id));
    return;
  }
  await db.insert(settings).values({ key, organizationId, value, updatedAt: now });
}

/** يجلب أسعار USD من نفس مزوّدي /api/rates (بلا اعتماد على الشبكة الداخلية). */
async function fetchUsdQuotes(): Promise<Record<string, number> | null> {
  const providers = [
    'https://open.er-api.com/v6/latest/USD',
    'https://api.exchange-api.com/v4/latest/USD',
  ];
  for (const url of providers) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), RATES_TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) continue;
      const data = (await res.json()) as { rates?: Record<string, number> };
      if (data?.rates && typeof data.rates === 'object') return data.rates;
    } catch {
      /* المزوّد التالي */
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function programCurrencyCode(organizationId: string): Promise<string> {
  const [row] = await db
    .select({ code: currencies.code })
    .from(currencies)
    .where(
      and(
        eq(currencies.isDefault, true),
        or(eq(currencies.organizationId, organizationId), isNull(currencies.organizationId)),
      ),
    )
    .limit(1);
  return String(row?.code ?? DEFAULT_CURRENCY_CODE).toUpperCase();
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ success: false, error: 'جسم الطلب غير صالح' }, { status: 400 });
  }

  const action = String(body.action ?? '') as ActionName;
  if (!(action in ACTION_PERMISSIONS)) {
    return NextResponse.json(
      { success: false, error: `إجراء غير معروف: ${action || '(فارغ)'}` },
      { status: 400 },
    );
  }

  const guard = await requireUserPermission(request, ACTION_PERMISSIONS[action], { mutation: true });
  if (!guard.ok) return guard.response;
  const ctx: AuditContext = {
    userId: guard.user.userId,
    organizationId: guard.user.organizationId,
    ip: clientIp(request),
    request,
  };

  try {
    switch (action) {
      /* ── إعادة ضبط كل الإعدادات على الافتراضي ── */
      case 'reset': {
        const policy = buildDefaultPolicy();
        const [existing] = await db
          .select({ id: settings.id })
          .from(settings)
          .where(and(eq(settings.key, POLICY_SETTING_KEY), eq(settings.organizationId, ctx.organizationId)))
          .limit(1);
        const now = new Date();
        if (existing) {
          await db.update(settings).set({ value: policy, updatedAt: now }).where(eq(settings.id, existing.id));
        } else {
          await db.insert(settings).values({ key: POLICY_SETTING_KEY, organizationId: ctx.organizationId, value: policy, updatedAt: now });
        }
        await logCentral(ctx, 'reset', 'ui.policy', { engines: Object.keys(policy).length });
        return NextResponse.json({ success: true, policy });
      }

      /* ── حفظ تفضيل عرض (جدول/شبكة) لكل مستخدم لكل قسم ── */
      case 'save_view_pref': {
        const sectionId = String(body.sectionId ?? '').trim();
        const mode = body.mode === 'grid' ? 'grid' : body.mode === 'table' ? 'table' : null;
        if (!sectionId || !mode) {
          return NextResponse.json({ success: false, error: 'sectionId و mode مطلوبان' }, { status: 400 });
        }
        const raw = (await readSetting(VIEW_PREFS_KEY, ctx.organizationId)) as Record<string, Record<string, string>> | null;
        const byUser = raw && typeof raw === 'object' ? { ...raw } : {};
        const mine = { ...(byUser[ctx.userId] ?? {}) };
        mine[sectionId] = mode;
        byUser[ctx.userId] = mine;
        await writeSetting(VIEW_PREFS_KEY, byUser, ctx.organizationId);
        await logCentral(ctx, 'save_view_pref', `${ctx.userId}:${sectionId}`, { mode });
        return NextResponse.json({ success: true, prefs: mine });
      }

      /* ── تعديل أسعار الصرف يدويًا (سواء بمرجع الدولار أو بعملة البرنامج) ── */
      case 'update_fx': {
        const rates = body.rates;
        if (!isObject(rates)) {
          return NextResponse.json({ success: false, error: 'rates مطلوبة كخريطة كود → رقم' }, { status: 400 });
        }
        const usdAnchored = body.base === 'USD';
        const program = usdAnchored ? await programCurrencyCode(ctx.organizationId) : await programCurrencyCode(ctx.organizationId);
        const usdQuotes = usdAnchored ? await fetchUsdQuotes() : null;
        const updated: Array<{ code: string; rate: string }> = [];
        for (const [rawCode, rawRate] of Object.entries(rates)) {
          const code = String(rawCode).trim().toUpperCase();
          const value = Number(rawRate);
          if (!code || !Number.isFinite(value) || value <= 0) continue;
          const rate = usdAnchored ? (value === 0 ? '1' : String((usdQuotes?.[program] ?? 1) / value)) : String(value);
          await db
            .update(currencies)
            .set({ rate, updatedAt: new Date() })
            .where(
              and(
                eq(currencies.code, code),
                or(eq(currencies.organizationId, ctx.organizationId), isNull(currencies.organizationId)),
              ),
            );
          await db.insert(exchangeRateHistory).values({
            organizationId: ctx.organizationId,
            code,
            rate,
            usdRate: usdAnchored ? String(value) : null,
            base: usdAnchored ? 'USD' : program,
            source: 'manual',
          });
          updated.push({ code, rate });
        }
        await logCentral(ctx, 'update_fx', updated.map((u) => u.code).join(','), { base: usdAnchored ? 'USD' : program });
        return NextResponse.json({ success: true, updated });
      }

      /* ── مزامنة كاملة من مرجع الدولار الأمريكي ── */
      case 'sync_fx_usd': {
        const quotes = await fetchUsdQuotes();
        if (!quotes) {
          return NextResponse.json({ success: false, error: 'تعذر الوصول لمزوّد أسعار الصرف' }, { status: 502 });
        }
        const program = await programCurrencyCode(ctx.organizationId);
        const programQuote = quotes[program];
        if (!programQuote) {
          return NextResponse.json({ success: false, error: `لا يوجد سعر للعملة الأساسية ${program}` }, { status: 422 });
        }
        const rows = await db
          .select({ id: currencies.id, code: currencies.code, isDefault: currencies.isDefault })
          .from(currencies)
          .where(or(eq(currencies.organizationId, ctx.organizationId), isNull(currencies.organizationId)));
        let updated = 0;
        for (const row of rows) {
          const code = String(row.code).toUpperCase();
          if (row.isDefault || code === program) continue;
          const quote = quotes[code];
          if (!quote || !Number.isFinite(quote) || quote <= 0) continue;
          const rate = String(programQuote / quote);
          await db.update(currencies).set({ rate, updatedAt: new Date() }).where(eq(currencies.id, row.id));
          await db.insert(exchangeRateHistory).values({
            organizationId: ctx.organizationId,
            code,
            rate,
            usdRate: String(quote),
            base: 'USD',
            source: 'sync',
          });
          updated += 1;
        }
        await logCentral(ctx, 'sync_fx_usd', program, { updated });
        return NextResponse.json({ success: true, base: 'USD', program, updated });
      }

      /* ── إضافة وحدة قياس ── */
      case 'add_unit': {
        const name = body.name;
        const symbol = String(body.symbol ?? '').trim();
        const rawType = String(body.type ?? 'piece').trim();
        const unitType: 'weight' | 'volume' | 'piece' | 'percentage' =
          rawType === 'weight' || rawType === 'volume' || rawType === 'percentage' || rawType === 'piece'
            ? rawType
            : 'piece';
        if (!isObject(name) || !String(name.ar ?? '').trim() || !symbol) {
          return NextResponse.json({ success: false, error: 'اسم الوحدة ورمزها مطلوبان' }, { status: 400 });
        }
        const [row] = await db
          .insert(units)
          .values({
            organizationId: ctx.organizationId,
            name: { ar: String(name.ar), en: name.en ? String(name.en) : undefined, fr: name.fr ? String(name.fr) : undefined },
            symbol: sanitizeCurrencySymbol(symbol, symbol),
            type: unitType,
          })
          .returning({ id: units.id });
        await logCentral(ctx, 'add_unit', symbol, { id: row?.id });
        return NextResponse.json({ success: true, id: row?.id ?? null });
      }

      /* ── فتح/غلق مقعد مستخدم مع سقف صلب ── */
      case 'toggle_seat': {
        const userId = String(body.userId ?? '').trim();
        const active = body.active === true;
        if (!userId) {
          return NextResponse.json({ success: false, error: 'userId مطلوب' }, { status: 400 });
        }
        const capRaw = Number(await readSetting(SEAT_CAP_KEY, ctx.organizationId));
        const cap = Number.isFinite(capRaw) && capRaw > 0 ? capRaw : DEFAULT_SEAT_CAP;
        if (active) {
          const [countRow] = await db
            .select({ used: sql<number>`count(*)::int` })
            .from(users)
            .where(and(eq(users.organizationId, ctx.organizationId), eq(users.isActive, true)));
          const used = Number(countRow?.used ?? 0);
          if (used >= cap) {
            return NextResponse.json(
              { success: false, error: `سقف المقاعد ${cap} ممتلئ — أغلق مقعدًا أولًا`, cap, used },
              { status: 409 },
            );
          }
        }
        await db
          .update(users)
          .set({ isActive: active, updatedAt: new Date() })
          .where(and(eq(users.id, userId), eq(users.organizationId, ctx.organizationId)));
        await logCentral(ctx, 'toggle_seat', userId, { active, cap });
        return NextResponse.json({ success: true, userId, active, cap });
      }

      /* ── إنشاء دور جديد (جدول roles + users.role_key) ── */
      case 'create_role': {
        const rawKey = String(body.key ?? '').trim().toLowerCase();
        const key = rawKey.replace(/[^a-z0-9_]/g, '_').slice(0, 40);
        const nameInput = body.name;
        const nameAr = isObject(nameInput) ? String(nameInput.ar ?? '').trim() : String(nameInput ?? '').trim();
        if (!/^[a-z][a-z0-9_]{2,39}$/.test(key) || !nameAr) {
          return NextResponse.json(
            { success: false, error: 'مفتاح الدور (حروف إنجليزية صغيرة/أرقام/_) والاسم العربي مطلوبان' },
            { status: 400 },
          );
        }
        const list = Array.isArray(body.permissions) ? body.permissions : [];
        const permissions = [...new Set(list.filter(isPermission))];
        if (permissions.length === 0) {
          return NextResponse.json(
            { success: false, error: 'اختر صلاحية واحدة على الأقل من كتالوج الصلاحيات' },
            { status: 400 },
          );
        }
        const [dup] = await db
          .select({ id: roles.id })
          .from(roles)
          .where(and(eq(roles.organizationId, ctx.organizationId), eq(roles.key, key)))
          .limit(1);
        if (dup) {
          return NextResponse.json({ success: false, error: `الدور ${key} موجود بالفعل` }, { status: 409 });
        }
        const [created] = await db
          .insert(roles)
          .values({
            organizationId: ctx.organizationId,
            key,
            name: {
              ar: nameAr,
              en: isObject(nameInput) && nameInput.en ? String(nameInput.en) : undefined,
              fr: isObject(nameInput) && nameInput.fr ? String(nameInput.fr) : undefined,
            },
            permissions,
            isSystem: false,
          })
          .returning({ id: roles.id, key: roles.key });
        await logCentral(ctx, 'create_role', key, { permissions: permissions.length });
        return NextResponse.json({ success: true, id: created?.id ?? null, key, permissions });
      }

      default:
        return NextResponse.json({ success: false, error: 'إجراء غير مدعوم' }, { status: 400 });
    }
  } catch (error) {
    console.error(`Error running settings action ${action}:`, error);
    return NextResponse.json({ success: false, error: 'تعذر تنفيذ الإجراء' }, { status: 500 });
  }
}
