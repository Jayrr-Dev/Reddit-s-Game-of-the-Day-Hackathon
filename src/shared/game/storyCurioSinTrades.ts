// ===================================================================
// SIN CARD TRADES (Conquest v90; Envy v92)
// Two Rare Global Curio events where a Sin takes one card from the deck:
// - Gluttony eats it and coughs up a piece of jewelry. The rarer the card,
//   the rarer the jewelry; a Legendary card always pays Epic or better.
// - Greed buys it for Gold. The rarer the card, the more Gold.
// - Envy takes it and lays a Curse on you. A poor card earns a Death Curse;
//   better cards earn the kinder families (Famine, War, then Conquest).
// Both reuse the Curio deck picker (destroyCopies), so the card is chosen,
// checked and removed exactly like every other "give up a card" event.
// ===================================================================

import { getCard, type CardId } from './cards.ts';
import { ENVY_CURSE_TRADE_CONQUEST_VERSION, SIN_CARD_TRADES_CONQUEST_VERSION } from './conquestAreas.ts';
import { implementedEquipment } from './equipmentCatalog.ts';
import { nextJewelryId } from './jewelryCopies.ts';
import { stopSeed } from './kingdom.ts';
import { pickOne, pickWeighted } from './rng.ts';
import { RING_RARITIES, type RingRarity } from './ringShop.ts';
import type { RunState } from './run.ts';
import { curioBagCanFitNewStack } from './storyCurioWorldItems.ts';
import type { StoryCurio } from './storyCurios.ts';
import type { CardRarity } from './types.ts';
import type { WorldCurseType } from './worldCurses.ts';
import { rewardSeedKey } from './runRewardSeeds.ts';

// --- IDS ---
export const GLUTTONY_FEAST_CURIO_ID = 'sin-gluttony-feast';
export const GREED_BUYOUT_CURIO_ID = 'sin-greed-buyout';
export const ENVY_CURSE_CURIO_ID = 'sin-envy-curse';

// --- REWARD TABLES (one source of truth for rules, copy and tests) ---
type TierWeights = readonly (readonly [RingRarity, number])[];
/** Jewelry rarity odds (percent) by the rarity of the card Gluttony eats. */
export const GLUTTONY_FEAST_ODDS: Readonly<Record<CardRarity, TierWeights>> = {
  basic: [['Common', 100]],
  common: [['Common', 70], ['Uncommon', 30]],
  uncommon: [['Uncommon', 70], ['Rare', 30]],
  rare: [['Rare', 75], ['Epic', 25]],
  epic: [['Rare', 25], ['Epic', 65], ['Legendary', 10]],
  // Sam: a Legendary card always pays Epic or better.
  legendary: [['Epic', 70], ['Legendary', 30]],
};
/** Gold Greed pays by the rarity of the card he buys (close to what a shop asks for it). */
export const GREED_BUYOUT_GOLD: Readonly<Record<CardRarity, number>> = {
  basic: 15, common: 30, uncommon: 50, rare: 90, epic: 150, legendary: 240,
};

/**
 * Curse family Envy lays by the rarity of the card she takes. Death is the harshest
 * family (and the most common world roll); Conquest is the rarest and kindest.
 */
export const ENVY_CURSE_FAMILY: Readonly<Record<CardRarity, WorldCurseType>> = {
  basic: 'Death', common: 'Death', uncommon: 'Famine', rare: 'War', epic: 'Conquest', legendary: 'Conquest',
};

// --- GLUTTONY: JEWELRY FOR A CARD ---
type CurioJewelry = { id: string; name: string; slot: 'ring' | 'amulet' };

/** Owned-copy map in the shape nextJewelryId expects. */
const ownedJewelry = (run: RunState) => Object.fromEntries(run.character.inventory.map(({ id }) => [id, 0]));

/** Live loot jewelry of one rarity that the run may still gain (owned Epic/Legendary are single-copy). */
function jewelryAt(run: RunState, rarity: RingRarity): CurioJewelry[] {
  const owned = ownedJewelry(run);
  return implementedEquipment.flatMap(def => {
    if (def.rarity !== rarity || (def.slot !== 'ring' && def.slot !== 'amulet')) return [];
    const id = nextJewelryId(owned, def.id);
    return id ? [{ id, name: def.name, slot: def.slot }] : [];
  });
}

/**
 * The piece Gluttony gives for one card. Seeded by run, event and card so the
 * server replay and the browser agree. If the rolled tier has nothing left the
 * run can hold, the next rarer tier is tried first, then commoner ones.
 */
export function gluttonyFeastJewelry(run: RunState, eventId: string, card: CardId): CurioJewelry | undefined {
  if (!curioBagCanFitNewStack(run)) return undefined;
  const seed = stopSeed(rewardSeedKey(run), 'gluttony-feast-v90:' + run.attempt + ':' + eventId + ':' + card, run.stop);
  const odds = GLUTTONY_FEAST_ODDS[getCard(card).rarity];
  const [rolled, next] = pickWeighted(seed, odds.map(([item, weight]) => ({ item, weight })));
  const rank = RING_RARITIES.indexOf(rolled);
  const order = [...RING_RARITIES.slice(rank), ...RING_RARITIES.slice(0, rank).reverse()];
  for (const tier of order) {
    const pool = jewelryAt(run, tier);
    if (pool.length) return pickOne(next, pool)[0];
  }
  return undefined;
}

// --- GREED: GOLD FOR A CARD ---
export const greedBuyoutGold = (card: CardId): number => GREED_BUYOUT_GOLD[getCard(card).rarity];

// --- ENVY: A CURSE FOR A CARD ---
/** Harsh to kind, so a family with nothing left falls to the next kinder one, then harsher ones. */
const HARSH_TO_KIND: readonly WorldCurseType[] = ['Death', 'Famine', 'War', 'Conquest'];
/** Families to try, in order, for the card Envy takes. The reducer picks the first with a curse left. */
export function envyCurseFamilies(card: CardId): readonly WorldCurseType[] {
  const rank = HARSH_TO_KIND.indexOf(ENVY_CURSE_FAMILY[getCard(card).rarity]);
  return [...HARSH_TO_KIND.slice(rank), ...HARSH_TO_KIND.slice(0, rank).reverse()];
}

// --- COPY HELPERS ---
const RARITY_LABEL: Readonly<Record<CardRarity, string>> = {
  basic: 'Starter', common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary',
};
/** "Starter 15, Common 30, ..." straight from the table, so copy never drifts from the rule. */
const greedPriceList = (Object.keys(GREED_BUYOUT_GOLD) as CardRarity[])
  .map(rarity => RARITY_LABEL[rarity] + ' ' + GREED_BUYOUT_GOLD[rarity]).join(', ');

// --- EVENTS ---
export const GLUTTONY_FEAST_CURIO = {
  id: GLUTTONY_FEAST_CURIO_ID,
  title: 'Gluttony’s Second Supper',
  rarity: 'Rare',
  art: 'roadside',
  sin: 'gluttony',
  since: SIN_CARD_TRADES_CONQUEST_VERSION,
  speaker: { name: 'Gluttony', opening: 'Paper, ink, a little blood in the corners. Feed me something rare and I will pay you in gold that fits a finger.' },
  description: 'Gluttony sits across the road with a napkin tucked under his chins. A pile of rings and amulets glints in the crumbs.',
  choices: [{
    label: 'Feed Him a Card',
    detail: 'He eats one card from your deck and gives jewelry back. The rarer the card, the rarer the piece. A Legendary card always pays Epic or better.',
    destroyCopies: { count: 1, eligibility: 'eligible' },
    effect: { kind: 'gluttonyFeast' },
    outcome: 'He chews slowly, then spits a piece of jewelry into your palm. It is still warm.',
  }],
} as const satisfies StoryCurio;

export const GREED_BUYOUT_CURIO = {
  id: GREED_BUYOUT_CURIO_ID,
  title: 'Greed Makes an Offer',
  rarity: 'Rare',
  art: 'roadside',
  sin: 'greed',
  since: SIN_CARD_TRADES_CONQUEST_VERSION,
  speaker: { name: 'Greed', opening: 'Everything has a price. Show me a card worth owning and I will make you rich for it.' },
  description: 'Greed has set up a little scale by the road. His single eye follows your deck, not you.',
  choices: [{
    label: 'Sell Him a Card',
    detail: 'He buys one card from your deck. Gold by rarity: ' + greedPriceList + '.',
    destroyCopies: { count: 1, eligibility: 'eligible' },
    effect: { kind: 'greedBuyout' },
    outcome: 'The card vanishes into his coat. Coins spill across the scale.',
  }],
} as const satisfies StoryCurio;

export const ENVY_CURSE_CURIO = {
  id: ENVY_CURSE_CURIO_ID,
  title: 'Envy Wants What You Have',
  rarity: 'Rare',
  art: 'roadside',
  sin: 'envy',
  // Its own version: v90/v91 runs may already be live, and a new event would change their Curio rolls.
  since: ENVY_CURSE_TRADE_CONQUEST_VERSION,
  speaker: { name: 'Envy', opening: 'Give me something I want. Something cheap gets you something cruel. Something fine, and I might be kind.' },
  description: 'Envy blocks the road, turning a Curse seal over in her fingers. Her eyes never leave your deck.',
  choices: [{
    label: 'Give Her a Card',
    detail: 'She takes one card from your deck and lays a Curse on you. Starter or Common: Death. Uncommon: Famine. Rare: War. Epic or Legendary: Conquest.',
    destroyCopies: { count: 1, eligibility: 'eligible' },
    effect: { kind: 'envyCurse' },
    outcome: 'She holds the card to her chest. Something settles on your shoulders.',
  }],
} as const satisfies StoryCurio;

export const SIN_CARD_TRADE_CURIOS = [GLUTTONY_FEAST_CURIO, GREED_BUYOUT_CURIO, ENVY_CURSE_CURIO] as const;
