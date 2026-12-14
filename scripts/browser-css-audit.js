/**
 * ============================================================
 * BRAVO — مدقّق أولويات CSS داخل المتصفح (لا يُبنى، لا يُستورد)
 * ------------------------------------------------------------
 * لماذا ملف منفصل؟ لأن تقليص `!important` و`:not(#_)` يحتاج معرفة **أي
 * عنصر حقيقي** تُطبَّق عليه القاعدة. القياس الثابت (بدون DOM) يثبت فقط
 * الحالات التي لا يوجد فيها منافس محتمل إطلاقًا — وهي هنا 1 من 5,022.
 * المتصفح عنده الحقيقة الكاملة، فالتدقيق فيه فوري ودقيق.
 *
 * طريقة الاستخدام:
 *   1. افتح أي صفحة من التطبيق (يفضّل أكثر صفحة تعقيدًا: /detergents/raw-materials).
 *   2. افتح DevTools → Console.
 *   3. الصق محتوى هذا الملف كاملًا واضغط Enter.
 *   4. انسخ المخرجات (JSON) وأرسلها — بها نُنفّذ الإزالة بدقة بايتية.
 *
 * ما يفعله بالضبط:
 *   لكل تصريح ‎!important‎: يبحث عن كل عنصر في الصفحة يطابقه، ثم يسأل:
 *   هل يوجد تصريح آخر لنفس الخاصية يطابق نفس العنصر؟
 *     · لا  → علم ‎!important‎ بلا وظيفة (آمن للحذف).
 *     · نعم → العلم يؤثر، لا نلمسه.
 *   ونفس المنطق لقواعد ‎:not(#_)‎: تُعتبر بلا وظيفة إذا لم يكن لأي من
 *   تصريحاتها منافس على أي عنصر تطابقه.
 *
 * لا يعدّل شيئًا. لا يرسل أي بيانات لأي مكان.
 */
(async () => {
  const rules = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let list;
    try {
      list = sheet.cssRules;
    } catch {
      continue; // ورقة من مصدر خارجي محجوب
    }
    const href = sheet.href ? sheet.href.split('/').pop() : 'inline';
    const walk = (rs, media = '') => {
      for (const r of Array.from(rs)) {
        if (r.selectorText && r.style) {
          const decls = [];
          for (const p of Array.from(r.style)) {
            decls.push({
              prop: p,
              value: r.style.getPropertyValue(p),
              important: r.style.getPropertyPriority(p) === 'important',
            });
          }
          if (decls.length) rules.push({ sel: r.selectorText, decls, media, href });
        } else if (r.cssRules) {
          walk(r.cssRules, media ? `${media} >> ${r.conditionText ?? r.name ?? ''}` : String(r.conditionText ?? r.name ?? ''));
        }
      }
    };
    walk(list);
  }

  // فهرس: خاصية → قواعد تعلنها
  const byProp = new Map();
  for (const r of rules) {
    for (const d of r.decls) {
      if (!byProp.has(d.prop)) byProp.set(d.prop, []);
      byProp.get(d.prop).push({ rule: r, decl: d });
    }
  }

  const elements = Array.from(document.querySelectorAll('*'));
  const matches = new Map(); // selector → elements[]
  const elsFor = (sel) => {
    if (!matches.has(sel)) matches.set(sel, elements.filter((el) => el.matches(sel)));
    return matches.get(sel);
  };

  /** هل يوجد منافس على أي عنصر يطابقه هذا التصريح؟ */
  const hasCompetitor = (rule, decl) => {
    const group = byProp.get(decl.prop) ?? [];
    if (group.length < 2) return false;
    const mine = elsFor(rule.sel);
    if (!mine.length) return false; // القاعدة لا تطابق شيئًا في هذه الصفحة الآن
    for (const other of group) {
      if (other.rule === rule && other.decl === decl) continue;
      const theirs = elsFor(other.rule.sel);
      if (theirs.some((el) => mine.includes(el))) return true;
    }
    return false;
  };

  const removableImportant = [];
  const removableHacks = [];
  for (const r of rules) {
    const hackSel = /:not\(#_+\w*\)/.test(r.sel);
    const unopposed = [];
    for (const d of r.decls) {
      const comp = hasCompetitor(r, d);
      if (d.important && !comp) unopposed.push(d.prop);
    }
    for (const prop of unopposed) {
      removableImportant.push({ file: r.href, selector: r.sel.slice(0, 90), prop, media: r.media });
    }
    if (hackSel && r.decls.every((d) => !hasCompetitor(r, d))) {
      removableHacks.push({ file: r.href, selector: r.sel.slice(0, 90), media: r.media });
    }
  }

  const byFile = {};
  for (const x of removableImportant) byFile[x.file] = (byFile[x.file] ?? 0) + 1;

  const result = {
    page: location.pathname,
    elements: elements.length,
    rules: rules.length,
    importantTotal: rules.reduce((n, r) => n + r.decls.filter((d) => d.important).length, 0),
    removableImportant: removableImportant.length,
    removableImportantByFile: byFile,
    hackRulesTotal: rules.filter((r) => /:not\(#_+\w*\)/.test(r.sel)).length,
    removableHackRules: removableHacks.length,
    sampleImportant: removableImportant.slice(0, 120),
    sampleHacks: removableHacks.slice(0, 40),
  };

  console.log(JSON.stringify(result, null, 1));
  console.log(
    `%cاقرأ الأرقام: ${result.removableImportant} من ${result.importantTotal} ‎!important‎ بلا وظيفة على هذه الصفحة · ${result.removableHackRules} من ${result.hackRulesTotal} قاعدة ‎:not(#_)‎ بلا وظيفة`,
    'font-weight:bold;color:#2563eb',
  );
  return result;
})();
