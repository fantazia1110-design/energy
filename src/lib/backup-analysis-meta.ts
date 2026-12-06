/**
 * ============================================================================
 * BRAVO Backup — خرائط الترجمة والمناطق (pure, no node imports)
 * ----------------------------------------------------------------------------
 * ترجمة أسماء الوحدات والمكونات إلى مسميات عربية مفهومة «عند توافر ترجمة
 * موثوقة». عند عدم معرفة المسمى تُعرض أسماء الملفات والمسارات كما هي —
 * لا نخترع ترجمة.
 * ============================================================================
 */

/** تسمية منطقة الملف حسب مساره (تصنيف تقني، وليس وصفًا لسبب التعديل). */
export function areaOf(path: string): string {
  const p = String(path || '').replaceAll('\\', '/');
  if (!p) return 'ملفات أخرى';
  if (p.startsWith('src/app/api/backups/')) return 'واجهات API الخاصة بالنسخ الاحتياطية';
  if (p.startsWith('src/app/api/')) return 'واجهات API للتطبيق';
  if (p.startsWith('src/components/settings/')) return 'مكوّنات الإعدادات';
  if (p.startsWith('src/components/')) return 'مكوّنات الواجهة';
  if (p.startsWith('src/lib/')) return 'مكتبات منطق السيرفر والواجهة';
  if (p.startsWith('src/db/')) return 'ملفات قاعدة البيانات (المخطط والهجرات)';
  if (p.startsWith('src/app/')) return 'صفحات الواجهة';
  if (p.startsWith('scripts/')) return 'سكربتات الصيانة والتشغيل';
  if (p.startsWith('docs/')) return 'الوثائق';
  if (p.startsWith('public/icons') || p.startsWith('public/images')) return 'الصور والأيقونات العامة';
  if (p.startsWith('public/')) return 'الملفات العامة';
  if (p.startsWith('electron/')) return 'غلاف سطح المكتب (Electron)';
  if (p.startsWith('e2e/')) return 'اختبارات من الطرف إلى الطرف';
  if (p === 'package.json' || p === 'package-lock.json') return 'إعدادات الاعتمادات والأوامر (package.json)';
  if (/^(next\.config|tsconfig|drizzle\.config|postcss\.config|eslint\.config|\.gitattributes)/.test(p)) return 'ملفات إعداد الجذر';
  return 'ملفات أخرى';
}

/** ترجمة مكوّن/وحدة معروفة — null عند عدم الثقة بالمسمى. */
export function componentLabel(path: string): string | null {
  const p = String(path || '').replaceAll('\\', '/');
  const base = p.split('/').pop() || '';
  const stem = base.replace(/\.(tsx?|mjs|cjs|js|md|json|css|jpg|png|svg|ico|txt|map|d\.ts)$/i, '');
  const KEY: Record<string, string> = {
    'FormulaLabView': 'مختبر التركيبات',
    'SettingsView': 'شاشة الإعدادات',
    'BackupHistoryView': 'سجل التعديلات والنسخ الاحتياطية',
    'CostEntryTables': 'جداول إدخال التكاليف',
    'dev-watch': 'مراقب وضع التطوير (dev-watch)',
    'backup-watch': 'مراقب النسخ الاحتياطية (يدوي)',
    'backup-link-commit': 'ربط الالتزامات بنقاط الاستعادة',
    'backup-core': 'نواة النسخ الاحتياطية',
    'backup-store': 'مخزن النسخ الاحتياطية (قراءة/تحقق)',
    'backup-guard': 'حارس مسارات النسخ الاحتياطية',
    'backup-design': 'وثيقة تصميم النسخ الاحتياطية',
    'backup-restore': 'استرجاع النسخ الاحتياطية',
    'backup-safety': 'لقطة الحماية قبل الاسترجاع',
    'backup-integrity': 'فحص سلامة النسخ الاحتياطية',
    'backup-hub': 'مركز النسخ الاحتياطية',
  };
  if (Object.prototype.hasOwnProperty.call(KEY, stem)) return KEY[stem];
  // ترجمة بعض الوحدات الشائعة داخل مسار المكوّن
  if (p.startsWith('src/components/settings/')) return 'إعدادات النظام — ' + base;
  if (p.startsWith('src/app/api/backups/')) return 'واجهة نسخ احتياطي — ' + p.split('/').slice(4).join('/');
  return null;
}
