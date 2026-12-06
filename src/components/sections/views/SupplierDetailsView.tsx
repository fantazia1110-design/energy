'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';
import { Img } from '@/design/primitives/Image';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle,
  DollarSign,
  Edit,
  Mail,
  MapPin,
  Package,
  Phone,
  StickyNote,
  Trash2,
  Truck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDigits } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { SECTIONS } from '@/config/sections';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { DetailPageTemplate } from '@/components/templates/PageArchetypes';
import Modal from '@/design/primitives/overlay/Modal';
import { useToast } from '@/design/primitives/feedback/Toast';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { Button } from '@/design/primitives/Button';

import { SD_COLORS } from '@/design/sd-palette';
import { CardShell } from '@/design/primitives/Card';

const SUPPLIER_ICONS = ['🏭', '🧪', '🧴', '📦', '⚗️', '🔬', '🧫', '💊'];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function ContactBox({ icon, label, value, c, cl, valueStyle }: { icon: React.ReactNode; label: string; value: string; c: string; cl: string; valueStyle?: React.CSSProperties }) {
  const rgb = hexToRgb(c);
  return (
    <div
 className="relative flex items-center gap-3 dsr-control overflow-hidden transition-all duration-300 bravo-contact-box sd-auto-24"
 
     style={{ ['--bravo-contact-c' as string]: c, ['--bravo-contact-rgb' as string]: `${rgb.r}, ${rgb.g}, ${rgb.b}`, ['--bravo-contact-icon-bg' as string]: `${c}15` }}>
      <div className="bravo-contact-shine sd-auto-1" aria-hidden="true"   />
      <div className="bravo-contact-box-icon sd-auto-2" >
        {icon}
      </div>
      <div className="sd-auto-3">
        <p className="bravo-contact-box-title sd-auto-4" >{label}</p>
        <p className="sd-auto-5" style={{ ['--sd-dyn-1' as string]: 'var(--sdt-black)', ...valueStyle }}>{value}</p>
      </div>
    </div>
  );
}

interface SupplierDetail {
  id: string;
  code: string;
  name: { ar: string; en?: string } | string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  emoji: string | null;
  images: string[] | null;
  supplierType: string;
  balance: string;
  isActive: boolean;
  materialsCount: number;
  totalMaterialsValue: number;
  createdAt: string;
}

function normText(v: unknown): string {
  if (!v) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return (typeof o.ar === 'string' ? o.ar : typeof o.en === 'string' ? o.en : '') || '';
  }
  return String(v);
}

export default function SupplierDetailsView({ sectionId }: { sectionId?: SectionId }) {
  const router = useRouter();
  const params = useParams();
  const toast = useToast();
  const id = Array.isArray(params.id) ? params.id[0] : (params.id as string);
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const section = sectionId ? SECTIONS[sectionId] : undefined;
  const sc = MODULE_COLORS['suppliers'].main;
  /* ألوان الهوية (الكارت ورا الصورة + زر التعديل + رجوع) من لون
     القسم. أما الإحصائيات والتواصل فألوانها معبّرة ودلالية:
     أخضر=نشط، أحمر=مستحقات/غير نشط، أزرق=هاتف، الخ. */
  const scl = `color-mix(in srgb, ${sc} 62%, ${SD_COLORS.white})`;

  const [supplier, setSupplier] = useState<SupplierDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState(false);
  const [showStats, setShowStats] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/suppliers/${id}`);
        const json = await res.json();
        if (!cancelled && json?.success && json.data) {
          setSupplier(json.data);
        }
      } catch { /* ignore */ }
      if (!cancelled) setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [id]);

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (res.ok && json?.success) {
        toast.success('تم الحذف', 'تم حذف المورد بنجاح.');
        router.push(`${base}/suppliers`);
      } else {
        toast.error('فشل الحذف', json?.error || 'تعذر حذف المورد.');
        setDeleteModal(false);
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالسيرفر.');
      setDeleteModal(false);
    }
  };

  if (loading) {
    return (
      <div data-section="suppliers" style={moduleCssVars('suppliers')}>
        <div className="sd-auto-6">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  if (!supplier) {
    return (
      <div data-section="suppliers" style={moduleCssVars('suppliers')}>
        <div className="page-header">
          <ButtonLink variant="back" href={`${base}/suppliers`} >
            <ArrowRight size={18} /> رجوع
          </ButtonLink>
        </div>
        <CardShell className="sd-auto-7">
          <Truck size={48} className="mx-auto mb-4 text-[var(--text-muted)]" />
          <p className="sd-auto-8" style={{ ['--sd-dyn-2' as string]: 'var(--text-secondary)' }}>المورد غير موجود</p>
        </CardShell>
      </div>
    );
  }

  const name = normText(supplier.name);
  const icon = SUPPLIER_ICONS[0];

  return (
    <div data-section="suppliers" style={moduleCssVars('suppliers')}>
      <DetailPageTemplate
        icon={<Truck />}
        title={name}
        subtitle={`${formatDigits(supplier.code)} — ${supplier.isActive ? 'نشط' : 'غير نشط'}`}
        color={sc}
        colorLight={scl}
        actions={
          <div className="sd-auto-9">
            <ButtonLink variant="back" href={`${base}/suppliers`} >
              <ArrowRight size={18} />
              رجوع للقائمة
            </ButtonLink>
            <ButtonLink variant="primary"
              href={`${base}/suppliers/${id}/edit`}
 className="supplier-edit-btn"
            >
              <Edit size={18} />
              تعديل
            </ButtonLink>
            <Button variant="danger" onClick={() => setDeleteModal(true)}>
              <Trash2 size={18} />
              حذف
            </Button>
            <ButtonLink variant="secondary" href={`${base}/suppliers/${id}/materials`} >
              <Package size={18} />
              مواد المورد
            </ButtonLink>
            <HeaderActionButton label="الإحصائيات" icon={<BarChart3 size={18} />} color={sc} colorLight={scl} index={2} onClick={() => setShowStats(!showStats)} />
          </div>
        }
      />

      {/* الهيدر */}
      <div
 className="bravo-hero-card group relative dsr-control overflow-hidden mb-6 flex items-center sd-auto-10"
 style={{ ['--sd-dyn-3' as string]: supplier.isActive
            ? `linear-gradient(135deg, ${sc} 0%, color-mix(in srgb, ${sc} 70%, var(--sdt-black)) 100%)`
            : 'linear-gradient(135deg, var(--sdt-red-600), var(--sdt-red-800))' }}>
        <div className="sd-auto-11" style={{ ['--sd-dyn-4' as string]: 'var(--sdt-white-10)' }} />
        <div className="sd-auto-12" style={{ ['--sd-dyn-5' as string]: 'var(--sdt-white-07)' }} />
        <div className="relative z-10 w-full flex flex-wrap items-center gap-5 text-[color:var(--sys-surface)]">
          <div className="relative flex-shrink-0 transition-transform duration-500 group-hover:scale-110">
            {supplier.images && supplier.images[0] ? (
              <Img src={supplier.images[0]} alt={name}
 className="w-44 h-44 sm:w-52 sm:h-52 object-contain animate-float" />
            ) : supplier.emoji ? (
              <div className="w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center text-7xl animate-float">
                {supplier.emoji}
              </div>
            ) : (
              <div className="w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center text-7xl animate-float">
                {icon}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-[var(--p-px-200)]">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="bravo-badge inline-block cursor-default bg-[color:color-mix(in_srgb,var(--sys-text)_25%,transparent)] border-2 border-[color:color-mix(in_srgb,var(--sys-surface)_50%,transparent)] py-1.5 text-[color:var(--sys-surface)] hover:scale-110 hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_40%,transparent)]">{formatDigits(supplier.code)}</span>
              <span className="bravo-badge inline-block cursor-default bg-[color:color-mix(in_srgb,var(--sys-surface)_15%,transparent)] border-2 border-[color:color-mix(in_srgb,var(--sys-surface)_40%,transparent)] py-1.5 text-[color:var(--sys-surface)] hover:scale-110 hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_40%,transparent)]">
                {supplier.supplierType === 'products' ? 'منتجات' : 'مواد خام'}
              </span>
              <span
 className="bravo-badge inline-block cursor-default py-1.5 text-[color:var(--sys-surface)] flex items-center gap-1.5 hover:scale-110 hover:brightness-110 sd-auto-13"
 style={{ ['--sd-dyn-6' as string]: supplier.isActive ? 'var(--sdt-green-600)' : 'var(--sdt-red-600)', ['--sd-dyn-7' as string]: 'var(--px-2) solid var(--sdt-white-75)', ['--sd-dyn-8' as string]: '0 var(--px-4) var(--px-12) -3px var(--sdt-black-35)' }}>
                {supplier.isActive ? '✓' : '✕'} {supplier.isActive ? 'نشط' : 'غير نشط'}
              </span>
            </div>
            <h2 className="inline-block text-2xl md:text-4xl font-extrabold drop-shadow transition-all duration-300 origin-right hover:-translate-y-1 hover:scale-[1.04] sd-av-2">{name}</h2>
            {supplier.notes && <p className="block text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-base md:text-lg font-semibold mt-2 leading-relaxed drop-shadow transition-all duration-300 hover:-translate-y-0.5 hover:text-[color:var(--sys-surface)]">{supplier.notes}</p>}
          </div>
        </div>
      </div>

      {/* STATS — شريط أفقي منظم */}
      {showStats && (
        <StatRow>
          <StatCard label="مادة خام موردة" value={formatNumber(supplier.materialsCount, 0)} icon={<Package size={26} />} color={SD_COLORS.blue600} colorLight={SD_COLORS.blue400} />
          <StatCard label="قيمة المواد الموردة" value={<MoneyAmount plain value={supplier.totalMaterialsValue || 0} />} icon={<DollarSign size={26} />} color={SD_COLORS.amber600} colorLight={SD_COLORS.amber400} />
          <StatCard label="المستحقات" value={<MoneyAmount plain value={supplier.balance || 0} />} icon={<AlertTriangle size={26} />} color={SD_COLORS.red600} colorLight={SD_COLORS.red400} />
          <StatCard label="الحالة" value={supplier.isActive ? 'نشط' : 'غير نشط'} icon={supplier.isActive ? <CheckCircle size={26} /> : <XCircle size={26} />} color={supplier.isActive ? SD_COLORS.green600 : SD_COLORS.red600} colorLight={supplier.isActive ? SD_COLORS.green400 : SD_COLORS.red400} />
        </StatRow>
      )}

      {/* DETAILS — معلومات منظمة في جدول أنيق */}
      <CardShell>
        <div className="card-body">
          <div className="sd-auto-14">
            <User size={18} className="sd-auto-15" style={{ ['--sd-dyn-9' as string]: sc }} />
            <h3 className="sd-auto-16" style={{ ['--sd-dyn-10' as string]: 'var(--sdt-slate-800)' }}>بيانات التواصل</h3>
          </div>
          {(supplier.contactPerson || supplier.phone || supplier.email || supplier.address)? (
            <div
 className="sd-auto-17" style={{ ['--sd-dyn-11' as string]: 'repeat(auto-fit, minmax(var(--px-260), 1fr))' }}>
              {supplier.contactPerson && (
                <ContactBox label="جهة الاتصال" value={supplier.contactPerson} icon={<User size={22} />} c={SD_COLORS.green600} cl={SD_COLORS.green400} />
              )}
              {supplier.phone && (
                <ContactBox label="الهاتف" value={formatDigits(supplier.phone)} icon={<Phone size={22} />} c={SD_COLORS.blue600} cl={SD_COLORS.blue400} />
              )}
              {supplier.email && (
                <ContactBox label="البريد الإلكتروني" value={supplier.email} icon={<Mail size={22} />} c={SD_COLORS.yellow600} cl={SD_COLORS.yellow400} valueStyle={{ direction: 'ltr', textAlign: 'right' }} />
              )}
              {supplier.address && (
                <ContactBox label="العنوان" value={supplier.address} icon={<MapPin size={22} />} c={SD_COLORS.red600} cl={SD_COLORS.red400} />
              )}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)] font-bold sd-auto-18" >
              لا توجد بيانات تواصل إضافية لهذا المورد.
            </p>
          )}
          {supplier.notes && (
            <div className="sd-auto-19">
              <ContactBox label="ملاحظات" value={supplier.notes} icon={<StickyNote size={22} />} c={SD_COLORS.violet600} cl={SD_COLORS.purple500} valueStyle={{ lineHeight: 1.6 }} />
            </div>
          )}
        </div>
      </CardShell>

      {/* DELETE MODAL */}
            <DeleteConfirm
        isOpen={deleteModal}
        onCancel={() => setDeleteModal(false)}
        onConfirm={handleDelete}
        title={"تأكيد حذف المورد"}
        headline={`«${name}»`}
        effect={"هيختفي نهائيًا مع كل بياناته المرتبطة به."}
        warning={"الإجراء نهائي ولا يمكن التراجع عنه!"}
      >
        <div className="rm-delete-card">
            <div className="sd-auto-20">
              <div className="sd-auto-21" style={{ ['--sd-dyn-12' as string]: 'linear-gradient(135deg, var(--sdt-red-100), var(--sdt-red-200))' }}>{icon}</div>
              <div>
                <p className="sd-auto-22" style={{ ['--sd-dyn-10' as string]: 'var(--sdt-slate-800)' }}>{name}</p>
                <p className="font-mono sd-auto-23" style={{ ['--sd-dyn-13' as string]: 'var(--sdt-red-600)' }}>{formatDigits(supplier.code)}</p>
              </div>
            </div>
        
        </div>
      </DeleteConfirm>
    </div>
  );
}
