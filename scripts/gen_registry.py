# -*- coding: utf-8 -*-
"""يولّد سجل مكونات القسم من الكود نفسه — بشمول كل الاستيرادات غير المباشرة.

⚠️ الحالة (B80): المولّد **مجمَّد** ولا يُنتج مخرجات صحيحة على الشجرة الحالية.
   السبب: imports_of()/ui_used() بيتتبّعوا `src/components/ui` فقط، وبعد ترحيل
   الواجهات لـ`src/design/primitives` و`src/design/system` بقى عدد المكوّنات
   المكتشَفة = صفر، فأي كتابة كانت هتصفّر `uses` في templates.ts وتخرّب الكتالوج.
   (حصل فعلًا مرة، واترجعت يدويًا.)

   إجراءات الحماية المضافة:
   1) الافتراضي **dry-run** — لا يكتب أي ملف. الكتابة تحتاج `--write`.
   2) فحص سلامة: لو صفر مكوّنات → يخرج بكود 2 قبل أي كتابة.
   3) لا يكتب templates.ts لو كان هيصفّر قائمة `uses` لبلوك فيه أسماء.

   لإعادة تشغيله لاحقًا: وسّع imports_of() ليغطي طبقات design/*، ثم قارن
   خرجه بالملف الحي قبل `--write`.
"""
import json, re, sys
from pathlib import Path
from collections import deque

# وضع التشغيل: الافتراضي معاينة فقط (لا يكتب أي ملف).
# الكتابة تحتاج --write صريح + نجاح فحص السلامة في القسم 7.
WRITE = '--write' in sys.argv

ROOT = Path('.').resolve()
SRC = ROOT / 'src'
UI = SRC / 'components/ui'

# ---------- مكتبة المكوّنات المشتركة: قرار مقصودمش تلقائي ----------
SHARED = {
    'FormCard', 'FormHeader', 'FormTabs', 'Field', 'FieldAddon',
    'StatCard', 'StatusBadge', 'CurrencyBadge', 'UnitBadge',
    'DeleteConfirm', 'Modal', 'Select', 'UnitSelect', 'MeasureField',
    'ActionButton', 'ActionMenu', 'HeaderActionButton', 'HeaderImportExport',
    'SectionHeaderBar', 'DataTable', 'EmptyState', 'SupplierCard', 'MoneyAmount',
}

def camel_to_kebab(name):
    return re.sub(r'(?<=[a-z0-9])(?=[A-Z])', '-', name).lower()

ANY_IMPORT = re.compile(r"import\s+([^;']*?)\s*from\s*'([^']+)'")

def parse_clause(clause):
    out = []
    clause = clause.strip()
    m = re.search(r'\*\s+as\s+(\w+)', clause)
    if m:
        out.append(m.group(1))
    head = clause.split('{')[0]
    for part in head.split(','):
        part = part.strip()
        if part and re.fullmatch(r'\w+', part.split(' as ')[-1].strip()):
            out.append(part.split(' as ')[-1].strip())
    nm = re.search(r'\{([\s\S]*?)\}', clause)
    if nm:
        for part in nm.group(1).split(','):
            part = part.strip()
            if part and re.fullmatch(r'\w+', part.split(' as ')[-1].strip()):
                out.append(part.split(' as ')[-1].strip())
    return out

_cache = {}
def imports_of(path: Path):
    """قائمة (نص_المسار, الأسماء) لكل ملف"""
    f = str(path)
    if f in _cache:
        return _cache[f]
    if not path.exists():
        _cache[f] = []
        return []
    txt = path.read_text(encoding='utf-8')
    res = []
    for m in ANY_IMPORT.finditer(txt):
        spec = m.group(2)
        if spec.startswith('@/'):
            target = SRC / spec[2:]
        elif spec.startswith('.'):
            target = (path.parent / spec).resolve()
        else:
            continue
        # ملف .tsx|.ts
        cands = [target.with_suffix('.tsx'), Path(str(target) + '.tsx'),
                 target.with_suffix('.ts'), Path(str(target) + '.ts'), target]
        for c in cands:
            if c.exists() and c.is_file():
                res.append((c, parse_clause(m.group(1))))
                break
    _cache[f] = res
    return res

def resolve_ui(path: Path):
    """لو الملف ده في components/ui، اسمه وباركيلاته"""
    names = set()
    try:
        rel = path.relative_to(UI)
    except ValueError:
        return names
    if rel.stem == 'rm-table':
        txt = path.read_text(encoding='utf-8')
        for ex in re.finditer(r'export\s+(?:default\s+)?function\s+(\w+)', txt):
            names.add(ex.group(1))
        for ex in re.finditer(r'export\s*\{([^}]*)\}', txt):
            for part in ex.group(1).split(','):
                n = part.strip().split(' as ')[-1].strip()
                if n:
                    names.add(n)
    else:
        names.add(rel.stem)
    return names


# ---------- مستبعدات: هيكل البرنامج وأدوات، مش مكوّنات واجهة للقسم ----------
EXCLUDE = {
    'AppShell', 'Sidebar', 'SectionSidebar', 'TemplatesSidebar', 'Toast',
    'SectionPage', 'PageHeader', 'ScrollButtons',
    'SmoothScroll', 'TemplateBlockView', 'StableSpan',
    'badgeTone', 'rm-table', 'CountryFlag',
    'ComponentRegistry',   # بلوك السجل نفسه — مش مكوّن قسم
}

# ---------- ملفات العرض ----------
view_files = sorted(
    [f for f in (SRC / 'components/sections/views').glob('*.tsx')] +
    [f for f in (SRC / 'components/settings').glob('*.tsx')] +
    [f for f in (SRC / 'components/sections').glob('*.tsx')]
)

def section_of(path: Path):
    txt = path.read_text(encoding='utf-8')
    secs = re.findall(r'data-section=\{?"([a-z0-9-]+)"\}?', txt)
    if secs:
        return secs[0]
    m = re.match(r'(.+?)View\.tsx$', path.name)
    return camel_to_kebab(m.group(1)) if m else None

def ui_used(path: Path):
    """كل مكوّنات components/ui المستخدمة — مباشرة وغير مباشرة."""
    found = {}
    seen = set()
    q = deque([path])
    while q:
        cur = q.popleft()
        if str(cur) in seen:
            continue
        seen.add(str(cur))
        for target, names in imports_of(cur):
            try:
                rel = target.relative_to(UI)
            except ValueError:
                q.append(target)
                continue
            for n in resolve_ui(target):
                found.setdefault(n, f'src/components/ui/{rel.name}'.replace('rm-table.tsx', 'rm-table.tsx'))
            q.append(target)
    return found

# ---------- الأقسام ----------
tt = (ROOT / 'src/config/templates.ts').read_text(encoding='utf-8')
sections = {m.group(1): m.group(2) for m in re.finditer(r"key:\s*'([a-z0-9-]+)',\s*label:\s*'([^']*)'", tt)}
blocks_by_section, cur = {}, None
for line in tt.splitlines():
    mk = re.search(r"key:\s*'([a-z0-9-]+)',\s*label:", line)
    if mk:
        cur = mk.group(1); blocks_by_section.setdefault(cur, [])
    if cur and 'uses:' in line:
        blocks_by_section[cur].extend(re.findall(r'<(\w+)\s*/>', line))

inventory = {}
for vf in view_files:
    sec = section_of(vf)
    if not sec:
        continue
    inv = inventory.setdefault(sec, {'views': [], 'components': {}})
    inv['views'].append(vf.name)
    for n, f in ui_used(vf).items():
        inv['components'][n] = f

out = {}
for sec in sorted(set(list(inventory) + list(sections))):
    inv = inventory.get(sec, {'views': [], 'components': {}})
    tmpl = sorted(set(blocks_by_section.get(sec, [])))
    comps = [{'name': n, 'file': f, 'shared': n in SHARED}
             for n, f in sorted(inv['components'].items()) if n not in EXCLUDE]
    # ملفات العرض نفسها جزء من القسم — بتتقارن كمان مع قوالب التمبليت
    comps.sort(key=lambda c: (not c['shared'], c['name']))
    names = {c['name'] for c in comps} | {v[:-4] for v in inv['views']}
    out[sec] = {
        'label': sections.get(sec, sec),
        'views': sorted(inv['views']),
        'components': comps,
        'noTemplate': [c['name'] for c in comps if c['name'] not in tmpl],
        'orphanTemplate': [c for c in tmpl if c not in names and c not in EXCLUDE],
    }

# ---------- إخراج ----------
def ts_list(items, indent='  '):
    return '\n'.join(f"{indent}'{i}'," for i in items)

L = [
    "/* AUTO-GENERATED — متولّد من الكود نفسه.",
    " * المصدر: scripts/gen_registry.py",
    " * بيشمول الاستيرادات غير المباشرة (view → sub-components → ui).",
    " * عدّله من هناك مش من هنا.",
    " */",
    "",
    "export interface RegistryComponent {",
    "  name: string;",
    "  file: string;",
    "  shared: boolean;",
    "}",
    "",
    "export interface SectionInventory {",
    "  key: string;",
    "  label: string;",
    "  views: string[];",
    "  components: RegistryComponent[];",
    "  /** مستخدم في القسم ومعمول له قالب */",
    "  noTemplate: string[];",
    "  /** مكتوب في التمبليت بس مش مستخدم فعليًا في القسم */",
    "  orphanTemplate: string[];",
    "}",
    "",
    "export const COMPONENT_REGISTRY: Record<string, SectionInventory> = {",
]
for k, v in out.items():
    L += [f"  '{k}': {{", f"    key: '{k}',", f"    label: '{v['label']}',", "    views: ["]
    L += [ts_list(v['views'], '      ')]
    L += ["    ],", "    components: ["]
    L += [f"      {{ name: '{c['name']}', file: '{c['file']}', shared: {'true' if c['shared'] else 'false'} }}," for c in v['components']]
    L += ["    ],", "    noTemplate: ["]
    L += [ts_list(v['noTemplate'], '      ')]
    L += ["    ],", "    orphanTemplate: ["]
    L += [ts_list(v['orphanTemplate'], '      ')]
    L += ["    ],", "  },"]
L += [
    "};",
    "",
    "export const REGISTRY_SECTIONS = Object.keys(COMPONENT_REGISTRY);",
    "",
    "export interface RegistryTotals {",
    "  sections: number; components: number; shared: number;",
    "  bespoke: number; missingTemplate: number; orphanTemplate: number;",
    "}",
    "",
    "export const REGISTRY_TOTALS: RegistryTotals = (() => {",
    "  let components = 0, shared = 0, missingTemplate = 0, orphanTemplate = 0;",
    "  for (const inv of Object.values(COMPONENT_REGISTRY)) {",
    "    components += inv.components.length;",
    "    shared += inv.components.filter((c) => c.shared).length;",
    "    missingTemplate += inv.noTemplate.length;",
    "    orphanTemplate += inv.orphanTemplate.length;",
    "  }",
    "  return {",
    "    sections: Object.keys(COMPONENT_REGISTRY).length,",
    "    components, shared, bespoke: components - shared,",
    "    missingTemplate, orphanTemplate,",
    "  };",
    "})();",
]
# فحص سلامة: نموذج الاستيراد لازم يشوف مكوّنات. لو صفر → المولّد أقدم من الكود.
TOTAL_COMPONENTS = sum(len(v['components']) for v in out.values())
if TOTAL_COMPONENTS == 0:
    print('✖ توقف: صفر مكوّنات مكتشفة — imports_of() لا يطابق بنية الاستيراد الحالية.')
    print('   الملف المولَّد الحي (src/config/component-registry.ts) مش بيتكتب من هنا لحد ما يتصلح النموذج.')
    sys.exit(2)

REGISTRY_OUT = ROOT / 'src/config/component-registry.ts'
NEW_REGISTRY = '\n'.join(L) + '\n'
if WRITE:
    REGISTRY_OUT.write_text(NEW_REGISTRY, encoding='utf-8')
else:
    print('[dry-run] لن يُكتب component-registry.ts — استخدم --write بعد مراجعة الفرق')

# ---------- 7) تصحيح قوائم uses للبلوكات الشرطية (table/select/form kit) ----------
# البلوكات دي بترسم بس الأجزاء المستخدمة فعلاً في القسم، فقائمها النصية
# بتتخلى عن دقة. بنعيد كتابتها من السجل نفسه عشان تبقى صادقة.
KITS = {'table-kit', 'select-kit', 'form-kit', 'badges', 'stats', 'modal', 'form-parts'}
tp = ROOT / 'src/config/templates.ts'
ts = tp.read_text(encoding='utf-8')
lines = ts.splitlines(keepends=True)

cur_sec = None
sec_at = {}
for i, l in enumerate(lines):
    mk = re.search(r"key:\s*'([a-z0-9-]+)',\s*label:", l)
    if mk:
        cur_sec = mk.group(1)
    sec_at[i] = cur_sec

fixed = 0
ZEROED = []
for i, l in enumerate(lines):
    m = re.search(r"kind:\s*'(table-kit|select-kit|form-kit|badges|stats|modal|form-parts)'", l)
    if not m:
        continue
    sec = sec_at[i]
    used = {c['name'] for c in out.get(sec, {}).get('components', [])}
    names = re.findall(r"'<(\w+)\s*/>'", l)
    keep = [n for n in names if n in used]
    if keep == names:
        continue
    if not keep and names:
        # لا نسمح بتصفير قائمة uses لبلوك كان فيه أسماء:
        # معناه نموذج الاستيراد في السكربت مش شايف مكوّنات القسم الحالية،
        # والكتابة هنا بتخرّب templates.ts (حصل فعلًا).
        ZEROED.append((sec, m.group(1), names))
        continue
    new_uses = ', '.join(f"'<{n} />'" for n in keep)
    lines[i] = re.sub(r"uses: \[[^\]]*\]", f"uses: [{new_uses}]", l)
    fixed += 1

if ZEROED:
    print('✖ توقف: بلوكات هتتصفّر uses — نموذج الاستيراد مش لاقي مكوّنات القسم.')
    for sec, kind, names in ZEROED[:5]:
        print(f'   {sec}/{kind}: {", ".join(names)}')
    print('✖ لم يُكتب أي ملف. أصلح imports_of() أولًا.')
    if WRITE:
        sys.exit(2)
    fixed = 0

if fixed and WRITE:
    tp.write_text(''.join(lines), encoding='utf-8', newline='')
elif fixed:
    print(f'[dry-run] كان هيتصحح {fixed} قائمة uses — لم يُكتب templates.ts')

print('WROTE src/config/component-registry.ts')
print('uses lists corrected:', fixed)
print(json.dumps({
    'sections': len(out),
    'components': sum(len(v['components']) for v in out.values()),
    'shared': sum(1 for v in out.values() for c in v['components'] if c['shared']),
    'missingTemplate': sum(len(v['noTemplate']) for v in out.values()),
    'orphanTemplate': sum(len(v['orphanTemplate']) for v in out.values()),
}, indent=2))
print('\nformulas:', [c['name'] for c in out.get('formulas', {}).get('components', [])])