import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_POLICY_VALUES } from '@/design/system/control/runtime-defaults';

const SECTION_PREFIXES = ['/detergents', '/cosmetics', '/perfumes'];

/* ============================================================
 * حد طلبات API — security_backup.apiRateLimitPerMin (افتراضي 240/دقيقة)
 * ------------------------------------------------------------
 * القيمة تُقرأ من محرك التحكم المركزي عبر `/api/v1/control/runtime` مرة كل دقيقة
 * (نفس نمط الاستدعاء الداخلي المستخدم في فحص الصلاحيات)، فلا نلمس قاعدة البيانات
 * من داخل البروكسي، وأي فشل ⇒ الافتراضي بهدوء بدل تعطيل الطلبات.
 * ============================================================ */
const API_RATE_WINDOW_MS = 60_000;
const RUNTIME_CACHE_MS = 60_000;
const RUNTIME_PATH = '/api/v1/control/runtime';
const RATE_EXEMPT = new Set(['/api/health', RUNTIME_PATH, '/api/auth/can']);

const apiBuckets = new Map<string, { count: number; start: number }>();
/** فشل القراءة يُخزَّن لفترة قصيرة (بدل ما كل طلب ينتظر من جديد) */
const RUNTIME_FAILURE_CACHE_MS = 10_000;
/** سقف زمن قراءة القيمة — البروكسي ما يعلّقش الطلب بسببها */
const RUNTIME_TIMEOUT_MS = 1200;
let runtimeLimitCache: { at: number; limit: number; ok: boolean } | null = null;
/**
 * طلب واحد مشترك وقت الحاجة: أول ما الصفحة تفتح بيطلع منها عشرات الطلبات في نفس
 * اللحظة، وبدون هذا السطر كل طلب كان بيعمل استدعاء داخلي لوحده (9 استدعاءات
 * متوازية للـ runtime في كل تحميل صفحة).
 */
let runtimeLimitInFlight: Promise<number> | null = null;

async function readRuntimeLimit(origin: string): Promise<{ limit: number; ok: boolean }> {
  let limit: number = DEFAULT_POLICY_VALUES.apiRateLimitPerMin;
  let ok = false;
  try {
    const res = await fetch(`${origin}${RUNTIME_PATH}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(RUNTIME_TIMEOUT_MS),
    });
    const json = (await res.json()) as { runtime?: { apiRateLimitPerMin?: number } };
    const value = Number(json?.runtime?.apiRateLimitPerMin);
    if (Number.isFinite(value) && value > 0) {
      limit = Math.round(value);
      ok = true;
    }
  } catch {
    /* بلا خادم/قاعدة بيانات ⇒ الافتراضي */
  }
  /* تجاوز صريح من البيئة (نشر/اختبار) — الأولوية الأعلى. */
  const override = Number(process.env.BRAVO_API_RATE_LIMIT);
  if (Number.isFinite(override) && override >= 1) limit = Math.round(override);
  return { limit, ok };
}

async function apiLimitPerMin(origin: string): Promise<number> {
  if (runtimeLimitCache) {
    const ttl = runtimeLimitCache.ok ? RUNTIME_CACHE_MS : RUNTIME_FAILURE_CACHE_MS;
    if (Date.now() - runtimeLimitCache.at < ttl) return runtimeLimitCache.limit;
  }
  if (runtimeLimitInFlight) return runtimeLimitInFlight;
  runtimeLimitInFlight = readRuntimeLimit(origin)
    .then(({ limit, ok }) => {
      runtimeLimitCache = { at: Date.now(), limit, ok };
      return limit;
    })
    .finally(() => {
      runtimeLimitInFlight = null;
    });
  return runtimeLimitInFlight;
}

function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return request.headers.get('x-real-ip') || 'local';
}

function consumeApiQuota(key: string, limit: number, now: number) {
  let bucket = apiBuckets.get(key);
  if (!bucket || now - bucket.start >= API_RATE_WINDOW_MS) {
    bucket = { count: 0, start: now };
    apiBuckets.set(key, bucket);
  }
  bucket.count += 1;
  if (apiBuckets.size > 4000) {
    for (const [k, v] of apiBuckets) if (now - v.start >= API_RATE_WINDOW_MS) apiBuckets.delete(k);
  }
  return {
    allowed: bucket.count <= limit,
    limit,
    used: bucket.count,
    retryAfter: Math.max(1, Math.ceil((bucket.start + API_RATE_WINDOW_MS - now) / 1000)),
  };
}

async function checkApiRate(request: NextRequest): Promise<NextResponse | null> {
  const { pathname, origin } = request.nextUrl;
  if (!pathname.startsWith('/api/')) return null;
  if (RATE_EXEMPT.has(pathname)) return null;
  if (process.env.BRAVO_API_RATE_LIMIT_OFF === '1') return null;
  const limit = await apiLimitPerMin(origin);
  const result = consumeApiQuota(clientKey(request), limit, Date.now());
  if (result.allowed) return null;
  return NextResponse.json(
    {
      success: false,
      error: 'تم تجاوز حد الطلبات المسموح به في الدقيقة — حاول بعد لحظات',
      limit: result.limit,
      used: result.used,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(result.retryAfter),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': '0',
      },
    },
  );
}

const SECTION_SCOPED_SEGMENTS = new Set([
  'academy',
  'books',
  'customers',
  'debts',
  'expenses',
  'formula-lab',
  'formulas',
  'inventory',
  'invoices',
  'packaging',
  'pos',
  'production',
  'products',
  'purchases',
  'raw-materials',
  'reports',
  'sales',
  'settings',
  'suppliers',
  'warehouses',
]);

/**
 * كاش قصير لقرار الصلاحيات لما الفرض **مغلق** (الافتراضي): البروكسي بيسأل
 * `/api/auth/can` مرة لكل تنقّل، وده طلب كامل زيادة على كل صفحة. لما الفرض
 * مفعّل مفيش كاش خالص — القرار بيتحسب في كل طلب زي ما هو.
 */
const PERMISSION_CACHE_MS = 3000;
const permissionCache = new Map<string, { at: number; allowed: boolean }>();

function cookieFingerprint(request: NextRequest): string {
  const raw = request.headers.get('cookie') ?? '';
  let hash = 5381;
  for (let i = 0; i < raw.length; i += 1) hash = ((hash << 5) + hash + raw.charCodeAt(i)) | 0;
  return String(hash);
}

async function checkPermission(request: NextRequest): Promise<NextResponse | null> {
  /* وضع المعاينة المحلي فقط: يسمح بفتح الشاشات بدون قاعدة بيانات أثناء التطوير.
     لا يعمل في الإنتاج إطلاقًا (NODE_ENV=production). */
  if (process.env.NODE_ENV !== 'production' && process.env.BRAVO_PREVIEW === '1') return null;
  const { pathname, origin } = request.nextUrl;
  const isApi = pathname.startsWith('/api/');
  if (isApi && (pathname.startsWith('/api/auth/') || pathname === '/api/health' || pathname === RUNTIME_PATH)) return null;
  if (!isApi && (pathname === '/login' || pathname === '/forbidden' || /\.[a-zA-Z0-9]+$/.test(pathname))) return null;
  if (!isApi && request.method !== 'GET') return null;
  const cacheKey = `${request.method} ${pathname} ${cookieFingerprint(request)}`;
  const hit = permissionCache.get(cacheKey);
  if (hit && Date.now() - hit.at < PERMISSION_CACHE_MS && hit.allowed) return null;
  try {
    const res = await fetch(`${origin}/api/auth/can?path=${encodeURIComponent(pathname)}&method=${request.method}`, {
      headers: { cookie: request.headers.get('cookie') ?? '' },
      cache: 'no-store',
    });
    const j = (await res.json()) as { allowed?: boolean; status?: number; enforced?: boolean };
    /* كاش للسماح فقط، ولما الفرض مغلق — عشان إيقاف/تفعيل الفرض يظهر فورًا. */
    if (j.allowed && j.enforced === false) {
      if (permissionCache.size > 2000) permissionCache.clear();
      permissionCache.set(cacheKey, { at: Date.now(), allowed: true });
    }
    if (j.allowed) return null;
    if (isApi) {
      return NextResponse.json(
        { success: false, error: j.status === 401 ? 'غير مصرح — سجّل الدخول' : 'ليست لديك صلاحية لهذا الإجراء' },
        { status: j.status === 401 ? 401 : 403 },
      );
    }
    const url = request.nextUrl.clone();
    url.search = '';
    if (j.status === 401) {
      url.pathname = '/login';
      url.search = `?next=${encodeURIComponent(pathname)}`;
    } else {
      url.pathname = '/forbidden';
    }
    return NextResponse.redirect(url);
  } catch {
    return isApi
      ? NextResponse.json({ success: false, error: 'تعذر التحقق من الصلاحيات' }, { status: 503 })
      : NextResponse.redirect(new URL('/forbidden', request.url));
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // حد الطلبات (security_backup.apiRateLimitPerMin) — قبل أي عمل آخر على /api/*
  const throttled = await checkApiRate(request);
  if (throttled) return throttled;

  // فرض الصلاحيات (security.enforce): مغلق افتراضيًا، والسؤال يُحسم في /api/auth/can
  const denied = await checkPermission(request);
  if (denied) return denied;

  // حارس الجلسة المبكر (اختياري): يفعّل بـ BRAVO_REQUIRE_LOGIN=1. فحص وجود الكوكي فقط، والتحقق الفعلي في الـ API.
  if (process.env.BRAVO_REQUIRE_LOGIN === '1') {
    const open =
      pathname === '/login' ||
      pathname === '/api' ||
      pathname.startsWith('/api/') ||
      pathname.startsWith('/_next/') ||
      pathname.startsWith('/icons/') ||
      pathname.startsWith('/fonts/') ||
      /\.[a-zA-Z0-9]+$/.test(pathname);
    if (!open && !request.cookies.get('bravo_session')) {
      const login = request.nextUrl.clone();
      login.pathname = '/login';
      login.search = `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
      return NextResponse.redirect(login);
    }
  }

  if (!pathname || pathname === '/') return NextResponse.next();
  if (pathname === '/api' || pathname.startsWith('/api/')) return NextResponse.next();
  if (pathname.startsWith('/_next/') || pathname.startsWith('/icons/') || pathname.startsWith('/fonts/')) return NextResponse.next();
  if (SECTION_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next();
  }

  const firstSegment = pathname.split('/').filter(Boolean)[0] ?? '';
  if (!SECTION_SCOPED_SEGMENTS.has(firstSegment)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/detergents${pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: '/((?!_next/static|_next/image|_next/data|icons|fonts|favicon.ico).*)',
};
