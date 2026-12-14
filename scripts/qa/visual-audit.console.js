/**
 * فحص بصري/وظيفي لصفحة واحدة — يُلصق في Console المتصفح.
 *
 * الطريقة الأسرع: افتح  /qa/audit.html  (فحص 12 صفحة × 3 مقاسات تلقائيًا).
 * أما هذا الملف فيفحص الصفحة المفتوحة فقط، ويُفيد في تقصّي مشكلة صفحة بعينها.
 *
 * الاستخدام:
 *   DevTools → Console → الصق الملف → Enter
 *   النتائج تتراكم في localStorage عبر المقاسات: __bravoQa.report() / __bravoQa.clear()
 *
 * المحرّك نفسه موجود مرة واحدة في public/qa/audit-engine.js (لا تكرار للمنطق).
 */
(async () => {
  const KEY = 'bravo-qa-sessions';
  const loadEngine = async () => {
    if (window.__BRAVO_AUDIT__) return window.__BRAVO_AUDIT__;
    const res = await fetch('/qa/audit-engine.js?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error(`تعذّر تحميل محرّك الفحص (HTTP ${res.status})`);
    new Function(await res.text())();
    if (!window.__BRAVO_AUDIT__) throw new Error('المحرّك لم يُسجّل نفسه');
    return window.__BRAVO_AUDIT__;
  };

  let audit;
  try {
    audit = await loadEngine();
  } catch (error) {
    console.error('✖ ' + error.message + ' — تأكد إنك على أصل التطبيق (localhost:3000).');
    return;
  }

  const report = audit();
  report.at = new Date().toISOString();

  const sessions = (() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '[]');
    } catch {
      return [];
    }
  })();
  const fresh = sessions.filter((s) => !(s.url === report.url && s.viewport === report.viewport));
  fresh.push(report);
  localStorage.setItem(KEY, JSON.stringify(fresh.slice(-80)));

  const tag = `BRAVO QA · ${report.url} · ${report.viewport}`;
  if (report.issues.length === 0) {
    console.log(`%c✓ ${tag} — سليمة (${report.rules} قاعدة CSS)`, 'color:#16a34a;font-weight:700');
  } else {
    console.log(`%c${tag} — ${report.issues.length} ملاحظة (${report.rules} قاعدة CSS)`, 'color:#f59e0b;font-weight:700');
    for (const issue of report.issues) {
      const color = issue.severity === 'حرج' ? '#dc2626' : issue.severity === 'تحذير' ? '#f59e0b' : '#64748b';
      console.log(`%c${issue.severity}%c ${issue.type}: ${issue.message}`, `color:${color};font-weight:700`, 'color:inherit');
      if (issue.sample) console.log('   ', issue.sample);
    }
  }

  window.__bravoQa = {
    report() {
      const all = JSON.parse(localStorage.getItem(KEY) || '[]');
      const clean = all.filter((s) => s.issues.length === 0).length;
      console.log(`%c${all.length} جلسة · ${clean} سليمة · ${all.length - clean} بها ملاحظات`, 'font-weight:700');
      console.table(
        all.map((s) => ({
          الصفحة: s.url,
          المقاس: s.viewport,
          'CSS rules': s.rules,
          ملاحظات: s.issues.length,
          حرج: s.issues.filter((i) => i.severity === 'حرج').length,
          الأهم: s.issues.filter((i) => i.severity === 'حرج').map((i) => i.message).join(' · ') || '—',
        }))
      );
      if (typeof copy === 'function') copy(JSON.stringify(all, null, 2));
      return all;
    },
    clear() {
      localStorage.removeItem(KEY);
      console.log('%cتم مسح النتائج', 'color:#dc2626;font-weight:700');
    },
  };

  console.log('بدّل المقاس وأعد اللصق. التجميع: %c__bravoQa.report()', 'color:#2563eb;font-weight:700');
  return report;
})();
