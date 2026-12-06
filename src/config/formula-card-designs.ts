/**
 * التصميم المعتمد الوحيد لكروت التركيبات — «حقل اللون».
 * لون الكارت والأزرار من لون قسم التركيبة، وكل شارة تحتفظ بلونها وشكلها:
 * القسم بلونه، الحالة بحالتها، الجودة بدرجتها، والكود بهويته.
 * التفاصيل في formula-card-designs.css
 */

export interface FormulaCardDesignDef {
  id: number;
  title: string;
  desc: string;
}

export const FORMULA_CARD_DESIGNS: FormulaCardDesignDef[] = [
  { id: 3, title: 'حقل اللون', desc: 'مساحة لون القسم على اليمين — الشارات الأربع تحت الوصف وأزرار الموقع بلون القسم' },
];

/** مفتاح حفظ التصميم المعتمد (يحفظ الاختيار السابق ويقع تلقائياً على التصميم المعتمد) */
export const FORMULA_CARD_DESIGN_STORAGE_KEY = 'bravo_formula_card_design_v3';

/** حدث يُطلق عند تغيير التصميم عشان كل الصفحات المفتوحة تتحدّث */
export const FORMULA_CARD_DESIGN_EVENT = 'bravo:formula-card-design-changed-v3';

export const DEFAULT_FORMULA_CARD_DESIGN = FORMULA_CARD_DESIGNS[0].id;
