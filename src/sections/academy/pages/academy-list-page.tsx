import AcademyBooksTabs from '@/components/shell/AcademyBooksTabs';
import AcademyView from '@/components/settings/AcademyView';

/** Thin section-owned page wrapper for the academy list. */
export function AcademyListPage() {
  return <><AcademyBooksTabs /><AcademyView /></>;
}

export default AcademyListPage;
