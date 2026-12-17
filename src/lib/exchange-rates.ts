/**
 * جلب أسعار الصرف من مزوّدين خارجيين مع:
 *  - مهلة قصيرة لكل مزوّد (فلا يتعلّق الطلب ثواني طويلة عند تعثّر الشبكة)،
 *  - كاش قصير لكل عملة أساس (فلا يُطلب نفس الأسعار مرات كثيرة)،
 *  - طلب واحد مشترك لكل عملة في نفس اللحظة (dedupe).
 *
 * أي فشل يُرجع `null` بهدوء — المستهلك يبقى على الأسعار المحفوظة.
 */

export const RATES_TIMEOUT_MS = 3000;
const CACHE_TTL_MS = 10 * 60_000;

export type RateProvider = (base: string, signal: AbortSignal) => Promise<Response>;

export const RATE_PROVIDERS: RateProvider[] = [
  (base, signal) =>
    fetch(`https://open.er-api.com/v6/latest/${base}`, {
      signal,
      headers: { 'User-Agent': 'Mozilla/5.0' },
    }),
  (base, signal) =>
    fetch(`https://api.exchangerate-api.com/v4/latest/${base}`, {
      signal,
      headers: { 'User-Agent': 'Mozilla/5.0' },
    }),
];

const globalForRates = globalThis as typeof globalThis & {
  __bravoRateCache?: Map<string, { at: number; rates: Record<string, number> }>;
  __bravoRateInFlight?: Map<string, Promise<Record<string, number> | null>>;
};

const cache = (globalForRates.__bravoRateCache ??= new Map());
const inFlight = (globalForRates.__bravoRateInFlight ??= new Map());

function readCache(base: string): Record<string, number> | null {
  const hit = cache.get(base);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(base);
    return null;
  }
  return hit.rates;
}

export function fetchExchangeRates(
  base: string,
  providers: RateProvider[] = RATE_PROVIDERS,
  timeoutMs: number = RATES_TIMEOUT_MS,
): Promise<Record<string, number> | null> {
  const normalized = base.toUpperCase();
  const cached = readCache(normalized);
  if (cached) return Promise.resolve(cached);
  const pending = inFlight.get(normalized);
  if (pending) return pending;

  const task = (async () => {
    for (const provider of providers) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await provider(normalized, controller.signal);
        if (!res.ok) continue;
        const data = (await res.json()) as { rates?: unknown };
        const rates = data?.rates;
        if (!rates || typeof rates !== 'object') continue;
        const map = rates as Record<string, number>;
        cache.set(normalized, { at: Date.now(), rates: map });
        return map;
      } catch {
        /* جرّب المزوّد التالي */
      } finally {
        clearTimeout(timer);
      }
    }
    return null;
  })().finally(() => {
    inFlight.delete(normalized);
  });

  inFlight.set(normalized, task);
  return task;
}
