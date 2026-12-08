import { P } from '../design/system/palette';
/* ══════════════════════════════════════════════════════════════════════
 *  تصدير بريزنتيشن خطوات التسعير — صورة PNG + PDF + Excel
 *  بيصدّر الـ presentation كله (5 خطوات) بالألوان الكاملة:
 *  أخضر بالكامل لو ربح، أحمر بالكامل لو خسارة.
 *  كل الألوان inline عشان الـ rasterization يطلع بنفس الشكل بالظبط.
 * ══════════════════════════════════════════════════════════════════════ */

import { DECK_COLORS } from '@/design/palette/screens/core';
import { cssFontStack } from './font-stack';

export const PRES_ART_SRCS: Record<string, string> = {
  mat: '/icons/raw-materials-lab.png',
  op: '/icons/pres-2-factory.png',
  total: '/icons/pres-3-scale.png',
  sell: '/icons/pres-4-tag.png',
  trend: '/icons/pres-5-trend.png',
};

export type DeckCard = { l: string; v: string };
export type DeckPage = {
  key: string;
  title: string;
  label: string;
  big: string;
  icon: string;
  cards: DeckCard[];
  notes: string[];
};
export type DeckRow = { label: string; detail: string; piece: string; order: string; pct: string };
export type DeckMat = { name: string; grams: string; pct: string; price: string; cost: string };
export type DeckOp = { name: string; categoryLabel: string; kindLabel: string; amount: string; share: string };

export type DeckData = {
  down: boolean;
  headline: string;
  /** صورة المنتج كـ data URL — بتظهر فوق الغلاف. فاضية = مفيش صورة */
  productImage?: string;
  /** درجة جودة التركيبة — تظهر كشارة في الغلاف ورؤوس الصفحات. */
  quality?: { label: string; color: string };
  summary: DeckCard[];
  pages: DeckPage[];
  table: DeckRow[];
  materials: DeckMat[];
  opRows: DeckOp[];
  warnings: string[];
  stamp: string;
};

/* ---------- الثيم: أخضر بالكامل أو أحمر بالكامل ---------- */
type Theme = {
  grad: string;
  gradSoft: string;
  deep: string;
  mid: string;
  text: string;
  sub: string;
  row: string;
  row2: string;
  border: string;
  bg: string;
  chip: string;
  onGrad: string;
  state: string;
};

function theme(down: boolean): Theme {
  return down
    ? {
        grad: `linear-gradient(145deg,${DECK_COLORS.red400} 0%,${DECK_COLORS.red700} 100%)`,
        gradSoft: `linear-gradient(145deg,${DECK_COLORS.red200} 0%,${DECK_COLORS.red300} 100%)`,
        deep: `${DECK_COLORS.red900}`,
        mid: `${DECK_COLORS.red800}`,
        text: `${DECK_COLORS.red900}`,
        sub: `${DECK_COLORS.red700}`,
        row: `${DECK_COLORS.cfdeaea}`,
        row2: `${DECK_COLORS.cfff5f5}`,
        border: `${DECK_COLORS.red600}`,
        bg: `${DECK_COLORS.red50}`,
        chip: `linear-gradient(145deg,${DECK_COLORS.red500} 0%,${DECK_COLORS.red700} 100%)`,
        onGrad: `${DECK_COLORS.white}`,
        state: 'خسارة',
      }
    : {
        grad: `linear-gradient(145deg,${DECK_COLORS.green400} 0%,${DECK_COLORS.green700} 100%)`,
        gradSoft: `linear-gradient(145deg,${DECK_COLORS.green200} 0%,${DECK_COLORS.green300} 100%)`,
        deep: `${DECK_COLORS.green900}`,
        mid: `${DECK_COLORS.green800}`,
        text: `${DECK_COLORS.green900}`,
        sub: `${DECK_COLORS.green700}`,
        row: `${DECK_COLORS.ce9fbee}`,
        row2: `${DECK_COLORS.cf6fef9}`,
        border: `${DECK_COLORS.green600}`,
        bg: `${DECK_COLORS.green50}`,
        chip: `linear-gradient(145deg,${DECK_COLORS.green500} 0%,${DECK_COLORS.green700} 100%)`,
        onGrad: `${DECK_COLORS.white}`,
        state: 'ربح',
      };
}

const esc = (s: string) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/* Arabic-only ranges (without Arabic-Indic digits) so numeric strings stay on the Latin stack. */
const AR_LETTERS = /[\u0621-\u063A\u0641-\u064A\u066E-\u066F\u0671-\u06D3\u06FA-\u06FC\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC]/;
const hasArabic = (s: string) => AR_LETTERS.test(String(s));
const isNumericValue = (s: string) =>
  !hasArabic(s) && !/[A-Za-z]/.test(String(s)) && /[0-9\u0660-\u0669\u06F0-\u06F9]/.test(String(s));
const fontFor = (s: string, fontAr: string, fontEn: string, fontNumber: string) =>
  isNumericValue(s) ? fontNumber : hasArabic(s) ? fontAr : fontEn;

/* ---------- تحميل الرسومات كـ data URI (عشان تتضمّن في التصدير) ---------- */
const _iconCache: Record<string, string> = {};

export async function loadIcons(): Promise<Record<string, string>> {
  const keys = Object.keys(PRES_ART_SRCS);
  await Promise.all(
    keys.map(async (k) => {
      if (_iconCache[k]) return;
      try {
        const res = await fetch(PRES_ART_SRCS[k]);
        const blob = await res.blob();
        _iconCache[k] = await new Promise<string>((ok, bad) => {
          const fr = new FileReader();
          fr.onload = () => ok(String(fr.result));
          fr.onerror = () => bad(fr.error);
          fr.readAsDataURL(blob);
        });
      } catch {
        _iconCache[k] = '';
      }
    })
  );
  return _iconCache;
}

export const DECK_W = 1240;

/* ---------- توليد HTML كامل لكل الخطوات ---------- */
export function buildDeckHtml(d: DeckData, icons: Record<string, string>): string {
  const t = theme(d.down);
  /* المستند مفتوح في iframe/window مستقل، فبنحقن خطوط الواجهة من مصدرها
     المركزي بدل ما نكرر الـ stack هنا. */
  const fontAr = cssFontStack('--font-ar');
  const fontEn = cssFontStack('--font-en');
  const fontNumber = cssFontStack('--font-number');
  const icon = (k: string, size = 132) =>
    icons[k] ? `<img src="${icons[k]}" width="${size}" height="${size}" style="display:block;object-fit:contain"/>` : '';

  const card = (c: DeckCard) => `
    <div style="background:${t.row2};border:var(--p-px-2) solid ${t.border}40;border-radius:var(--p-px-14);padding:var(--p-px-12) var(--p-px-14);box-sizing:border-box;overflow:hidden">
      <div style="font-size:var(--p-px-13-5);font-weight:700;color:${t.sub};margin-bottom:var(--p-px-6);line-height:1.4">${esc(c.l)}</div>
      <div dir="ltr" style="font-size:var(--p-px-22);font-weight:${isNumericValue(c.v) ? 700 : 900};color:${t.deep};font-family:${fontFor(c.v, fontAr, fontEn, fontNumber)};line-height:1.2">${esc(c.v)}</div>
    </div>`;

  const page = (p: DeckPage, i: number) => {
    const pct = Math.round(((i + 1) / d.pages.length) * 100);
    return `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);page-break-after:always;break-after:page;font-family:${fontAr}">

      <div style="display:flex;align-items:center;gap:var(--p-px-12);background:${t.chip};border-radius:var(--p-px-16);padding:var(--p-px-12) var(--p-px-18);color:${t.onGrad};box-sizing:border-box">
        <span style="font-size:var(--p-px-19);font-weight:900">بريزنتيشن خطوات التسعير</span>
        <span style="flex:1"></span>
        <span style="font-size:var(--p-px-13);opacity:.95">${esc(d.headline)}</span>
        ${d.quality ? `<span style="font-size:var(--p-px-13);font-weight:900;background:${d.quality.color};border:var(--p-px-2) solid P['rgba-255-255-255-55'];border-radius:var(--p-px-999);padding:var(--p-px-4) var(--p-px-14)">${esc(d.quality.label)}</span>` : ''}
        <span dir="ltr" style="font-size:var(--p-px-22);font-weight:700;font-family:${fontEn};background:P['rgba-255-255-255-22'];border:var(--p-px-2) solid P['rgba-255-255-255-55'];border-radius:var(--p-px-999);padding:var(--p-px-2) var(--p-px-14)">${pct}%</span>
        <span style="font-size:var(--p-px-13);font-weight:900;background:${t.gradSoft};color:${t.deep};border-radius:var(--p-px-999);padding:var(--p-px-4) var(--p-px-14)">${t.state}</span>
      </div>

      <div style="height:var(--p-px-8);background:P['rgba-0-0-0-10'];border-radius:var(--p-px-999);margin:var(--p-px-12) 0 var(--p-px-16);overflow:hidden">
        <div style="height:100%;width:${pct}%;background:${t.grad};border-radius:var(--p-px-999)"></div>
      </div>

      <div style="display:flex;align-items:center;gap:var(--p-px-22);background:${t.grad};border-radius:var(--p-px-20);padding:var(--p-px-20) var(--p-px-24);box-shadow:0 var(--p-px-10) var(--p-px-26) -12px P['rgba-0-0-0-55'];box-sizing:border-box">
        <div style="flex:0 0 var(--p-px-150);height:var(--p-px-150);display:flex;align-items:center;justify-content:center">${icon(p.icon, 140)}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:var(--p-px-13);font-weight:800;color:P['rgba-255-255-255-92']">خطوة ${i + 1} من ${d.pages.length}</div>
          <div style="font-size:var(--p-px-31);font-weight:900;color:${DECK_COLORS.white2};line-height:1.25;margin:var(--p-px-3) 0">${esc(p.title)}</div>
          <div style="font-size:var(--p-px-15);font-weight:700;color:P['rgba-255-255-255-9']">${esc(p.label)}</div>
        </div>
        <div dir="ltr" style="flex:0 0 auto;background:P['rgba-255-255-255-94'];color:${t.deep};border-radius:var(--p-px-16);padding:var(--p-px-12) var(--p-px-20);font-size:var(--p-px-30);font-weight:${isNumericValue(p.big) ? 700 : 900};font-family:${fontFor(p.big, fontAr, fontEn, fontNumber)}">${esc(p.big)}</div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(${p.cards.length <= 3 ? Math.max(1, p.cards.length) : p.cards.length === 4 ? 2 : 3},1fr);gap:var(--p-px-12);margin-top:var(--p-px-16)">
        ${p.cards.map(card).join('')}
      </div>

      <ul style="list-style:none;margin:var(--p-px-16) 0 0;padding:0;display:flex;flex-direction:column;gap:var(--p-px-9)">
        ${p.notes
          .map(
            (n) => `<li style="background:${t.row};border:var(--p-px-2) solid ${t.border}55;border-inline-start:var(--p-px-7) solid ${t.border};border-radius:var(--p-px-10);padding:var(--p-px-11) var(--p-px-15);font-size:var(--p-px-14-5);font-weight:700;color:${t.text};line-height:1.65;box-sizing:border-box">${esc(n)}</li>`
          )
          .join('')}
      </ul>

      <div style="display:flex;align-items:center;margin-top:var(--p-px-16);font-size:var(--p-px-12);font-weight:700;color:${t.sub}">
        <span>${esc(d.stamp)}</span>
        <span style="flex:1"></span>
        <span>صفحة ${i + 1} من ${d.pages.length}</span>
      </div>
    </section>`;
  };

  const sumRow = (c: DeckCard) => `
    <div style="background:${t.row2};border:var(--p-px-2) solid ${t.border}40;border-radius:var(--p-px-14);padding:var(--p-px-13) var(--p-px-15);box-sizing:border-box;overflow:hidden">
      <div style="font-size:var(--p-px-13-5);font-weight:700;color:${t.sub};margin-bottom:var(--p-px-6);line-height:1.4">${esc(c.l)}</div>
      <div dir="ltr" style="font-size:var(--p-px-22);font-weight:${isNumericValue(c.v) ? 700 : 900};color:${t.deep};font-family:${fontFor(c.v, fontAr, fontEn, fontNumber)};line-height:1.2">${esc(c.v)}</div>
    </div>`;

  const cover = `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.grad};padding:var(--p-px-40);page-break-after:always;break-after:page;font-family:${fontAr};display:flex;flex-direction:column;justify-content:center;min-height:var(--p-px-640)">
      <div style="text-align:center">
        ${
          d.productImage
            ? `<div style="width:var(--p-px-200);height:var(--p-px-200);margin:0 auto var(--p-px-20);background:P['rgba-255-255-255-96'];border:var(--p-px-4) solid P['rgba-255-255-255-7'];border-radius:var(--p-px-36);display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 var(--p-px-18) var(--p-px-40) -14px P['rgba-0-0-0-5']"><img src="${d.productImage}" style="max-width:100%;max-height:100%;object-fit:contain"/></div>`
            : ''
        }
        <div style="display:flex;justify-content:center;align-items:center;gap:var(--p-px-12);flex-wrap:wrap">
          <div style="display:inline-block;background:P['rgba-255-255-255-2'];border:var(--p-px-3) solid P['rgba-255-255-255-6'];border-radius:var(--p-px-999);padding:var(--p-px-8) var(--p-px-26);color:${DECK_COLORS.white2};font-size:var(--p-px-16);font-weight:900">${esc(d.headline)}</div>
          ${d.quality ? `<div style="display:inline-block;background:${d.quality.color};border:var(--p-px-3) solid P['rgba-255-255-255-6'];border-radius:var(--p-px-999);padding:var(--p-px-8) var(--p-px-26);color:${DECK_COLORS.white2};font-size:var(--p-px-16);font-weight:900">الجودة: ${esc(d.quality.label)}</div>` : ''}
        </div>
        <h1 style="color:${DECK_COLORS.white2};font-size:var(--p-px-52);font-weight:900;margin:var(--p-px-20) 0 var(--p-px-8);line-height:1.2">بريزنتيشن خطوات التسعير</h1>
        <div style="color:P['rgba-255-255-255-95'];font-size:var(--p-px-24);font-weight:800;margin-bottom:var(--p-px-26)">5 خطوات من الخامات لحد النتيجة الصافية</div>
        <div style="display:inline-block;background:${t.gradSoft};color:${t.deep};border-radius:var(--p-px-20);padding:var(--p-px-16) var(--p-px-46);font-size:var(--p-px-36);font-weight:900">الحالة: ${t.state}</div>
        <div style="margin-top:var(--p-px-26);display:flex;justify-content:center;gap:var(--p-px-14);flex-wrap:wrap">
          ${['mat', 'op', 'total', 'sell', 'trend'].map((k) => `<div style="width:var(--p-px-112);height:var(--p-px-112);background:P['rgba-255-255-255-16'];border:var(--p-px-2) solid P['rgba-255-255-255-4'];border-radius:var(--p-px-20);display:flex;align-items:center;justify-content:center">${icon(k, 96)}</div>`).join('')}
        </div>
      </div>
    </section>`;

  const sum = `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);page-break-after:always;break-after:page;font-family:${fontAr}">
      <div style="background:${t.chip};color:${t.onGrad};border-radius:var(--p-px-16);padding:var(--p-px-14) var(--p-px-20);font-size:var(--p-px-21);font-weight:900">الملخص الكامل — ${esc(d.headline)}</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:var(--p-px-12);margin-top:var(--p-px-16)">${d.summary.map(sumRow).join('')}</div>
      ${
        d.warnings.length
          ? `<ul style="list-style:none;margin:var(--p-px-16) 0 0;padding:0;display:flex;flex-direction:column;gap:var(--p-px-9)">
              ${d.warnings
                .map(
                  (w) => `<li style="background:${t.row};border:var(--p-px-2) dashed ${t.border};border-radius:var(--p-px-10);padding:var(--p-px-10) var(--p-px-14);font-size:var(--p-px-14-5);font-weight:800;color:${t.text}">${esc(w)}</li>`
                )
                .join('')}
             </ul>`
          : ''
      }
    </section>`;

  const thead = `<tr>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">البند</th>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">التفصيل</th>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">للقطعة</th>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">للطلبية</th>
      <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">النسبة</th>
    </tr>`;

  const body = (rows: string[][]) =>
    rows
      .map(
        (r, i) => `<tr style="background:${i % 2 ? t.row : t.row2}">
          ${r
            .map((c, j) => {
              const numeric = j >= 2 && isNumericValue(c);
              const w = j === 0 ? 800 : numeric ? 700 : 600;
              return `<td dir="${j >= 2 ? 'ltr' : 'rtl'}" style="border:var(--p-px-1) solid ${t.border}55;padding:var(--p-px-9) var(--p-px-10);font-size:var(--p-px-14);font-family:${fontFor(c, fontAr, fontEn, fontNumber)};font-weight:${w};color:${j === 0 ? t.text : t.deep};text-align:${j >= 2 ? 'center' : j === 0 ? 'right' : 'center'}">${esc(c)}</td>`;
            })
            .join('')}
        </tr>`
      )
      .join('');

  const data = `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);page-break-after:always;break-after:page;font-family:${fontAr}">
      <div style="background:${t.chip};color:${t.onGrad};border-radius:var(--p-px-16);padding:var(--p-px-14) var(--p-px-20);font-size:var(--p-px-21);font-weight:900">جدول بيانات التسعير</div>
      <table style="width:100%;border-collapse:collapse;margin-top:var(--p-px-14)" dir="rtl">${thead}<tbody>${body(d.table.map((r) => [r.label, r.detail, r.piece, r.order, r.pct]))}</tbody></table>
    </section>`;

  const matSec = d.materials.length
    ? `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);page-break-after:always;break-after:page;font-family:${fontAr}">
      <div style="background:${t.chip};color:${t.onGrad};border-radius:var(--p-px-16);padding:var(--p-px-14) var(--p-px-20);font-size:var(--p-px-21);font-weight:900">تفاصيل الخامات</div>
      <table style="width:100%;border-collapse:collapse;margin-top:var(--p-px-14)" dir="rtl">
        <tr>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">الخامة</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">الوزن</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">النسبة</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">سعر الكيلو</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">التكلفة</th>
        </tr>
        ${body(d.materials.map((m) => [m.name, m.grams, m.pct, m.price, m.cost]))}
      </table>
    </section>`
    : '';

  const opSec = d.opRows.length
    ? `
    <section style="width:${DECK_W}px;box-sizing:border-box;background:${t.bg};padding:var(--p-px-22);font-family:${fontAr}">
      <div style="background:${t.chip};color:${t.onGrad};border-radius:var(--p-px-16);padding:var(--p-px-14) var(--p-px-20);font-size:var(--p-px-21);font-weight:900">تفاصيل تكاليف التشغيل</div>
      <table style="width:100%;border-collapse:collapse;margin-top:var(--p-px-14)" dir="rtl">
        <tr>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">البند</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">الفئة</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">النوع</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">المبلغ</th>
          <th style="background:${t.mid};color:${DECK_COLORS.white2};padding:var(--p-px-11);font-size:var(--p-px-15);border:var(--p-px-1) solid ${t.border}">من التكلفة</th>
        </tr>
        ${body(d.opRows.map((o) => [o.name, o.categoryLabel, o.kindLabel, o.amount, o.share]))}
      </table>
    </section>`
    : '';

  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>تقرير التسعير</title></head>
    <body style="margin:0;padding:0;background:${t.deep}">${cover}${sum}${d.pages.map(page).join('')}${data}${matSec}${opSec}</body></html>`;
}

/* ---------- PNG: تحويل الـ HTML لصورة عبر SVG foreignObject ---------- */
async function rasterize(html: string, width: number, scale: number): Promise<Blob> {
  const H = await new Promise<number>((ok, bad) => {
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.setAttribute('title', 'deck-measure');
    f.style.cssText = `position:fixed;left:-100000px;top:0;width:${width}px;height:var(--p-px-900);border:0;visibility:hidden`;
    f.srcdoc = html;
    f.onload = () => {
      const go = () => {
        try {
          const doc = f.contentDocument;
          if (!doc?.body || !doc.documentElement) {
            bad(new Error('تعذّر تجهيز التقرير'));
            return;
          }
          const h = Math.max(doc.body.scrollHeight, doc.body.getBoundingClientRect().height, doc.documentElement.scrollHeight);
          ok(Math.ceil(h));
        } catch (e) {
          bad(e);
        }
      };
      f.onload = null;
      if (f.contentDocument && f.contentDocument.readyState === 'complete') setTimeout(go, 60);
      else setTimeout(go, 260);
    };
    document.body.appendChild(f);
    setTimeout(() => {
      try {
        document.body.removeChild(f);
      } catch {
        /* الإطار اتشال خلاص */
      }
    }, 20000);
  });

  const body = html.replace(/^[\s\S]*?<body[^>]*>/i, '').replace(/<\/body>[\s\S]*$/i, '');
  const xhtml = `<div xmlns="http://www.w3.org/1999/xhtml" dir="rtl" lang="ar" style="width:${width}px;margin:0;padding:0">${body}</div>`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${H * scale}" viewBox="0 0 ${width} ${H}">` +
    `<foreignObject x="0" y="0" width="${width}" height="${H}">${xhtml}</foreignObject></svg>`;

  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const img = new Image();
  await new Promise<void>((ok, bad) => {
    img.onload = () => ok();
    img.onerror = () => bad(new Error('فشل تحويل التقرير لصورة'));
    img.src = url;
  });

  const cv = document.createElement('canvas');
  cv.width = Math.ceil(width * scale);
  cv.height = Math.ceil(H * scale);
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('تعذّر تجهيز اللوحة');
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('تعذّر حفظ الصورة');
  return blob;
}

export async function exportDeckPng(d: DeckData, icons: Record<string, string>, scale = 2): Promise<Blob> {
  return rasterize(buildDeckHtml(d, icons), DECK_W, scale);
}

/* ---------- PDF: طباعة الـ HTML كله (أخضر/أحمر كامل) ---------- */
export function exportDeckPdf(d: DeckData, icons: Record<string, string>): boolean {
  const t = theme(d.down);
  const html = buildDeckHtml(d, icons).replace(
    '</head>',
    `<style>
      @page{size:${DECK_W}px ${Math.round(DECK_W * 0.707)}px;margin:0}
      html,body{margin:0;padding:0;background:${DECK_COLORS.white2};-webkit-print-color-adjust:exact;print-color-adjust:exact}
      section{page-break-after:always;break-after:page}
      section:last-child{page-break-after:auto;break-after:auto}
      *{-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important}
      table,div,ul{page-break-inside:avoid;break-inside:avoid}
      @media screen{body{background:${t.deep};padding:var(--p-px-14)}}
    </style></head>`
  );

  const w = window.open('', '_blank', 'width=1280,height=900');
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => {
    try { w.print(); } catch { /* المتصفح منع الطباعة */ }
  }, 900);
  return true;
}
