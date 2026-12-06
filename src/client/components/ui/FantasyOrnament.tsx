type Corner = 'tl' | 'tr' | 'bl' | 'br';
const corners: readonly Corner[] = ['tl', 'tr', 'bl', 'br'];

/** Decorative metal work; it never intercepts pointer input or changes layout. */
export function FantasyOrnament({ emblem = 'panel' }: { emblem?: 'panel' | 'ring' | 'amulet' }) {
  return <span className="fantasy-ornament" data-emblem={emblem} aria-hidden="true">
    {corners.map(corner => <svg className="fantasy-ornament-corner" data-corner={corner} key={corner} width="28" height="28" viewBox="0 0 30 30" fill="none">
      <path d="M2 29V10l8-8h19M6 24V11l5-5h13" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <path className="fantasy-ornament-scroll" d="M5 18C8 17 7 11 12 10c-1 3 4 4 6 .5M18 5c-1 3-7 2-8 7 3-1 4 4 .5 6" stroke="currentColor" strokeWidth=".75" strokeLinecap="round" />
      <path d="m8 8 3-1-1 4-3 1z" fill="currentColor" />
    </svg>)}
    <svg className="fantasy-ornament-crest" width="40" height="12" viewBox="0 0 40 12" fill="none">
      <path d="M1 6h13m12 0h13m-30 0 3-2m16 2 3-2" stroke="currentColor" strokeWidth=".8" />
      {emblem === 'ring' ? <circle cx="20" cy="6" r="3.3" stroke="currentColor" strokeWidth="1.1" />
        : <path d="m20 1 4 5-4 5-4-5z" stroke="currentColor" strokeWidth="1.1" />}
    </svg>
  </span>;
}
