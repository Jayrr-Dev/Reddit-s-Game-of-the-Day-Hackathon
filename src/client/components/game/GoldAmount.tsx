import { GoldCoins } from './profileParts';

/** Standard player-facing currency: coin icon, then the localized amount. */
export function GoldAmount({ amount, gained = false }: { amount: number; gained?: boolean }) {
  const value = amount.toLocaleString();
  return <span className="inline-flex items-center gap-1 whitespace-nowrap">
    <span aria-hidden="true" className="inline-flex items-center gap-1"><GoldCoins/>{gained ? '+' : ''}{value}</span>
    <span className="sr-only">{value} Gold{gained ? ' earned' : ''}</span>
  </span>;
}
