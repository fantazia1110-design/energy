// Convert only within the same physical dimension using explicit database factors.
// No inferred density or packaging/container conversions.
export function convertLabQuantity(quantity, from, to, units) {
  if (!Number.isFinite(quantity) || quantity < 0 || !from || !to) return null;
  if (from === to) return quantity;
  if (!Array.isArray(units)) return null;
  const f = units.find(x => x.id === from), t = units.find(x => x.id === to);
  if (!f || !t || f.type !== t.type || !['weight', 'volume'].includes(f.type)) return null;
  // Only standard, verified factors are accepted. Legacy databases may have
  // defaulted every conversion factor to 1; never silently trust those rows.
  const known = { 'كجم':['weight',1], 'جم':['weight',0.001], 'مجم':['weight',0.000001], 'طن':['weight',1000], 'لتر':['volume',1], 'مل':['volume',0.001] };
  const fc = known[f.symbol], tc = known[t.symbol];
  const ff = Number(f.conversionFactor), tf = Number(t.conversionFactor);
  if (!fc || !tc || fc[0] !== f.type || tc[0] !== t.type || ff !== fc[1] || tf !== tc[1]) return null;
  const result = quantity * ff / tf;
  return Number.isFinite(result) ? result : null;
}
export function calculateLabEstimate({ batchSize, unit, ingredients, costs, units }) {
  if (!Number.isFinite(batchSize) || batchSize <= 0) return { ok: false, reason: 'batch' };
  if (!Array.isArray(ingredients) || ingredients.length === 0) return { ok: false, reason: 'ingredients' };
  if (ingredients.some(item => !Number.isFinite(item.percent) || item.percent < 0 || item.percent > 100)) return { ok: false, reason: 'percent' };
  if (Math.abs(ingredients.reduce((sum, item) => sum + item.percent, 0) - 100) > 0.0001) return { ok: false, reason: 'total' };
  if (!unit || ingredients.some(item => convertLabQuantity(1, unit, item.unit, units) === null)) return { ok: false, reason: 'unit' };
  if (ingredients.some(item => !Number.isFinite(item.price) || item.price < 0)) return { ok: false, reason: 'price' };
  const fields = ['packaging','labor','electricity','overhead','lossPct','marginPct'];
  if (!costs || fields.some(key => !Number.isFinite(costs[key]) || costs[key] < 0)) return { ok: false, reason: 'costs' };
  let raw = 0;
  for (const item of ingredients) {
    const quantity = convertLabQuantity(batchSize * (item.percent / 100), unit, item.unit, units);
    if (quantity === null) return {ok:false, reason:'overflow'};
    raw += quantity * item.price;
  }
  const loss = raw * costs.lossPct / 100;
  const total = raw + loss + costs.packaging + costs.labor + costs.electricity + costs.overhead;
  const unitCost = total / batchSize;
  const price = unitCost * (1 + costs.marginPct / 100);
  const profit = price * batchSize - total;
  if (![raw, loss, total, unitCost, price, profit].every(Number.isFinite)) return { ok: false, reason: 'overflow' };
  return { ok: true, raw, loss, total, unitCost, price, profit };
}

// Accept a single decimal separator and Arabic-Indic or Western digits. Grouping
// separators and ambiguous formatted numbers are rejected rather than guessed.
export function parseLabNumber(value) {
  if (typeof value !== 'string') return NaN;
  const normalized = value.trim().replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6f0)).replace(/[٫,]/g, '.');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return NaN;
  const result = Number(normalized);
  return Number.isFinite(result) ? result : NaN;
}
