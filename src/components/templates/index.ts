/**
 * الباب الواحد لقوالب الشاشات — أي وظيفة جديدة تستورد قالبها من هنا.
 * القوالب نفسها في ملفاتها الأصلية؛ هذا الملف إعادة تصدير فقط، صفر تغيير بصري.
 */
export { default as ListPageTemplate } from './ListPageTemplate';
export { default as FinancialPageTemplate, InventoryPageTemplate } from './DomainTemplates';
export { DashboardTemplate, SettingsTemplate } from './DashboardTemplate';
export { FormPageTemplate, DetailPageTemplate, SettingsPageTemplate } from './PageArchetypes';
export { default as StandardTemplate } from './FormTemplates';
