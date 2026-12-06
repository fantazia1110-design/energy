import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';
import { AccountingError } from '@/lib/accounting-service';
import { postOpeningBalances, previewOpeningBalances } from '@/lib/accounting-opening';

export const dynamic = 'force-dynamic';

/** معاينة الأرصدة الافتتاحية: أرصدة العملاء والموردين وتقدير المخزون + هل اترحّلت قبل كده. */
export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request.headers);
    if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
    const preview = await db.transaction(async (tx) => previewOpeningBalances(tx));
    return NextResponse.json({ success: true, data: preview });
  } catch (error) {
    const status = error instanceof AccountingError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'تعذر حساب الأرصدة الافتتاحية' },
      { status }
    );
  }
}

/** ترحيل قيد الافتتاحي — مرة واحدة، وبيرفض لو فيه قيد opening سابق. */
export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request.headers);
    if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
    if (!checkMutationOriginAndCsrf(request.headers, session)) {
      return NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 });
    }
    const body = (await request.json().catch(() => ({}))) as {
      date?: string;
      cash?: string;
      bank?: string;
      wallet?: string;
      includeInventory?: boolean;
    };
    const result = await db.transaction(async (tx) =>
      postOpeningBalances(tx, {
        date: body.date ? new Date(body.date) : undefined,
        cash: body.cash,
        bank: body.bank,
        wallet: body.wallet,
        includeInventory: body.includeInventory,
        createdBy: null,
      })
    );
    const e = result.entry;
    return NextResponse.json({
      success: true,
      data: {
        entryId: e?.id ?? null,
        entryNumber: e?.entryNumber ?? null,
        totalDebit: e?.totalDebit ?? null,
        totalCredit: e?.totalCredit ?? null,
      },
      message: 'تم ترحيل الأرصدة الافتتاحية',
    });
  } catch (error) {
    const status = error instanceof AccountingError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'تعذر ترحيل الأرصدة الافتتاحية' },
      { status }
    );
  }
}
