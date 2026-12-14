/* GitHub Pages only. Synthetic data; never connects to the production database. */
(function () {
  'use strict';
  var D = window.__DEMO;
  if (!D) throw new Error('Demo runtime requires demo-mock.js first');
  var KEY = 'bravo-pages-demo-v2';
  var originalFetch = window.fetch;
  var sectionNames = ['detergents', 'cosmetics', 'perfumes'];
  var costKeys = ['laborCost', 'electricityCost', 'waterCost', 'transportCost', 'overheadCost', 'otherCost'];
  function reply(data, status) { return new Response(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json' } }); }
  function fail(message, status) { return reply({ success: false, error: message, demo: true }, status || 400); }
  function text(value) { return typeof value === 'string' ? value : (value && value.ar) || ''; }
  function section() { return sectionNames.find(function (s) { return location.pathname.indexOf('/' + s + '/') >= 0; }); }
  function unit(id) { return D.units.find(function (u) { return u.id === id; }); }
  function byId(rows, id) { return rows.find(function (row) { return row.id === id; }); }
  function fixed(n) { return String(Math.round(n * 10000) / 10000); }
  function valid(n) { return Number.isFinite(Number(n)) && Number(n) > 0; }
  D.formulas = [];
  D.packaging = [];
  D['formula-pricing'] = [];
  sectionNames.forEach(function (s) {
    var materials = D['raw-materials'].filter(function (m) { return m.section === s; });
    var products = D.products.filter(function (p) { return p.section === s; });
    products.forEach(function (p, i) {
      var id = 'frm-' + s + '-' + (i + 1);
      var ingredients = [60, 30, 10].map(function (percentage, index) {
        var m = materials[(i + index) % materials.length];
        return { id: id + '-line-' + index, materialId: m.id, rawMaterialId: m.id, materialName: m.name, name: m.name, percentage: String(percentage), quantity: String(percentage), unitId: m.unitId, unit: 'kg', unitSymbol: 'kg', unitCost: m.currentPrice, currentPrice: m.currentPrice, cost: fixed(percentage * Number(m.currentPrice)) };
      });
      var version = { id: id + '-v1', version: 1, baseBatchSize: '100', batchUnitId: D.units[0].id, ingredients: ingredients, createdAt: new Date().toISOString() };
      var formula = { id: id, section: s, name: p.name, code: 'DEMO-F-' + (i + 1), status: 'approved', emoji: '🧪', batchUnitId: D.units[0].id, batchUnitSymbol: 'kg', baseBatchSize: '100', version: version, versions: [version], ingredients: ingredients, steps: [], products: [p.name], description: { ar: 'تركيبة تجريبية للمعاينة فقط' } };
      p.formulaId = id; p.formulaVersionId = version.id; p.packageSize = '100'; p.packageUnitId = D.units[1].id;
      D.formulas.push(formula);
      D['formula-pricing'].push(Object.assign({}, formula));
    });
    D.packaging.push({ id: 'demo-pack-' + s, section: s, code: 'DEMO-PACK', name: { ar: 'عبوة تجريبية 100 جم' }, type: 'container', unitId: D.units[4].id, currentPrice: '3', avgCost: '3', currentQuantity: '50000', reservedQuantity: '0', capacity: '100', capacityUnitId: D.units[1].id, isActive: true });
  });
  function plan(body) {
    var product = byId(D.products, body.productId);
    if (!product) throw new Error('اختر منتجًا تجريبيًا صالحًا');
    var formula = byId(D.formulas, product.formulaId);
    if (!formula) throw new Error('المنتج غير مرتبط بتركيبة في المعاينة');
    var qty = Number(body.plannedQuantity), size = Number(body.pieceSize || product.packageSize);
    var qUnit = unit(body.quantityUnitId || D.units[4].id), pUnit = unit(body.pieceUnitId || product.packageUnitId);
    if (!valid(qty) || !valid(size) || !qUnit || !pUnit) throw new Error('راجع الكمية وحجم القطعة والوحدات');
    // Seed recipes are mass-based. Never guess a density for volume conversions.
    if (pUnit.type !== 'weight' || (qUnit.type !== 'weight' && qUnit.type !== 'count')) throw new Error('المعاينة تدعم هذه التركيبات بوحدات الوزن أو عدد القطع فقط؛ تحويل الحجم يحتاج كثافة موثقة');
    var pieceKg = size * Number(pUnit.conversionFactor);
    var massKg = qUnit.type === 'count' ? qty * pieceKg : qty * Number(qUnit.conversionFactor);
    var pieces = qUnit.type === 'count' ? qty : Math.floor((massKg + 1e-10) / pieceKg);
    if (!Number.isInteger(pieces) || pieces < 1) throw new Error('عدد القطع يجب أن يكون عددًا صحيحًا موجبًا');
    var warehouse = D.warehouses.find(function (w) { return w.section === product.section; });
    function line(item, required, kind, percentage) {
      var available = Math.max(0, Number(item.currentQuantity) - Number(item.reservedQuantity || 0));
      return { kind: kind, id: item.id, name: text(item.name), code: item.code, percentage: percentage, requiredQty: fixed(required), available: fixed(available), surplusQty: fixed(available - required), unitPrice: item.currentPrice, cost: fixed(required * Number(item.currentPrice)), pricingGrams: kind === 'raw_material' ? fixed(required * 1000) : null, sufficient: available >= required, optional: false, unit: kind === 'raw_material' ? 'kg' : 'pcs', warehouseStocks: warehouse ? [{ warehouseId: warehouse.id, warehouseName: text(warehouse.name), quantity: fixed(available) }] : [] };
    }
    var requirements = formula.ingredients.map(function (ing) { return line(byId(D['raw-materials'], ing.materialId), massKg * Number(ing.percentage) / 100, 'raw_material', ing.percentage); });
    var pack = body.selectedPackagingId ? byId(D.packaging, body.selectedPackagingId) : null;
    if (body.selectedPackagingId && (!pack || pack.section !== product.section)) throw new Error('عبوة غير صالحة لهذا القسم');
    var packLine = pack ? line(pack, pieces, 'packaging') : null;
    var excluded = pack && (body.excludedPackagingIds || []).includes(pack.id);
    var reserved = pack && (body.reservedPackagingIds || []).includes(pack.id);
    if (packLine && !excluded) requirements.push(packLine);
    var shortages = requirements.filter(function (r) { return !r.sufficient; });
    var rawCost = requirements.filter(function (r) { return r.kind === 'raw_material'; }).reduce(function (sum, r) { return sum + Number(r.cost); }, 0);
    var packagingCost = packLine && !excluded ? Number(packLine.cost) : 0;
    return { demo: true, productId: product.id, productName: text(product.name), formulaName: text(formula.name), requestedProduction: { quantity: String(qty), unitId: qUnit.id, symbol: qUnit.symbol }, pieceSpec: { size: String(size), unitId: pUnit.id, symbol: pUnit.symbol }, pricingUnitGrams: fixed(Number(pUnit.conversionFactor) * 1000), plannedQuantity: String(pieces), batchQuantity: fixed(massKg), scale: fixed(massKg / 100), unit: 'kg', rawMaterialsCost: fixed(rawCost), packagingCost: fixed(packagingCost), totalCost: fixed(rawCost + packagingCost), status: shortages.length ? 'shortage' : 'ready', requirements: requirements, shortages: shortages, surpluses: requirements.filter(function (r) { return Number(r.surplusQty) > 0; }), excludedPackagingIds: body.excludedPackagingIds || [], reservedPackagingIds: body.reservedPackagingIds || [], excludedPackaging: excluded ? [packLine] : [], reservedPackaging: reserved ? [packLine] : [], canStart: !shortages.length };
  }
  // Use IDs with pages generated at build time, not UUIDs with no static page.
  D['production-batches'] = [];
  sectionNames.forEach(function (s) {
    D.products.filter(function (p) { return p.section === s; }).slice(0, 3).forEach(function (p, index) {
      var body = { productId: p.id, section: s, plannedQuantity: '100', quantityUnitId: D.units[4].id, pieceSize: '100', pieceUnitId: D.units[1].id, selectedPackagingId: 'demo-pack-' + s };
      var preview = plan(body);
      D['production-batches'].push(Object.assign({}, body, { id: 'demo-prod-' + s + '-' + (index + 1), batchNumber: 'DEMO-' + s + '-' + (index + 1), productName: p.name, productCode: p.code, plannedQuantity: preview.plannedQuantity, requestedProduction: preview.requestedProduction, pieceSpec: preview.pieceSpec, formulaSnapshot: preview, unit: 'pcs', totalCost: preview.totalCost, costPerUnit: fixed(Number(preview.totalCost) / 100), status: ['draft', 'in_progress', 'completed'][index], actualQuantity: index === 2 ? '100' : null, createdAt: new Date().toISOString() }));
    });
  });
  // Restore only this version of the synthetic dataset. Real data is never read.
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && saved.version === 2 && saved.data && Array.isArray(saved.data.formulas)) Object.keys(D).forEach(function (key) { if (Array.isArray(D[key]) && Array.isArray(saved.data[key])) D[key] = saved.data[key]; });
  } catch (_) { /* Corrupt or unavailable storage: use fresh demo data. */ }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ version: 2, data: D })); return true; }
    catch (_) { window.dispatchEvent(new CustomEvent('bravo-demo-storage-error')); return false; }
  }
  window.__BRAVO_DEMO__ = { version: 2, reset: function () { localStorage.removeItem(KEY); location.reload(); } };
  function showNotice() {
    if (!document.body || document.getElementById('bravo-demo-notice')) return;
    var notice = document.createElement('aside');
    notice.id = 'bravo-demo-notice';
    notice.setAttribute('role', 'status');
    notice.setAttribute('dir', 'rtl');
    notice.style.cssText = 'padding:var(--space-2,0.5em);background:var(--c-amber-100,#fef3c7);color:var(--c-slate-900,#0f172a);font:inherit;text-align:center';
    var label = document.createElement('span');
    label.textContent = 'معاينة تجريبية — البيانات غير حقيقية. التغييرات المدعومة تُحفظ على هذا المتصفح فقط. تنفيذ التصنيع غير مفعّل بعد.';
    var reset = document.createElement('button');
    reset.type = 'button';
    reset.textContent = 'إعادة ضبط التجربة';
    reset.addEventListener('click', function () { if (window.confirm('حذف تغييرات المعاينة المحفوظة في هذا المتصفح فقط؟')) window.__BRAVO_DEMO__.reset(); });
    notice.appendChild(label); notice.appendChild(document.createTextNode(' ')); notice.appendChild(reset);
    document.body.prepend(notice);
    window.addEventListener('bravo-demo-storage-error', function () { label.textContent = 'تعذر حفظ التجربة محليًا. تغييراتك الحالية مؤقتة وقد تضيع عند تحديث الصفحة.'; notice.setAttribute('role', 'alert'); });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showNotice, { once: true });
    else showNotice();
  }
  window.fetch = async function (input, options) {
    var url = new URL(typeof input === 'string' ? input : input.url, location.origin);
    if (url.origin !== location.origin || !url.pathname.includes('/api/')) return originalFetch.apply(this, arguments);
    var path = url.pathname.replace(/^.*\/api\//, '').replace(/\/$/, '');
    var parts = path.split('/'), method = ((options && options.method) || (input && input.method) || 'GET').toUpperCase();
    var body = {};
    if (method !== 'GET' && method !== 'HEAD') {
      try { var raw = options && options.body; if (!raw && typeof input !== 'string' && input.clone) raw = await input.clone().text(); body = raw ? JSON.parse(raw) : {}; }
      catch (_) { return fail('طلب معاينة غير صالح'); }
    }
    var activeSection = url.searchParams.get('section') || body.section || section();
    // Lists with optional section filtering, including formulas and containers.
    if (method === 'GET' && ['formulas', 'formula-pricing', 'packaging', 'production-batches'].includes(parts[0]) && parts.length === 1) {
      var rows = D[parts[0]].filter(function (r) { return !activeSection || r.section === activeSection; });
      var search = (url.searchParams.get('search') || '').trim();
      if (search) rows = rows.filter(function (r) { return JSON.stringify(r).includes(search); });
      var limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit')) || 50));
      var page = Math.max(1, Number(url.searchParams.get('page')) || 1);
      return reply({ success: true, demo: true, data: rows.slice((page - 1) * limit, page * limit), pagination: { page: page, limit: limit, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / limit)) } });
    }
    try {
      if (path === 'production-batches/preview' && method === 'POST') return reply({ success: true, data: plan(body), demo: true });
      if (parts[0] === 'production-batches' && parts.length === 3 && parts[2] === 'availability' && method === 'GET') {
        var batch = byId(D['production-batches'], parts[1]);
        if (!batch) return fail('الطلبية غير موجودة', 404);
        var snapshot = batch.formulaSnapshot;
        return reply({ success: true, demo: true, data: plan(Object.assign({}, batch, { plannedQuantity: url.searchParams.get('plannedQuantity') || (snapshot && snapshot.requestedProduction.quantity) || batch.plannedQuantity })) });
      }
    } catch (error) { return fail(error.message); }
    // Execution changes inventory and needs a coherent simulator, not a fake success.
    if (parts[0] === 'production-batches' && method !== 'GET') return fail('تنفيذ وحفظ أوامر التصنيع غير مفعّل بعد في هذه المعاينة. يمكنك تجربة الخطة والتسعير بدون تغيير المخزون.', 501);
    // Persist supported legacy CRUD operations, but never claim unknown writes succeeded.
    var response = await originalFetch(input, options);
    if (response.ok && method !== 'GET' && method !== 'HEAD' && !save()) return fail('تعذر حفظ التجربة في المتصفح. التغيير مؤقت حتى إغلاق الصفحة؛ تحقق من مساحة التخزين وإعدادات الخصوصية.', 507);
    return response;
  };
})();
