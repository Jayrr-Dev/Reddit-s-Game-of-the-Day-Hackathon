import { getCard, type CardId } from './cards.ts';
import { decksetBattleDeck, type FeaturedDecksetId } from './decksetProfiles.ts';
import type { CardRarity } from './types.ts';

const BUDGETS = {
  core: { common: 8, uncommon: 14, rare: 3, epic: 2, legendary: 3 },
  elemental: { common: 5, uncommon: 9, rare: 2, epic: 1, legendary: 3 },
} as const;

const ELEMENTAL_IDS: ReadonlySet<FeaturedDecksetId> = new Set(['fireSet', 'frostSet', 'lightningSet', 'healingSet']);
const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
const EPICS: Record<FeaturedDecksetId, readonly CardId[]> = {
  archerSet: ['thunderheadArrow', 'rimePassage'],
  meleeSet: ['rampartRend', 'emberParry'],
  magicSet: ['sunderSigil', 'emberParry'],
  cursedSet: ['sunderSigil', 'mendingWax'],
  guardSet: ['emberParry', 'rampartRend'],
  movementSet: ['rimePassage', 'emberParry'],
  imbueSet: ['mendingWax', 'rimePassage'],
  otherSet: ['mendingWax', 'sunderSigil'],
  fireSet: ['emberParry'],
  frostSet: ['rimePassage'],
  lightningSet: ['thunderheadArrow'],
  healingSet: ['mendingWax'],
};

/** Key defining cards stay visible even where a related pick has more flexible utility. */
const SIGNATURES: Partial<Record<FeaturedDecksetId, readonly CardId[]>> = {
  archerSet: ['deadeye', 'steadyAim', 'blackArrow', 'retreatingShot', 'emberArrow', 'rimeArrow', 'stormArrow', 'eagleEye'],
  meleeSet: ['sear', 'rimeSlash', 'serratedSlash', 'battleFury'],
  magicSet: ['hexfire', 'frostBolt', 'forkedBolt', 'darkSurge'],
  cursedSet: ['bane'],
  guardSet: ['boneWard', 'plateArmor', 'instinct'],
  movementSet: ['rushPotion'],
  imbueSet: ['eagleEye', 'emberRune', 'lifeThread'],
  otherSet: ['antidote'],
  fireSet: ['emberArrow', 'sear', 'hexfire', 'emberRune'],
  frostSet: ['rimeArrow', 'rimeSlash', 'frostBolt'],
  lightningSet: ['stormArrow', 'serratedSlash', 'forkedBolt'],
  healingSet: ['siphonArrow', 'drain', 'siphonBolt'],
};

const PARTNERS: Partial<Record<FeaturedDecksetId, readonly CardId[]>> = {
  archerSet: ['forcePull', 'forcePush', 'siphonBolt', 'darkRenewal'],
  meleeSet: ['quickFootwork', 'bloodPact', 'seethe'],
  cursedSet: ['antidote'],
  guardSet: ['bloodPact', 'quickFootwork', 'forcePush'],
  movementSet: ['siphonArrow', 'sharpshooter', 'unweave'],
  imbueSet: ['ruin', 'impale', 'stormOfBlades', 'siphonArrow'],
  otherSet: ['siegeHook', 'forcePull', 'siphonArrow'],
  fireSet: ['wardRune'],
  healingSet: ['wardRune', 'purifyingRune'],
};
export const decksetPartnerOf = (id: FeaturedDecksetId, card: CardId) =>
  EPICS[id].includes(card) || (PARTNERS[id]?.includes(card) ?? false);

export function decksetPoolOf(id: FeaturedDecksetId, candidates: readonly CardId[]): CardId[] {
  const budget = ELEMENTAL_IDS.has(id) ? BUDGETS.elemental : BUDGETS.core;
  const target = Object.values(budget).reduce((sum, count) => sum + count, 0);
  const available = new Set(candidates);
  const starters = candidates.filter(card => getCard(card).rarity === 'basic');
  const chosen = new Set<CardId>();
  const counts: Record<Exclude<CardRarity, 'basic'>, number> = { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0 };
  const add = (card: CardId) => {
    if (chosen.has(card) || !available.has(card)) return;
    const rarity = getCard(card).rarity;
    if (rarity === 'basic') return;
    chosen.add(card);
    counts[rarity]++;
  };
  const essential = [...new Set([...decksetBattleDeck(id), ...(SIGNATURES[id] ?? []), ...EPICS[id]])];
  for (const card of essential) add(card);
  for (const rarity of RARITIES) {
    for (const card of candidates) {
      if (chosen.size === target || counts[rarity] >= budget[rarity]) break;
      if (getCard(card).rarity === rarity) add(card);
    }
  }
  // Never invent a card to fill a missing tier or move a recipe card outside its pool.
  for (const card of candidates) {
    if (chosen.size >= target) break;
    add(card);
  }
  return [...starters, ...[...chosen].sort((a, b) => RARITIES.indexOf(getCard(a).rarity as typeof RARITIES[number]) -
    RARITIES.indexOf(getCard(b).rarity as typeof RARITIES[number]))];
}
