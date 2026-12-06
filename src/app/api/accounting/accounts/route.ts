import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { accounts } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';
import { AccountingError, buildTree, ensureChart } from '@/lib/accounting-service';

export const dynamic = 'force-dynamic';

/** شجرة الحسابات بأرصدة مجمعة (المرحلة 1: أرصدة حسابي التحكم من الـsubledger). */
export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request.headers);
    if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
    const tree = await db.transaction(async (tx) => buildTree(tx));
    return NextResponse.json({ success: true, data: tree });
  } catch (error) {
    const status = error instanceof AccountingError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'تعذر تحميل شجرة الحسابات' },
      { status }
    );
  }
}

/** إضافة حساب غير نظامي (فرعي تحت حساب موجود). حسابات النظام محمية من الإضافة اليدوية. */
export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request.headers);
    if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
    if (!checkMutationOriginAndCsrf(request.headers, session)) {
      return NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as {
      code?: string;
      name?: string;
      type?: string;
      normalBalance?: string;
      parentId?: string | null;
      isPostable?: boolean;
    } | null;

    const code = String(body?.code || '').trim();
    const name = String(body?.name || '').trim();
    const type = String(body?.type || '').trim();
    const normalBalance = String(body?.normalBalance || '').trim();
    if (!code || !name) throw new AccountingError('الكود والاسم مطلوبان');
    if (!['asset', 'liability', 'equity', 'revenue', 'expense'].includes(type)) {
      throw new AccountingError('نوع الحساب غير صحيح');
    }
    if (!['debit', 'credit'].includes(normalBalance)) throw new AccountingError('طبيعة الرصيد غير صحيحة');

    const created = await db.transaction(async (tx) => {
      await ensureChart(tx);
      const [dup] = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.code, code)).limit(1);
      if (dup) throw new AccountingError('كود الحساب مستخدم بالفعل');
      const [row] = await tx
        .insert(accounts)
        .values({
          code,
          name: { ar: name },
          type,
          normalBalance,
          parentId: body?.parentId || null,
          isPostable: body?.isPostable !== false,
          isSystem: false,
        })
        .returning();
      return row;
    });

    return NextResponse.json({ success: true, data: created });
  } catch (error) {
    const status = error instanceof AccountingError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'تعذر إضافة الحساب' },
      { status }
    );
  }
}
