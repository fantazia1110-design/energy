import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { checkLoginOrigin } from '@/lib/auth';
import { platformPool, platformSession } from '@/lib/platform-server';

export const dynamic = 'force-dynamic';
const privateHeaders = { 'Cache-Control': 'no-store' };

export async function GET(request: NextRequest) {
  try {
    if (!await platformSession(request.headers)) return NextResponse.json({ success: false }, { status: 401, headers: privateHeaders });
    const plans = await platformPool().query('SELECT id,code,name,billing_interval,seat_limit,price,currency,active FROM central_plans ORDER BY code LIMIT 200');
    return NextResponse.json({ success: true, data: plans.rows }, { headers: privateHeaders });
  } catch { return NextResponse.json({ success: false, error: 'تعذر تحميل الباقات' }, { status: 503, headers: privateHeaders }); }
}

export async function POST(request: NextRequest) {
  if (!checkLoginOrigin(request.headers) || request.headers.get('x-bravo-platform-request') !== '1') return NextResponse.json({ success: false }, { status: 403, headers: privateHeaders });
  try {
    const session = await platformSession(request.headers);
    if (!session) return NextResponse.json({ success: false }, { status: 401, headers: privateHeaders });
    const data: unknown = await request.json();
    if (!data || typeof data !== 'object') return NextResponse.json({ success: false, error: 'بيانات غير صالحة' }, { status: 400, headers: privateHeaders });
    const d = data as Record<string, unknown>;
    const code = typeof d.code === 'string' ? d.code.trim() : '';
    const name = typeof d.name === 'string' ? d.name.trim() : '';
    const currency = typeof d.currency === 'string' ? d.currency.trim().toUpperCase() : '';
    const interval = d.billingInterval;
    const price = d.price;
    const limit = d.seatLimit;
    if (!/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/.test(code) || code.length > 48 || !name || name.length > 150 ||
        typeof interval !== 'string' || !['monthly', 'annual', 'lifetime'].includes(interval) || !Number.isSafeInteger(limit) || (limit as number) < 1 || (limit as number) > 1000000 ||
        typeof price !== 'string' || !/^(?:0|[1-9]\d{0,13})(?:\.\d{1,4})?$/.test(price) || !/^[A-Z]{3}$/.test(currency)) {
      return NextResponse.json({ success: false, error: 'راجع رمز الباقة والسعر والعملة والمقاعد' }, { status: 400, headers: privateHeaders });
    }
    const client = await platformPool().connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(`INSERT INTO central_plans(id,code,name,billing_interval,seat_limit,price,currency)
        VALUES ($1,$2,$3,$4,$5,$6::numeric,$7) RETURNING id,code,name,billing_interval,seat_limit,price,currency,active`,
        [randomUUID(), code, name, interval, limit, price, currency]);
      await client.query("INSERT INTO central_audit_events(id,actor_id,action,details) VALUES ($1,$2,'PLAN_CREATED',jsonb_build_object('planId',$3::text))", [randomUUID(), session.admin_id, result.rows[0].id]);
      await client.query('COMMIT');
      return NextResponse.json({ success: true, data: result.rows[0] }, { status: 201, headers: privateHeaders });
    } catch (error) {
      await client.query('ROLLBACK');
      if (error && typeof error === 'object' && 'code' in error && error.code === '23505') return NextResponse.json({ success: false, error: 'رمز الباقة مستخدم' }, { status: 409, headers: privateHeaders });
      return NextResponse.json({ success: false, error: 'تعذر إنشاء الباقة' }, { status: 503, headers: privateHeaders });
    } finally { client.release(); }
  } catch { return NextResponse.json({ success: false, error: 'تعذر إنشاء الباقة' }, { status: 503, headers: privateHeaders }); }
}
