import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { sql } from 'drizzle-orm';
import { getSessionFromRequest } from '@/lib/auth';
import { getSupplierAging } from '@/lib/accounting-aging';

export const dynamic = 'force-dynamic';

/** أعمار الديون: العملاء من الفواتير مباشرة، والموردون تقديري من إيصالات الاستلام الآجلة. */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  const section = request.nextUrl.searchParams.get('section');
  const party = request.nextUrl.searchParams.get('party') || 'customer';

  if (party === 'supplier') {
    const list = await getSupplierAging(db);
    return NextResponse.json({ success: true, data: { rows: list, estimated: true } });
  }


  const rows = await db.execute(sql`
    with o as (
      select i.customer_id,
             coalesce(i.remaining_amount, 0)::numeric as rem,
             greatest(0, (current_date - coalesce(i.due_date, i.invoice_date)::date)) as age
      from invoices i
      where coalesce(i.remaining_amount, 0) > 0
        and i.status <> 'cancelled'
        ${section ? sql`and i.section = ${section}` : sql``}
    )
    select c.id, c.name,
           coalesce(sum(o.rem) filter (where o.age <= 30), 0) as b0_30,
           coalesce(sum(o.rem) filter (where o.age between 31 and 60), 0) as b31_60,
           coalesce(sum(o.rem) filter (where o.age between 61 and 90), 0) as b61_90,
           coalesce(sum(o.rem) filter (where o.age > 90), 0) as b90p,
           coalesce(sum(o.rem), 0) as total
    from o join customers c on c.id = o.customer_id
    group by c.id, c.name
    order by total desc
    limit 200
  `);
  return NextResponse.json({ success: true, data: { rows: (rows as unknown as { rows: unknown[] }).rows } });
}
