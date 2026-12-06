import { ButtonLink } from '@/design/primitives/Button';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import SectionFilterGallery from '@/components/formula/SectionFilterGallery';
import PageHeader from '@/components/shell/PageHeader';
import { CardShell } from '@/design/primitives/Card';

/** معرض تصاميم فلتر الأقسام داخل قسم مستحضرات التجميل — نفس الشاشة في الأقسام التلاتة */
export default function CosmeticsFilterDesignsPage() {
  return (
    <div data-section="formula-lab">
      <PageHeader
        icon={<LayoutGrid />}
        title="معرض فلتر الأقسام"
        subtitle="اختيار تصميم فلتر التركيبات حسب القسم"
        actions={
          <ButtonLink variant="back" href="/cosmetics/formula-lab" >
            <ArrowRight size={16} />
            رجوع لمعمل التركيبات
          </ButtonLink>
        }
      />
      <CardShell className="sfg-page">
        <SectionFilterGallery />
      </CardShell>
    </div>
  );
}
