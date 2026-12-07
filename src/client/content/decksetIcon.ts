const DECKSET_ICONS = import.meta.glob<string>('../assets/decksets/icons/*.svg', {
  eager: true, query: '?url&no-inline', import: 'default',
});

/** White, unframed deckset mark shared by cards and collection tiles. */
export const decksetIconOf = (id: string): string | undefined =>
  DECKSET_ICONS['../assets/decksets/icons/' + id + '.svg'];
