/* ══════════════════════════════════════════════════════════════════════
 *  تصدير Excel — ملف متعدد الأوراق بالألوان الكاملة
 *  أخضر بالكامل لو ربح / أحمر بالكامل لو خسارة + كل الرسومات
 * ══════════════════════════════════════════════════════════════════════ */
import type { DeckData } from './pricing-deck';
import { cssFontName } from './font-stack';

type X = {
  deep: string;
  mid: string;
  text: string;
  sub: string;
  rowA: string;
  rowB: string;
  border: string;
  state: string;
  accent: string;
};

const XL = (down: boolean): X =>
  down
    ? {
        deep: 'FF7F1D1D',
        mid: 'FF991B1B',
        text: 'FF7F1D1D',
        sub: 'FFB91C1C',
        rowA: 'FFFDE8E8',
        rowB: 'FFFFF5F5',
        border: 'FFDC2626',
        state: 'خسارة',
        accent: 'FFEF4444',
      }
    : {
        deep: 'FF14532D',
        mid: 'FF166534',
        text: 'FF14532D',
        sub: 'FF15803D',
        rowA: 'FFE9FBEE',
        rowB: 'FFF6FEF9',
        border: 'FF16A34A',
        state: 'ربح',
        accent: 'FF22C55E',
      };

/* الخطوط تُقرأ من :root وقت التصدير، مش من ثابت اتحمّل مرة واحدة. */
const fontEn = () => cssFontName('--font-en');
const fontAr = () => cssFontName('--font-ar');
const fontNumber = () => cssFontName('--font-number');
/* Arabic-only ranges (without Arabic-Indic digits) so numeric cells stay on the Latin stack. */
const AR_LETTERS = /[\u0621-\u063A\u0641-\u064A\u066E-\u066F\u0671-\u06D3\u06FA-\u06FC\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
const hasArabic = (s: string) => AR_LETTERS.test(String(s));
const isNumericValue = (s: string) =>
  !hasArabic(s) && !/[A-Za-z]/.test(String(s)) && /[0-9\u0660-\u0669\u06F0-\u06F9]/.test(String(s));
const fontFor = (s: string) => (isNumericValue(s) ? fontNumber() : hasArabic(s) ? fontAr() : fontEn());

const thin = (c: string) => ({ style: 'thin' as const, color: { argb: c } });
const boxAll = (c: string) => ({ top: thin(c), left: thin(c), bottom: thin(c), right: thin(c) });

function title(ws: import('exceljs').Worksheet, c: X, text: string, span: number, row: number) {
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: fontAr(), size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.mid } };
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.mergeCells(row, 1, row, span);
  for (let i = 1; i <= span; i++) ws.getCell(row, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.mid } };
  ws.getRow(row).height = 30;
}

function sub(ws: import('exceljs').Worksheet, c: X, text: string, span: number, row: number) {
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: fontAr(), size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.accent } };
  cell.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.mergeCells(row, 1, row, span);
  for (let i = 1; i <= span; i++) ws.getCell(row, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.accent } };
  ws.getRow(row).height = 24;
}

function head(ws: import('exceljs').Worksheet, c: X, cols: string[], row: number) {
  cols.forEach((h, i) => {
    const cell = ws.getCell(row, i + 1);
    cell.value = h;
    cell.font = { name: fontAr(), size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.deep } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = boxAll(c.border);
  });
  ws.getRow(row).height = 26;
}

function dataRow(ws: import('exceljs').Worksheet, c: X, vals: string[], row: number, span: number) {
  const fill = row % 2 === 0 ? c.rowA : c.rowB;
  vals.forEach((v, i) => {
    const cell = ws.getCell(row, i + 1);
    cell.value = v;
    cell.font = { name: fontFor(v), size: 11, bold: i === 0 && !isNumericValue(v), color: { argb: i === 0 ? c.text : c.deep } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
    cell.alignment = { vertical: 'middle', horizontal: i === 0 ? 'right' : 'center', wrapText: true };
    cell.border = boxAll(c.border);
  });
  void span;
  ws.getRow(row).height = 22;
}

function note(ws: import('exceljs').Worksheet, c: X, text: string, row: number, span: number) {
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = { name: fontAr(), size: 11, bold: true, color: { argb: c.text } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
  cell.alignment = { vertical: 'middle', horizontal: 'right', wrapText: true };
  cell.border = boxAll(c.border);
  ws.mergeCells(row, 1, row, span);
  for (let i = 1; i <= span; i++) {
    ws.getCell(row, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
    ws.getCell(row, i).border = boxAll(c.border);
  }
  ws.getRow(row).height = 22;
}

function widths(ws: import('exceljs').Worksheet, w: number[]) {
  w.forEach((v, i) => {
    ws.getColumn(i + 1).width = v;
  });
}

function rtl(ws: import('exceljs').Worksheet) {
  ws.views = [{ rightToLeft: true, state: 'frozen', ySplit: 0 }];
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
}

export async function exportDeckExcel(d: DeckData, icons: Record<string, string>): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const c = XL(d.down);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'BRAVO — تسعير المنتجات';
  wb.created = new Date();

  /* ---------- ورقة الغلاف ---------- */
  const s0 = wb.addWorksheet('الغلاف');
  rtl(s0);
  s0.columns = [{ width: 30 }, { width: 26 }, { width: 26 }, { width: 26 }];
  const big = s0.getCell('A2');
  big.value = 'بريزنتيشن خطوات التسعير';
  big.font = { name: fontFor(String(big.value)), size: 28, bold: true, color: { argb: 'FFFFFFFF' } };
  big.alignment = { vertical: 'middle', horizontal: 'center' };
  s0.mergeCells('A2:D2');
  for (let i = 1; i <= 4; i++) s0.getCell(2, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.mid } };
  s0.getRow(2).height = 46;

  const stt = s0.getCell('A3');
  stt.value = `الحالة: ${c.state}`;
  stt.font = { name: fontFor(String(stt.value)), size: 18, bold: true, color: { argb: c.deep } };
  stt.alignment = { vertical: 'middle', horizontal: 'center' };
  s0.mergeCells('A3:D3');
  for (let i = 1; i <= 4; i++) s0.getCell(3, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
  s0.getRow(3).height = 32;

  const hl = s0.getCell('A4');
  hl.value = d.quality ? `${d.headline} — الجودة: ${d.quality.label}` : d.headline;
  hl.font = { name: fontFor(String(hl.value)), size: 13, bold: true, color: { argb: c.sub } };
  hl.alignment = { vertical: 'middle', horizontal: 'center' };
  s0.mergeCells('A4:D4');
  s0.getRow(4).height = 24;

  /* 🖼️ صورة المنتج فوق الملخص — data URL ⇒ base64 لـ ExcelJS */
  let afterImage = 6;
  if (d.productImage) {
    const mime = (d.productImage.split(',')[0] || '').toLowerCase();
    const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpeg' : 'png';
    const b64 = d.productImage.split(',')[1] || '';
    if (b64) {
      const im = wb.addImage({ base64: b64, extension: ext });
      s0.addImage(im, { tl: { col: 0.15, row: 4.2 }, ext: { width: 150, height: 150 } });
      s0.mergeCells('A5:D5');
      s0.getRow(5).height = 100;
      afterImage = 7;
    }
  }

  let r = afterImage;
  title(s0, c, 'الملخص الكامل', 4, r++);
  for (const card of d.summary) {
    const a = s0.getCell(r, 1);
    a.value = card.l;
    a.font = { name: fontFor(String(a.value)), size: 12, bold: true, color: { argb: c.text } };
    a.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
    a.alignment = { vertical: 'middle', horizontal: 'right' };
    a.border = boxAll(c.border);
    const b = s0.getCell(r, 2);
    b.value = card.v;
    b.font = { name: fontFor(card.v), size: 13, bold: !isNumericValue(card.v), color: { argb: c.deep } };
    b.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
    b.alignment = { vertical: 'middle', horizontal: 'center' };
    b.border = boxAll(c.border);
    s0.mergeCells(r, 2, r, 4);
    for (let i = 2; i <= 4; i++) {
      s0.getCell(r, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowA } };
      s0.getCell(r, i).border = boxAll(c.border);
    }
    s0.getRow(r).height = 24;
    r++;
  }
  r++;
  title(s0, c, 'الخطوات بالتفصيل', 4, r++);
  for (let i = 0; i < d.pages.length; i++) {
    const p = d.pages[i];
    const a = s0.getCell(r, 1);
    a.value = `${i + 1}. ${p.title}`;
    a.font = { name: fontFor(String(a.value)), size: 12, bold: true, color: { argb: c.text } };
    a.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowB } };
    a.alignment = { vertical: 'middle', horizontal: 'right', wrapText: true };
    a.border = boxAll(c.border);
    const b = s0.getCell(r, 2);
    b.value = `${p.label} — ${p.big}`;
    b.font = { name: fontFor(String(b.value)), size: 12, bold: true, color: { argb: c.deep } };
    b.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowB } };
    b.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    b.border = boxAll(c.border);
    s0.mergeCells(r, 2, r, 4);
    for (let k = 2; k <= 4; k++) {
      s0.getCell(r, k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.rowB } };
      s0.getCell(r, k).border = boxAll(c.border);
    }
    s0.getRow(r).height = 24;
    r++;
  }
  r++;
  title(s0, c, 'الرسومات', 4, r++);
  let imgRow = r;
  const keys = ['mat', 'op', 'total', 'sell', 'trend'];
  keys.forEach((k, i) => {
    const id = icons[k];
    if (!id) return;
    const b64 = id.split(',')[1] || '';
    if (!b64) return;
    const im = wb.addImage({ base64: b64, extension: 'png' });
    s0.addImage(im, { tl: { col: 0.15 + i, row: imgRow - 1 }, ext: { width: 110, height: 110 } });
  });
  s0.getRow(imgRow).height = 92;
  r = imgRow + 7;
  if (d.warnings.length) {
    title(s0, c, 'تنبيهات', 4, r++);
    for (const w of d.warnings) note(s0, c, w, r++, 4);
  }
  s0.getCell(r + 1, 1).value = d.stamp;
  s0.getCell(r + 1, 1).font = { name: fontFor(String(d.stamp)), size: 10, color: { argb: c.sub } };

  /* ---------- ورقة: الخطوات (5 خطوات كاملة) ---------- */
  const s1 = wb.addWorksheet('الخطوات');
  rtl(s1);
  widths(s1, [6, 22, 26, 24, 46, 34]);
  let q = 1;
  s1.getRow(q).height = 8;
  q++;
  for (let i = 0; i < d.pages.length; i++) {
    const p = d.pages[i];
    const pct = Math.round(((i + 1) / d.pages.length) * 100);
    sub(s1, c, `خطوة ${i + 1} من ${d.pages.length} — ${p.title}  (${pct}%)`, 6, q++);
    head(s1, c, ['البند', 'القيمة', 'التفصيل', 'الحالة'], q);
    q++;
    dataRow(s1, c, [p.label, p.big, p.title, c.state], q++, 6);
    for (const card of p.cards) dataRow(s1, c, [card.l, card.v, '', ''], q++, 6);
    for (const n of p.notes) note(s1, c, n, q++, 6);
    q++;
  }

  /* ---------- ورقة: جدول البيانات ---------- */
  const s2 = wb.addWorksheet('جدول البيانات');
  rtl(s2);
  widths(s2, [26, 34, 24, 24, 18]);
  title(s2, c, 'جدول بيانات التسعير', 5, 1);
  head(s2, c, ['البند', 'التفصيل', 'للقطعة', 'للطلبية', 'النسبة'], 3);
  let z = 4;
  for (const row of d.table) dataRow(s2, c, [row.label, row.detail, row.piece, row.order, row.pct], z++, 5);

  /* ---------- ورقة: الخامات ---------- */
  if (d.materials.length) {
    const s3 = wb.addWorksheet('الخامات');
    rtl(s3);
    widths(s3, [34, 22, 18, 24, 24]);
    title(s3, c, 'تفاصيل الخامات', 5, 1);
    head(s3, c, ['الخامة', 'الوزن', 'النسبة', 'سعر الكيلو', 'التكلفة'], 3);
    let y = 4;
    for (const m of d.materials) dataRow(s3, c, [m.name, m.grams, m.pct, m.price, m.cost], y++, 5);
  }

  /* ---------- ورقة: التشغيل ---------- */
  if (d.opRows.length) {
    const s4 = wb.addWorksheet('تكاليف التشغيل');
    rtl(s4);
    widths(s4, [34, 26, 18, 24, 20]);
    title(s4, c, 'تفاصيل تكاليف التشغيل', 5, 1);
    head(s4, c, ['البند', 'الفئة', 'النوع', 'المبلغ', 'من التكلفة'], 3);
    let x2 = 4;
    for (const o of d.opRows) dataRow(s4, c, [o.name, o.categoryLabel, o.kindLabel, o.amount, o.share], x2++, 5);
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
