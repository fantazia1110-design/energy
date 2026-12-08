/**
 * غلاف عميل لمكتبة JsBarcode (D3) — Code128 / EAN-13.
 * تُستورَد المكتبة ديناميكياً لتجنّب الوصول إلى document/canvas أثناء SSR.
 */
'use client';

import type { BarcodeType } from './barcode-service';
import { BCD_COLORS } from '@/design/palette/screens/inventory';
import { downloadBlob } from '@/lib/download-file';

export interface BarcodeRenderOptions {
  width?: number;
  height?: number;
  displayValue?: boolean;
  fontSize?: number;
  margin?: number;
  lineColor?: string;
  background?: string;
}

const DEFAULTS: Required<BarcodeRenderOptions> = {
  width: 2,
  height: 60,
  displayValue: true,
  fontSize: 16,
  margin: 4,
  lineColor: BCD_COLORS.black,
  background: BCD_COLORS.white,
};

function formatForJsBarcode(type: BarcodeType): string {
  return type === 'ean13' ? 'EAN13' : 'CODE128';
}

/** رسم باركود داخل عنصر <svg> موجود */
export async function renderBarcodeSvg(
  element: SVGSVGElement | null,
  value: string,
  type: BarcodeType,
  options: BarcodeRenderOptions = {}
): Promise<void> {
  if (!element) return;
  const JsBarcode = (await import('jsbarcode')).default;
  JsBarcode(element, value, {
    ...DEFAULTS,
    ...options,
    format: formatForJsBarcode(type),
  });
}

/** الحصول على SVG النصي لباركود (للعرض/التصدير) */
export async function barcodeSvgString(
  value: string,
  type: BarcodeType,
  options: BarcodeRenderOptions = {}
): Promise<string> {
  const JsBarcode = (await import('jsbarcode')).default;
  const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  JsBarcode(holder, value, {
    ...DEFAULTS,
    ...options,
    format: formatForJsBarcode(type),
  });
  return new XMLSerializer().serializeToString(holder);
}

/** تنزيل ملف SVG */
export async function downloadBarcodeSvg(
  value: string,
  type: BarcodeType,
  filename: string,
  options: BarcodeRenderOptions = {}
): Promise<void> {
  const svg = await barcodeSvgString(value, type, options);
  downloadBlob(
    [svg],
    filename.endsWith('.svg') ? filename : `${filename}.svg`,
    'image/svg+xml;charset=utf-8'
  );
}
