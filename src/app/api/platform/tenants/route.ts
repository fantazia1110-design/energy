import { NextRequest, NextResponse } from 'next/server';
import { platformPool, platformSession } from '@/lib/platform-server';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    if (!await platformSession(request.headers)) return NextResponse.json({ success: false }, { status: 401 });
    // No secret references or database URLs are returned to the browser.
    const result = await platformPool().query(`SELECT t.id,t.slug,t.name,t.status,t.created_at,
      s.status AS subscription_status,s.seat_limit,
      (SELECT count(*)::int FROM central_licensed_seats l WHERE l.tenant_id=t.id) AS seats_used
      FROM central_tenants t LEFT JOIN central_subscriptions s ON s.tenant_id=t.id AND s.status IN ('pending','active','suspended')
      ORDER BY t.created_at DESC LIMIT 200`);
    return NextResponse.json({ success: true, data: result.rows }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ success: false, error: 'تعذر تحميل الشركات' }, { status: 503 }); }
}

/** Change seats only. Billing and plan changes are intentionally not implemented here. */
export async function PATCH(request: NextRequest) {
  const { checkLoginOrigin } = await import('@/lib/auth');
  const { changeSeatLimit, SeatAllocationError } = await import('@/saas/seat-service.mjs');
  if (!checkLoginOrigin(request.headers) || request.headers.get('x-bravo-platform-request') !== '1') return NextResponse.json({ success: false }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  try {
    const session = await platformSession(request.headers);
    if (!session) return NextResponse.json({ success: false }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
    const data: unknown = await request.json();
    if (!data || typeof data !== 'object') return NextResponse.json({ success: false }, { status: 400 });
    const { tenantId, seatLimit } = data as Record<string, unknown>;
    if (typeof tenantId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tenantId) ||
        !Number.isSafeInteger(seatLimit) || (seatLimit as number) < 1 || (seatLimit as number) > 1000000) {
      return NextResponse.json({ success: false, error: 'بيانات غير صالحة' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
    }
    const result = await changeSeatLimit(platformPool(), tenantId, seatLimit as number, session.admin_id);
    return NextResponse.json({ success: true, data: result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof SeatAllocationError && ['SEAT_LIMIT_BELOW_USAGE', 'NO_ACTIVE_SUBSCRIPTION'].includes(error.code)) {
      return NextResponse.json({ success: false, error: error.code === 'SEAT_LIMIT_BELOW_USAGE' ? 'لا يمكن تقليل المقاعد أقل من المستخدمة' : 'لا يوجد اشتراك نشط' }, { status: 409, headers: { 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json({ success: false, error: 'تعذر تحديث المقاعد' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}

/** Provisioning is staged only; target URLs come from trusted server configuration. */
export async function POST(request: NextRequest) {
  const { checkLoginOrigin } = await import('@/lib/auth');
  const { resolvePlatformTarget } = await import('@/lib/platform-targets');
  const { prepareTenant, ProvisionTenantError } = await import('@/saas/provision-tenant.mjs');
  const { stageTenantAdmin, OnboardingError } = await import('@/saas/tenant-onboarding.mjs');
  const headers = { 'Cache-Control': 'no-store' };
  if (!checkLoginOrigin(request.headers) || request.headers.get('x-bravo-platform-request') !== '1') return NextResponse.json({ success: false }, { status: 403, headers });
  try {
    const session = await platformSession(request.headers);
    if (!session) return NextResponse.json({ success: false }, { status: 401, headers });
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ success: false, error: 'بيانات غير صالحة' }, { status: 400, headers }); }
    if (!body || typeof body !== 'object') return NextResponse.json({ success: false, error: 'بيانات غير صالحة' }, { status: 400, headers });
    const data = body as Record<string, unknown>;
    const { tenantId, slug, name, target, planId, adminEmail, adminName, adminPassword } = data;
    if (typeof tenantId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tenantId) ||
        typeof planId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(planId) ||
        typeof slug !== 'string' || slug.length > 48 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
        typeof name !== 'string' || !name.trim() || name.length > 200 || typeof target !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,47}$/.test(target) ||
        typeof adminEmail !== 'string' || adminEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail.trim()) ||
        typeof adminName !== 'string' || !adminName.trim() || adminName.length > 200 ||
        typeof adminPassword !== 'string' || adminPassword.length < 12 || adminPassword.length > 1024) {
      return NextResponse.json({ success: false, error: 'راجع بيانات الشركة والمدير والباقـة' }, { status: 400, headers });
    }
    // Resolve and validate target before creating the central record; never expose the URL.
    await resolvePlatformTarget(target);
    const centralPool = platformPool();
    const availablePlan = await centralPool.query('SELECT 1 FROM central_plans WHERE id=$1 AND active=true', [planId]);
    if (!availablePlan.rowCount) return NextResponse.json({ success: false, error: 'الباقة غير متاحة' }, { status: 409, headers });
    await prepareTenant({ centralPool, tenantId, slug, name, secretRef: target, resolveSecret: resolvePlatformTarget, actorId: session.admin_id });
    const ready = await stageTenantAdmin({ centralPool, tenantId, planId, email: adminEmail, password: adminPassword, adminName, resolveSecret: resolvePlatformTarget, actorId: session.admin_id });
    // Keep disabled until tenant routing and authorization are fully integrated and tested.
    return NextResponse.json({ success: true, data: { tenantId: ready.tenantId, stage: ready.stage, status: ready.status } }, { status: 201, headers });
  } catch (error) {
    if (error instanceof ProvisionTenantError || error instanceof OnboardingError) {
      const conflict = ['TENANT_CONFLICT', 'ONBOARDING_CONFLICT', 'TENANT_NOT_EMPTY', 'TENANT_NOT_PROVISIONING', 'PLAN_UNAVAILABLE'].includes(error.code);
      return NextResponse.json({ success: false, error: conflict ? 'تعذر مطابقة بيانات التجهيز؛ راجع الشركة والباقة والهدف' : 'تعذر تجهيز الشركة؛ أعد المحاولة بنفس البيانات' }, { status: conflict ? 409 : 503, headers });
    }
    return NextResponse.json({ success: false, error: 'تعذر تجهيز الشركة؛ تحقق من إعداد قاعدة البيانات' }, { status: 503, headers });
  }
}
