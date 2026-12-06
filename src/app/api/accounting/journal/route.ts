import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { accounts, journalEntries, journalLines } from '@/db/schema';
import { and, desc, eq, gte, lte, sql, type SQL } from 'drizzle-orm';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';
import { AccountingError, postEntry } from '@/lib/accounting-service';

export const dynamic = 'force-dynamic';

/** قائمة القيود (رأس القيد + عدد السطور)، أو قيد واحد بسطوره لو اتحدد id. */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const id = params.get('id');

  if (id) {
    const [entry] = await db.select().from(journalEntries).where(eq(journalEntries.id, id)).limit(1);
    if (!entry) return NextResponse.json({ success: false, error: 'القيد غير موجود' }, { status: 404 });
    const lines = await db
      .select({
        id: journalLines.id,
        lineNo: journalLines.lineNo,
        debit: journalLines.debit,
        credit: journalLines.credit,
        description: journalLines.description,
        partyType: journalLines.partyType,
        accountCode: accounts.code,
        accountName: accounts.name,
      })
      .from(journalLines)
      .innerJoin(accounts, eq(accounts.id, journalLines.accountId))
      .where(eq(journalLines.entryId, id))
      .orderBy(journalLines.lineNo);
    return NextResponse.json({ success: true, data: { entry, lines } });
  }

  const conditions: SQL[] = [];
  const from = params.get('from');
  const to = params.get('to');
  if (from) conditions.push(gte(journalEntries.entryDate, new Date(from)));
  if (to) conditions.push(lte(journalEntries.entryDate, new Date(to)));
  const section = params.get('section');
  if (section) conditions.push(eq(journalEntries.section, section));

  const rows = await db
    .select({
      id: journalEntries.id,
      entryNumber: journalEntries.entryNumber,
      entryDate: journalEntries.entryDate,
      description: journalEntries.description,
      sourceType: journalEntries.sourceType,
      status: journalEntries.status,
      totalDebit: journalEntries.totalDebit,
      totalCredit: journalEntries.totalCredit,
      lines: sql<number>`(select count(*) from ${journalLines} where ${journalLines.entryId} = ${journalEntries.id})`,
    })
    .from(journalEntries)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(journalEntries.entryDate), desc(journalEntries.entryNumber))
    .limit(Math.min(Number(params.get('limit') || 100), 300));

  return NextResponse.json({ success: true, data: rows });
}

/** قيد يدوي متوازن. بيرفض غير المتوازن، والحسابات غير المرحّلة، والقيد الفاضي. */
export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request.headers);
    if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
    if (!checkMutationOriginAndCsrf(request.headers, session)) {
      return NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as {
      date?: string;
      description?: string;
      lines?: { accountId?: string; debit?: string; credit?: string; description?: string }[];
    } | null;

    const rawLines = (body?.lines || []).filter((l) => l?.accountId);
    if (rawLines.length < 2) {
      return NextResponse.json({ success: false, error: 'القيد محتاج سطرين على الأقل' }, { status: 400 });
    }

    const lines = rawLines.map((l) => ({
      account: `id:${String(l.accountId)}`,
      debit: String(l.debit ?? '0'),
      credit: String(l.credit ?? '0'),
      description: l.description || body?.description || 'قيد يدوي',
    }));

    const entry = await db.transaction(async (tx) =>
      postEntry(tx, {
        sourceType: 'manual',
        sourceId: null,
        description: body?.description?.trim() || 'قيد يدوي',
        date: body?.date ? new Date(`${body.date}T12:00:00`) : new Date(),
        lines,
        createdBy: null,
      })
    );

    return NextResponse.json({
      success: true,
      data: { entryId: entry?.id ?? null, entryNumber: entry?.entryNumber ?? null },
      message: 'تم حفظ القيد',
    });
  } catch (error) {
    const status = error instanceof AccountingError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'تعذر حفظ القيد' },
      { status }
    );
  }
}
