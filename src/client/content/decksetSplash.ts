// --- DECKSET SPLASH ART ---
// One lookup for each deckset's splash painting, shared by Training and the Daily Run.

const DECKSET_SPLASH = import.meta.glob<string>('../assets/decksets/splash/*.webp', {
  eager: true, query: '?url&no-inline', import: 'default',
});

/** A deckset's splash art URL, or undefined when it has none. */
export const decksetSplashOf = (id: string): string | undefined =>
  DECKSET_SPLASH[`../assets/decksets/splash/deckset-splash-${id}.webp`];
