/**
 * محرّك الفحص البصري/الوظيفي لصفحة واحدة.
 *
 * يعمل في سياق الصفحة نفسها (أو داخل iframe من نفس الأصل) ويُرجّع كائن تقرير
 * بدون أي آثار جانبية — لا console، لا تعديل DOM.
 *
 * يُستخدم من:
 *   - public/qa/audit.html        (يفحص كل المسارات × 3 مقاسات تلقائيًا)
 *   - scripts/qa/visual-audit.console.js (فحص صفحة واحدة من الـConsole)
 */
(function () {
  'use strict';

  var MIN_TAP = 40;
  var MIN_FONT = 12;

  function parseColor(value) {
    if (!value) return null;
    var m = value.match(/rgba?\(([^)]+)\)/);
    if (!m) {
      if (value === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
      return null;
    }
    var parts = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.some(isNaN)) return null;
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  }

  function luminance(color) {
    var channel = function (v) {
      var c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
  }

  function contrast(a, b) {
    var la = luminance(a);
    var lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function pathOf(el) {
    var parts = [];
    var node = el;
    for (var i = 0; node && node.nodeType === 1 && i < 4; i += 1) {
      var part = node.tagName.toLowerCase();
      if (node.id) part += '#' + node.id;
      var cls = (node.className || '').toString().trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.');
      if (cls) part += '.' + cls;
      parts.unshift(part);
      node = node.parentElement;
    }
    return parts.join(' > ');
  }

  function run() {
    var doc = document;
    var win = window;
    var body = doc.body;
    var issues = [];

    function add(type, severity, message, sample) {
      issues.push({ type: type, severity: severity, message: message, sample: sample || null });
    }

    function rectOf(el) {
      return el.getBoundingClientRect();
    }

    function visible(el) {
      var s = win.getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
      var r = rectOf(el);
      return r.width > 0 && r.height > 0;
    }

    /* 1 · موارد فشلت */
    var failed = [];
    try {
      failed = win.performance
        .getEntriesByType('resource')
        .filter(function (r) {
          return r.responseStatus && r.responseStatus >= 400;
        })
        .map(function (r) {
          return r.responseStatus + ' ' + r.name.split('/').slice(-2).join('/');
        });
    } catch (e) {
      /* بعض المتصفحات لا تدعم responseStatus */
    }
    if (failed.length) add('موارد فشلت', 'حرج', failed.length + ' مورد رجّع خطأ', failed.slice(0, 6));

    /* 2 · أوراق الأنماط */
    var sheets = [].slice.call(doc.styleSheets);
    var ruleCount = 0;
    var blocked = 0;
    sheets.forEach(function (sheet) {
      try {
        ruleCount += sheet.cssRules.length;
      } catch (e) {
        blocked += 1;
      }
    });
    if (ruleCount === 0) add('CSS', 'حرج', 'صفر قواعد CSS مطبَّقة', null);
    else if (ruleCount < 300) add('CSS', 'تحذير', 'قواعد CSS قليلة: ' + ruleCount, null);

    /* 3 · الخط والاتجاه */
    var bodyStyle = win.getComputedStyle(body);
    var fontOk = /Tajawal/i.test(bodyStyle.fontFamily);
    /* التحميل الآن محلي وكسول (font-display: swap): الوجه 400 لا يُطلب إلا عند استخدامه،
       فـ fonts.check('16px') يُرجع false زورًا. الصح: هل يوجد وجه Tajawal بحالة loaded؟ */
    var fontLoaded = null;
    if (doc.fonts) {
      if (typeof doc.fonts.forEach === 'function') {
        var anyLoaded = false;
        doc.fonts.forEach(function (face) {
          if (/Tajawal/i.test(face.family) && face.status === 'loaded') anyLoaded = true;
        });
        fontLoaded = anyLoaded;
      } else {
        fontLoaded = doc.fonts.check('16px Tajawal');
      }
    }
    if (!fontOk) add('الخط', 'حرج', 'الخط ليس Tajawal: ' + bodyStyle.fontFamily, null);
    else if (fontLoaded === false) add('الخط', 'حرج', 'Tajawal غير محمَّل (fallback)', null);
    if (doc.documentElement.dir !== 'rtl') add('الاتجاه', 'حرج', 'dir="' + doc.documentElement.dir + '" بدل rtl', null);
    if (!/^ar/.test(doc.documentElement.lang || '')) add('اللغة', 'تحذير', 'lang="' + doc.documentElement.lang + '"', null);

    /* 4 · الفائض الأفقي */
    var viewportW = doc.documentElement.clientWidth;
    var overflowX = doc.documentElement.scrollWidth - viewportW;
    if (overflowX > 2) add('فائض أفقي', 'حرج', 'الصفحة أعرض من الشاشة بـ ' + overflowX + 'px', null);

    var offenders = [];
    var all = body.querySelectorAll('*');
    for (var i = 0; i < all.length && offenders.length < 8; i += 1) {
      var el = all[i];
      if (!visible(el)) continue;
      var r = rectOf(el);
      if (r.right > viewportW + 2 || r.left < -2) {
        offenders.push(pathOf(el) + ' → ' + Math.round(r.left) + '..' + Math.round(r.right) + 'px');
      }
    }
    if (offenders.length) add('عناصر خارج الشاشة', 'تحذير', offenders.length + ' عنصر خارج حدود العرض', offenders);

    /* 5 · صور مكسورة */
    var broken = [].slice
      .call(doc.images)
      .filter(function (img) {
        return img.complete && img.naturalWidth === 0;
      })
      .map(function (img) {
        return img.currentSrc || img.src;
      });
    if (broken.length) add('صور مكسورة', 'حرج', broken.length + ' صورة لم تُحمَّل', broken.slice(0, 5));

    /* 6 · نص صغير جدًا */
    var tiny = [];
    var textNodes = body.querySelectorAll('p,span,a,td,th,li,label,div,button');
    for (var t = 0; t < textNodes.length && tiny.length < 6; t += 1) {
      var node = textNodes[t];
      if (!visible(node)) continue;
      var text = (node.textContent || '').trim();
      if (!text) continue;
      var size = parseFloat(win.getComputedStyle(node).fontSize);
      if (size && size < MIN_FONT) tiny.push(pathOf(node) + ' → ' + size + 'px');
    }
    if (tiny.length) add('نص صغير', 'تحذير', 'نص أصغر من ' + MIN_FONT + 'px', tiny);

    /* 7 · أهداف لمس صغيرة (موبايل) */
    if (viewportW <= 480) {
      var small = [];
      /* B94: حجم الهدف الفعلي = صندوق التخطيط + أي طبقة لمس شفافة (::before/::after
         بموضع absolute وبإزاحة سالبة وبلا pointer-events:none). العنصر الذي يبقى
         صندوقه صغيرًا لكن مساحة لمسه ≥ الحدّ لا يُعدّ مخالفة، ويُعرض الرقمان معًا. */
      var hitBoxOf = function (el3) {
        var bb = el3.getBoundingClientRect();
        var t = bb.top, b = bb.bottom, l = bb.left, r = bb.right;
        ['::before', '::after'].forEach(function (pseudo) {
          var ps = win.getComputedStyle(el3, pseudo);
          if (!ps || ps.content === 'none' || ps.content === 'normal') return;
          if (ps.position !== 'absolute' && ps.position !== 'fixed') return;
          if (ps.pointerEvents === 'none') return;
          var pt = parseFloat(ps.top), pb = parseFloat(ps.bottom);
          var pl = parseFloat(ps.left), pr = parseFloat(ps.right);
          if (isFinite(pt) && pt < 0) t = Math.min(t, bb.top + pt);
          if (isFinite(pb) && pb < 0) b = Math.max(b, bb.bottom - pb);
          if (isFinite(pl) && pl < 0) l = Math.min(l, bb.left + pl);
          if (isFinite(pr) && pr < 0) r = Math.max(r, bb.right - pr);
        });
        return { width: r - l, height: b - t };
      };
      var targets = body.querySelectorAll('button,a,input,select,textarea,[role="button"]');
      for (var s = 0; s < targets.length && small.length < 6; s += 1) {
        var target = targets[s];
        if (!visible(target)) continue;
        /* حقل داخل <label>: الهدف الحقيقي للمس هو الـlabel كله (النقر عليه يفعّل الحقل) */
        var lab = target.closest && target.closest('label');
        var scope = lab && lab !== target ? lab : target;
        var tr = rectOf(scope);
        var hb = hitBoxOf(scope);
        var w = Math.max(tr.width, hb.width), h = Math.max(tr.height, hb.height);
        if (w < MIN_TAP || h < MIN_TAP) {
          small.push(pathOf(target) + ' → ' + Math.round(tr.width) + '×' + Math.round(tr.height)
            + (Math.round(h) !== Math.round(tr.height) ? ' (لمس ' + Math.round(w) + '×' + Math.round(h) + ')' : ''));
        }
      }
      if (small.length) add('أهداف لمس صغيرة', 'تحذير', 'عناصر أصغر من ' + MIN_TAP + 'px', small);
    }

    /* 8 · نص مقطوع رأسيًا
       ملاحظة مهمة: scrollHeight يتضخّم بسبب pseudo-elements زخرفية (لمعة الشارة)
       أو ظلال داخلية، فيُنتج إنذارات كاذبة. القياس الصحيح: مستطيلات النص نفسه
       عبر Range، ومقارنتها بحدود العنصر. */
    var clipped = [];
    var texty = body.querySelectorAll('p,span,h1,h2,h3,h4,td,th,button');
    var textOverflows = function (el2, cs2) {
      var box = el2.getBoundingClientRect();
      if (!box.height) return false;
      var truncated = cs2.textOverflow === 'ellipsis' || (cs2.webkitLineClamp && cs2.webkitLineClamp !== 'none');
      if (truncated) return false;
      var walker = doc.createTreeWalker(el2, NodeFilter.SHOW_TEXT, null);
      var range = doc.createRange();
      var node2;
      while ((node2 = walker.nextNode())) {
        if (!node2.nodeValue || !node2.nodeValue.trim()) continue;
        range.selectNodeContents(node2);
        var rects = range.getClientRects();
        for (var ri = 0; ri < rects.length; ri += 1) {
          var r2 = rects[ri];
          if (r2.bottom > box.bottom + 1 || r2.top < box.top - 1) return true;
        }
      }
      return false;
    };
    for (var c = 0; c < texty.length && clipped.length < 6; c += 1) {
      var cell = texty[c];
      if (!visible(cell)) continue;
      var cs = win.getComputedStyle(cell);
      var hides = cs.overflow === 'hidden' || cs.overflowY === 'hidden';
      if (!hides) continue;
      if (!(cell.textContent || '').trim()) continue;
      if (textOverflows(cell, cs)) {
        clipped.push(pathOf(cell) + ' → نص خارج حدود العنصر');
      }
    }
    if (clipped.length) add('نص مقطوع', 'تحذير', 'نص مخفي رأسيًا بدون ellipsis مقصود', clipped);

    /* 9 · طبقات تغطي الشاشة */
    var overlays = [];
    for (var o = 0; o < all.length && overlays.length < 4; o += 1) {
      var ov = all[o];
      var os = win.getComputedStyle(ov);
      if (os.position !== 'fixed' && os.position !== 'sticky') continue;
      if (!visible(ov)) continue;
      var or_ = rectOf(ov);
      var ratio = (or_.width * or_.height) / (viewportW * (win.innerHeight || 1));
      if (ratio > 0.5) overlays.push(pathOf(ov) + ' → ' + Math.round(ratio * 100) + '%');
    }
    if (overlays.length) add('طبقات تغطّي الشاشة', 'معلومة', 'عنصر ثابت يغطي أكثر من نصف الشاشة', overlays);

    /* 10 · تباين الألوان (WCAG AA، عيّنة محدودة) */
    var lowContrast = [];
    var bgOf = function (node2) {
      var cur = node2;
      while (cur && cur.nodeType === 1) {
        var bg = parseColor(win.getComputedStyle(cur).backgroundColor);
        if (bg && bg.a > 0.9) return bg;
        cur = cur.parentElement;
      }
      return { r: 255, g: 255, b: 255, a: 1 };
    };
    var contrastTargets = body.querySelectorAll('p,span,a,td,th,li,label,h1,h2,h3,h4,h5,button');
    for (var k = 0; k < contrastTargets.length && lowContrast.length < 6; k += 1) {
      var ct = contrastTargets[k];
      if (!visible(ct)) continue;
      var ctText = (ct.textContent || '').trim();
      if (!ctText || ctText.length < 3) continue;
      if (ct.children.length > 0 && ctText.length > 60) continue;
      var cs2 = win.getComputedStyle(ct);
      var fg = parseColor(cs2.color);
      if (!fg) continue;
      if (fg.a < 0.85) continue; // نص شفاف/تدرّج — يُستثنى
      var bgc = bgOf(ct.parentElement || body);
      var fsize = parseFloat(cs2.fontSize) || 16;
      var bold = (parseInt(cs2.fontWeight, 10) || 400) >= 700;
      var ratio2 = contrast(fg, bgc);
      var min = fsize >= 24 || (bold && fsize >= 18.66) ? 3 : 4.5;
      if (ratio2 < min) {
        lowContrast.push(
          pathOf(ct) + ' → ' + ratio2.toFixed(2) + ':1 (المطلوب ' + min + ':1 · ' + Math.round(fsize) + 'px)'
        );
      }
    }
    if (lowContrast.length) add('تباين ضعيف', 'تحذير', 'نص أقل من حد WCAG AA', lowContrast);

    return {
      url: win.location.pathname,
      viewport: viewportW + '×' + (win.innerHeight || 0),
      sheets: sheets.length,
      rules: ruleCount,
      blockedSheets: blocked,
      fontFamily: bodyStyle.fontFamily,
      fontLoaded: fontLoaded,
      dir: doc.documentElement.dir,
      lang: doc.documentElement.lang,
      scrollWidth: doc.documentElement.scrollWidth,
      issues: issues,
    };
  }

  window.__BRAVO_AUDIT__ = run;
  return true;
})();
