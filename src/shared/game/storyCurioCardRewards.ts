import { ALL_CARD_IDS, CAMPAIGN_CARD_REGIONS, getCard, isCardInPlay, type CardId } from './cards.ts';
import { pickDistinct, type RngState } from './rng.ts';
import { starterNames, starterPool } from './starters.ts';
import type { CardRarity, CardType } from './types.ts';

// Quest-only also includes Sin and story quest rewards. Only these existing fixed
// Story Curio prizes are eligible for authored event-only offers. Keep bespoke
// anchors (Gravenote and Matches), Apple quests, and Sin prizes out of both pools.
const CURIO_ONLY_CARDS: ReadonlySet<CardId> = new Set([
  'brambleFamiliar', 'lanternWhelp', 'chapelSentinel', 'cinderHound', 'cinderSutures',
]);
const STARTER_CARDS: ReadonlySet<CardId> = new Set(starterNames.flatMap(starterPool));

type CardRewardSource =
  | { pool: 'standard'; candidates: readonly CardId[]; regionIndex: number }
  | { pool: 'event'; candidates: readonly CardId[] };

export type StoryCurioCardFilter = CardRewardSource & {
  rarities: readonly CardRarity[];
  types: readonly CardType[];
  /** Use the full run-owned set (current deck, stash, and other owned run cards). */
  ownedCards: readonly CardId[];
  excludeStarter?: boolean;
};

/** Candidates must be authored or come from the caller's version-appropriate pool. */
export function eligibleStoryCurioCardRewards(filter: StoryCurioCardFilter): CardId[] {
  const candidates = new Set(filter.candidates);
  const owned = new Set(filter.ownedCards);
  return ALL_CARD_IDS.filter(id => {
    if (!candidates.has(id) || owned.has(id) || (filter.excludeStarter !== false && STARTER_CARDS.has(id))) return false;
    const card = getCard(id);
    if (card.trainingOnly || card.retired || card.rarity === 'basic' || card.pool === 'unit' ||
        !filter.rarities.includes(card.rarity) || !filter.types.includes(card.type)) return false;
    if (filter.pool === 'event') return card.questOnly === true && CURIO_ONLY_CARDS.has(id);
    return isCardInPlay(id) && (CAMPAIGN_CARD_REGIONS[id] ?? 0) <= filter.regionIndex;
  // Sort by stable card ID, independent of catalogue or caller order.
  }).sort();
}

/** With an underfilled pool, return no offer, never relax the filter or consume RNG. */
export function pickStoryCurioCardRewards(
  seed: RngState,
  filter: StoryCurioCardFilter,
  count: number,
): readonly [CardId[], RngState] {
  if (!Number.isSafeInteger(count) || count < 1) return [[], seed];
  const eligible = eligibleStoryCurioCardRewards(filter);
  return eligible.length < count ? [[], seed] : pickDistinct(seed, eligible, count);
}
