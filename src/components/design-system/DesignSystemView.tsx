'use client';

import React, { useState } from 'react';
import { Palette, Plus, Save, Trash2, Search, Package, Users, Receipt, Settings, X } from 'lucide-react';
import { Button, Alert, PageHeader, Tabs } from '@/design/system';
import { Field } from '@/design/primitives/field/Field';

/* ============================================================
   ورقة نظام التصميم — صفحة واحدة بتعرض النظام كله:
   الألوان، الخطوط، المسافات، الأنصاف، الظلال، الحركة،
   وكل مكوّن في كل حالاته. أي حاجة هنا بتاخد شكلها من
   src/design/system (tokens.css + system.css) — مفيش قيمة محلية.
   ============================================================ */

const COLORS = [
  ['خلفية الصفحة', '--sys-bg'],
  ['سطح', '--sys-surface'],
  ['سطح ٢', '--sys-surface-2'],
  ['سطح ٣', '--sys-surface-3'],
  ['حد', '--sys-border'],
  ['حد قوي', '--sys-border-strong'],
  ['نص', '--sys-text'],
  ['نص ٢', '--sys-text-2'],
  ['نص ٣', '--sys-text-3'],
  ['لون العلامة', '--sys-brand'],
  ['علامة غامق', '--sys-brand-hover'],
  ['علامة فاتح', '--sys-brand-soft'],
  ['نجاح', '--sys-success'],
  ['نجاح فاتح', '--sys-success-soft'],
  ['تحذير', '--sys-warning'],
  ['تحذير فاتح', '--sys-warning-soft'],
  ['خطأ', '--sys-danger'],
  ['خطأ فاتح', '--sys-danger-soft'],
  ['معلومة', '--sys-info'],
  ['معلومة فاتح', '--sys-info-soft'],
];

const TYPE = [
  ['عنوان صفحة', '--sys-fs-24', 'var(--sys-fw-black)'],
  ['عنوان قسم', '--sys-fs-20', 'var(--sys-fw-black)'],
  ['عنوان كارت', '--sys-fs-16', 'var(--sys-fw-black)'],
  ['نص أساسي', '--sys-fs-14', 'var(--sys-fw-medium)'],
  ['نص ثانوي', '--sys-fs-13', 'var(--sys-fw-regular)'],
  ['تسمية حقل', '--sys-fs-13', 'var(--sys-fw-bold)'],
  ['شرح صغير', '--sys-fs-12', 'var(--sys-fw-regular)'],
  ['رقم صغير', '--sys-fs-11', 'var(--sys-fw-bold)'],
];

const SPACES = ['--sys-s-1', '--sys-s-2', '--sys-s-3', '--sys-s-4', '--sys-s-5', '--sys-s-6', '--sys-s-8', '--sys-s-12'];
const RADII = ['--sys-r-xs', '--sys-r-sm', '--sys-r-md', '--sys-r-lg', '--sys-r-xl', '--sys-r-pill'];
const SHADOWS = ['--sys-shadow-1', '--sys-shadow-2', '--sys-shadow-3', '--sys-shadow-pop'];
const DURS = ['--sys-dur-1', '--sys-dur-2', '--sys-dur-3', '--sys-dur-4'];

function Section({ n, title, desc, children }: { n: string; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="sys-card" style={{ marginBottom: 'var(--sys-card-gap)' }}>
      <div className="sys-card__header">
        <div className="flex items-center gap-3">
          <span
            className="grid place-items-center font-black"
            style={{
              width: 'var(--sys-s-8)',
              height: 'var(--sys-s-8)',
              borderRadius: 'var(--sys-r-sm)',
              background: 'var(--sys-brand-soft)',
              color: 'var(--sys-brand)',
              fontSize: 'var(--sys-fs-13)',
            }}
          >
            {n}
          </span>
          <div>
            <h2 className="sys-card__title">{title}</h2>
            <p className="page-subtitle">{desc}</p>
          </div>
        </div>
      </div>
      <div className="sys-card__body" style={{ display: 'grid', gap: 'var(--sys-s-4)' }}>
        {children}
      </div>
    </section>
  );
}

export default function DesignSystemView() {
  const [tab, setTab] = useState('a');
  const [txt, setTxt] = useState('');

  return (
    <div data-section="settings" style={{ display: 'grid', gap: 'var(--sys-card-gap)' }}>
      <PageHeader
        icon={<Palette />}
        title="نظام تصميم برافو ١"
        subtitle="نظام واحد: توكِنز + مكتبة مكوّنات واحدة. كل شاشة قديمة أو جديدة بتاخد شكلها من هنا تلقائيًا."
        actions={
          <>
            <Button variant="outline" icon={<Search size={16} />}>بحث</Button>
            <Button icon={<Save size={16} />}>حفظ</Button>
          </>
        }
      />

      {/* ——— 1) الألوان ——— */}
      <Section n="1" title="الألوان" desc="خلفيات، أسطح، حدود، نصوص، حالات، ولون العلامة. كل لون له توكن واحد في tokens.css.">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(calc(var(--sys-s-16) * 2.5), 1fr))', gap: 'var(--sys-s-3)' }}>
          {COLORS.map(([label, token]) => (
            <div key={token} className="flex items-center gap-2">
              <span
                style={{
                  width: 'var(--sys-s-8)',
                  height: 'var(--sys-s-8)',
                  borderRadius: 'var(--sys-r-sm)',
                  background: `var(${token})`,
                  border: 'var(--sys-field-border) solid var(--sys-border)',
                  flexShrink: 0,
                }}
              />
              <div className="min-w-0">
                <p style={{ fontSize: 'var(--sys-fs-12)', fontWeight: 'var(--sys-fw-bold)' }}>{label}</p>
                <p dir="ltr" style={{ fontSize: 'var(--sys-fs-11)', color: 'var(--sys-text-3)', fontFamily: 'var(--sys-font-mono)' }}>{token}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* ——— 2) الخطوط ——— */}
      <Section n="2" title="سلّم الخطوط" desc="مقاسات وأوزان وارتفاعات سطر واحدة. ممنوع مقاس خط مكتوب في شاشة.">
        {TYPE.map(([label, size, weight]) => (
          <div key={label} className="flex items-baseline gap-4" style={{ borderBottom: 'var(--sys-field-border) solid var(--sys-border-subtle)', paddingBottom: 'var(--sys-s-2)' }}>
            <span className="sys-demo-label" style={{ width: 'var(--sys-s-16)' }}>{label}</span>
            <span style={{ fontSize: `var(${size})`, fontWeight: weight as string }}>برافو ١ — نظام واحد لكل الشاشات</span>
            <span dir="ltr" className="sys-demo-label" style={{ marginInlineStart: 'auto', fontFamily: 'var(--sys-font-mono)' }}>{size}</span>
          </div>
        ))}
      </Section>

      {/* ——— 3) المسافات والأنصاف والظلال والحركة ——— */}
      <Section n="3" title="المسافات وأنصاف الأقطار والظلال والحركة" desc="مقياس مسافات واحد من أربع نقاط، أنصاف أقطار محدودة، ظلال ثلاث، ومدد حركة أربع.">
        <div>
          <p className="sys-demo-label" style={{ marginBottom: 'var(--sys-s-2)' }}>المسافات</p>
          <div className="sys-demo-row">
            {SPACES.map((s) => (
              <div key={s} className="text-center">
                <div style={{ width: `var(${s})`, height: `var(${s})`, background: 'var(--sys-brand)', borderRadius: 'var(--sys-r-xs)' }} />
                <span className="sys-demo-label" dir="ltr">{s.replace('--sys-s-', '')}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="sys-demo-label" style={{ marginBottom: 'var(--sys-s-2)' }}>أنصاف الأقطار</p>
          <div className="sys-demo-row">
            {RADII.map((r) => (
              <div key={r} className="text-center">
                <div style={{ width: 'var(--sys-s-12)', height: 'var(--sys-s-12)', background: 'var(--sys-brand-soft)', border: 'var(--sys-field-border) solid var(--sys-brand)', borderRadius: `var(${r})` }} />
                <span className="sys-demo-label" dir="ltr">{r.replace('--sys-r-', '')}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="sys-demo-label" style={{ marginBottom: 'var(--sys-s-2)' }}>الظلال</p>
          <div className="sys-demo-row">
            {SHADOWS.map((s) => (
              <div key={s} className="text-center">
                <div style={{ width: 'var(--sys-s-16)', height: 'var(--sys-s-12)', background: 'var(--sys-surface)', borderRadius: 'var(--sys-r-md)', boxShadow: `var(${s})` }} />
                <span className="sys-demo-label" dir="ltr">{s.replace('--sys-shadow-', '')}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="sys-demo-label" style={{ marginBottom: 'var(--sys-s-2)' }}>مدد الحركة</p>
          <div className="sys-demo-row">
            {DURS.map((d) => (
              <div key={d} className="text-center">
                <div style={{ width: 'var(--sys-s-16)', height: 'var(--sys-s-2)', background: 'var(--sys-text-3)', borderRadius: 'var(--sys-r-pill)', transform: `translateX(var(--sys-s-2))`, transition: `transform var(${d}) var(--sys-ease)` }} />
                <span className="sys-demo-label" dir="ltr">{d.replace('--sys-dur-', '')}</span>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* ——— 4) الأزرار ——— */}
      <Section n="4" title="الأزرار — كل الأنواع وكل الحالات" desc="ارتفاع واحد، نصف قطر واحد، أيقونة بنفس لون النص. نفس الزرار في كل شاشة.">
        <div className="sys-demo-row">
          <Button icon={<Plus size={16} />}>أساسي</Button>
          <Button variant="secondary">ثانوي</Button>
          <Button variant="outline">حدود</Button>
          <Button variant="ghost">شفاف</Button>
          <Button variant="success">نجاح</Button>
          <Button variant="danger" icon={<Trash2 size={16} />}>حذف</Button>
          <Button disabled>معطّل</Button>
          <Button loading>جاري الحفظ</Button>
        </div>
        <div className="sys-demo-row">
          <Button size="sm">صغير</Button>
          <Button size="md">متوسط</Button>
          <Button size="lg">كبير</Button>
          <Button className="is-hover">حالة المرور</Button>
          <Button className="is-focus">حالة التركيز</Button>
          <Button className="is-active">حالة الضغط</Button>
        </div>
      </Section>

      {/* ——— 5) الحقول والقوائم ——— */}
      <Section n="5" title="الحقول والقوائم" desc="ارتفاع واحد، حدود واحدة، نصف قطر واحد، وحلقة تركيز من لون العلامة.">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--sys-s-16), 1fr))', gap: 'var(--sys-s-4)' }}>
          <Field
          label={"حقل عادي"}
        >
          <input className="input" placeholder="اكتب الاسم..." value={txt} onChange={(e) => setTxt(e.target.value)} />
        </Field>
          <Field
          label={"حالة التركيز"}
        >
          <input className="input is-focus" defaultValue="قيمة" />
        </Field>
          <Field
          label={"حقل فيه خطأ"}
        >
          <input className="input is-error" defaultValue="قيمة غير صحيحة" />
                      <span className="input-hint" style={{ color: 'var(--sys-danger-text)' }}>الحقل مطلوب</span>
        </Field>
          <Field
          label={"حقل معطّل"}
        >
          <input className="input" disabled defaultValue="غير قابل للتعديل" />
        </Field>
          <Field
          label={"قائمة اختيار"}
        >
          <div className="sys-select-trigger flex items-center justify-between">
                        <span>الخيار الأول</span>
                        <span style={{ color: 'var(--sys-text-3)' }}>▾</span>
                      </div>
        </Field>
          <Field
          label={"بحث"}
        >
          <div className="page-header-search">
                        <Search size={15} />
                        <input className="input" placeholder="بحث..." />
                      </div>
        </Field>
        </div>
        <div className="select-popup" style={{ maxWidth: 'var(--sys-s-16)' }}>
          <div className="select-option" data-active="true">الخيار الأول</div>
          <div className="select-option">الخيار الثاني</div>
          <div className="select-option" aria-selected="true">الخيار المحدد</div>
        </div>
      </Section>

      {/* ——— 6) الشارات والتنبيهات ——— */}
      <Section n="6" title="الشارات والتنبيهات والتوستات" desc="شارة واحدة بخمس حالات، تنبيه واحد بأربع حالات، وتوست بشكل واحد.">
        <div className="sys-demo-row">
          <span className="sys-badge">محايد</span>
          <span className="sys-badge sys-badge--success">مدفوع</span>
          <span className="sys-badge sys-badge--warning">معلّق</span>
          <span className="sys-badge sys-badge--danger">متأخر</span>
          <span className="sys-badge sys-badge--info">معلومة</span>
        </div>
        <Alert tone="success" title="تم الحفظ">اتحفظت الفاتورة واتسجلت في دفتر الأستاذ.</Alert>
        <Alert tone="warning" title="رصيد منخفض">الكمية المتبقية من الخامة أقل من الحد الأدنى.</Alert>
        <Alert tone="danger" title="مشكلة">الرصيد المدين لا يساوي الدائن — راجع القيد.</Alert>
        <Alert tone="info" title="ملاحظة">ده تنبيه عادي داخل الصفحة.</Alert>
        <div className="toast-item flex items-start gap-3" style={{ maxWidth: 'var(--sys-s-16)' }}>
          <span className="toast-icon grid place-items-center"><Package size={16} /></span>
          <div>
            <p className="toast-title">تم إضافة المنتج</p>
            <p className="toast-message">اتضاف للمخزن واتحدّث الرصيد.</p>
          </div>
        </div>
      </Section>

      {/* ——— 7) التبويبات ——— */}
      <Section n="7" title="التبويبات" desc="شكل واحد: حاوية رمادية بحواف كاملة، والتبويب النشط أبيض بظل خفيف.">
        <Tabs tabs={[{ id: 'a', label: 'البيانات' }, { id: 'b', label: 'البنود' }, { id: 'c', label: 'المرفقات' }]} active={tab} onChange={setTab} />
      </Section>

      {/* ——— 8) الجدول ——— */}
      <Section n="8" title="الجدول" desc="رأس رمادي، صفوف بارتفاع واحد، حدود خفيفة، ومرور الصف بسطح أفتح. بدون تمرير أفقي.">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>الكود</th><th>الاسم</th><th>الكمية</th><th>السعر</th><th>الحالة</th></tr>
            </thead>
            <tbody>
              <tr><td className="num-text">1001</td><td>منظف أرضيات</td><td className="num-text">24</td><td className="num-text">85.00</td><td><span className="sys-badge sys-badge--success">متاح</span></td></tr>
              <tr><td className="num-text">1002</td><td>سائل أطباق</td><td className="num-text">6</td><td className="num-text">42.50</td><td><span className="sys-badge sys-badge--warning">قليل</span></td></tr>
              <tr><td className="num-text">1003</td><td>معطر جو</td><td className="num-text">0</td><td className="num-text">30.00</td><td><span className="sys-badge sys-badge--danger">خلص</span></td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      {/* ——— 9) النافذة والسايدبار ——— */}
      <Section n="9" title="النافذة (Modal) والسايدبار" desc="النافذة: نصف قطر واحد وظل واحد. السايدبار: عنصر واحد بشكل واحد، النشط بلون العلامة.">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--sys-s-16), 1fr))', gap: 'var(--sys-s-4)' }}>
          <div className="modal" style={{ boxShadow: 'var(--ui-popup-shadow)' }}>
            <div className="modal-header flex items-center justify-between">
              <div className="modal-title"><h3>إضافة منتج</h3><p className="modal-subtitle">املأ البيانات ثم احفظ</p></div>
              <span className="modal-close grid place-items-center"><X size={16} /></span>
            </div>
            <div className="modal-body" style={{ display: 'grid', gap: 'var(--sys-s-3)' }}>
              <Field
          label={"اسم المنتج"}
        >
          <input className="input" defaultValue="منظف أرضيات" />
        </Field>
              <Field
          label={"السعر"}
        >
          <input className="input" defaultValue="85" />
        </Field>
            </div>
            <div className="modal-footer flex items-center justify-end">
              <Button variant="outline">إلغاء</Button>
              <Button>حفظ</Button>
            </div>
          </div>
          <div className="sys-sidebar" style={{ padding: 'var(--sys-s-3)', borderRadius: 'var(--sys-r-lg)', border: 'var(--sys-field-border) solid var(--sys-border)' }}>
            {[['المنتجات', <Package size={16} key="p" />], ['العملاء', <Users size={16} key="u" />], ['الفواتير', <Receipt size={16} key="r" />], ['الإعدادات', <Settings size={16} key="s" />]].map(([label, icon], i) => (
              <div key={i} className="sys-nav-item" aria-current={i === 0 ? 'page' : undefined}>
                {icon as React.ReactNode}
                <span>{label as string}</span>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <div className="sys-card">
        <div className="sys-card__body flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="sys-card__title">قاعدة واحدة</p>
            <p className="page-subtitle">أي شاشة أو نافذة جديدة تاخد الشكل من النظام ده تلقائيًا، والحارس بيفشل البناء لو حد كتب لون أو مقاس بنفسه.</p>
          </div>
          <span className="sys-badge sys-badge--success">design-guard شغّال</span>
        </div>
      </div>
    </div>
  );
}
