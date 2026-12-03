import { GoldCoins } from '../profileParts';
import './ring-counter.css';

export function ShopHeading({ name, id }: { name: string; id?: string }) {
  return <header className="metatron-shop-heading pointer-events-none absolute end-3 top-3 z-[2] w-fit rounded-md bg-[#17111d]/90 px-3 py-2 text-right sm:end-4 sm:top-4">
    <h2 id={id} className="font-display text-sm font-black uppercase tracking-widest text-accent">Shop</h2>
    <p className="text-xs text-ink">{name}</p>
  </header>;
}

export function ShopBalance({ gold }: { gold: number }) {
  return <span className="ring-counter-gold shop-chrome-gold end-3 sm:end-4" role="group" aria-live="polite"
    aria-label={gold.toLocaleString() + ' Gold available'}><GoldCoins /> {gold.toLocaleString()}</span>;
}
