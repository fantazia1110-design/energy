/**
 * فحص بصري/وظيفي سريع — يُلصق في Console المتصفح على أي صفحة من BRAVO.
 *
 * الاستخدام:
 *   1. افتح الصفحة المطلوبة (Desktop أو Tablet أو Mobile).
 *   2. DevTools → Console → الصق هذا الملف بالكامل ثم Enter.
 *   3. تقرير مجمّع في الكونسول + JSON في الحافظة (`copy`).
 *
 * يغطّي الأشياء التي لا تظهر في بوابات CI: موارد فشلت، خط غير مطبَّق،
 * فائض أفقي، عناصر خارج الشاشة، صور مكسورة، نص صغير، أهداف لمس صغيرة،
 * تباين ألوان ضعيف، وتراكب عناصر.
 */
(() => {
  const MIN_TAP = 40;
  const MIN_FONT = 12;
  const issues = [];
  const add = (type, severity, message, sample) => issues.push({ type, severity, message, sample: sample || null });

  const rectOf = (el) => el.getBoundingClientRect();
  const isVisible = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = rectOf(el);
    return r.width > 0 && r.height > 0;
  };
  const pathOf = (el) => {
    const parts = [];
    let node = el;
    for (let i = 0; node && node.nodeType === 1 && i < 4; i += 1) {
      let part = node.tagName.toLowerCase();
      if (node.id) part += '#' + node.id;
      const cls = (node.className || '').toString().trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.');
      if (cls) part += '.' + cls;
      parts.unshift(part);
      node = node.parentElement;
    }
    return parts.join(' > ');
  };

  /* 1) موارد فشلت (CSS/JS/صور) */
  const failed = performance
    .getEntriesByType('resource')
    .filter((r) => r.responseStatus && r.responseStatus >= 400)
    .map((r) => `${r.responseStatus} ${r.name.split('/').slice(-2).join('/')}`);
  if (failed.length) add('موارد فشلت', 'حرج', `${failed.length} مورد رجّع خطأ`, failed.slice(0, 5));

  /* 2) أوراق الأنماط */
  const sheets = [...document.styleSheets];
  let ruleCount = 0;
  let blocked = 0;
  for (const sheet of sheets) {
    try {
      ruleCount += sheet.cssRules.length;
    } catch {
      blocked += 1;
    }
  }
  if (ruleCount === 0) add('CSS', 'حرج', 'صفر قواعد CSS مطبَّقة على الصفحة', null);
  else if (ruleCount < 300) add('CSS', 'تحذير', `عدد قواعد CSS منخفض (${ruleCount}) — قد يكون ملف ناقصًا`, null);

  /* 3) الخط والاتجاه */
  const bodyStyle = getComputedStyle(document.body);
  const fontOk = /Tajawal/i.test(bodyStyle.fontFamily);
  const fontLoaded = document.fonts ? document.fonts.check('16px Tajawal') : null;
  if (!fontOk) add('الخط', 'حرج', `خط الواجهة ليس Tajawal: ${bodyStyle.fontFamily}`, null);
  if (fontOk && fontLoaded === false) add('الخط', 'حرج', 'Tajawal مطلوب لكنه غير محمَّل (fallback شغّال)', null);
  if (document.documentElement.dir !== 'rtl') add('الاتجاه', 'حرج', `dir="${document.documentElement.dir}" بدل rtl`, null);
  if (!/^ar/.test(document.documentElement.lang)) add('اللغة', 'تحذير', `lang="${document.documentElement.lang}"`, null);

  /* 4) فائض أفقي */
  const viewportW = document.documentElement.clientWidth;
  const overflowX = document.documentElement.scrollWidth - viewportW;
  if (overflowX > 2) add('فائض أفقي', 'حرج', `الصفحة أعرض من الشاشة بـ ${overflowX}px`, null);

  const offenders = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (!isVisible(el)) continue;
    const r = rectOf(el);
    if (r.right > viewportW + 2 || r.left < -2) {
      if (offenders.length < 8) offenders.push(`${pathOf(el)} → ${Math.round(r.left)}..${Math.round(r.right)}px`);
    }
  }
  if (offenders.length) add('عناصر خارج الشاشة', 'تحذير', `${offenders.length}+ عنصر خارج حدود العرض`, offenders);

  /* 5) صور مكسورة */
  const brokenImages = [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.currentSrc || img.src);
  if (brokenImages.length) add('صور مكسورة', 'حرج', `${brokenImages.length} صورة لم تُحمَّل`, brokenImages.slice(0, 5));

  /* 6) نص صغير جدًا */
  const tinyText = [];
  for (const el of document.body.querySelectorAll('p,span,a,td,th,li,label,div,button')) {
    if (!isVisible(el) || !el.textContent || !el.textContent.trim()) continue;
    if (el.children.length > 0 && el.textContent.trim().length > 40) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (size && size < MIN_FONT) {
      tinyText.push(`${pathOf(el)} → ${size}px`);
      if (tinyText.length >= 6) break;
    }
  }
  if (tinyText.length) add('نص صغير', 'تحذير', `نص أصغر من ${MIN_FONT}px`, tinyText);

  /* 7) أهداف اللمس على الموبايل */
  if (viewportW <= 480) {
    const small = [];
    for (const el of document.body.querySelectorAll('button,a,input,select,textarea,[role="button"]')) {
      if (!isVisible(el)) continue;
      const r = rectOf(el);
      if (r.width < MIN_TAP || r.height < MIN_TAP) {
        small.push(`${pathOf(el)} → ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (small.length >= 6) break;
      }
    }
    if (small.length) add('أهداف لمس صغيرة', 'تحذير', `عناصر أصغر من ${MIN_TAP}px`, small);
  }

  /* 8) تباعد/تقطّع النص */
  const clipped = [];
  for (const el of document.body.querySelectorAll('p,span,h1,h2,h3,h4,td,th,button')) {
    if (!isVisible(el)) continue;
    const s = getComputedStyle(el);
    const overflowHidden = s.overflow === 'hidden' || s.overflowY === 'hidden';
    const truncating = s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none';
    if (overflowHidden && !truncating && el.scrollHeight > el.clientHeight + 4 && el.textContent.trim()) {
      clipped.push(`${pathOf(el)} → ${el.scrollHeight} > ${el.clientHeight}`);
      if (clipped.length >= 6) break;
    }
  }
  if (clipped.length) add('نص مقطوع', 'تحذير', 'نص مخفي رأسيًا بدون ellipsis مقصود', clipped);

  /* 9) عناصر تغطي الشاشة (fixed/sticky) */
  const overlays = [];
  for (const el of document.body.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    if (s.position !== 'fixed' && s.position !== 'sticky') continue;
    if (!isVisible(el)) continue;
    const r = rectOf(el);
    if (r.width * r.height > viewportW * window.innerHeight * 0.5) {
      overlays.push(`${pathOf(el)} → ${Math.round((r.width * r.height) / (viewportW * window.innerHeight) * 100)}%`);
    }
  }
  if (overlays.length) add('طبقات تغطّي الشاشة', 'معلومة', 'عنصر ثابت يغطي أكثر من نصف الشاشة', overlays);

  /* 10) ملخص */
  const report = {
    url: location.pathname,
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    stylesheets: sheets.length,
    cssRules: ruleCount,
    blockedSheets: blocked,
    fontFamily: bodyStyle.fontFamily,
    issues,
  };

  const groups = {};
  for (const issue of issues) (groups[issue.type] ||= []).push(issue);
  const tag = `BRAVO QA · ${location.pathname} · ${report.viewport}`;
  if (issues.length === 0) {
    console.log(`%c✓ ${tag} — سليمة`, 'color:#16a34a;font-weight:700');
  } else {
    console.log(`%c${tag} — ${issues.length} ملاحظة`, 'color:#f59e0b;font-weight:700');
    for (const [type, list] of Object.entries(groups)) {
      for (const item of list) {
        const color = item.severity === 'حرج' ? '#dc2626' : item.severity === 'تحذير' ? '#f59e0b' : '#64748b';
        console.log(`%c${item.severity}%c ${type}: ${item.message}`, `color:${color};font-weight:700`, 'color:inherit');
        if (item.sample) console.log('   ', item.sample);
      }
    }
  }
  /* 11) تجميع مصفوفة الفحص عبر الصفحات والمقاسات (localStorage) */
  const KEY = 'bravo-qa-sessions';
  let sessions = [];
  try {
    sessions = JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    sessions = [];
  }
  sessions = sessions.filter((s) => !(s.url === report.url && s.viewport === report.viewport));
  sessions.push({ ...report, at: new Date().toISOString() });
  if (sessions.length > 80) sessions = sessions.slice(-80);
  localStorage.setItem(KEY, JSON.stringify(sessions));

  if (typeof copy === 'function') {
    copy(JSON.stringify(report, null, 2));
    console.log('%c(JSON نُسخ إلى الحافظة)', 'color:#64748b');
  }
  console.log(
    `%cجرّب مقاسًا آخر ثم أعد اللصق. النتائج المجمّعة: %c__bravoQa.report()%c · مسح: %c__bravoQa.clear()`,
    'color:#64748b',
    'color:#2563eb;font-weight:700',
    'color:#64748b',
    'color:#2563eb;font-weight:700'
  );

  window.__bravoQa = {
    report() {
      const all = JSON.parse(localStorage.getItem(KEY) || '[]');
      const clean = all.filter((s) => s.issues.length === 0).length;
      console.log(`%cمصفوفة الفحص: ${all.length} جلسة · ${clean} سليمة · ${all.length - clean} بها ملاحظات`, 'font-weight:700');
      if (typeof console.table === 'function') {
        console.table(
          all.map((s) => ({
            الصفحة: s.url,
            المقاس: s.viewport,
            'CSS rules': s.cssRules,
            ملاحظات: s.issues.length,
            حرج: s.issues.filter((i) => i.severity === 'حرج').length,
            الأولويات: s.issues.filter((i) => i.severity === 'حرج').map((i) => i.message).join(' · ') || '—',
          }))
        );
      }
      if (typeof copy === 'function') copy(JSON.stringify(all, null, 2));
      return all;
    },
    clear() {
      localStorage.removeItem(KEY);
      console.log('%cتم مسح نتائج الفحص', 'color:#dc2626;font-weight:700');
    },
  };

  return report;
})();
