import CustomerPaymentView from '@/components/sections/views/CustomerPaymentView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the customer payment form. */
export function CustomerPaymentViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <CustomerPaymentView id={id} sectionId={sectionId} />;
}

export default CustomerPaymentViewPage;
