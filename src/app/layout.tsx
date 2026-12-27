import type { Metadata, Viewport } from 'next';
/* ═══ نظام التصميم الواحد ═══
   1) palette.css : كل قيمة خام (لون/ظل) في البرنامج — توكنات --p-*
   2) tokens.css  : توكنات النظام الدلالية --sys-* / --ui-*
   أي ملف بعد كده بيقرأ منهم بس. الحارس design-guard بيمنع أي قيمة خام برّاهم. */
/* ═══════════════════════════════════════════════════════════════════════════
   BRAVO CSS SYSTEM v3 — نظام ستايل واحد في 10 ملفات مركزية.
   ---------------------------------------------------------------------------
   10 ملفات مركزية، وترتيب الاستيراد هو ترتيب الشلال نفسه (لا يُعاد ترتيبه).
   المصادر القديمة (70 ملفًا) اندمجت داخل الطبقات بنفس ترتيب قواعدها حرفيًا —
   الإثبات: `npm run css:system:compare` (مقارنة نص القواعد قبل/بعد = متطابق).
   السجل والترتيب الرسمي: scripts/css-system.manifest.json
   التحقق: `npm run css:system:check` (الطبقات + الترتيب + منع التحرير العشوائي).

   01 التوكنات والخطوط   02-03 النواة والتجاوزات  04-06 الحركة والمكوّنات والشاشات
   07 الاستجابة والهاتف   08 التحكم وشاشات الأقسام 09 الإنتاج والتدقيق
   10 النظام المركزي والتدقيق النهائي (آخر الشلال)
   ═══════════════════════════════════════════════════════════════════════════ */
/* ملف CSS مركزي واحد فقط: src/design/styles/main.css (ترتيب الشلال داخل الملف محفوظ ببانرات: 01…10 + views). */
/* طبقة النظام الواحدة — آخر ملف دائمًا: بترسم شكل كل مكوّن من tokens.css،
   فكل صفحة قديمة أو جديدة بتاخد نفس الشكل تلقائيًا. */
import '../design/styles/main.css';
import { AppShell } from '@/components/shell';
import { SettingsProvider } from '@/components/providers';
import { DesignProvider } from '@/components/providers';
import { ControlProvider } from '@/design/control';
import { ToastProvider } from '@/design/primitives';
import { ClientVersionSync } from '@/components/providers';

export const metadata: Metadata = {
  title: 'BRAVO FORMULA & FACTORY | نظام إدارة التركيبات والتصنيع',
  description: 'نظام إدارة التركيبات والتصنيع — وصفات، مواد خام، وتكاليف دقيقة',
  // Do not present the read-only GitHub Pages mock as an installed company app.
  ...(process.env.STATIC_EXPORT === 'true' ? {} : {
    manifest: '/bravo.webmanifest',
    icons: { apple: '/pwa-icons/bravo-180.png' },
  }),
  appleWebApp: {
    capable: true,
    title: 'BRAVO',
    statusBarStyle: 'default',
  },
};

/** iPhone / iPad / Safari: إطار عرض كامل بحدود Safe Area دون قص */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const staticDemo = process.env.STATIC_EXPORT === 'true';
  /**
   * وضع المعاينة الحيّة (BRAVO_DEMO_MODE=1): نفس التطبيق الحقيقي شغّال بالكامل
   * (تنقل RSC، تبويبات، نوافذ، فلاتر) مع بيانات تجريبية تتقاطع في المتصفح
   * عبر demo-mock.js — فبدون قاعدة بيانات وفي نفس الوقت شغّال زيODO.
   * التصدير الثابت (STATIC_EXPORT) بيشغّل نفسMock تلقائيًا.
   */
  const demoMode = staticDemo || process.env.BRAVO_DEMO_MODE === '1';
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  return (
    <html lang="ar" dir="rtl" data-section-theming="on" data-bravo-display-mode="desktop-phone" suppressHydrationWarning>
      {demoMode && <head>
        {/* The existing workspace scale is applied twice; 0.922 × 0.922 ≈ 85%. Phones stay unchanged. */}
        <style>{'@media (min-width: 1025px) { :root { --rs-zoom: 0.922; } }'}</style>
        <script src={`${basePath}/demo-mock.js`} />
      </head>}
      {/* خط الواجهة الأساسي (Tajawal) يُحمَّل من src/design/fonts/arabic.css عبر @import
          بدل <link> هنا — نفس التحميل على كل الصفحات وبلا تحذير no-page-custom-font. */}

      {/* B93 — preload لوجهَي الخط المستخدمَين في أول شاشة فقط (900 للعناوين · 700 للنصوص)
          في كل المسارات. القياس (4× CPU · كاش معطّل) أثبت أن الخط يبدأ التحميل بعد CSS
          بنحو 300–800ms لأنه لا يُكتشَف إلا بعد بناء الشجرة؛ الـpreload يقدّمه إلى أول 100ms.
          الرابط هنا مطابق حرفيًا لـsrc في 02-fonts.css (بلا basePath) لكي يُعاد استخدام
          نفس الطلب ولا يُحمَّل الملف مرتين. الأوزان 400/500/800 بلا preload: تُحمَّل عند الحاجة. */}
      <link
        rel="preload"
        href={`${basePath}/fonts/tajawal/tajawal-arabic-900-normal.woff2`}
        as="font"
        type="font/woff2"
        crossOrigin="anonymous"
      />
      <link
        rel="preload"
        href={`${basePath}/fonts/tajawal/tajawal-arabic-700-normal.woff2`}
        as="font"
        type="font/woff2"
        crossOrigin="anonymous"
      />

      <body className="antialiased">
        {/* وضع العرض المحلي يُطبَّق قبل أول رسم حتى لا يفرض الافتراضي نفسه لحظيًا */}
        <script dangerouslySetInnerHTML={{ __html: "try{var m=localStorage.getItem('bravo.displayMode.v1');if(m==='phone'||m==='desktop-phone')document.documentElement.dataset.bravoDisplayMode=m;}catch(e){}" }} />
        {staticDemo && <span role="status" className="fixed bottom-1 left-16 z-50 rounded bg-white px-2 py-1 text-xs font-bold shadow">بيانات تجريبية • لا يحفظ</span>}
        <ClientVersionSync />
        <SettingsProvider>
          <DesignProvider>
            <ControlProvider>
              <ToastProvider>
                <AppShell>
                  {children}
                </AppShell>
              </ToastProvider>
            </ControlProvider>
          </DesignProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
