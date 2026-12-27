import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { sql } from 'drizzle-orm';
import { getSessionFromRequest } from '@/lib/server';
export const dynamic = 'force-dynamic';

/** ميزان المراجعة: مجموع مدين/دائن لكل حساب مرحّل حتى تاريخ، مع تحقق التوازن. */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  const asOf = request.nextUrl.searchParams.get('asOf') || new Date().toISOString().slice(0, 10);
  const section = request.nextUrl.searchParams.get('section');

  // الفلتر على القيد لازم يكون جوه تجميع السطور؛ لو حطيته على join القيود بس،
  // سطور القيود اللي بعد التاريخ كانت بتتحسب برضه.
  const rows = await db.execute(sql`
    select a.code, a.name, a.type, a.normal_balance,
           coalesce(t.d, 0) as d, coalesce(t.c, 0) as c
    from accounts a
    left join (
      select l.account_id, sum(l.debit) as d, sum(l.credit) as c
      from journal_lines l
      join journal_entries e on e.id = l.entry_id
      where e.status in ('posted','reversed')
        and e.entry_date < (${asOf}::date + interval '1 day')
        ${section ? sql`and e.section = ${section}` : sql``}
      group by l.account_id
    ) t on t.account_id = a.id
    where a.is_postable
    order by a.code
  `);
  const list = (rows as unknown as { rows: Array<{ d: string; c: string }> }).rows;
  const totalDebit = list.reduce((s, r) => s + Number(r.d || 0), 0);
  const totalCredit = list.reduce((s, r) => s + Number(r.c || 0), 0);
  return NextResponse.json({
    success: true,
    data: { asOf, rows: list, totals: { debit: totalDebit.toFixed(2), credit: totalCredit.toFixed(2) }, balanced: Math.abs(totalDebit - totalCredit) < 0.005 },
  });
}
