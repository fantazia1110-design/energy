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
  experimental: { optimizePackageImports: ['lucide-react'] },
  outputFileTracingExcludes: {
    '*': ['image-search/**', '.reorder-backup-v2/**', '**/*.zip', 'desktop-resources/**'],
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
    if (dev) {
      // حل مشكلة الـ file watcher على ويندوز مع المسارات العربية:
      // Turbopack watcher بيكسر في مليون حالة، وwebpack بالـ poll
      // بيراقب بشكل موثوق → التعديل يظهر فوري من غير إعادة تشغيل.
      config.watchOptions = {
        ...(config.watchOptions || {}),
        poll: 300,
        ignored: [
          '**/node_modules/**',
          '**/.next/**',
          '**/.agents/**',
          '**/*.log',
          '**/*.log.**',
        ],
      };
    }
    return config;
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
      images: { unoptimized: true },
      env: { NEXT_PUBLIC_BASE_PATH: process.env.BASE_PATH || '' },
      basePath: process.env.BASE_PATH || "",
      trailingSlash: true,
    }
  : baseConfig;

export default nextConfig;
