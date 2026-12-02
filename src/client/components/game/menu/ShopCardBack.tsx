/** A face-down shop card, sized like the other stock icons. */
export function ShopCardBack() {
  return <svg className="shop-card-back" viewBox="0 0 54 80" aria-hidden="true">
    <rect className="shop-card-back-paper" x="2" y="2" width="50" height="76" rx="5" />
    <path className="shop-card-back-ink" d="M7 15a8 8 0 0 0 8-8h24a8 8 0 0 0 8 8v50a8 8 0 0 0-8 8H15a8 8 0 0 0-8-8ZM27 18l15 22-15 22L12 40Z" />
    <path className="shop-card-back-seal" d="M27 53c-5 0-9-4-9-9 0-4 2-6 4-8 0 3 1 4 2 5 0-6 4-10 5-14 5 5 2 10 5 13l2-3c1 3 1 5 1 7 0 5-5 9-10 9Z" />
    <path className="shop-card-back-ink" d="M27 10v5m0 50v5M10 27l5-5m24 36 5-5M10 53l5 5m24-36 5 5" />
  </svg>;
}
