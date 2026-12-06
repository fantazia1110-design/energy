/**
 * تصدير تقارير المحاسبة إلى Excel حقيقي (xlsx) — ورقة RTL، هيدر ملوّن،
 * أرقام بصيغة مالية، وعناوين أعمدة عربية. بيستخدم exceljs زي تصدير التسعير.
 */
export interface ReportColumn {
  key: string;
  label: string;
  width?: number;
  numeric?: boolean;
}

export interface ReportSheet {
  title: string;
  subtitle?: string;
  columns: ReportColumn[];
  rows: Record<string, string | number | null | undefined>[];
  totalsRow?: Record<string, string | number | null | undefined>;
}

export async function buildReportWorkbook(sheets: ReportSheet[], creator = 'BRAVO — المحاسبة'): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = creator;
  wb.created = new Date();

  for (const sheet of sheets) {
    const ws = wb.addWorksheet(sheet.title.slice(0, 28) || 'تقرير');
    ws.views = [{ rightToLeft: true, state: 'frozen', ySplit: sheet.subtitle ? 3 : 2 }];
    ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

    ws.columns = sheet.columns.map((c) => ({ width: c.width ?? (c.numeric ? 16 : 26) }));

    const titleCell = ws.getCell('A1');
    titleCell.value = sheet.title;
    titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FF0F172A' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.mergeCells(1, 1, 1, sheet.columns.length);
    ws.getRow(1).height = 28;

    if (sheet.subtitle) {
      const sub = ws.getCell('A2');
      sub.value = sheet.subtitle;
      sub.font = { name: 'Arial', size: 10, color: { argb: 'FF64748B' } };
      sub.alignment = { horizontal: 'center' };
      ws.mergeCells(2, 1, 2, sheet.columns.length);
    }

    const headerRowIdx = sheet.subtitle ? 3 : 2;
    const header = ws.getRow(headerRowIdx);
    sheet.columns.forEach((c, i) => {
      const cell = header.getCell(i + 1);
      cell.value = c.label;
      cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FF1E3A8A' } } };
    });
    header.height = 22;
    header.commit();

    sheet.rows.forEach((r, ri) => {
      const row = ws.getRow(headerRowIdx + 1 + ri);
      sheet.columns.forEach((c, ci) => {
        const cell = row.getCell(ci + 1);
        const v = r[c.key];
        if (c.numeric) {
          const n = Number(v ?? 0);
          cell.value = Number.isFinite(n) ? n : 0;
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'left' };
        } else {
          cell.value = v === null || v === undefined ? '' : String(v);
          cell.alignment = { horizontal: 'right' };
        }
        cell.font = { name: 'Arial', size: 10 };
        if (ri % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      });
    });

    if (sheet.totalsRow) {
      const row = ws.getRow(headerRowIdx + 1 + sheet.rows.length);
      sheet.columns.forEach((c, ci) => {
        const cell = row.getCell(ci + 1);
        const v = sheet.totalsRow?.[c.key];
        if (c.numeric) {
          const n = Number(v ?? 0);
          cell.value = Number.isFinite(n) ? n : 0;
          cell.numFmt = '#,##0.00';
        } else {
          cell.value = v === null || v === undefined ? '' : String(v);
        }
        cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      });
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
