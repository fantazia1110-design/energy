import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { accounts, journalEntries, journalLines } from '@/db/schema';
import { and, eq, gte, inArray, lte, sql, type SQL } from 'drizzle-orm';
import { getSessionFromRequest } from '@/lib/auth';
import { ensureChart } from '@/lib/accounting-service';

export const dynamic = 'force-dynamic';

/**
 * دفتر الأستاذ لحساب واحد: الحركات بالترتيب + رصيد جاري، ورصيد ما قبل الفترة منفصل.
 */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const accountRef = params.get('account') || 'ar_customers';
  const from = params.get('from');
  const to = params.get('to');
  const partyId = params.get('party');

  const result = await db.transaction(async (tx) => {
    await ensureChart(tx);
    const where = accountRef.startsWith('id:') ? eq(accounts.id, accountRef.slice(3)) : eq(accounts.systemKey, accountRef);
    const [account] = await tx.select().from(accounts).where(where).limit(1);
    if (!account) return null;

    // Reversed originals + their posted reversals both count (net zero); drafts never do.
    const range: SQL[] = [inArray(journalEntries.status, ['posted', 'reversed'])];
    if (from) range.push(gte(journalEntries.entryDate, new Date(from)));
    if (to) range.push(lte(journalEntries.entryDate, new Date(to)));
    if (partyId) range.push(eq(journalLines.partyId, partyId));

    const opening = from
      ? await tx
          .select({ d: sql<string>`coalesce(sum(${journalLines.debit}), 0)`, c: sql<string>`coalesce(sum(${journalLines.credit}), 0)` })
          .from(journalLines)
          .innerJoin(journalEntries, eq(journalEntries.id, journalLines.entryId))
          .where(and(eq(journalLines.accountId, account.id), inArray(journalEntries.status, ['posted', 'reversed']), ...(partyId ? [eq(journalLines.partyId, partyId)] : []), sql`${journalEntries.entryDate} < ${new Date(from)}`))
      : [{ d: '0', c: '0' }];

    const rows = await tx
      .select({
        entryDate: journalEntries.entryDate,
        entryNumber: journalEntries.entryNumber,
        description: sql<string>`coalesce(${journalLines.description}, ${journalEntries.description})`,
        debit: journalLines.debit,
        credit: journalLines.credit,
        partyId: journalLines.partyId,
        status: journalEntries.status,
      })
      .from(journalLines)
      .innerJoin(journalEntries, eq(journalEntries.id, journalLines.entryId))
      .where(and(eq(journalLines.accountId, account.id), ...range))
      .orderBy(journalEntries.entryDate, journalEntries.entryNumber, journalLines.lineNo)
      .limit(500);

    return { account, opening: opening[0], rows };
  });

  if (!result) return NextResponse.json({ success: false, error: 'الحساب غير موجود' }, { status: 404 });
  return NextResponse.json({ success: true, data: result });
}
