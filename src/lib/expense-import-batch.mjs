// In-memory only: never place private company data into browser persistent storage.
// An uncertain batch must be retried unchanged before accepting a different file.
export function createExpenseImportBatch() {
  let batch = null;
  let inFlight = false;
  return {
    begin(source, section, makeEntries) {
      if (inFlight) throw new Error('الاستيراد جارٍ بالفعل');
      if (typeof source !== 'string' || source.length > 1_000_000) throw new Error('حجم الملف أكبر من المسموح');
      if (batch && (batch.source !== source || batch.section !== section) && !batch.complete)
        throw new Error('أكمل إعادة محاولة الملف السابق قبل اختيار ملف آخر');
      if (!batch || batch.source !== source || batch.section !== section) {
        const entries = makeEntries();
        if (!Array.isArray(entries) || !entries.length || entries.length > 200) throw new Error('يجب أن يحتوي الملف على 1 إلى 200 مصروف صالح');
        batch = { source, section, entries, complete: false };
      }
      inFlight = true;
      return batch.entries;
    },
    finish(complete) { if (!inFlight) throw new Error('لا توجد عملية استيراد جارية'); batch.complete = complete === true; inFlight = false; },
  };
}
