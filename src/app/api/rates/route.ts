import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_CURRENCY_CODE } from "@/lib/currencies";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Fetcher = (base: string, signal: AbortSignal) => Promise<Response>;

const PROVIDERS: Fetcher[] = [
  (base, signal) =>
    fetch(`https://open.er-api.com/v6/latest/${base}`, {
      signal,
      headers: { "User-Agent": "Mozilla/5.0" },
    }),
  (base, signal) =>
    fetch(`https://api.exchangerate-api.com/v4/latest/${base}`, {
      signal,
      headers: { "User-Agent": "Mozilla/5.0" },
    }),
];

export async function GET(request: NextRequest) {
  const base = (request.nextUrl.searchParams.get("base") || DEFAULT_CURRENCY_CODE).toUpperCase();

  for (const fetcher of PROVIDERS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetcher(base, controller.signal);
      if (!res.ok) continue;
      const data = await res.json();
      const rates: unknown = data?.rates;
      if (!rates || typeof rates !== "object") continue;
      return NextResponse.json({
        ok: true,
        base,
        rates: rates as Record<string, number>,
      });
    } catch {
      /* جرب المزود التالي */
    } finally {
      clearTimeout(timer);
    }
  }

  return NextResponse.json({ ok: false, error: "providers_failed" }, { status: 502 });
}