import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import { readFileSync } from "node:fs";

/**
 * ============================================================
 *  النظام الصارم الموحّد لعرض الأرقام والعملات ووحدات القياس
 * ============================================================
 *  أي رقم أو مبلغ أو وحدة قياس في البرنامج لازم يمر عبر @/lib/display-format
 *  (formatNumber / formatMoney / formatQty / formatPercent / unitSymbol / currencySymbol)
 *  الممنوع منعاً باتاً في العرض:
 *    - toFixed / toPrecision / toExponential        (تجاوز إعدادات الأرقام)
 *    - toLocaleString                              (تجاوز إعدادات الأرقام)
 *    - Intl.NumberFormat                           (تجاوز إعدادات الأرقام)
 *    - كتابة رمز أو اسم عملة يدوياً (ج.م / جنيه / دولار …)
 *  المسموح: داخل src/lib/display-format و src/lib/number-format فقط (نواة النظام)
 *            و src/app/api (قيم تُرسل للتخزين يجب أن تكون لاتينية)
 */
const DISPLAY_SELECTORS = [
  {
    selector: "CallExpression[callee.property.name='toFixed']",
    message:
      "ممنوع toFixed في العرض — استخدم formatNumber من @/lib/display-format ليحترم إعدادات الأرقام.",
  },
  {
    selector: "CallExpression[callee.property.name='toPrecision']",
    message: "ممنوع toPrecision في العرض — استخدم formatNumber من @/lib/display-format.",
  },
  {
    selector: "CallExpression[callee.property.name='toExponential']",
    message: "ممنوع toExponential في العرض — استخدم formatNumber من @/lib/display-format.",
  },
  {
    selector: "CallExpression[callee.property.name='toLocaleString']",
    message:
      "ممنوع toLocaleString في العرض — استخدم formatNumber من @/lib/display-format ليحترم إعدادات الأرقام.",
  },
  {
    selector: "NewExpression[callee.name='Intl.NumberFormat']",
    message: "ممنوع Intl.NumberFormat — استخدم formatNumber من @/lib/display-format.",
  },
  {
    selector:
      "Literal[value=/^\\s*(ج\\.م\\.?|جنيه( المصري)?|ريال|دولار|درهم|فرنك|دينار|يورو|-pound)\\s*(\\/\\s*(كجم|جم|لتر|طن|قطعة|وحدة))?\\s*$/u]",
    message:
      "ممنوع كتابة رمز/اسم عملة يدوياً — استخدم currencySymbol() أو formatMoney() من @/lib/display-format.",
  },
];

const DISPLAY_GUARD = {
  files: ["src/**/*.ts", "src/**/*.tsx"],
  ignores: [
    "src/lib/display-format.ts",
    "src/lib/number-format.ts",
    "src/lib/currencies.ts",
    "src/lib/measurement-units.ts",
    "src/app/api/**",
    "src/db/**",
  ],
  rules: {
    "no-restricted-syntax": ["error", ...DISPLAY_SELECTORS],
  },
};

/**
 * ============================================================
 *  بوابة أسطح التصميم (Design Surfaces Guard)
 * ============================================================
 *  أي ملف غير مسجَّل في scripts/design-surfaces.json (أي ملف جديد أو ملف
 *  تم ترحيله بالكامل) يُمنع فيه:
 *    - عناصر HTML خام: input/select/textarea/button/table/tr/td/th…
 *    - style={{ … }} السطرية
 *    - ألوان hex/rgba مكتوبة يدويًا
 *    - fontFamily داخل كائن نمط
 *  الملفات القديمة المسجَّلة في الميزانية تبقى مسموحة حتى تُرحَّل، ثم
 *  يصبح هذا القيد ساريًا عليها تلقائيًا بمجرد خروجها من الميزانية.
 *  الطبقة المركزية src/design/** هي المكان الوحيد المسموح للأنماط.
 */
const designBudget = JSON.parse(
  readFileSync(new URL("./scripts/design-surfaces.json", import.meta.url), "utf8"),
);
const budgetedFiles = Object.keys(designBudget.files ?? {}).map((file) =>
  file.replaceAll("[", "\\[").replaceAll("]", "\\]"),
);

const RAW_TAGS = ["input", "select", "textarea", "button", "table", "thead", "tbody", "tr", "th", "td"];

const SURFACE_SELECTORS = [
  ...RAW_TAGS.map((tag) => ({
    selector: `JSXOpeningElement[name.name='${tag}']`,
    message: `ممنوع <${tag}> خام — استخدم مكوّنات src/design/primitives (Field/TextField/Table/Button…).`,
  })),
  {
    selector: "JSXAttribute[name.name='style']:not([value.expression.callee.name='moduleCssVars'])",
    message: "ممنوع style={{ … }} في الشاشات — استخدم كلاسات/توكنز من src/design (أو moduleCssVars للون القسم).",
  },
  {
    selector: "Property[key.name='fontFamily']",
    message: "ممنوع تحديد fontFamily يدويًا — الخط موحّد عبر --font-ar / --font-en.",
  },
  {
    selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b/]",
    message: "ممنوع لون hex مكتوب يدويًا — استخدم توكنز أو --sc.",
  },
  {
    selector: "TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b/]",
    message: "ممنوع لون hex مكتوب يدويًا — استخدم توكنز أو --sc.",
  },
];

const DESIGN_SURFACES_GUARD = {
  files: ["src/**/*.ts", "src/**/*.tsx"],
  ignores: [
    // الطبقة المركزية هي المكان الوحيد المسموح للأنماط.
    // shell/ هي طبقة الهيكل الموحّدة (شعار/طي/خروج/تنقل سفلي/هيدر) — تنقل
    // أنماط السايدبارات القديمة إلى مصدر واحد، فتُعامل معاملة src/design.
    "src/design/**",
    "src/components/shell/**",
    // التنفيذات المرجعية الوحيدة (يُستهلك محتواها عبر src/design).
    "src/lib/pricing-deck.ts",
    // نواة العرض والأرقام (قواعد DISPLAY_GUARD فقط).
    "src/lib/display-format.ts",
    "src/lib/number-format.ts",
    "src/lib/currencies.ts",
    "src/lib/measurement-units.ts",
    "src/app/api/**",
    "src/db/**",
    ...budgetedFiles,
  ],
  rules: {
    "no-restricted-syntax": ["error", ...DISPLAY_SELECTORS, ...SURFACE_SELECTORS],
  },
};

/**
 * ============================================================
 *  استثناءات مبرَّرة (ليست تخفيفًا عامًا)
 * ============================================================
 *  1) PREVIEW_SURFACES: شاشات «عرض» بطبيعتها — معرض نظام التصميم
 *     وأقسام معاينة الشكل في الإعدادات. تعرض قيمًا خامًا (لوحة ألوان،
 *     جدول تجريبي، مربع نص توضيحي) بقصد. تبقى عليها قواعد النصوص
 *     والعملات (DISPLAY_SELECTORS) لأنها تعرض أرقامًا حقيقية.
 *  2) DOMAIN_MATH: دوال رياضية/تحكم لا تعرض نصوصًا — التقادم المالي
 *     (toFixed للتقريب) ومحرك الخطوط (fontFamily وظيفته الأساسية).
 *  3) LEGACY_HOOK_DEBT: مواضع React قديمة تُزامن State داخل effect.
 *     خُفِّضت إلى «تحذير» بدل الخطأ حتى تُعاد كتابتها على دفعات،
 *     دون أن تمنع البناء. أي ملف جديد لا يستفيد من هذا الاستثناء.
 */
const PREVIEW_SURFACES = {
  files: [
    'src/components/design-system/**',
    'src/components/settings/*Section.tsx',
  ],
  rules: {
    // تُبقي قواعد عرض الأرقام والعملات، وتلغي قواعد «الأسطح» فقط.
    'no-restricted-syntax': ['error', ...DISPLAY_SELECTORS],
  },
};

const DOMAIN_MATH = {
  files: ['src/lib/accounting-aging.ts', 'src/lib/style-controls.ts'],
  rules: { 'no-restricted-syntax': 'off' },
};

const LEGACY_HOOK_DEBT = {
  files: [
    'src/components/shell/TabsDock.tsx',
    'src/components/sections/DateField.tsx',
    'src/components/sections/ManualEntryModal.tsx',
    'src/components/sections/OpeningBalancesModal.tsx',
      'src/components/sections/views/AgingView.tsx',
    'src/components/sections/views/BalanceSheetView.tsx',
    'src/components/sections/views/IncomeStatementView.tsx',
    'src/components/sections/views/JournalView.tsx',
    'src/components/sections/views/LedgerView.tsx',
    'src/components/sections/views/PackagingView.tsx',
    'src/components/sections/views/TrialBalanceView.tsx',
    'src/components/settings/ColorSourceSection.tsx',
  ],
  rules: { 'react-hooks/set-state-in-effect': 'warn' },
};

export default defineConfig([
  // Keep the starter on the flat config export that actually runs under the pinned ESLint/Next toolchain.
  ...nextCoreWebVitals,
  DISPLAY_GUARD,
  DESIGN_SURFACES_GUARD,
  PREVIEW_SURFACES,
  DOMAIN_MATH,
  LEGACY_HOOK_DEBT,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // مجلدات البناء/التحقق الكاملة (مكررات مولّدة، لا يجب فحصها)
    ".next-build/**",
    ".next-verify/**",
    ".next-runtime-verify-*/**",
    ".next-verify-*/**",
    // مخرجات بناء المعاينة الحية (preview-blue/green) — مكررات مولّدة من المصدر
    ".cache/**",
    // مولّدة ومصادر خارجية (لا تُلَنَت)
    "desktop-resources/**",
    ".playwright-mcp/**",
    "test-results/**",
    "playwright-report/**",
    "coverage/**",
    "dist-desktop/**",
    // مجلدات مولّدة/مؤقتاً خارج نطاق الكود
    "image-search/**",
    "logs/**",
    "node_modules/**",
  ]),
]);
