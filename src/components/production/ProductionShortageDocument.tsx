/**
 * ============================================================
 *  تقرير نواقص التصنيع — مستند مطبوع (فاتورة)
 *  ------------------------------------------------------------
 *  نفس هوية مستند أمر الشراء: ورقة A4، شريط علوي، جدول بنود،
 *  شريط إجماليات، ومساحة توقيعات — ليعمل كـ«فاتورة نواقص» تُرسل
 *  للمورد أو للمخزن لصرف النواقص.
 *
 *  يُستخدم في: /print/production-shortage/[id]
 * ============================================================
 */
import { formatNumber, formatDate } from '@/lib/display-format';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';

export interface ShortageRow {
  kind: 'raw_material' | 'packaging';
  name: string;
  code: string | null;
  requiredQty: string;
  availableQty: string;
  shortageQty: string;
  surplusQty: string;
  unit: string;
  unitPrice: string;
  estimatedCost: string;
  supplierName?: string | null;
}

export interface ProductionShortageDocumentData {
  batchNumber: string;
  productName: string;
  productCode?: string | null;
  productImage?: string | null;
  formulaName: string;
  formulaCode?: string | null;
  plannedQuantity: string;
  batchQuantity: string;
  unit: string;
  /** ملخّص الطلبية — يطابق شريط الملخّص على الشاشة */
  rawCount: number;
  packagingCount: number;
  pieces: string;
  createdAt?: string | null;
  organization?: {
    id?: string;
    name?: { ar?: string | null; en?: string | null; fr?: string | null } | string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    taxNumber?: string | null;
  } | null;
}

export default function ProductionShortageDocument({
  data,
  shortages,
  surpluses,
}: {
  data: ProductionShortageDocumentData;
  shortages: ShortageRow[];
  surpluses: ShortageRow[];
}) {
  const org = data.organization ?? null;
  const nameObj = typeof org?.name === 'string' ? null : org?.name;
  const orgName = nameObj?.ar || nameObj?.en || (typeof org?.name === 'string' ? org.name : null) || 'BRAVO';
  const orgAddress = org?.address || '';
  const orgPhone = org?.phone || '';
  const orgEmail = org?.email || '';
  const orgTax = org?.taxNumber ? `السجل الضريبي: ${org.taxNumber}` : '';

  const num = (v: string | number | null | undefined) => formatNumber(Number(v ?? 0) || 0, 2);
  const qty = (v: string | number | null | undefined) => formatNumber(Number(v ?? 0) || 0, 4);
  const count = (v: string | number | null | undefined) => formatNumber(Number(v ?? 0) || 0, 0);

  const shortageTotal = shortages.reduce((s, r) => s + Number(r.estimatedCost || 0), 0);

  return (
    <div className="psc-print">
      <style>{`
        .psc-print {
          --sc: var(--pr-teal-600);
          --sc-deep: var(--pr-c-0f766e);
          --sc-light: var(--pr-c-f0fdfa);
          --sc-soft: var(--pr-c-99f6e4);
          --sc-pale: var(--pr-c-ccfbf1);
          --ink: var(--pr-c-0f2942);
          --muted: var(--pr-slate-600);
          --line: var(--pr-slate-200);

          background: linear-gradient(160deg, var(--pr-c-ccfbf1) 0%, var(--pr-c-f0fdfa) 55%, var(--pr-white) 100%);
          min-height: 100vh;
          padding: var(--p-rem-0-85) var(--p-rem-1) var(--p-rem-2);
          font-family: var(--font-ar);
          direction: rtl;
          color: var(--ink);
        }
        .psc-sheet {
          max-width: var(--p-px-780); margin: 0 auto;
          border: var(--p-px-2) solid transparent;
          border-radius: var(--p-px-16);
          background:
            linear-gradient(var(--pr-white), var(--pr-white)) padding-box,
            linear-gradient(135deg, var(--sc), color-mix(in srgb, var(--sc) 42%, var(--pr-white)) 38%, var(--sc) 68%, color-mix(in srgb, var(--sc) 76%, var(--pr-black))) border-box;
          box-shadow: 0 var(--p-px-20) var(--p-px-46) -22px color-mix(in srgb, var(--sc) 55%, transparent), 0 var(--p-px-2) var(--p-px-6) var(--pr-slate-900-06);
          padding: var(--p-px-13) var(--p-px-14) var(--p-px-11);
          font-size: var(--p-px-12-5);
        }
        .psc-company-row { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--p-rem-1); }
        .psc-company-brand { display: flex; align-items: center; gap: var(--p-rem-0-5); }
        .psc-company-mark {
          width: var(--p-rem-2-4); height: var(--p-rem-2-4); border-radius: var(--p-rem-0-7);
          background: linear-gradient(135deg, var(--sc), var(--sc-deep));
          color: var(--pr-white); display: flex; align-items: center; justify-content: center;
          font-weight: 900; font-size: var(--p-rem-1);
        }
        .psc-company-name { font-size: var(--p-rem-1-05); font-weight: 900; color: var(--sc-deep); margin: 0; }
        .psc-company-meta { font-size: var(--p-rem-0-66); color: var(--muted); font-weight: 600; line-height: 1.6; margin: 0; }
        .psc-band {
          margin-top: var(--p-px-10); padding: var(--p-px-8) var(--p-px-11); border-radius: var(--p-rem-0-8);
          background: linear-gradient(135deg, var(--sc), var(--sc-deep));
          color: var(--pr-white); display: flex; justify-content: space-between; align-items: center; gap: var(--p-rem-0-75); flex-wrap: wrap;
        }
        .psc-band-title { font-size: var(--p-rem-1); font-weight: 900; margin: 0; }
        .psc-band-side { display: flex; flex-direction: column; align-items: flex-start; gap: var(--p-px-2); }
        .psc-band-chip {
          font-size: var(--p-rem-0-66); font-weight: 800; background: var(--pr-white-20);
          border: var(--p-px-1) solid var(--pr-white-40); border-radius: var(--p-px-999); padding: var(--p-px-2) var(--p-px-8);
        }
        .psc-meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--p-px-6); margin-top: var(--p-px-9); }
        .psc-meta-cell { border: var(--p-px-1-2) solid var(--sc-soft); border-radius: var(--p-rem-0-6); padding: var(--p-px-5) var(--p-px-7); background: var(--sc-light); }
        /* آخر خلية (قطع التعبئة) تمتد بعرض الصف بدل ما تسيب ٣/٢ فراغ */
        .psc-meta-cell:last-child { grid-column: 1 / -1; }
        .psc-meta-cell span { display: block; font-size: var(--p-rem-0-6); font-weight: 700; color: var(--muted); }
        .psc-meta-cell strong { font-size: var(--p-rem-0-82); font-weight: 900; color: var(--sc-deep); }
        .psc-section-title {
          margin: var(--p-px-11) 0 var(--p-px-5); font-size: var(--p-rem-0-76); font-weight: 900; color: var(--sc-deep);
          display: flex; align-items: center; gap: var(--p-rem-0-4);
        }
        .psc-section-title::after { content: ''; flex: 1; height: var(--p-px-1); background: var(--sc-soft); }
        .psc-table { width: 100%; border-collapse: collapse; font-size: var(--p-rem-0-74); }
        .psc-table th {
          background: var(--sc-light); color: var(--sc-deep); font-weight: 900; font-size: var(--p-rem-0-7);
          padding: var(--p-px-6) var(--p-px-5); border: var(--p-px-1) solid var(--sc-soft); text-align: right; white-space: nowrap;
        }
        .psc-table td { padding: var(--p-px-5); border: var(--p-px-1) solid var(--line); text-align: right; }
        .psc-table td.psc-center { text-align: center; }
        .psc-table tbody tr:nth-child(even) { background: var(--pr-c-fafafa); }
        .psc-badge {
          display: inline-block; border-radius: var(--p-px-999); padding: var(--p-px-1) var(--p-px-7); font-size: var(--p-rem-0-62); font-weight: 900;
          background: var(--sc-pale); color: var(--sc-deep); white-space: nowrap;
        }
        .psc-badge-short { background: var(--pr-red-100); color: var(--pr-red-700); }
        .psc-badge-extra { background: var(--pr-green-100); color: var(--pr-green-700); }
        .psc-badge-pack { background: var(--pr-purple-100); color: var(--pr-c-7e22ce); }
        .psc-empty { padding: var(--p-px-12); text-align: center; font-weight: 800; color: var(--muted); background: var(--sc-light); border-radius: var(--p-rem-0-7); }
        .psc-totals { display: flex; justify-content: flex-start; gap: var(--p-px-10); margin-top: var(--p-px-9); flex-wrap: wrap; }
        .psc-total {
          border: var(--p-px-1-4) solid var(--sc-soft); border-radius: var(--p-rem-0-7); padding: var(--p-px-6) var(--p-px-10);
          background: var(--sc-light); min-width: var(--p-rem-8);
        }
        .psc-total span { display: block; font-size: var(--p-rem-0-62); font-weight: 700; color: var(--muted); }
        .psc-total strong { font-size: var(--p-rem-0-95); font-weight: 900; color: var(--sc-deep); }
        .psc-total.hero { background: linear-gradient(135deg, var(--sc), var(--sc-deep)); border-color: transparent; }
        .psc-total.hero span, .psc-total.hero strong { color: var(--pr-white); }
        .psc-notes { font-size: var(--p-rem-0-72); line-height: 1.7; color: var(--muted); margin-top: var(--p-px-8); }
        .psc-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--p-rem-0-5); margin: var(--p-px-9) 0 var(--p-px-4); }
        .psc-sig { border: var(--p-px-1-5) dashed var(--sc-soft); border-radius: var(--p-rem-0-9); padding: var(--p-rem-0-25) var(--p-rem-0-45); height: var(--p-px-44); display: flex; flex-direction: column; justify-content: space-between; background: var(--sc-light); }
        .psc-sig span { font-size: var(--p-rem-0-66); font-weight: 800; color: var(--pr-slate-700); }
        .psc-sig small { font-size: var(--p-rem-0-59); font-weight: 600; color: var(--muted); }
        .psc-foot { margin-top: var(--p-px-7); font-size: var(--p-rem-0-6); color: var(--muted); text-align: center; font-weight: 600; }

        @page { size: A4; margin: 8mm; }
        @media print {
          body:not([data-invoice-open]) #bravo-workspace > *:not(.main-content) { display: none !important; }
          body:not([data-invoice-open]) main.main-content > *:not(.psc-print) { display: none !important; }
          .psc-print {
            background: var(--pr-white) !important; min-height: 0 !important; padding: 0 !important; margin: 0 !important;
          }
          .psc-sheet {
            position: static !important; max-width: none !important; width: 100% !important;
            border: none !important; border-radius: 0 !important; box-shadow: none !important; margin: 0 !important; padding: 0 !important;
          }
          .psc-table thead { display: table-header-group; }
          .psc-table tr { break-inside: avoid; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        @media (max-width: var(--p-px-640)) {
          .psc-company-row { flex-direction: column; }
          .psc-meta { grid-template-columns: repeat(2, 1fr); }
          .psc-signatures { grid-template-columns: 1fr; }
        }
      `}</style>

      <article className="psc-sheet">
        {/* ترويسة الشركة */}
        <div className="psc-company-row">
          <div className="psc-company-brand">
            <span className="psc-company-mark">B</span>
            <div>
              <p className="psc-company-name">{orgName}</p>
              <p className="psc-company-meta">
                {orgAddress}
                {orgPhone ? ` · ${orgPhone}` : ''}
                {orgEmail ? ` · ${orgEmail}` : ''}
                {orgTax ? ` · ${orgTax}` : ''}
              </p>
            </div>
          </div>
          <div className="si-psd-1">
            <p className="si-psd-2 psc-company-name" >تقرير نواقص التصنيع</p>
            <p className="psc-company-meta">أمر التصنيع: <span dir="ltr">{data.batchNumber}</span></p>
            <p className="psc-company-meta">تاريخ الطباعة: <span dir="ltr">{formatDate(new Date())}</span></p>
          </div>
        </div>

        {/* شريط العنوان */}
        <div className="psc-band">
          <div>
            <p className="psc-band-title">كشف الأصناف الناقصة والفائضة</p>
            <p className="si-psd-3 psc-company-meta" >
              {data.productName} · {data.formulaName}
            </p>
          </div>
          <div className="psc-band-side">
            <span className="psc-band-chip">عدد النواقص: {shortages.length}</span>
            <span className="psc-band-chip">عدد الفائض: {surpluses.length}</span>
          </div>
        </div>

        {/* بيانات الدفعة */}
        <div className="psc-meta">
          <div className="psc-meta-cell">
            <span>المنتج</span>
            <strong>{data.productName}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>التركيبة</span>
            <strong>{data.formulaName}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>الكمية المخططة</span>
            <strong>{qty(data.plannedQuantity)} {data.unit}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>حجم الدفعة</span>
            <strong>{qty(data.batchQuantity)} {data.unit}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>عدد الخامات</span>
            <strong>{count(data.rawCount)}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>أنواع العبوات</span>
            <strong>{count(data.packagingCount)}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>قطع التعبئة</span>
            <strong>{count(data.pieces)} قطعة</strong>
          </div>
        </div>

        {/* جدول النواقص */}
        <p className="psc-section-title">النواقص المطلوبة للصرف</p>
        {shortages.length === 0 ? (
          <div className="psc-empty">لا توجد نواقص — جميع المكوّنات متوفرة في المخزون</div>
        ) : (
          <Table className="psc-table">
            <THead>
              <TR>
                <TH  className="pshd-auto-1">#</TH>
                <TH  className="pshd-auto-2">الصنف</TH>
                <TH  className="pshd-auto-3">النوع</TH>
                <TH  className="pshd-auto-4">المطلوب</TH>
                <TH  className="pshd-auto-4">المتاح</TH>
                <TH  className="pshd-auto-4">الناقص</TH>
                <TH  className="pshd-auto-5">الوحدة</TH>
                <TH  className="pshd-auto-4">سعر الوحدة</TH>
                <TH  className="pshd-auto-3">التكلفة التقديرية</TH>
              </TR>
            </THead>
            <TBody>
              {shortages.map((r, i) => (
                <TR key={`${r.kind}-${r.name}-${i}`}>
                  <TD className="psc-center">{i + 1}</TD>
                  <TD>
                    <strong>{r.name}</strong>
                    {r.code ? <div className="si-psd-4" dir="ltr">{r.code}</div> : null}
                  </TD>
                  <TD className="psc-center">
                    <span className={`psc-badge ${r.kind === 'packaging' ? 'psc-badge-pack' : ''}`}>
                      {r.kind === 'packaging' ? 'تعبئة' : 'خامة'}
                    </span>
                  </TD>
                  <TD>{qty(r.requiredQty)}</TD>
                  <TD>{qty(r.availableQty)}</TD>
                  <TD>
                    <span className="psc-badge psc-badge-short">{qty(r.shortageQty)}</span>
                  </TD>
                  <TD className="psc-center">{r.unit || '—'}</TD>
                  <TD>{num(r.unitPrice)}</TD>
                  <TD>
                    <strong>{num(r.estimatedCost)}</strong>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}

        {/* جدول الفائض */}
        <p className="psc-section-title">الأصناف الفائضة (متوفر أكثر من المطلوب)</p>
        {surpluses.length === 0 ? (
          <div className="psc-empty">لا يوجد فائض</div>
        ) : (
          <Table className="psc-table">
            <THead>
              <TR>
                <TH  className="pshd-auto-1">#</TH>
                <TH  className="pshd-auto-6">الصنف</TH>
                <TH  className="pshd-auto-7">النوع</TH>
                <TH  className="pshd-auto-8">المتاح</TH>
                <TH  className="pshd-auto-8">الفائض</TH>
                <TH  className="pshd-auto-9">الوحدة</TH>
              </TR>
            </THead>
            <TBody>
              {surpluses.map((r, i) => (
                <TR key={`sur-${r.kind}-${r.name}-${i}`}>
                  <TD className="psc-center">{i + 1}</TD>
                  <TD>
                    <strong>{r.name}</strong>
                    {r.code ? <div className="si-psd-4" dir="ltr">{r.code}</div> : null}
                  </TD>
                  <TD className="psc-center">
                    <span className={`psc-badge ${r.kind === 'packaging' ? 'psc-badge-pack' : ''}`}>
                      {r.kind === 'packaging' ? 'تعبئة' : 'خامة'}
                    </span>
                  </TD>
                  <TD>{qty(r.availableQty)}</TD>
                  <TD>
                    <span className="psc-badge psc-badge-extra">{qty(r.surplusQty)}</span>
                  </TD>
                  <TD className="psc-center">{r.unit || '—'}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}

        {/* الإجماليات */}
        <div className="psc-totals">
          <div className="psc-total">
            <span>إجمالي عدد النواقص</span>
            <strong>{shortages.length}</strong>
          </div>
          <div className="psc-total">
            <span>إجمالي نوع النواقص</span>
            <strong>{shortages.filter((r) => r.kind === 'raw_material').length} خامة / {shortages.filter((r) => r.kind === 'packaging').length} عبوة</strong>
          </div>
          <div className="psc-total hero">
            <span>التكلفة التقديرية للصرف</span>
            <strong>{num(shortageTotal)}</strong>
          </div>
        </div>

        <p className="psc-notes">
          يُصرف من المخزن على أساس هذا الكشف بعد اعتماد مخزون المخزن. الأسعار التقديرية بآخر متوسط تكلفة مسجل،
          وقد تختلف عن قيمة الفاتورة النهائية. أي كمية فائضة تُرحَّل للمخزون ولا تُستهلك.
          <br />
          <strong className="si-psd-5">
            يمكن تحويل هذا الكشف إلى أوامر شراء مسودة لكل مورد من زر «طلب شراء مقترح» في صفحة أمر التصنيع.
          </strong>
        </p>

        {/* التوقيعات */}
        <div className="psc-signatures">
          <div className="psc-sig"><span>أمين المخزن</span><small>الاسم والتوقيع</small></div>
          <div className="psc-sig"><span>مسؤول الإنتاج</span><small>الاسم والتوقيع</small></div>
          <div className="psc-sig"><span>المدير</span><small>الاسم والتوقيع</small></div>
        </div>

        <p className="psc-foot">هذا مستند مطبوع من نظام BRAVO ERP — تقرير نواقص أمر التصنيع {data.batchNumber}</p>
      </article>
    </div>
  );
}
