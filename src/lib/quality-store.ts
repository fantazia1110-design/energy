import { QS_COLORS } from '@/design/palette/screens/quality';
// مخزن درجات جودة التركيبات المحلي (localStorage) — عام لكل الأقسام.
// كل جودة لها: اسم + لون أساسي وفاتح. إضافة/تعديل/حذف من نافذة إدارة الجودات.

export interface QualityDef {
  id: string;
  name: string;
  c: string;
  cl: string;
  /** شرح قصير يظهر تحت الاسم */
  desc?: string;
  /** صورة الجودة (data URL أو مسار) — تُعرض مكان الإيموجي على الكارت */
  image?: string;
  /** جودة عدّلها المستخدم صراحةً — قيمها تُحترم ولا تُفرض عليها FIXED_META */
  custom?: boolean;
}

const STORAGE_KEY = 'bravo_formula_qualities_v1';

let seq = 0;
const qid = () => `qlt-${++seq}-${Math.floor(Math.random() * 1e6).toString(36)}`;

// البيانات الثابتة للدرجات المدمجة — تُفرض دائمًا حتى مع بيانات مخزنة قديمة،
// فيتحدّث الاسم والشرح والألوان لأي مستخدم عنده تخزين قديم بمجرد فتح البرنامج.
// شعبية = موف، متوسطة = أزرق، عالية VIP = ذهبي
const FIXED_META: Record<string, { c: string; cl: string; name: string; desc: string }> = {
  popular: { c: QS_COLORS.violet600, cl: QS_COLORS.violet400, name: 'جودة شعبية تجارية', desc: 'خامات اقتصادية بسعر منافس للسوق الشعبي' },
  medium: { c: QS_COLORS.blue600, cl: QS_COLORS.blue300, name: 'جودة متوسطة', desc: 'توازن مثالي بين الجودة والسعر' },
  vip: { c: QS_COLORS.amber500, cl: QS_COLORS.amber200, name: 'جودة عالية VIP', desc: 'أفخر الخامات بأعلى تركيز للتميز في الإضافة والتعديل وكل مكان' },
};

export const seedQualities: QualityDef[] = [
  { id: 'popular', name: FIXED_META.popular.name, c: FIXED_META.popular.c, cl: FIXED_META.popular.cl, desc: FIXED_META.popular.desc },
  { id: 'medium', name: FIXED_META.medium.name, c: FIXED_META.medium.c, cl: FIXED_META.medium.cl, desc: FIXED_META.medium.desc },
  { id: 'vip', name: FIXED_META.vip.name, c: FIXED_META.vip.c, cl: FIXED_META.vip.cl, desc: FIXED_META.vip.desc },
];

function withFixedMeta(list: QualityDef[]): QualityDef[] {
  let changed = false;
  const out = list.map((q) => {
    const f = FIXED_META[q.id];
    if (f && !q.custom && (q.c !== f.c || q.cl !== f.cl || q.name !== f.name || q.desc !== f.desc)) {
      changed = true;
      return { ...q, c: f.c, cl: f.cl, name: f.name, desc: f.desc };
    }
    return q;
  });
  if (changed) saveQualities(out);
  return out;
}

export function loadQualities(): QualityDef[] {
  if (typeof window === 'undefined') return seedQualities;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QualityDef[];
      if (Array.isArray(parsed) && parsed.length > 0) return withFixedMeta(parsed);
    }
  } catch {
    /* ignore */
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seedQualities));
  return seedQualities;
}

export function saveQualities(list: QualityDef[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function getQuality(id: string): QualityDef | undefined {
  return loadQualities().find((q) => q.id === id);
}

export function upsertQuality(q: QualityDef): QualityDef[] {
  const list = loadQualities();
  const idx = list.findIndex((x) => x.id === q.id);
  if (idx >= 0) {
    // أي تعديل صريح من واجهة الإدارة يصبح ملك المستخدم — لا تُعاد كتابته بالقيم المدمجة
    list[idx] = { ...q, custom: true };
  } else {
    list.push({ ...q, id: q.id || qid() });
  }
  saveQualities(list);
  return list;
}

export function deleteQuality(id: string): QualityDef[] {
  const list = loadQualities().filter((q) => q.id !== id);
  saveQualities(list);
  return list;
}
