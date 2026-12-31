import type { NextConfig } from "next";

const isStaticExport = process.env.STATIC_EXPORT === "true";

/**
 * B94 — مجلد بناء بديل اختياري: يسمح ببناء/تشغيل نسخة تجريبية على منفذ آخر
 * (مثل NEXT_DIST_DIR=.next-b94) دون المساس بـ`.next` الذي يخدمه المنفذ 3000.
 * بدون المتغيّر: `.next` كما هو تمامًا — صفر أثر على النشر أو Pages.
 */
const DIST_DIR = process.env.NEXT_DIST_DIR || '.next';

const baseConfig: NextConfig = {
  distDir: DIST_DIR,
  ...(process.env.BRAVO_STABLE_BUILD === '1' ? { typescript: { tsconfigPath: 'tsconfig.preview.json' } } : {}),
  // Keep recently visited routes compiled in the demo instead of rebuilding
  // them after 30 seconds or after only two pages have been visited.
  ...(process.env.BRAVO_PREVIEW_RUNTIME === '1' ? { onDemandEntries: { maxInactiveAge: 10 * 60_000, pagesBufferLength: 16 } } : {}),
  /** يفضح بادئة البناء للمتصفح — كل مسار صورة محلي ياخدها من مكان واحد */
  env: { NEXT_PUBLIC_BASE_PATH: process.env.BASE_PATH || '' },
  /**
   * أصول التطوير (HMR / webpack) تُطلب من مضيف المعاينة الخارجي لا من localhost.
   * بدون هذا السطر يمنع Next الوصول «cross-origin» فتتعطّل حزمة العميل
   * ولا تعمل أزرار الصفحة الرئيسية. خاص بالتطوير فقط — لا أثر في الإنتاج.
   */
  allowedDevOrigins: ['*.e2b.app', '*.arena.app', 'localhost', '127.0.0.1'],
  transpilePackages: ['@imgly/background-removal'],
  /**
   * تقليل حجم حزمة العميل: `lucide-react` مكتبة برميل (barrel) فيها آلاف الأيقونات،
   * وبدون هذا السطر بيتحسب جزء كبير منها في كل صفحة. التحويل بيخلّي الاستيراد
   * يجيب الأيقونة المستخدمة بس ⇒ تنقّل أسرع بين الصفحات.
   */
  experimental: { optimizePackageImports: ['lucide-react'], ...(process.env.BRAVO_STABLE_BUILD === '1' ? { cpus: 1, webpackMemoryOptimizations: true, webpackBuildWorker: true } : {}) },
  outputFileTracingExcludes: {
    // Do not use a bare `storage/**` exclusion here: Next matches it as a
    // substring and strips its own server/async-storage runtime from standalone.
    '*': ['image-search/**', '.reorder-backup-v2/**', '**/*.zip', 'desktop-resources/pg/**', 'desktop-resources/node/**', 'desktop-resources/db.backup-*/**', 'desktop-resources/db/*.dump'],
  },
  output: 'standalone',
  turbopack: {},
  /**
   * ?????:
   *  ? ???????: ????? `/_next/static` ????? ??? ??? ??????? ? `immutable` ???.
   *  ? ???????: **?? ????? ????**. Next ????? ??????? ?? ????? ???
   *    Cache-Control ???? ????? ????? ??????? ?????? (HMR) ?????? ?????
   *    ?Custom Cache-Control headers ? can break Next.js development behavior?
   *    ????? ??????? ?? ???????? ??????. ??????? ??????? ?? Next ?? ???????.
   */
  webpack: (config, { dev }) => {
    if (dev && (process.platform === 'win32' || process.env.BRAVO_PREVIEW_RUNTIME === '1')) {
      // Sandboxed mounts can miss native filesystem events. Poll source files
      // in preview as well as Windows so CSS and React Fast Refresh stay live.
      config.watchOptions = {
        ...(config.watchOptions || {}),
        poll: 500,
        aggregateTimeout: 150,
        ignored: [
          '**/node_modules/**',
          '**/.next/**',
          '**/.agents/**',
          '**/.cache/**',
          '**/storage/**',
          '**/backups/**',
          '**/.git/**',
          '**/docs/**',
          '**/test-results/**',
          '**/playwright-report/**',
          '**/*.log',
          '**/*.log.**',
        ],
      };
    }
    return config;
  },
async redirects() {
    const mods = ['academy', 'accounting', 'books', 'cheques', 'customers', 'debts', 'expenses', 'formula-lab', 'formulas', 'inventory', 'invoices', 'packaging', 'pos', 'production', 'products', 'purchases', 'raw-materials', 'reports', 'sales', 'settings', 'suppliers', 'warehouses'];
    return mods.map((m) => ({ source: `/${m}/:path*`, destination: `/detergents/${m}/:path*`, permanent: false }));
  },
  async headers() {
    const isDev = process.env.NODE_ENV !== 'production';
    // ?? ????? ????????? ?????? ??? ?? ??? ??????? ??????? ??? ???? ????
    // ??? ????? ?????. ??? ????? /_next/static ???????? ??????? ??????
    // (content-hashed) ??? ?????? ????? ? ??????? ????? ??????? ?? ?????
    // ????? ~74 ??? JS ?? ?? ??? ?? ??????. ?????? ?? NextJs ?????? ????.
    const routes = [
      {
        source: "/((?!_next/static|_next/image|favicon.ico|icons/|fonts/).*)",
        headers: [
          { key: "Cache-Control", value: "no-store, must-revalidate" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
    ];
    if (!isDev) {
      routes.push({
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      });
    } else {
      /* في التطوير: أسماء ملفات CSS/JS ثابتة من غير hash للمحتوى،
         فالمتصفح كان بياخد نسخة قديمة بعد أي تعديل. بنجبرهم
         يتحققوا قبل الاستخدام. */
      routes.push({
        source: '/_next/static/:path*.css',
        headers: [
          { key: 'Cache-Control', value: 'no-store, must-revalidate' },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'Expires', value: '0' },
        ],
      });
      routes.push({
        source: '/_next/static/chunks/:path*.js',
        headers: [
          { key: 'Cache-Control', value: 'no-store, must-revalidate' },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'Expires', value: '0' },
        ],
      });
    }
    return routes;
  },
};

const nextConfig: NextConfig = isStaticExport
  ? {
      output: "export",
      distDir: DIST_DIR,
      ...(process.env.BRAVO_STABLE_BUILD === '1' ? { typescript: { tsconfigPath: 'tsconfig.preview.json' } } : {}),
      images: { unoptimized: true },
      env: { NEXT_PUBLIC_BASE_PATH: process.env.BASE_PATH || '' },
      basePath: process.env.BASE_PATH || "",
      trailingSlash: true,
      async redirects() {
    const mods = ['academy', 'accounting', 'books', 'cheques', 'customers', 'debts', 'expenses', 'formula-lab', 'formulas', 'inventory', 'invoices', 'packaging', 'pos', 'production', 'products', 'purchases', 'raw-materials', 'reports', 'sales', 'settings', 'suppliers', 'warehouses'];
    return mods.map((m) => ({ source: `/${m}/:path*`, destination: `/detergents/${m}/:path*`, permanent: false }));
  },
    }
  : baseConfig;

export default nextConfig;
