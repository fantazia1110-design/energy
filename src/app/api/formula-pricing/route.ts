import {NextRequest,NextResponse} from 'next/server';
import {and,eq,isNull,like,sql} from 'drizzle-orm';
import {db} from '@/db';
import {settings,formulas,units} from '@/db/schema';
import {getSessionFromRequest,checkMutationOriginAndCsrf} from '@/lib/auth';
import {createFormula,updateFormula,FormulaError} from '@/lib/formula-service';
import {recordAudit,requestAuditContext} from '@/lib/audit-service';
import {parseSectionValue} from '@/lib/api-section';
import type {Formula} from '@/lib/formula-store';
export const dynamic='force-dynamic';
const prefix='formula-pricing:';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(request:NextRequest) {
 const session=await getSessionFromRequest(request.headers);
 try {
  const history=request.nextUrl.searchParams.get('history')==='1';
  const formulaId=request.nextUrl.searchParams.get('formulaId');
  if(history && (!formulaId||!uuid.test(formulaId)))return NextResponse.json({success:false,error:'حدد التركيبة لعرض النسخ'},{status:400});
  const readPrefix=history?`formula-pricing-revision:${formulaId}:`:prefix;
  const rows=await db.select({value:settings.value}).from(settings).where(and(like(settings.key,`${readPrefix}%`),session?.organizationId ? eq(settings.organizationId,session.organizationId):isNull(settings.organizationId)));
  const section=parseSectionValue(request.nextUrl.searchParams.get('section'));
  return NextResponse.json({success:true,data:rows.map(r=>r.value as Formula).filter(f=>f && (!section||f.section===section)).sort((a,b)=>(b.currentVersion||0)-(a.currentVersion||0))});
 }catch {return NextResponse.json({success:false,error:'تعذر تحميل تركيبات التكلفة والتسعير'},{status:500});}
}
export async function POST(request:NextRequest) {
 const session=await getSessionFromRequest(request.headers);
 if(!session)return NextResponse.json({success:false,error:'سجّل الدخول لحفظ التركيبة'},{status:401});
 if(!checkMutationOriginAndCsrf(request.headers,session))return NextResponse.json({success:false,error:'طلب غير موثوق'},{status:403});
 try {
  const body=await request.json() as Formula;
  const section=parseSectionValue(body.section);
  if(!section)throw new FormulaError('حدد القسم');
  if(!body.pricing || !Array.isArray(body.ingredients))throw new FormulaError('بيانات التسعير والخامات مطلوبة');
  for(const key of ['packaging','labor','electricity','water','transport','overhead','other','wastagePercent'] as const) {
   const v=body.pricing[key];if(v!==undefined && (!Number.isFinite(Number(v))||Number(v)<0))throw new FormulaError('تكاليف التشغيل والهالك يجب أن تكون أرقامًا غير سالبة');
  }
  for(const row of body.pricing.operatingRows ?? [])if(!['amount','perPiece','percent'].includes(row.mode)||!Number.isFinite(Number(row.value))||Number(row.value)<0)throw new FormulaError('راجع تفاصيل بنود التشغيل');
  const result=await db.transaction(async tx=>{
   // Serialize saves from this workspace to avoid duplicate versions on concurrent clicks.
   await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`formula-pricing:${session.organizationId ?? ''}:${body.id ?? body.code}`}))`);
   const unitRows=await tx.select().from(units);
   const resolveUnit=(symbol:string)=>unitRows.find(u=>u.symbol===symbol)?.id;
   const batchUnitId=resolveUnit(body.batchUnit);
   if(!batchUnitId)throw new FormulaError('وحدة التركيبة غير مسجلة');
   const input={section,image:body.image,name:body.name,code:body.code,description:body.description,baseBatchSize:body.baseBatchSize,batchUnitId,status:body.status,organizationId:session.organizationId,createdBy:session.userId,ingredients:body.ingredients.map(ing=>{
    const unitId=resolveUnit(ing.materialUnit);if(!unitId||!uuid.test(ing.materialId))throw new FormulaError(`اربط «${ing.materialName}» بخامة ووحدة مسجلتين بالمخزن`);
    return {rawMaterialId:ing.materialId,unitId,percentage:ing.percentage,notes:ing.notes,isOptional:ing.isOptional};
   })};
   let exists=false;
   if(body.id && uuid.test(body.id)) {
    const [existing]=await tx.select({id:formulas.id}).from(formulas).where(and(eq(formulas.id,body.id),session.organizationId ? eq(formulas.organizationId,session.organizationId):isNull(formulas.organizationId),eq(formulas.section,section)));
    if(!existing)throw new FormulaError('التركيبة غير موجودة في هذا القسم أو المؤسسة');exists=true;
   }
   const saved=exists ? await updateFormula(tx,body.id,input):await createFormula(tx,input);
   const snapshot:Formula={...body,id:saved.formula.id,currentVersion:saved.formula.currentVersion,section,createdAt:saved.formula.createdAt.toISOString(),updatedAt:saved.formula.updatedAt.toISOString()};
   // Immutable pricing snapshot per database formula version; old current value is retained as well.
   const key=`${prefix}${snapshot.id}`;
   const currentScope=session.organizationId ? eq(settings.organizationId,session.organizationId):isNull(settings.organizationId);
   const [previous]=await tx.select({value:settings.value}).from(settings).where(and(eq(settings.key,key),currentScope));
   if(previous?.value){
    const prior=previous.value as Formula;
    const priorKey=`formula-pricing-revision:${snapshot.id}:${prior.currentVersion||0}`;
    const [kept]=await tx.select({id:settings.id}).from(settings).where(and(eq(settings.key,priorKey),currentScope));
    if(!kept)await tx.insert(settings).values({key:priorKey,organizationId:session.organizationId,value:prior});
   }
   await tx.insert(settings).values({key:`formula-pricing-revision:${snapshot.id}:${snapshot.currentVersion}`,organizationId:session.organizationId,value:snapshot});
   const scope=session.organizationId ? eq(settings.organizationId,session.organizationId):isNull(settings.organizationId);
   const [old]=await tx.select({id:settings.id}).from(settings).where(and(eq(settings.key,key),scope));
   if(old)await tx.update(settings).set({value:snapshot,updatedAt:new Date()}).where(eq(settings.id,old.id));
   else await tx.insert(settings).values({key,organizationId:session.organizationId,value:snapshot});
   await recordAudit(tx,{action:exists?'update':'create',entityType:'formula',entityId:snapshot.id,newData:{savedWithOperatingCosts:true,versionId:saved.versionId},...requestAuditContext(request)});
   return snapshot;
  });
  return NextResponse.json({success:true,data:result});
 }catch(error){return NextResponse.json({success:false,error:error instanceof FormulaError?error.message:'تعذر حفظ التركيبة والتشغيل؛ لم يتم اعتماد الحفظ'},{status:error instanceof FormulaError?400:500});}
}
