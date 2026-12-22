import type { Metadata, Viewport } from 'next';
/* ═══ نظام التصميم الواحد ═══
   1) palette.css : كل قيمة خام (لون/ظل) في البرنامج — توكنات --p-*
   2) tokens.css  : توكنات النظام الدلالية --sys-* / --ui-*
   أي ملف بعد كده بيقرأ منهم بس. الحارس design-guard بيمنع أي قيمة خام برّاهم. */
/* ═══════════════════════════════════════════════════════════════════════════
   BRAVO CSS SYSTEM v2 — نظام ستايل واحد مبني على طبقات مرقّمة.
   ---------------------------------------------------------------------------
   كل طبقة ملف شامل واحد، وترتيب الاستيراد هو ترتيب الشلال نفسه (لا يُعاد ترتيبه).
   المصادر القديمة (70 ملفًا) اندمجت داخل الطبقات بنفس ترتيب قواعدها حرفيًا —
   الإثبات: `npm run css:system:compare` (مقارنة نص القواعد قبل/بعد = متطابق).
   السجل والترتيب الرسمي: scripts/css-system.manifest.json
   التحقق: `npm run css:system:check` (الطبقات + الترتيب + منع التحرير العشوائي).

   01 التوكنات والأساس   02 الخطوط            03 نواة الواجهة
   04 تجاوزات التطبيق    05 الحركة             06 شاشات البيانات
   07 المكوّنات والألوان 08 شاشات التركيبات    09 الأجزاء الموحّدة
   10 الاستجابة          11 التوحيد النهائي     12 الهاتف
   13 نظام النماذج والأزرار والتحكم المركزي (آخر الشلال)
   ═══════════════════════════════════════════════════════════════════════════ */
import '../design/styles/01-tokens.css';
import '../design/styles/01-tokens-2.css';
import '../design/styles/01-tokens-3.css';
import '../design/styles/02-fonts.css';
import '../design/styles/03-kernel.css';
import '../design/styles/03-kernel-2.css';
import '../design/styles/03-kernel-3.css';
import '../design/styles/03-kernel-4.css';
import '../design/styles/03-kernel-5.css';
import '../design/styles/03-kernel-6.css';
import '../design/styles/03-kernel-7.css';
import '../design/styles/03-kernel-8.css';
import '../design/styles/03-kernel-9.css';
import '../design/styles/03-kernel-10.css';
import '../design/styles/04-app-overrides.css';
import '../design/styles/05-motion.css';
import '../design/styles/05-motion-2.css';
import '../design/styles/06-data-views.css';
import '../design/styles/06-data-views-2.css';
import '../design/styles/06-data-views-3.css';
import '../design/styles/07-components.css';
import '../design/styles/07-components-2.css';
import '../design/styles/07-components-3.css';
import '../design/styles/07-components-4.css';
import '../design/styles/07-components-5.css';
import '../design/styles/07-components-6.css';
import '../design/styles/07-components-7.css';
import '../design/styles/08-screens.css';
import '../design/styles/08-screens-2.css';
import '../design/styles/08-screens-3.css';
import '../design/styles/09-parts.css';
import '../design/styles/09-parts-2.css';
import '../design/styles/09-parts-3.css';
import '../design/styles/10-responsive.css';
import '../design/styles/10-responsive-2.css';
import '../design/styles/10-responsive-3.css';
import '../design/styles/11-final-unification.css';
import '../design/styles/12-phone.css';
import '../design/styles/13-control-system.css';
/* كونسول لون القسم — آخر طبقة: توحيد الهيدر والأزرار والإحصائيات والنوافذ والقوائم */
import '../design/styles/14-section-console.css';
import '../design/styles/15-responsive-tables.css';
import '../design/styles/16-unified-badges.css';
import '../design/styles/17-mobile-workspace.css';
import '../design/styles/18-point-of-sale.css';
import '../design/styles/19-form-layout.css';
import '../design/styles/20-formula-picker.css';
import '../design/styles/22-amber-actions.css';
import '../design/styles/23-search-controls.css';
import '../design/styles/24-unified-surfaces.css';
import '../design/styles/25-table-balance.css';
import '../design/styles/26-table-measures.css';
import '../design/styles/27-professional-tabs.css';
import '../design/styles/28-icon-depth.css';
import '../design/styles/29-standard-tabs.css';
import '../design/styles/30-lab-requirements.css';
import '../design/styles/31-lab-readiness.css';
import '../design/styles/32-standard-headers.css';
import '../design/styles/33-category-strip.css';
import '../design/styles/34-modal-close.css';
import '../design/styles/35-header-icon-contract.css';
import '../design/styles/36-semantic-actions.css';
import '../design/styles/37-table-actions.css';
import '../design/styles/38-reference-buttons.css';
import '../design/styles/39-colored-tab-edges.css';
import '../design/styles/40-production-table.css';
import '../design/styles/41-production-workflow.css';
import '../design/styles/41-production-workflow-2.css';
import '../design/styles/41-production-workflow-3.css';
import '../design/styles/41-production-workflow-4.css';
import '../design/styles/41-production-workflow-5.css';
import '../design/styles/41-production-workflow-6.css';
import '../design/styles/41-production-workflow-7.css';
import '../design/styles/42-form-motion.css';
import '../design/styles/21-typography.css';
import '../design/styles/43-no-truncation.css';
import '../design/styles/44-audit-fixes.css';
import '../design/styles/45-compact-header.css';
import '../design/styles/46-organized-tables.css';
import '../design/styles/47-compact-tabs.css';
import '../design/styles/48-comprehensive-organization.css';
import '../design/styles/49-action-buttons-wide.css';
import '../design/styles/50-segmented-toggle.css';
import '../design/styles/51-warehouse-hub.css';
import '../design/styles/52-horizontal-tables.css';
import '../design/styles/53-smart-tables.css';
import '../design/styles/54-section-home.css';
import '../design/styles/55-table-polish.css';
import '../design/styles/56-header-first-tabs.css';
import '../design/styles/57-stable-images-notifications.css';
import '../design/styles/58-desktop-performance.css';
import '../design/styles/59-inpage-tabs.css';
import '../design/styles/60-compact-actions.css';
import '../design/styles/61-supplier-hover.css';
import '../design/styles/62-columns-subsection-color.css';
import '../design/styles/63-phone-like-desktop.css';
import '../design/styles/65-qa-fixes.css';
import '../design/styles/66-dropdown-arrows.css';
import '../design/styles/68-formula-lab-system.css';
import '../design/styles/69-central-batch3.css';
import '../design/styles/70-welcome-card.css';
import '../design/styles/71-warehouse-central.css';
import '../design/styles/72-commercial-central.css';
import '../design/styles/73-accounts-settings-central.css';
import '../design/styles/74-verified-visual-fixes.css';
import '../design/styles/75-central-popup-unify.css';
import '../design/styles/76-visual-audit.css';
import '../design/styles/77-route-audit.css';
import '../design/styles/78-detergents-audit.css';
import '../design/styles/79-sections-audit.css';
import '../design/styles/80-global-audit.css';
import '../design/styles/81-central-color-system.css';
import '../design/styles/82-subsection-audit.css';
/* طبقة النظام الواحدة — آخر ملف دائمًا: بترسم شكل كل مكوّن من tokens.css،
   فكل صفحة قديمة أو جديدة بتاخد نفس الشكل تلقائيًا. */
import AppShell from '@/components/shell/AppShell';
import { SettingsProvider } from '@/components/providers/SettingsProvider';
import { DesignProvider } from '@/components/providers/DesignProvider';
import { ControlProvider } from '@/design/control/ControlProvider';
import ToastProvider from '@/design/primitives/feedback/Toast';
import ClientVersionSync from '@/components/providers/ClientVersionSync';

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
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  return (
    <html lang="ar" dir="rtl" data-section-theming="on" data-bravo-display-mode="desktop-phone" suppressHydrationWarning>
      {staticDemo && <head>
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
