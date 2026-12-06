'use client';
import { Img } from '@/design/primitives/Image';

import { Beaker, ChevronLeft, FlaskConical, Package, Settings, ShoppingCart, TrendingUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { PG_COLORS } from '@/design/pg-palette';

const sections = [
  {
    id: 'detergents',
    name: 'المنظفات',
    description: 'منظفات فعالة بتركيبات آمنة ومبتكرة',
    image: '/icons/real-detergents.jpg',
    color: PG_COLORS.blue600,
    colorLight: PG_COLORS.blue500,
    stats: [
      { label: 'منتج', value: '8', icon: <Package size={22} /> },
      { label: 'تركيبة', value: '5', icon: <Beaker size={22} /> },
      { label: 'مادة خام', value: '12', icon: <FlaskConical size={22} /> },
    ],
    details: 'منظفات للأسطح، الأطباق، الملابس، الأرضيات والحمامات. تركيبات فعالة بصيغ آمنة للبيئة.',
    trending: '+12%',
    orders: '156 طلب',
    route: '/detergents',
  },
  {
    id: 'cosmetics',
    name: 'مستحضرات التجميل',
    description: 'منتجات تجميلية عالية الجودة بتركيبات طبيعية',
    image: '/icons/real-cosmetics.jpg',
    color: PG_COLORS.violet600,
    colorLight: PG_COLORS.violet500,
    stats: [
      { label: 'منتج', value: '8', icon: <Package size={22} /> },
      { label: 'تركيبة', value: '5', icon: <Beaker size={22} /> },
      { label: 'مادة خام', value: '12', icon: <FlaskConical size={22} /> },
    ],
    details: 'كريمات، سيرومات، ماسكات، أحمر شفاه ومستحضرات عناية بالبشرة. تركيبات طبيعية وآمنة.',
    trending: '+18%',
    orders: '203 طلب',
    route: '/cosmetics',
  },
  {
    id: 'perfumes',
    name: 'العطور',
    description: 'عطور فاخرة بتركيبات فرانكو-عربية فريدة',
    image: '/icons/real-perfumes.jpg',
    color: PG_COLORS.amber600,
    colorLight: PG_COLORS.amber400,
    stats: [
      { label: 'منتج', value: '8', icon: <Package size={22} /> },
      { label: 'تركيبة', value: '5', icon: <Beaker size={22} /> },
      { label: 'مادة خام', value: '12', icon: <FlaskConical size={22} /> },
    ],
    details: 'عطور رجالية ونسائية، بخرات، معطرات جو. تركيبات فرانكو-عربية فريدة ومميزة.',
    trending: '+25%',
    orders: '89 طلب',
    route: '/perfumes',
  },
];

function SectionCard({ section, index }: { section: typeof sections[number]; index: number }) {
  const router = useRouter();

  return (
    <div
      className="bravo-landing-section animate-slide-up pg-auto-1"
      
      onClick={() => router.push(section.route)}
     style={{ ['--pg-dyn-1' as string]: `${0.2 + index * 0.15}s`, ['--pg-dyn-2' as string]: 'var(--hp-white)', ['--pg-dyn-3' as string]: 'opacity, transform, color, background-color, background-image, border-color, border-radius, box-shadow, filter, text-shadow var(--ds-duration-slow) cubic-bezier(.34,1.56,.64,1)', ['--lc-color' as string]: section.color, ['--lc-hover-shadow' as string]: `0 0 var(--px-40) ${section.color}33, 0 var(--px-30) var(--px-60) -10px var(--hp-black-25)`, ['--lc-stat-hover-shadow' as string]: `0 var(--px-8) var(--px-20) -4px ${section.color}22`, ['--lc-cta-idle-bg' as string]: `${section.color}0a`, ['--lc-cta-hover-bg' as string]: `linear-gradient(135deg, ${section.colorLight}, ${section.color})`, ['--lc-cta-idle-border' as string]: `${section.color}25`, ['--lc-cta-hover-shadow' as string]: `0 var(--px-8) var(--px-24) -4px ${section.color}55` }}>
      {/* الصورة الحقيقية الكبيرة */}
      <div className="si-hpg-1 bravo-landing-media landing-card-media" >
        <Img
          className="si-hpg-2 bravo-landing-image"
          src={section.image}
          alt={section.name}
          
        />
        {/* تدرج فوق الصورة */}
        <div   className="pg-auto-2" style={{ ['--pg-dyn-4' as string]: `linear-gradient(to top, ${section.color}dd, ${section.color}88, transparent)` }} />
        <div className="si-hpg-3" />
        
        {/* اسم القسم على الصورة */}
        <div className="si-hpg-4">
          <h2 className="si-hpg-5">
            {section.name}
          </h2>
          <p className="si-hpg-6">
            {section.description}
          </p>
        </div>

        {/* Badge الطلب */}
        <div className="si-hpg-7">
          <ShoppingCart size={16} />
          {section.orders}
        </div>
        {/* Badge النمو */}
        <div className="si-hpg-8 num-text">
          <TrendingUp size={16} />
          {section.trending}
        </div>
      </div>

      {/* المحتوى */}
      <div className="si-hpg-9">
        {/* التفاصيل */}
        <p className="si-hpg-10">
          {section.details}
        </p>

        {/* الإحصائيات - كبيرة وواضحة */}
        <div className="si-hpg-11">
          {section.stats.map((stat, i) => (
            <div key={i} className="bravo-landing-stat pg-auto-3"  style={{ ['--pg-dyn-5' as string]: `linear-gradient(145deg, ${section.color}08, ${section.color}04)`, ['--pg-dyn-6' as string]: `var(--px-1-5) solid ${section.color}20` }}>
              <div  className="pg-auto-4" style={{ ['--pg-dyn-7' as string]: `linear-gradient(135deg, ${section.colorLight}, ${section.color})`, ['--pg-dyn-2' as string]: 'var(--hp-white)', ['--pg-dyn-8' as string]: `0 var(--px-4) var(--px-14) -2px ${section.color}44` }}>
                {stat.icon}
              </div>
              <div  className="pg-auto-5 num-text" style={{ ['--pg-dyn-9' as string]: section.color }}>
                {stat.value}
              </div>
              <div className="si-hpg-12">
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* زر الدخول */}
        <div className="si-hpg-13 bravo-landing-cta" >
          دخول القسم
          <ChevronLeft size={22} />
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();

  return (
    <main style={{
      minHeight: '100vh', // Ensures the container takes at least the full viewport height
      background: 'var(--background)', // Use the CSS variable for background
      padding: '0', // Remove default padding
      display: 'flex', // Use flexbox for layout
      flexDirection: 'column', // Stack children vertically
      position: 'relative', // For positioning child elements
    }}>
      {/* شريط علوي */}
      <div className="si-hpg-14">
        <div className="si-hpg-15" onClick={() => router.push('/')}>
          <FlaskConical size={20} />
          BRAVO
        </div>
        
        <div className="si-hpg-16">
          <div
            className="si-hpg-17 bravo-landing-settings"
            onClick={() => router.push('/settings')}
          >
            <Settings size={22} />
          </div>
        </div>
      </div>

      {/* المحتوى الرئيسي */}
      <div className="si-hpg-18">
        {/* العنوان */}
        <div className="si-hpg-19 animate-slide-up" >
          <div className="si-hpg-20">
            <FlaskConical size={20} />
            BRAVO Formula & Factory
          </div>
          <h1 className="si-hpg-21">
            اختر قسمك
          </h1>
          <p className="si-hpg-22">
            اختر القسم اللي عايز تدخل منه وابدأ شغلك 🚀
          </p>
        </div>

        {/* الأقسام الثلاثة */}
        <div className="si-hpg-23 landing-categories" >
          {sections.map((section, index) => (
            <SectionCard key={section.id} section={section} index={index} />
          ))}
        </div>
      </div>

      {/* أسفل */}
      <div className="si-hpg-24">
        <p className="si-hpg-25">
          © 2026 BRAVO — نظام إدارة التركيبات والتصنيع
        </p>
      </div>
    </main>
  );
}
