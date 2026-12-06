/** إعدادات طباعة الفاتورة — مفتاح واحد في جدول settings، يقرأه صفحة الطباعة ويكتبه قسم الإعدادات. */
export const INVOICE_PRINT_SETTING_KEY = 'invoice.print';

export interface InvoicePrintSettings {
  /** نص الملاحظات الافتراضي حين لا تحمل الفاتورة ملاحظة */
  defaultNote: string;
  showTerms: boolean;
  showSignatures: boolean;
}

export const DEFAULT_INVOICE_PRINT_SETTINGS: InvoicePrintSettings = {
  defaultNote: 'شكرًا لثقتكم — نعتز بتعاملكم معنا دائمًا.',
  showTerms: true,
  showSignatures: true,
};

export function normalizeInvoicePrintSettings(raw: unknown): InvoicePrintSettings {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<InvoicePrintSettings>;
  return {
    defaultNote:
      typeof src.defaultNote === 'string'
        ? src.defaultNote.slice(0, 300)
        : DEFAULT_INVOICE_PRINT_SETTINGS.defaultNote,
    showTerms: typeof src.showTerms === 'boolean' ? src.showTerms : DEFAULT_INVOICE_PRINT_SETTINGS.showTerms,
    showSignatures:
      typeof src.showSignatures === 'boolean' ? src.showSignatures : DEFAULT_INVOICE_PRINT_SETTINGS.showSignatures,
  };
}
