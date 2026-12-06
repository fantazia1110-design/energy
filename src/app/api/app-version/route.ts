import { NextResponse } from 'next/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** معرّف البناء الحالي — يستخدمه العميل عشان يعرف إن السيرفر اتحدّث. */
export const dynamic = 'force-dynamic';

let cached: string | null = null;

export function GET() {
  if (cached === null) {
    try {
      cached = readFileSync(join(process.cwd(), '.next', 'BUILD_ID'), 'utf8').trim();
    } catch {
      cached = process.env.NODE_ENV === 'production' ? 'production' : 'development';
    }
  }
  return NextResponse.json({ version: cached });
}
