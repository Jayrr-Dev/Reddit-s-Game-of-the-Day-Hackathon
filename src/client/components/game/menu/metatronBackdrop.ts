import metatronBackdropUrl from '../../../assets/npcs/metatron-shop-cave.webp';

export { metatronBackdropUrl };

/** Warm just the shop's hero image on navigation intent, not during home startup. */
export function preloadMetatronBackdrop() {
  if (typeof document === 'undefined' || document.head.querySelector('[data-metatron-preload]')) return;
  const preload = document.createElement('link');
  preload.rel = 'preload';
  preload.as = 'image';
  preload.setAttribute('fetchpriority', 'high');
  preload.setAttribute('data-metatron-preload', '');
  preload.href = metatronBackdropUrl;
  // An unsuccessful speculative fetch must not prevent later intent from retrying.
  preload.addEventListener('error', () => preload.remove(), { once: true });
  document.head.append(preload);
}
