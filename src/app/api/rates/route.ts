import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_CURRENCY_CODE } from "@/lib/currencies";
import { fetchExchangeRates } from "@/lib/exchange-rates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const base = (request.nextUrl.searchParams.get("base") || DEFAULT_CURRENCY_CODE).toUpperCase();

  const rates = await fetchExchangeRates(base);
  if (!rates) {
    return NextResponse.json({ ok: false, error: "providers_failed" }, { status: 502 });
  }

  return NextResponse.json({ ok: true, base, rates });
}
