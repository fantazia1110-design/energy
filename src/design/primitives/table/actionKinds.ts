import React from 'react';

export type TableActionKind = 'info' | 'success' | 'edit' | 'danger' | 'secondary';

function actionText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(actionText).join(' ');
  if (React.isValidElement<{children?: React.ReactNode}>(node)) return actionText(node.props.children);
  return '';
}

/** Compatibility resolver for existing row buttons. New TableAction consumers
 * can supply kind explicitly; no per-page color dictionaries are needed. */
export function tableActionKind(label: string | undefined, children?: React.ReactNode): TableActionKind {
  const text = `${label || ''} ${actionText(children)}`;
  if (/حذف|إلغاء|الغاء|رفض|إيقاف|ايقاف|delete|cancel|reject/i.test(text)) return 'danger';
  if (/تعديل|تحرير|edit/i.test(text)) return 'edit';
  if (/دفعة|دفع|سداد|تحصيل|اعتماد|تأكيد|استلام|بدء|إكمال|اكتمال|إتمام|complete|approve|pay|start/i.test(text)) return 'success';
  if (/كشف|طباعة|تحميل|تصدير|فتح|تفاصيل|print|download|statement|open/i.test(text)) return 'info';
  return 'secondary';
}
