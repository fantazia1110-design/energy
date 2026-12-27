/* ═══ productionlib المركزي — ملفات مدموجة في production.ts (بانر باسم كل ملف أصلي). ═══ */

import { type Dec, add, dec, div, mul, sub } from '@/lib/core';

/* ═════════ src/lib/production-costs.ts (مدمج) ═════════ */
export const OPERATING_COST_FIELDS = [
 ['laborCost','العمالة'],['electricityCost','الكهرباء'],['waterCost','المياه'],
 ['transportCost','النقل'],['overheadCost','المصاريف غير المباشرة'],['otherCosts','مصاريف أخرى'],
] as const;
export type OperatingCostKey = typeof OPERATING_COST_FIELDS[number][0];
export type OperatingCosts = Record<OperatingCostKey,string>;
export const emptyOperatingCosts = ():OperatingCosts => Object.fromEntries(OPERATING_COST_FIELDS.map(([key])=>[key,'0'])) as OperatingCosts;

/* ═════════ src/lib/production-preview-client.ts (مدمج) ═════════ */
/** Read-only plan calculation: retry transient gateway/network failures, never writes. */
export async function fetchProductionPreview(payload:Record<string,unknown>,signal:AbortSignal){
 for(let attempt=0;attempt<2;attempt++){
  try{
   const response=await fetch('/api/production-batches/preview',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload),signal,cache:'no-store'});
   if([502,503,504].includes(response.status)&&attempt===0){await new Promise(resolve=>setTimeout(resolve,700));if(signal.aborted)throw new DOMException('Aborted','AbortError');continue;}
   const text=await response.text();let json;
   try{json=JSON.parse(text);}catch{throw new Error(response.status>=500?'خادم حساب الخطة غير متاح مؤقتًا. أعد المحاولة.':'استجابة غير مكتملة من خادم الخطة. أعد المحاولة.');}
   if(!response.ok)throw new Error(json.error||(response.status===429?'طلبات كثيرة لحساب الخطة؛ انتظر قليلًا ثم أعد المحاولة.':`تعذر حساب الخطة (${response.status})`));
   return json;
  }catch(error){
   if(signal.aborted)throw error;
   if(error instanceof TypeError&&attempt===0){await new Promise(resolve=>setTimeout(resolve,700));continue;}
   throw error instanceof TypeError?new Error('انقطع الاتصال أثناء حساب الخطة. أعد المحاولة.'):error;
  }
 }
 throw new Error('تعذر حساب الخطة. أعد المحاولة.');
}

/* ═════════ src/lib/production-wip.ts (مدمج) ═════════ */
/**
 * مرحلة المنتج تحت التشغيل (WIP/Bulk)، انحراف الاستهلاك الفعلي، وفحص الجودة/COA.
 * وحدة نقية بلا قاعدة بيانات — تُستخدم في خدمة التصنيع وتُختبر ذهبيًا.
 * كل الكميات بوحدة مخزون الصنف، وكل المبالغ بعملة الأمر.
 */


/** مراحل المنتج تحت التشغيل: خلطة ← تعبئة ← فحص جودة ← منتج نهائي. */
export const WIP_STAGES = ['bulk', 'filling', 'quality_check', 'finished'] as const;
export type WipStage = (typeof WIP_STAGES)[number];

export const WIP_STAGE_LABELS: Record<WipStage, string> = {
  bulk: 'خلطة تحت التشغيل',
  filling: 'التعبئة',
  quality_check: 'فحص الجودة',
  finished: 'منتج نهائي',
};

export function isWipStage(value: unknown): value is WipStage {
  return typeof value === 'string' && (WIP_STAGES as readonly string[]).includes(value);
}

/**
 * انتقالات مسموحة: خطوة للأمام، أو رجوع خطوة واحدة لإعادة المعالجة
 * (مثلًا من فحص الجودة إلى التعبئة). «منتج نهائي» لا يُضبط يدويًا أبدًا —
 * يصل إليه الأمر فقط بإتمام التصنيع واستلام المنتج.
 */
export function canAdvanceWipStage(from: WipStage, to: WipStage): boolean {
  if (to === 'finished') return false;
  const delta = WIP_STAGES.indexOf(to) - WIP_STAGES.indexOf(from);
  return delta === 1 || delta === -1;
}

/** المرحلة الافتراضية المشتقة من حالة الأمر للأوامر القديمة بلا مرحلة مسجلة. */
export function wipStageForStatus(status: string | null | undefined): WipStage {
  if (status === 'completed') return 'finished';
  if (status === 'quality_check') return 'quality_check';
  return 'bulk';
}

/**
 * حالة الأمر المقابلة لمرحلة WIP. الإيقاف المؤقت طبقة فوق المرحلة:
 * نقل مرحلة أمر متوقف لا يستأنفه، والاستئناف يعيده لمرحلته (فحص جودة
 * أو تصنيع) لا يفقده مكانه.
 */
export function statusForWipStage(stage: WipStage, currentStatus?: string | null): 'paused' | 'quality_check' | 'completed' | 'in_progress' {
  if (currentStatus === 'paused') return 'paused';
  if (stage === 'quality_check') return 'quality_check';
  if (stage === 'finished') return 'completed';
  return 'in_progress';
}

/** الحالة التي يعود إليها أمر متوقف عند الاستئناف حسب مرحلته. */
export function resumeStatusForWipStage(stage: WipStage): 'quality_check' | 'in_progress' {
  return stage === 'quality_check' ? 'quality_check' : 'in_progress';
}

/** هل يمكن إتمام/استلام الأمر من حالته الحالية؟ (بدأ فعليًا وغير متوقف) */
export function canCompleteFromStatus(status: string | null | undefined): boolean {
  return status === 'in_progress' || status === 'quality_check';
}

/** نتيجة فحص الجودة المسجلة على الدفعة (COA). */
export const QUALITY_RESULTS = ['passed', 'conditional', 'failed'] as const;
export type QualityResult = (typeof QUALITY_RESULTS)[number];

export const QUALITY_RESULT_LABELS: Record<QualityResult, string> = {
  passed: 'مطابقة',
  conditional: 'مطابقة بشروط',
  failed: 'غير مطابقة',
};

export function normalizeQualityResult(value: unknown): QualityResult | null {
  return typeof value === 'string' && (QUALITY_RESULTS as readonly string[]).includes(value)
    ? (value as QualityResult)
    : null;
}

export const COA_NUMBER_MAX_LENGTH = 80;

/**
 * يطبع رقم شهادة التحليل COA: قصّ وتوحيد مسافات. يعيد null للفارغ،
 * ويرمي عند تجاوز الحد أو وجود محارف تحكم — لا قصّ صامت يغيّر الرقم.
 */
export function normalizeCoaNumber(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new Error('رقم شهادة التحليل COA غير صالح');
  const normalized = value.trim().replace(/\s+/g, ' ');
  if (!normalized) return null;
  if (normalized.length > COA_NUMBER_MAX_LENGTH || /[\u0000-\u001f\u007f]/.test(normalized)) {
    throw new Error(`رقم شهادة التحليل COA غير صالح (حتى ${COA_NUMBER_MAX_LENGTH} حرفًا)`);
  }
  return normalized;
}

export interface QualityGateInput {
  /** إعداد «اعتماد جودة قبل استلام المنتج النهائي» مفعّل؟ */
  requireQc: boolean;
  qualityResult?: QualityResult | null;
  qualityNotes?: string | null;
  /** رقم شهادة التحليل — إلزامي مع نتيجة مطابقة عند تفعيل اعتماد الجودة. */
  coaNumber?: string | null;
}

export interface QualityGateDecision {
  allowed: boolean;
  /** سبب المنع بالعربية عند الرفض، وإلا null. */
  reason: string | null;
}

/**
 * بوابة استلام المنتج النهائي:
 * - نتيجة «غير مطابقة» تمنع الاستلام دائمًا، حتى لو أُقفل إعداد اعتماد الجودة.
 * - «مطابقة بشروط» تحتاج ملاحظات توضح الشرط.
 * - عند تفعيل اعتماد الجودة: لا استلام بلا نتيجة فحص أو ملاحظات اعتماد
 *   (الملاحظات وحدها تكفي توافقًا مع الأوامر القديمة).
 */
export function qualityGate(input: QualityGateInput): QualityGateDecision {
  const notes = String(input.qualityNotes ?? '').trim();
  if (input.qualityResult === 'failed') {
    return {
      allowed: false,
      reason: 'نتيجة فحص الجودة «غير مطابقة» — لا يمكن استلام المنتج النهائي؛ أعد المعالجة أو ألغِ الأمر',
    };
  }
  if (input.qualityResult === 'conditional' && !notes) {
    return {
      allowed: false,
      reason: 'نتيجة «مطابقة بشروط» تحتاج ملاحظات جودة توضح الشرط قبل استلام المنتج النهائي',
    };
  }
  if (
    input.requireQc &&
    (input.qualityResult === 'passed' || input.qualityResult === 'conditional') &&
    !String(input.coaNumber ?? '').trim()
  ) {
    return {
      allowed: false,
      reason: 'سجّل رقم شهادة التحليل COA مع نتيجة فحص الجودة قبل استلام المنتج النهائي',
    };
  }
  if (input.requireQc && !input.qualityResult && !notes) {
    return {
      allowed: false,
      reason: 'اعتماد الجودة مطلوب قبل استلام المنتج النهائي — سجّل نتيجة الفحص أو ملاحظات الاعتماد أولًا',
    };
  }
  return { allowed: true, reason: null };
}

export interface ConsumptionVariance {
  plannedQty: Dec;
  actualQty: Dec;
  /** الفعلي − المخطط (موجب = استهلاك زائد، سالب = توفير). */
  varianceQty: Dec;
  /** نسبة الانحراف % من المخطط، أو null إذا كان المخطط صفرًا. */
  variancePercent: Dec | null;
  plannedCost: Dec;
  actualCost: Dec;
  /** تكلفة الانحراف = (الفعلي − المخطط) × سعر الوحدة وقت التصنيع. */
  varianceCost: Dec;
}

/** انحراف سطر استهلاك واحد بسعر الوحدة وقت التصنيع. */
export function consumptionVariance(
  plannedQty: Dec | string | number,
  actualQty: Dec | string | number,
  unitPrice: Dec | string | number
): ConsumptionVariance {
  const planned = dec(plannedQty);
  const actual = dec(actualQty);
  const price = dec(unitPrice);
  const varianceQty = sub(actual, planned);
  return {
    plannedQty: planned,
    actualQty: actual,
    varianceQty,
    variancePercent: planned === 0n ? null : mul(div(varianceQty, planned), dec(100)),
    plannedCost: mul(planned, price),
    actualCost: mul(actual, price),
    varianceCost: mul(varianceQty, price),
  };
}

export interface VarianceSummary {
  plannedCost: Dec;
  actualCost: Dec;
  varianceCost: Dec;
  /** نسبة انحراف التكلفة الكلية %، أو null إذا كانت التكلفة المخططة صفرًا. */
  variancePercent: Dec | null;
  /** عدد الأسطر ذات الانحراف غير الصفري. */
  deviatingLines: number;
}

/** ملخص انحراف كل أسطر الاستهلاك (خامات + تعبئة) للدفعة. */
export function summarizeVariance(lines: ConsumptionVariance[]): VarianceSummary {
  const plannedCost = add(...lines.map((line) => line.plannedCost));
  const actualCost = add(...lines.map((line) => line.actualCost));
  const varianceCost = sub(actualCost, plannedCost);
  return {
    plannedCost,
    actualCost,
    varianceCost,
    variancePercent: plannedCost === 0n ? null : mul(div(varianceCost, plannedCost), dec(100)),
    deviatingLines: lines.filter((line) => line.varianceQty !== 0n).length,
  };
}

export interface ActualConsumptionInput {
  kind: 'raw_material' | 'packaging';
  id: string;
  actualQuantity: Dec | string | number;
}

/**
 * يتحقق من مدخلات الاستهلاك الفعلي ويحوّلها لخريطة «kind:id ← كمية».
 * يرفض التكرار والكميات السالبة والمعرّفات الفارغة؛ الكمية صفر مسموحة
 * (صنف لم يُستهلك فعليًا). غياب السطر يعني «الفعلي = المخطط».
 */
export function parseActualConsumption(
  input: ActualConsumptionInput[] | null | undefined
): Map<string, Dec> {
  const map = new Map<string, Dec>();
  if (!input) return map;
  for (const line of input) {
    if (!line || (line.kind !== 'raw_material' && line.kind !== 'packaging') || !String(line.id ?? '').trim()) {
      throw new Error('سطر استهلاك فعلي غير صالح');
    }
    const key = `${line.kind}:${line.id}`;
    if (map.has(key)) throw new Error('سطر استهلاك فعلي مكرر لنفس الصنف');
    const qty = dec(line.actualQuantity);
    if (qty < 0n) throw new Error('الكمية المستهلكة فعليًا لا يمكن أن تكون سالبة');
    map.set(key, qty);
  }
  return map;
}

export interface BulkYield {
  bulkQuantity: Dec;
  /** الناتج الكلي = الجيد + الهالك، بوحدات المنتج نفسها. */
  outputQuantity: Dec;
  /** الناتج − الخلطة (سالب = فاقد تعبئة، موجب = ناتج أكبر من الخلطة المسجلة). */
  varianceQty: Dec;
  /** نسبة الناتج من الخلطة %، أو null إذا لم تُسجل خلطة. */
  yieldPercent: Dec | null;
}

/** عائد الخلطة: مقارنة كمية الخلطة قبل التعبئة بالناتج الفعلي + الهالك. */
export function bulkYield(
  bulkQuantity: Dec | string | number | null | undefined,
  actualQuantity: Dec | string | number,
  wastage: Dec | string | number = 0
): BulkYield {
  const bulk = dec(bulkQuantity ?? 0);
  const output = add(dec(actualQuantity), dec(wastage));
  return {
    bulkQuantity: bulk,
    outputQuantity: output,
    varianceQty: sub(output, bulk),
    yieldPercent: bulk === 0n ? null : mul(div(output, bulk), dec(100)),
  };
}
