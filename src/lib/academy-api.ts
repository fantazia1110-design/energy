import { NextResponse, type NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { getSessionFromRequest } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { loadCustomRolePermissions } from '@/lib/custom-role';
import { isEnforcementOn } from '@/lib/security-settings';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status });
}

/** نص اختياري: يرجع null لو فاضي، ويقص الطول */
export function optText(v: unknown, max = 5000): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s ? s.slice(0, max) : null;
}

/** نص متعدد اللغات { ar } أو null */
export function optLocalized(v: unknown, max = 20000): { ar: string } | null {
  const s = optText(v, max);
  return s ? { ar: s } : null;
}

/** رابط http/https أو مسار داخلي فقط */
export function safeUrl(v: unknown): string | null | undefined {
  const s = optText(v, 2000);
  if (!s) return null;
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' ? s : undefined;
  } catch {
    return undefined;
  }
}

export function optUuid(v: unknown): string | null | undefined {
  if (v == null || v === '') return null;
  return typeof v === 'string' && UUID_RE.test(v) ? v : undefined;
}

/** هل صاحب الطلب يقدر يرى المسودات؟ (academy:edit). لو فرض الصلاحيات مقفول: نعم، زي باقي البرنامج. */
export async function canManageAcademy(request: NextRequest): Promise<boolean> {
  if (!(await isEnforcementOn())) return true;
  const session = await getSessionFromRequest(request.headers);
  if (!session) return false;
  const [row] = await db
    .select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, isActive: users.isActive, organizationId: users.organizationId })
    .from(users)
    .where(eq(users.id, session.userId));
  if (!row || !row.isActive) return false;
  const custom = await loadCustomRolePermissions(db, row.roleKey, row.organizationId);
  return hasPermission(row.role, row.permissions, 'academy:edit', custom);
}

export const MANAGE_FORBIDDEN = 'ليست لديك صلاحية لعرض المسودات';

/**
 * تحليل جسم كتاب (إنشاء/تعديل) — مكانه هنا لأن ملفات route لا يجوز أن تُصدّر
 * غير معالجات HTTP؛ التصدير من route.ts يوقف `next build` (تحقق أنواع المسارات).
 */
export function parseBookBody(body: Record<string, unknown>) {
  const title = optText(body.title, 255);
  if (!title) return { error: 'عنوان الكتاب مطلوب' } as const;
  const categoryId = optUuid(body.categoryId);
  if (categoryId === undefined) return { error: 'التصنيف غير صالح' } as const;
  const pdfUrl = safeUrl(body.pdfUrl);
  if (pdfUrl === undefined) return { error: 'رابط الملف غير صالح' } as const;
  const isFree = body.isFree !== false;
  const price = Number(body.price ?? 0);
  if (!isFree && (!Number.isFinite(price) || price <= 0)) return { error: 'سعر الكتاب المدفوع يجب أن يكون أكبر من صفر' } as const;
  const pages = body.pageCount == null || body.pageCount === '' ? null : Math.trunc(Number(body.pageCount));
  if (pages !== null && (!Number.isFinite(pages) || pages < 1)) return { error: 'عدد الصفحات غير صالح' } as const;
  const isPublished = body.isPublished === true;
  return {
    value: {
      title: { ar: title },
      categoryId,
      description: optLocalized(body.description),
      author: optText(body.author, 255),
      pdfUrl,
      pageCount: pages,
      isFree,
      price: isFree ? '0' : String(price),
      isPublished,
    },
    isPublished,
  } as const;
}
