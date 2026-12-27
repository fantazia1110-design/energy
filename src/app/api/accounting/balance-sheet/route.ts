import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { sql } from 'drizzle-orm';
import { getSessionFromRequest } from '@/lib/server';
export const dynamic = 'force-dynamic';

/** الميزانية العمومية: أصول مقابل خصوم وحقوق + أرباح الفترة، مع فحص التوازن. */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  const asOf = request.nextUrl.searchParams.get('asOf') || new Date().toISOString().slice(0, 10);

  const rows = await db.execute(sql`
    select a.type, coalesce(sum(t.d), 0) as d, coalesce(sum(t.c), 0) as c
    from accounts a
    left join (
      select l.account_id, sum(l.debit) as d, sum(l.credit) as c
      from journal_lines l
      join journal_entries e on e.id = l.entry_id
      where e.status in ('posted','reversed') and e.entry_date < (${asOf}::date + interval '1 day')
      group by l.account_id
    ) t on t.account_id = a.id
    group by a.type
  `);
  const list = (rows as unknown as { rows: Array<{ type: string; d: string; c: string }> }).rows;
  const get = (t: string) => list.find((r) => r.type === t) ?? { d: '0', c: '0' };
  const assets = Number(get('asset').d) - Number(get('asset').c);
  const liabilities = Number(get('liability').c) - Number(get('liability').d);
  const equity = Number(get('equity').c) - Number(get('equity').d);
  const revenue = Number(get('revenue').c) - Number(get('revenue').d);
  const expenses = Number(get('expense').d) - Number(get('expense').c);
  const profit = revenue - expenses;
  const right = liabilities + equity + profit;
  return NextResponse.json({
    success: true,
    data: {
      asOf,
      assets: assets.toFixed(2),
      liabilities: liabilities.toFixed(2),
      equity: equity.toFixed(2),
      profit: profit.toFixed(2),
      totalRight: right.toFixed(2),
      balanced: Math.abs(assets - right) < 0.005,
    },
  });
}
