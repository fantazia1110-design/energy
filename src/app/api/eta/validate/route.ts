import { NextRequest, NextResponse } from 'next/server';
import { validateEtaDocument } from '@/lib/eta-core';

export const dynamic = 'force-dynamic';

// POST /api/eta/validate { payload } — تحقق بنيوي وحسابي فقط:
// لا حفظ ولا إرسال للمصلحة ولا بيانات اعتماد.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const payload = body && typeof body === 'object' && 'payload' in body ? body.payload : body;
    const validation = validateEtaDocument(payload);
    return NextResponse.json({
      success: true,
      data: {
        valid: validation.errors.length === 0,
        errors: validation.errors,
        warnings: validation.warnings,
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: 'جسم الطلب يجب أن يكون JSON صالحًا' }, { status: 400 });
  }
}
