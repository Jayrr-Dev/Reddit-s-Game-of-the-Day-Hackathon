import { IconButton } from './IconButton';

// --- CONSTANTS ---
const PAGE_ARROW_CLASS = 'size-8 disabled:cursor-default disabled:opacity-35';

// --- COMPONENT ---
/** Previous / "n / total" / next arrows for a paged list. Renders nothing for one page. */
export function PageNav({ page, pageCount, onPage, label, className }: {
  page: number; pageCount: number; onPage: (page: number) => void; label: string; className?: string;
}) {
  if (pageCount <= 1) return null;
  return <nav className={className} aria-label={label}>
    <IconButton icon="back" label="Previous page" className={PAGE_ARROW_CLASS}
      disabled={page === 0} onClick={() => onPage(page - 1)} />
    <span className="page-nav-count" aria-live="polite">{page + 1} / {pageCount}</span>
    {/* The back glyph turned around reads as "next". */}
    <IconButton icon="back" label="Next page" className={PAGE_ARROW_CLASS + ' [&_svg]:rotate-180'}
      disabled={page === pageCount - 1} onClick={() => onPage(page + 1)} />
  </nav>;
}
