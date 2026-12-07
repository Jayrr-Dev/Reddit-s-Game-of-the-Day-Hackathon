// ===================================================================
// TEST CARD CATALOG
// Groups the cards of the training "Add a test card" picker into
// shelves: recently changed cards first, then one shelf per deckset
// (same order as the Training deck picker), each split by rarity.
// Built from the card data and the deckset rules, so a new card lands
// on the right shelf on its own.
// ===================================================================

import { previewCardIds } from './cardReleases.ts';
import { getCard, type CardId } from './cards.ts';
import { NEW_CARDS_COUNT, SANDBOX_DECKSET_GROUPS, type SandboxDeck } from './sandboxDecks.ts';
import type { CardRarity } from './types.ts';

// --- TYPES ---
/** A run of cards on a shelf; `rarity` is null for the unbanded Recent shelf. */
export type TestCardBand = { rarity: CardRarity | null; cards: CardId[] };
/** One shelf of the picker: its id, display name and card bands. */
export type TestCardShelf = { id: string; name: string; bands: TestCardBand[] };

// --- CONSTANTS ---
/** Rarities from most to least common, the order bands are shown in. */
export const TEST_CARD_RARITIES: readonly CardRarity[] = ['basic', 'common', 'uncommon', 'rare', 'epic', 'legendary'];
/** Shelf id for recently changed cards (reworks first, then new releases). */
export const RECENT_SHELF_ID = 'recent';
/** Shelf id for cards no deckset claims (quest-only rewards and the like). */
export const OTHER_SHELF_ID = 'other';

/** Deck shelves in Training picker order; a card goes on the first deck that fits. */
const DECK_ORDER: readonly SandboxDeck[] = SANDBOX_DECKSET_GROUPS.flatMap(group => [...group.decks]);
/** Recently changed cards, newest change first: the same list as the "New" test deck. */
const RECENT_ORDER: readonly CardId[] = previewCardIds(NEW_CARDS_COUNT);

// --- HELPERS ---
/** Splits cards into rarity bands, keeping the given order inside each band. */
const toRarityBands = (ids: readonly CardId[]): TestCardBand[] =>
  TEST_CARD_RARITIES
    .map(rarity => ({ rarity, cards: ids.filter(id => getCard(id).rarity === rarity) }))
    .filter(band => band.cards.length > 0);

/** Alphabetical by card name, so a band reads like an index. */
const byName = (a: CardId, b: CardId): number => getCard(a).name.localeCompare(getCard(b).name);

/** The deck shelf a card belongs to, or OTHER_SHELF_ID when no deck fits. */
export const shelfOf = (id: CardId): string =>
  DECK_ORDER.find(deck => deck.fits(getCard(id), id))?.id ?? OTHER_SHELF_ID;

/** Every shelf the picker can show, in display order (for the deck filter chips). */
export const TEST_CARD_SHELF_NAMES: readonly { id: string; name: string }[] = [
  { id: RECENT_SHELF_ID, name: 'Recently changed' },
  ...DECK_ORDER.map(deck => ({ id: deck.id, name: deck.name.replace(/ Deckset$/, '') })),
  { id: OTHER_SHELF_ID, name: 'Other' },
];

// --- PUBLIC API ---
/**
 * Groups `ids` into shelves. The Recent shelf keeps change order (latest
 * rework first) in one unbanded run; deck shelves split by rarity and
 * sort by name. A recent card also stays on its own deck shelf. Empty
 * shelves are left out.
 */
export function testCardShelves(ids: readonly CardId[]): TestCardShelf[] {
  const wanted = new Set(ids);
  const sorted = [...ids].sort(byName);
  return TEST_CARD_SHELF_NAMES
    .map(({ id, name }): TestCardShelf => ({
      id,
      name,
      bands: id === RECENT_SHELF_ID
        ? [{ rarity: null, cards: RECENT_ORDER.filter(card => wanted.has(card)) }].filter(band => band.cards.length > 0)
        : toRarityBands(sorted.filter(card => shelfOf(card) === id)),
    }))
    .filter(shelf => shelf.bands.length > 0);
}
