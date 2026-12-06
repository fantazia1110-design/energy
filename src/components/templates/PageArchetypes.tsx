'use client';

import React from 'react';
import StandardTemplate from './FormTemplates';
import { SettingsTemplate } from './DashboardTemplate';

/**
 * أسماء قوالب الصفحات الرسمية (L2) — المرحلة 4.
 *
 * كل archetype هو **واجهة مسماة** فوق قالب موجود ومُختبر بصريًا، لا بنية جديدة:
 *   - Form / Detail   → StandardTemplate (PageHeader + actions + children)
 *   - Settings        → SettingsTemplate (PageHeader + شبكة بطاقات)
 *
 * الفائدة: صفحة جديدة تختار «نوعها» بالاسم بدل ما تبني هيدرها بنفسها،
 * وحارس التغطية (المرحلة 6) يتحقق إنها استخدمت أحد هذه القوالب.
 * أي تعديل في القالب الأساسي ينعكس على كل الأنواع — لا نسخ هنا.
 */

export type StandardPageProps = React.ComponentProps<typeof StandardTemplate>;

/** قالب صفحة الفورم — نفس إخراج StandardTemplate تمامًا. */
export function FormPageTemplate(props: StandardPageProps) {
  return <StandardTemplate {...props} />;
}

/** قالب صفحة العرض/التفاصيل — نفس إخراج StandardTemplate تمامًا. */
export function DetailPageTemplate(props: StandardPageProps) {
  return <StandardTemplate {...props} />;
}

/** قالب صفحة الإعدادات — يعيد تصدير قالب الإعدادات الموجود. */
export const SettingsPageTemplate = SettingsTemplate;

export { SettingsTemplate };
