/**
 * مصدر واحد لآلية تنزيل الملفات في التطبيق:
 * Blob → رابط مؤقت → نقرة على <a> → سحب الرابط.
 * لا تحتوي ملفات الأقسام على أي نسخة يدوية من هذه الخطوات.
 */

export interface DownloadOptions {
  /**
   * مهلة سحب الرابط بالملي ثانية. تُستخدم فقط في المواضع التي كانت تؤجّل
   * السحب أصلاً؛ الباقي يُسحب فوراً كما كان.
   */
  revokeDelayMs?: number;
}

/** ينزّل محتوى Blob باسم ملف ونوع MIME محددين. */
export function downloadBlob(
  content: BlobPart[],
  filename: string,
  mime: string,
  options: DownloadOptions = {}
): void {
  const url = URL.createObjectURL(new Blob(content, { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  const { revokeDelayMs = 0 } = options;
  if (revokeDelayMs > 0) {
    setTimeout(() => URL.revokeObjectURL(url), revokeDelayMs);
  } else {
    URL.revokeObjectURL(url);
  }
}

/** ينزّل نصاً (CSV/HTML/JSON جاهز) دون إنشاء Blob في موقع الاستدعاء. */
export function downloadText(
  text: string,
  filename: string,
  mime = 'text/plain;charset=utf-8',
  options?: DownloadOptions
): void {
  downloadBlob([text], filename, mime, options);
}

/** ينزّل قيمة قابلة للتسلسل كملف JSON منسّق. */
export function downloadJson(
  value: unknown,
  filename: string,
  options?: DownloadOptions
): void {
  downloadText(JSON.stringify(value, null, 2), filename, 'application/json', options);
}
