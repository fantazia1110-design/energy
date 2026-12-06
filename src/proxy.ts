import { NextRequest, NextResponse } from 'next/server';

const SECTION_PREFIXES = ['/detergents', '/cosmetics', '/perfumes'];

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

async function checkPermission(request: NextRequest): Promise<NextResponse | null> {
  /* وضع المعاينة المحلي فقط: يسمح بفتح الشاشات بدون قاعدة بيانات أثناء التطوير.
     لا يعمل في الإنتاج إطلاقًا (NODE_ENV=production). */
  if (process.env.NODE_ENV !== 'production' && process.env.BRAVO_PREVIEW === '1') return null;
  const { pathname, origin } = request.nextUrl;
  const isApi = pathname.startsWith('/api/');
  if (isApi && (pathname.startsWith('/api/auth/') || pathname === '/api/health')) return null;
  if (!isApi && (pathname === '/login' || pathname === '/forbidden' || /\.[a-zA-Z0-9]+$/.test(pathname))) return null;
  if (!isApi && request.method !== 'GET') return null;
  try {
    const res = await fetch(`${origin}/api/auth/can?path=${encodeURIComponent(pathname)}&method=${request.method}`, {
      headers: { cookie: request.headers.get('cookie') ?? '' },
      cache: 'no-store',
    });
    const j = (await res.json()) as { allowed?: boolean; status?: number };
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

  // فرض الصلاحيات (security.enforce): مغلق افتراضياً، والسؤال يُحسم في /api/auth/can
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
