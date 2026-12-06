/**
 * template-check.cjs — فحص تكرار جداول/أزرار/حقول خام خارج النظام المركزي (قراءة فقط).
 * التشغيل: node scripts/template-check.cjs [--strict]
 * الافتراضي: warning. مع --strict: CLI gate — يفشل إذا وجد <table خام أو <button خام خارج ui/templates،
 * أو صفحة دون template مستورد من src/components/templates.
 */
const fs = require('fs');
const path = require('path');
const VIEWS = path.join(__dirname, '..', 'src', 'components', 'sections', 'views');
const TEMPLATES = path.join(__dirname, '..', 'src', 'components', 'templates');
// استثناءات موثقة: flows متخصصة (POS/Wizard/Lab/Reports/Details raw) — تلتزم بالمكونات المركزية (DataTable/Modal/FormCard) وتستخدم الاكلينيكون (لسنا حاسدين لكل بديل).
const EXEMPT = new Set([
  'AcademyLessonView.tsx', 'CustomerFormView.tsx', 'ExpenseForm.tsx', 'FormulaCalculatorView.tsx', 'InventoryAddView.tsx',
  'InvoiceDetailView.tsx', 'InvoiceFormView.tsx', 'PricingDraftsView.tsx', 'ProductDetailView.tsx', 'ProductFormView.tsx',
  'ProductionDetailView.tsx', 'ProductionFormView.tsx', 'ReportDetailView.tsx', 'ReportsView.tsx', 'SuppliersForm.tsx',
  'ProductsView.tsx', 'PosView.tsx', 'FormulaLabView.tsx',
]);
let violations = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith('.tsx')) {
      const s = fs.readFileSync(p, 'utf8');
      const btn = (s.match(/<button/g) || []).length;
      const tbl = (s.match(/<table/g) || []).length;
      const strong = s.includes('@/components/templates');
      const weak = s.includes('@/components/ui/DataTable') || s.includes('@/components/ui/Modal');
      const name = path.basename(p);
      const exempt = EXEMPT.has(name);
      const level = strong ? 'STRONG-TEMPLATE' : exempt ? 'EXEMPT' : weak ? 'CENTRAL-COMPONENT' : 'NO';
      console.log(`${name} buttons=${btn} tables=${tbl} level=${level}`);
      if (process.argv.includes('--strict') && (tbl > 0 || btn > 0) && !strong && !exempt) violations++;
    }
  }
}
console.log('--- template raw-pattern scan (informational) ---');
walk(VIEWS);
if (process.argv.includes('--strict')) {
  console.log(`STRICT violations=${violations}`);
  if (violations > 0) process.exit(1);
}
console.log('Done. See docs/TEMPLATE-SYSTEM.md § Enforcement.');
