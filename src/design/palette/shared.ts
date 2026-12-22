/**
 * المصدر المركزي الوحيد لألوان TS/TSX المشتركة في BRAVO
 * ---------------------------------------------------------------------------
 * كل لون دلالي/مقياسي مكرر بين خرائط الشاشات (src/design/palette/screens)
 * معرَّف هنا مرة واحدة فقط، والخرائط تشير إليه بنفس المفتاح والقيمة
 * والترتيب — فتغيير اللون هنا يغيّره في كل الشاشات، ولا يتغير أي مظهر.
 *
 * القيم الخام نفسها من P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 *
 * استثناءات مقصودة تبقى محلية في خريطتها (قيمة مختلفة لنفس الاسم،
 * محفوظة كما كانت حتى لا يتغير مظهر أي شاشة): white المختصرة،
 * ودرجات أقلية مثل red200/red900 وgreen400/green600 وsky600
 * وviolet50/violet800 وamber50 وcyan300 وpink600/pink700،
 * وred950/violet200 (قيمتان متعادلتان بلا أغلبية).
 * الألوان الفريدة لشاشة واحدة تبقى في خريطتها أيضًا.
 */
import { P } from '../system/palette';

/** الألوان المشتركة بين خرائط الشاشات — تعريف واحد لكل اسم/قيمة. */
export const SHARED_COLORS = {
  black: P['000000'],
  white: P['ffffff'],
  slate300: P['cbd5e1'],
  slate400: P['94a3b8'],
  slate500: P['64748b'],
  slate600: P['475569'],
  slate700: P['334155'],
  slate900: P['0f172a'],
  stone600: P['57534e'],
  red100: P['fee2e2'],
  red200: P['fee2e2'],
  red300: P['fca5a5'],
  red400: P['f87171'],
  red500: P['ef4444'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  red800: P['991b1b'],
  red900: P['7f1d1d'],
  orange100: P['ffedd5'],
  orange300: P['fdba74'],
  orange400: P['fb923c'],
  orange500: P['f97316'],
  orange600: P['ea580c'],
  orange700: P['c2410c'],
  amber50: P['fffbeb'],
  amber200: P['fde68a'],
  amber400: P['fbbf24'],
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  amber700: P['b45309'],
  amber800: P['92400e'],
  amber900: P['78350f'],
  yellow300: P['fde047'],
  yellow400: P['facc15'],
  yellow500: P['eab308'],
  yellow600: P['ca8a04'],
  yellow700: P['a16207'],
  green200: P['bbf7d0'],
  green300: P['86efac'],
  green400: P['4ade80'],
  green500: P['22c55e'],
  green600: P['16a34a'],
  green700: P['15803d'],
  green800: P['166534'],
  green900: P['14532d'],
  emerald400: P['34d399'],
  emerald500: P['10b981'],
  emerald600: P['059669'],
  emerald700: P['047857'],
  emerald800: P['065f46'],
  teal400: P['2dd4bf'],
  teal600: P['0d9488'],
  cyan300: P['67e8f9'],
  cyan400: P['22d3ee'],
  cyan500: P['06b6d4'],
  cyan600: P['0891b2'],
  cyan700: P['0e7490'],
  sky400: P['38bdf8'],
  sky500: P['0ea5e9'],
  sky600: P['0284c7'],
  sky700: P['0369a1'],
  blue100: P['dbeafe'],
  blue300: P['93c5fd'],
  blue400: P['60a5fa'],
  blue500: P['3b82f6'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  blue800: P['1e40af'],
  indigo100: P['e0e7ff'],
  indigo300: P['a5b4fc'],
  indigo400: P['818cf8'],
  indigo500: P['6366f1'],
  indigo600: P['4f46e5'],
  indigo700: P['4338ca'],
  violet50: P['f5f3ff'],
  violet100: P['ede9fe'],
  violet300: P['c4b5fd'],
  violet400: P['a78bfa'],
  violet500: P['8b5cf6'],
  violet600: P['7c3aed'],
  violet700: P['6d28d9'],
  violet800: P['5b21b6'],
  violet900: P['4c1d95'],
  purple500: P['a855f7'],
  purple600: P['9333ea'],
  fuchsia400: P['e879f9'],
  fuchsia500: P['d946ef'],
  fuchsia600: P['c026d3'],
  fuchsia700: P['a21caf'],
  pink100: P['fce7f3'],
  pink300: P['f9a8d4'],
  pink400: P['f472b6'],
  pink500: P['ec4899'],
  pink600: P['db2777'],
  pink700: P['be185d'],
  rose400: P['fb7185'],
  rose600: P['e11d48'],
} as const;

export interface ModuleOverride { main: string; light: string; soft: string; }

/**
 * ألوان الوحدات — التعريف الوحيد.
 * كانت مكررة حرفيًا في DEFAULT_MODULES وSECTION_PALETTE.modules
 * ومرآة سطرًا بسطر في MODULE_COLORS داخل src/config/sections.ts؛
 * الثلاثة الآن يشيرون إلى هذا الجدول نفسه.
 * القيم مطابقة تمامًا لما كانت تعرضه الصفحات قبل التوحيد.
 */
export const MODULE_PALETTE: Record<string, ModuleOverride> = {
  'raw-materials': { main: P['3b82f6'], light: P['3b82f614'], soft: P['3b82f633'] },
  customers: { main: P['0ea5e9'], light: P['f0f9ff'], soft: P['bae6fd'] },
  suppliers: { main: P['7c6f5d'], light: P['faf8f4'], soft: P['e3ddd0'] },
  purchases: { main: P['0369a1'], light: P['f0f9ff'], soft: P['bae6fd'] },
  settings: { main: P['475569'], light: P['f1f5f9'], soft: P['cbd5e1'] },
  formulas: { main: P['7c3aed'], light: P['f5f3ff'], soft: P['ddd6fe'] },
  books: { main: P['8b5cf6'], light: P['faf5ff'], soft: P['e9d5ff'] },
  'formula-lab': { main: P['d97706'], light: P['fffbeb'], soft: P['fde68a'] },
  expenses: { main: P['ea580c'], light: P['fff7ed'], soft: P['fed7aa'] },
  products: { main: P['0891b2'], light: P['ecfeff'], soft: P['a5f3fc'] },
  packaging: { main: P['a21caf'], light: P['fdf4ff'], soft: P['f5d0fe'] },
  pos: { main: P['059669'], light: P['ecfdf5'], soft: P['a7f3d0'] },
  production: { main: P['0d9488'], light: P['f0fdfa'], soft: P['99f6e4'] },
  inventory: { main: P['dc2626'], light: P['fef2f2'], soft: P['fecaca'] },
  warehouses: { main: P['4f46e5'], light: P['eef2ff'], soft: P['c7d2fe'] },
  sales: { main: P['16a34a'], light: P['f0fdf4'], soft: P['bbf7d0'] },
  invoices: { main: P['c2410c'], light: P['fff7ed'], soft: P['fdba74'] },
  debts: { main: P['e11d48'], light: P['fff1f2'], soft: P['fecdd3'] },
  reports: { main: P['059669'], light: P['ecfdf5'], soft: P['a7f3d0'] },
  academy: { main: P['c026d3'], light: P['fdf4ff'], soft: P['f0abfc'] },
  dashboard: { main: P['6d28d9'], light: P['f5f3ff'], soft: P['ddd6fe'] },
};

/**
 * هوية الأقسام الثلاثة + الاحتياطي + ألوان الوحدات (بالمرجع أعلاه).
 * يستهلكها src/config/sections.ts فقط؛ لا شاشة تعرّف هذه القيم ثانية.
 * لون واحد لكل قسم + درجة فاتحة واحدة، وأي درجة أخرى تُحسب
 * وقت الحاجة بـ color-mix من نفس اللون.
 */
export const SECTION_PALETTE = {
  sections: {
    detergents: { color: P['2563eb'], colorLight: P['3b82f6'] },
    cosmetics: { color: P['7c3aed'], colorLight: P['8b5cf6'] },
    perfumes: { color: P['d97706'], colorLight: P['fbbf24'] },
  },
  fallback: { color: P['2563eb'], colorLight: P['3b82f6'] },
  modules: MODULE_PALETTE,
} as const;
