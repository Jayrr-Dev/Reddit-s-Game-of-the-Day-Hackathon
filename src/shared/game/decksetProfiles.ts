import type { CardId } from './cards.ts';
import { decksetPoolOf, type FeaturedDecksetId } from './decksetCatalog.ts';
export { isFeaturedDeckset, type FeaturedDecksetId } from './decksetCatalog.ts';

/** Build a training deck with one copy of every card owned by this set. */
export function decksetBattleDeck(id: FeaturedDecksetId): CardId[] {
  return decksetPoolOf(id);
}
