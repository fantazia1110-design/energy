import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { rawMaterials, units } from '@/db/schema';
import { convertLabQuantity } from '@/lib/section-lab-estimate.mjs';
import { parseSectionValue } from '@/lib/api-section';
import { claim, complete, IdempotencyConflictError } from '@/lib/idempotency';
import { createFormula, FormulaError } from '@/lib/formula-service';

export const dynamic = 'force-dynamic';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const decimal = /^\d{1,9}(?:\.\d{1,6})?$/;
const fail = (status: number, error: string) => NextResponse.json({success:false,error}, {status,headers:{'Cache-Control':'no-store'}});

// Demo sandbox only. Production and SaaS must use their authenticated tenant API.
export async function POST(request: NextRequest) {
  if (process.env.BRAVO_DEMO_NO_LOGIN !== '1' || !process.env.E2B_SANDBOX || process.env.BRAVO_SAAS_MODE === '1' || process.env.BRAVO_TENANT_ROUTING_REQUIRED === '1') return fail(503, 'الحفظ من هذا المعمل غير متاح في هذا الوضع');
  const host = request.headers.get('host')?.toLowerCase() || '';
  if (!/^[a-z0-9-]+\.e2b\.app$/.test(host) || request.headers.get('origin') !== `https://${host}` || request.headers.get('sec-fetch-site') === 'cross-site') return fail(403, 'مصدر الطلب غير موثوق');
  const key = request.headers.get('idempotency-key') || '';
  if (!uuid.test(key)) return fail(400, 'معرّف الحفظ غير صالح');
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'البيانات غير صالحة');
    const v = body as Record<string, unknown>;
    const section = parseSectionValue(v.section);
    const name = typeof v.name === 'string' ? v.name.trim() : '';
    const batchUnitId = typeof v.batchUnitId === 'string' ? v.batchUnitId : '';
    const size = String(v.baseBatchSize ?? '');
    if (!section || !name || name.length > 180 || !uuid.test(batchUnitId) || !decimal.test(size) || Number(size) <= 0 || !Array.isArray(v.ingredients) || !v.ingredients.length || v.ingredients.length > 100) return fail(400, 'راجع اسم التركيبة وحجمها ووحدتها ومكوناتها');
    const ingredients: { rawMaterialId: string; unitId: string; percentage: string }[] = [];
    for (const value of v.ingredients) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return fail(400, 'مكون غير صالح');
      const row = value as Record<string, unknown>;
      const rawMaterialId = String(row.rawMaterialId ?? ''), unitId = String(row.unitId ?? ''), percentage = String(row.percentage ?? '');
      if (!uuid.test(rawMaterialId) || !uuid.test(unitId) || !decimal.test(percentage) || Number(percentage) <= 0 || Number(percentage) > 100) return fail(400, 'المكونات والنسب غير صالحة');
      ingredients.push({rawMaterialId, unitId, percentage});
    }
    const hash = createHash('sha256').update(JSON.stringify({section,name,batchUnitId,size,ingredients})).digest('hex');
    const result = await db.transaction(async tx => {
      const reserved = await claim(tx,{scope:'lab_formula.create',key,requestHash:hash});
      if (!reserved.claimed) {
        if (reserved.status === 'done' && reserved.resultId) return {id:reserved.resultId,replayed:true};
        throw new IdempotencyConflictError('lab_formula.create',key,reserved.resultId,reserved.status);
      }
      const unitRows = await tx.select({id:units.id,symbol:units.symbol,type:units.type,conversionFactor:units.conversionFactor}).from(units);
      for (const item of ingredients) {
        const [material] = await tx.select({id:rawMaterials.id,unitId:rawMaterials.unitId}).from(rawMaterials)
          .where(and(eq(rawMaterials.id,item.rawMaterialId),eq(rawMaterials.section,section),eq(rawMaterials.isActive,true))).for('share').limit(1);
        if (!material || material.unitId !== item.unitId) throw new FormulaError('خامة غير متاحة في القسم أو تغيرت وحدتها؛ أعد تحميل المعمل');
        if (convertLabQuantity(1,batchUnitId,item.unitId,unitRows) === null) throw new FormulaError('الوحدات أو معاملات تحويلها غير متوافقة');
      }
      const saved = await createFormula(tx,{section,name,code:`LAB-${key.slice(0,8).toUpperCase()}-${key.slice(9,13).toUpperCase()}`,baseBatchSize:size,batchUnitId,status:'draft',ingredients});
      await complete(tx,{scope:'lab_formula.create',key,resultId:saved.formula.id});
      return {id:saved.formula.id,replayed:false};
    });
    return NextResponse.json({success:true,data:result},{headers:{'Cache-Control':'no-store'}});
  } catch (error) {
    if (error instanceof FormulaError) return fail(400,error.message);
    if (error instanceof IdempotencyConflictError) return fail(409,'تعذر إعادة استخدام معرّف الحفظ لبيانات مختلفة أو غير مكتملة');
    console.error('Error creating lab formula',error);
    return fail(500,'تعذر حفظ التركيبة');
  }
}
