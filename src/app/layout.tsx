import type { Metadata, Viewport } from 'next';
/* ═══ نظام التصميم الواحد ═══
   1) palette.css : كل قيمة خام (لون/ظل) في البرنامج — توكنات --p-*
   2) tokens.css  : توكنات النظام الدلالية --sys-* / --ui-*
   أي ملف بعد كده بيقرأ منهم بس. الحارس design-guard بيمنع أي قيمة خام برّاهم. */
import '../design/system/palette.css';
import '../design/system/scale.css';
import '../design/system/tokens.css';
import '../design/system/home-welcome.css';
import '../design/system/home-areas.css';
import '../design/system/stat-row.css';
import '../design/system/page-tabs.css';
import '../design/system/drawer-layer.css';
import '../design/system/danger-buttons.css';
import '../design/system/form-card.css';
import '../design/system/card-edges.css';
import '../design/system/header-row.css';
/* المصدر الوحيد للقيم الافتراضية لـ --ds-* — يُحمّل أولًا قبل بقية الطبقات. */
import '../design/spacing.css';
import '../design/radius-controls.css';
import '../design/cards.css';
import '../design/gradients.css';
import '../design/tokens.css';
/* طبقة الأساسات: المقياس والمسافات و z-index — ثابتة لا تتغيّر مع الثيم. */
import '../design/foundations.css';
/* مصادر الخطوط المستقلة: لغات ثلاثة، كل ملف يغيّر خطه على مستوى البرنامج كله. */
import '../design/fonts/arabic.css';
import '../design/fonts/english.css';
import '../design/fonts/french.css';
import './globals/01-theme-tokens.css';
import './globals/02-typography-buttons-cards.css';
import './globals/03-toasts-badges.css';
import './globals/04-tables-stats-shell.css';
import './globals/05-overlays-cards.css';
import './globals/06-states-utilities.css';
import './globals/07-layout-spacing-colors.css';
import './globals/08-forms-dropdowns-details.css';
import './globals/09-suppliers-formulas.css';
import './globals/10-raw-materials-lab.css';
import './globals/11-pricing.css';
import './globals/12-hover-unified.css';
import './globals/13-pricing-result-sidebar.css';
import './globals/14-raw-materials-fixes.css';
import './globals/15-template-gallery-fields.css';
import './globals/16-form-tinted-quality.css';
import './globals/legacy-formula-lab.css';
import './globals/17-pricing-wizard.css';
import './globals/18-responsive-scrollbars.css';
import './globals/19-purchases-notes.css';
import './design-overrides.css';
/* حالات المرور/الوقوف المركزية للمكوّنات — تقرأ --ds-* من tokens.css. */
import '../design/motion/motion-01.css';
import '../design/motion/motion-02.css';
import '../design/motion/motion-03.css';
import '../design/motion/motion-04.css';
import '../design/motion/motion-05.css';
/* الطبقة الموحّدة للجداول (RTL) — لازم تبقى آخر ملف عشان تبني فوق البقع القديمة */
import './tables.css';
/* طبقة شاشات التصنيع — التوسيط وملخّص الطلبية وجداول البيان */
import './production.css';
/* طبقة شاشة العبوات — العرض الشبكي (البطاقات) ونافذة التفاصيل */
import './packaging.css';
/* أنماط المكوّنات المركّزة الجديدة (Textarea/ColorField/Chips/Tooltip/FilterBar/…) — آخر ملف
   حتى تفوز أنماطها على قواعد .input القديمة، وحالات hover تبقى في motion.css. */
import '../design/components/components-01.css';
import '../design/components/components-02.css';
import '../design/components/components-03.css';
import '../design/components/components-04.css';
import '../design/components/components-05.css';
import '../design/components/components-06.css';
import '../design/components/components-07.css';
import '../design/components/components-08.css';
import '../design/palette/palette-01.css';
import '../design/palette/palette-02.css';
import '../design/palette/palette-03.css';
import '../design/palette/palette-04.css';
import '../design/palette/palette-05.css';
import '../design/palette/palette-06.css';
import '../design/palette/palette-07.css';
import '../design/screens/formula-lab.css';
import '../design/screens/formula-tables.css';
import '../design/screens/formula-form.css';
import '../design/screens/formula-detail.css';
/* معرض تصاميم فلتر الأقسام (10 تصاميم بصور واضحة لكل قسم) */
import '../design/screens/category-filter-gallery.css';
import '../design/extracted.css';
/* المصدر المركزي لشكل كروت الفورمات وحوافها — يُحمّل قبل طبقة الشارات
   عشان الشارات والأزرار تاخد حالتها الموحّدة من المصدر الأخير. */
import '../design/form-surface.css';
/* الطبقة الموحّدة لكل الشارات والوسوم — آخر ملف عشان تفوز على كل الاستثناءات
   القديمة (الجداول/المختبر/المواد الخام) بشكل واحد وتأثير واحد. */
import '../design/badge-unified.css';
/* لمعان شارات العملات — طبقة جديدة تُحمّل بعد الشارات ومفاتيحها من التحكم المركزي. */
import '../design/currency-gleam.css';
/* الملف الوحيد لكل الأرقام: خط/وزن/تباعد واحد يُحمّل بعد طبقة الشارات مباشرة. */
import '../design/numbers.css';
/* المصدر الوحيد لشكل وتأثيرات كل أشرطة التمرير — آخر ملف عشان يفوز على أي قاعدة قديمة. */
import '../design/scrollbar-unified.css';
/* المصدر الوحيد لهندسة المقاسات (سايدبار/محتوى/هيدر/شبكات/جداول) — يُحمّل آخرًا دائمًا. */
import './responsive/responsive-01.css';
import './responsive/responsive-02.css';
import './responsive/responsive-03.css';
import './responsive/responsive-04.css';
import './responsive/responsive-05.css';
import './responsive/responsive-06.css';
import './responsive/responsive-07.css';
import '../design/button-scale.css';
import '../design/style-controls.css';
import '../design/section-gap.css';
import '../design/button-field-own-colour.css';
import '../design/tables-standard.css';
import '../design/unify-batch-a.css';
import '../design/money.css';
import '../design/notifications.css';
import '../design/design-system-card.css';
import '../design/theme-cards.css';
import '../design/button-icon.css';
import '../design/mobile/phone-ui.css';
/* نظام الفورم الواحد: كارت وبانر القسم، أيقونة الحقل، عنصر التحكم، المساعدة،
   صف الأزرار وشريحة التقدّم — آخر ملف ستايل عشان يفوز على القواعد القديمة. */
import '../design/system/form-system.css';
/* نظام الأزرار الواحد — آخر طبقة: ارتفاع واستدارة وخط ورقاقة أيقونة وحالات
   (خامل/وقوف/ضغط/تركيز/تعطيل) لكل الأزرار، وأزرار الخطر حمرا بالكامل.
   لا يمس صف أزرار الترويسة العلوية (header-row.css). */
import '../design/system/buttons-unified.css';
/* محرك التحكم المركزي: طبقة ألوان الأقسام وشاشة الإعدادات — آخر طبقة بصرية. */
import '../design/system/control/control.css';
/* جسر التحكم المركزي: سمات data-* بتتحول لتأثير فعلي في كل الشاشات
   (كثافة/اتساع/توضيح نصوص/حركة/تثبيت رؤوس) — بعد control.css مباشرة. */
import '../design/system/control/bridge.css';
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
  return (
    <html lang="ar" dir="rtl" data-section-theming="on" data-ambient="on" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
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
