import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { settings, auditLogs } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';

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
    const [row] = await db
      .select({ value: settings.value })
      .from(settings)
      .where(eq(settings.key, POLICY_SETTING_KEY))
      .limit(1);
    return NextResponse.json({ success: true, policy: row?.value ?? null });
  } catch (error) {
    console.error('Error fetching UiPolicy:', error);
    return NextResponse.json({ success: false, error: 'تعذر جلب سياسة الواجهة' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح — جلسة غير صالحة' }, { status: 401 });
  }
  if (!checkMutationOriginAndCsrf(request.headers, session)) {
    return NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as { policy?: unknown };
    if (!isObject(body.policy)) {
      return NextResponse.json({ success: false, error: 'السياسة غير صالحة' }, { status: 400 });
    }

    const [existing] = await db
      .select({ id: settings.id, value: settings.value })
      .from(settings)
      .where(eq(settings.key, POLICY_SETTING_KEY))
      .limit(1);

    const oldValue = existing?.value ?? null;
    const now = new Date();

    if (existing) {
      await db
        .update(settings)
        .set({ value: body.policy, updatedAt: now })
        .where(eq(settings.id, existing.id));
    } else {
      await db.insert(settings).values({ key: POLICY_SETTING_KEY, value: body.policy, updatedAt: now });
    }

    /* مرآة التدقيق: سطر لكل مفتاح تغيّر (بحد أقصى 50 في الطلب الواحد). */
    const changes = diffPolicy(oldValue, body.policy).slice(0, 50);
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
