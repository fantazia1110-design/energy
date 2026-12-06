import AcademyBooksTabs from '@/components/shell/AcademyBooksTabs';
import BooksView from '@/components/settings/BooksView';

/** Thin section-owned page wrapper for the books list. */
export function BooksPage() {
  return <><AcademyBooksTabs /><BooksView /></>;
}

export default BooksPage;
