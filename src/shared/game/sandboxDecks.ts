// ===================================================================
// SANDBOX DECKS (TARGET DUMMIES)
// Themed test decks for practice: each is a RULE over the card data
// (which cards fit the theme), never a hand-kept list, so a new card
// joins every deck it fits on its own. A deck holds each fitting card
// DECK_COPIES times, so the theme shows up in nearly every hand.
// Add a deck by adding an entry to SANDBOX_DECKS.
// ===================================================================

import { CORE_DECKSET_IDS, GENERALIZED_DECKSET_IDS, decksetOwnerOf, decksetPoolOf, isFeaturedDeckset } from './decksetCatalog.ts';
import { decksetBattleDeck } from './decksetProfiles.ts';
export { decksetBattleDeck } from './decksetProfiles.ts';
export { isFeaturedDeckset } from './decksetCatalog.ts';
import { previewCardIds } from './cardReleases.ts';
import { EVENT_DECKSET_CARD_IDS } from './eventDeckset.ts';
import { ALL_CARD_IDS, getCard, isCardId, isCardInPlay, type CardId } from './cards.ts';
import type { CardDef, CardEffect, MagicElement } from './types.ts';
import { isUniqueCard, keepsUniqueLimit, withoutExtraUniques } from './unique.ts';
import { TRAPS_ENABLED } from './trapAvailability.ts';
import { isActiveCard } from './cardAvailability.ts';

// --- TYPES ---
export type DecksetId = typeof CORE_DECKSET_IDS[number];
const ELEMENTAL_DECKSETS = {
  fire: 'fireSet', ice: 'frostSet', lightning: 'lightningSet', healing: 'healingSet',
} as const satisfies Record<MagicElement, string>;
export type ElementalDecksetId = typeof ELEMENTAL_DECKSETS[MagicElement];
export type SandboxDeckId =
  | DecksetId
  | ElementalDecksetId
  | 'all'
  | 'starterSet'
  | 'newCards'
  | 'metatronAppleTest'
  | 'questRewardsPlaytest'
  | 'eventDeckset'
  | 'legendaryPlaytest'
  | 'epicPlaytest'
  | 'barrelKnockback'
  | 'iceWallTest'
  | 'iceSupportTest'
  | 'cryobombTest'
  | 'trapTest'
  | 'stackedBuffs'
  | 'lightning'
  | 'hex'
  | 'fire'
  | 'poison'
  | 'bleed'
  | 'afflictions'
  | 'sharp'
  | 'blunt'
  | 'range'
  | 'movement'
  | 'defense';

/** A themed test deck: its name, a line on it, and which cards fit. */
export type SandboxDeck = {
  id: SandboxDeckId;
  name: string;
  blurb: string;
  copies?: number;
  fits: (card: CardDef, id: CardId) => boolean;
};

// --- CONSTANTS ---
/** Copies of each fitting card in a themed deck (the full deck has 1). */
const DECK_COPIES = 2;

const EVENT_DECKSET_CARDS: ReadonlySet<CardId> = new Set(EVENT_DECKSET_CARD_IDS);
const EVENT_DECKSET: SandboxDeck = {
  id: 'eventDeckset', name: 'Event Reward Deckset', blurb: 'Cards found through choices and discoveries in Story events.', copies: 1,
  fits: (_card, id) => EVENT_DECKSET_CARDS.has(id),
};

const QUEST_REWARD_DECKSET: SandboxDeck = {
  // Keep the existing ID so saved Training selections still work.
  id: 'questRewardsPlaytest', name: 'Quest Reward Deckset',
  blurb: 'Cards unlocked by finishing quests or progressing through a questline.', copies: 1,
  fits: (card, id) => card.questOnly === true && !EVENT_DECKSET_CARDS.has(id),
};
const REWARD_DECKSETS = [QUEST_REWARD_DECKSET, EVENT_DECKSET] as const;

/** The reward collections are disjoint even where the legacy availability flag marks both. */
export function rewardDecksetOf(id: CardId): 'eventDeckset' | 'questRewardsPlaytest' | undefined {
  if (EVENT_DECKSET_CARDS.has(id)) return 'eventDeckset';
  if (QUEST_REWARD_DECKSET.fits(getCard(id), id)) return 'questRewardsPlaytest';
  return undefined;
}

/** Keep this many new releases alongside the recent reworks. */
export const NEW_CARDS_COUNT = 20;

/** The release and rework catalog is static at runtime. */
const NEW_PREVIEW_CARD_IDS = previewCardIds(NEW_CARDS_COUNT);

export const NEW_PREVIEW_DECK: SandboxDeck = {
  id: 'newCards',
  name: 'New',
  blurb: 'Recent reworks first, plus the latest 20 new cards.',
  copies: 1,
  fits: (_card, id) => NEW_PREVIEW_CARD_IDS.includes(id),
};

export const BARREL_KNOCKBACK_DECK: SandboxDeck = {
  id: 'barrelKnockback',
  name: 'Barrel Knockback Test',
  blurb: 'Exploding Barrel, Ruin (Knockback 2), and Blood Pact for opening Energy.',
  copies: 1,
  fits: (_card, id) => id === 'explodingBarrel' || id === 'ruin' || id === 'bloodPact',
};

export const ICE_WALL_TEST_DECK: SandboxDeck = {
  id: 'iceWallTest', name: 'Ice Wall Test',
  blurb: 'Test Ice Wall, Ice Golem, and Ice Benny in Gate Watch.',
  copies: 1,
  fits: (_card, id) => id === 'iceWall' || id === 'iceGolem' || id === 'iceBenny' || id === 'bloodPact' || id === 'frostBolt' || id === 'bulwark',
};

export const ICE_SUPPORT_TEST_DECK: SandboxDeck = {
  id: 'iceSupportTest', name: 'Ice Support Test', blurb: 'Try Whiteout, Ice Beacon and Ice Ward.',
  copies: 1,
  fits: (_card, id) => id === 'whiteout' || id === 'iceBeacon' || id === 'iceWard' || id === 'bloodPact' || id === 'ruin',
};

export const CRYOBOMB_TEST_DECK: SandboxDeck = {
  id: 'cryobombTest', name: 'Cryobomb Test', blurb: 'Cryobomb, Ruin (Knockback 2), Frost Bolt and Blood Pact.',
  copies: 1,
  fits: (_card, id) => id === 'cryobomb' || id === 'ruin' || id === 'bloodPact' || id === 'frostBolt',
};

export const TRAP_TEST_DECK: SandboxDeck = {
  id: 'trapTest', name: 'Trap Test', blurb: 'Try Spike, Ember, and Snare Traps. Lure enemies onto them with Pull or Knockback.',
  copies: 1,
  fits: (_card, id) => id === 'spikeTrap' || id === 'emberTrap' || id === 'snareTrap' || id === 'forcePull' || id === 'ruin' || id === 'bloodPact',
};

export const PLAYTEST_DECKS: readonly SandboxDeck[] = [
  NEW_PREVIEW_DECK,
  { id: 'metatronAppleTest', name: 'Metatron’s Apples', blurb: 'Try both Legendary Apples without unlocking either quest.', copies: 1,
    fits: (_card, id) => id === 'goldenApple' || id === 'enchantedGoldenApple' || id === 'backhand' || id === 'bulwark' },
  { id: 'legendaryPlaytest', name: 'Legendary Deck', blurb: 'Every playable Legendary.', copies: 1, fits: card => card.rarity === 'legendary' },
  { id: 'epicPlaytest', name: 'Epic Deck', blurb: 'Every playable Epic.', copies: 1, fits: card => card.rarity === 'epic' },
  ICE_WALL_TEST_DECK, ICE_SUPPORT_TEST_DECK, CRYOBOMB_TEST_DECK, ...(TRAPS_ENABLED ? [TRAP_TEST_DECK] : []), BARREL_KNOCKBACK_DECK,
];

// --- HELPERS ---
/** The effect itself, or the effect an Imbue card grants. */
const effectsOf = (card: CardDef): CardEffect['kind'][] =>
  card.effects.map((effect) =>
    effect.kind === 'imbue' && effect.gift.kind === 'effect'
      ? effect.gift.effect.kind
      : effect.kind
  );

/** True when the card has (or imbues) any effect of these kinds. */
const hasEffect =
  (...kinds: CardEffect['kind'][]) =>
  (card: CardDef): boolean =>
    effectsOf(card).some((kind) => kinds.includes(kind));

/** True when the card hits more than once. */
const isMultiHit = (card: CardDef): boolean =>
  card.targets > 1 ||
  card.effects.some((effect) => effect.kind === 'damage' && effect.hits > 1);

/** True when the card buffs one of these (e.g. Hone, Sharpshooter). */
const buffsAny =
  (...buffs: string[]) =>
  (card: CardDef): boolean =>
    card.effects.some(
      (effect) => effect.kind === 'buff' && buffs.includes(effect.buff)
    );

/** True when the card has (or imbues) one of these keywords. */
const hasKeyword =
  (...keywords: string[]) =>
  (card: CardDef): boolean =>
    card.keywords.some((keyword) => keywords.includes(keyword)) ||
    card.effects.some(
      (effect) =>
        effect.kind === 'imbue' &&
        effect.gift.kind === 'keyword' &&
        keywords.includes(effect.gift.keyword)
    );

/** True when any of the rules fits. */
const anyOf =
  (...rules: ((card: CardDef) => boolean)[]) =>
  (card: CardDef): boolean =>
    rules.some((rule) => rule(card));

// --- TABLE ---
const DECKSET_LABELS = {
  archerSet: ['Hunter Deckset', 'Use Knockback and Accuracy buffs to set up big Piercing shots.'],
  rangerSet: ['Ranger Deckset', 'Split volleys across targets or hit groups. Reload brings select attacks back for another shot.'],
  meleeSet: ['Sharp Deckset', 'Charge or Pull into blade range. Momentum fuels draw and Guard.'],
  bluntSet: ['Blunt Deckset', 'Set up Momentum cheaply, then use heavy impacts, area Knockback, and Rampage.'],
  rogueSet: ['Rogue Deckset', 'Cheap melee strikes spread Poison to multiple targets. Refill Energy to keep attacking.'],
  assassinSet: ['Assassin Deckset', 'Use Return and draw to chain cheap Bleed setups, then cash in on one target.'],
  magicSet: ['Magic Deckset', 'Channel spells over turns for huge payoffs. Dispel enemy buffs and Remove threats while Guard keeps you standing.'],
  cursedSet: ['Cursed Deckset', 'Weave Hex into every foe and let Bane deepen each curse. Vex, Enfeeble and Disrupt pull the threads tight.'],
  guardSet: ['Guard Deckset', 'Shared defense for any class. Build stronger Guard and carry it between turns with Brace.'],
  movementSet: ['Movement Deckset', 'Shared across classes: reposition with Charge, Backstep and Rush, or dodge with Instinct.'],
  imbueSet: ['Imbue Deckset', 'Upgrade a card for the run. Legendary Imbues grant up to three effects and may carry a downside.'],
  otherSet: ['Utility Deckset', 'Healing, cleanse, draw, energy and shared buffs.'],
} satisfies Record<DecksetId, readonly [string, string]>;

export const SANDBOX_DECKSETS: readonly SandboxDeck[] = [
  {
    id: 'starterSet',
    name: 'Starter Set',
    blurb: 'The Basic cards from Warrior, Mage, Hexer and Archer.',
    copies: 1,
    fits: card => card.rarity === 'basic',
  },
  ...CORE_DECKSET_IDS.map((id): SandboxDeck => ({
    id, name: DECKSET_LABELS[id][0], blurb: DECKSET_LABELS[id][1], copies: 1,
    fits: (_card, cardId) => decksetOwnerOf(cardId) === id,
  })),
];

/** Elemental cards are owned by one set, regardless of attack type. */
const ELEMENTAL_SET_RULES = {
  fire: { name: 'Fire Deckset', blurb: 'Big area spells spread heavy Burn. Wait for the largest casts to land.' },
  ice: { name: 'Frostguard Deckset', blurb: 'Apply Frost, summon ice allies, then Shatter with Knockback spells.' },
  lightning: { name: 'Lightning Deckset', blurb: 'Prime several enemies with Shock, amplify it, then hit one to chain lightning.' },
  healing: { name: 'Healing Deckset', blurb: 'Flexible recovery for any class: healing, lifesteal, and protection.' },
} satisfies Record<MagicElement, Pick<SandboxDeck, 'name' | 'blurb'>>;

const ELEMENTS = ['fire', 'ice', 'lightning', 'healing'] as const;

export const SANDBOX_ELEMENTAL_DECKSETS: readonly SandboxDeck[] = ELEMENTS.map(element => {
  const { name, blurb } = ELEMENTAL_SET_RULES[element];
  const id = ELEMENTAL_DECKSETS[element];
  return { id, name, blurb, copies: 1,
    fits: (_card, cardId) => decksetOwnerOf(cardId) === id };
});

/** Group decksets by how players are meant to use them, without changing ownership or rewards. */
const GENERALIZED_SETS: ReadonlySet<SandboxDeckId> = new Set(['starterSet', ...GENERALIZED_DECKSET_IDS]);
const SPECIAL_POOLS: ReadonlySet<SandboxDeckId> = new Set(['imbueSet', 'otherSet']);
const NAMED_SETS = [...SANDBOX_DECKSETS, ...SANDBOX_ELEMENTAL_DECKSETS];

/** Short display name of a deck pack, e.g. 'Fire' for fireSet ('Fire Deckset'). */
/** The named deckset entry (name, blurb) for a deckset id. */
export const namedDeckset = (id: SandboxDeckId): SandboxDeck | undefined => NAMED_SETS.find(deck => deck.id === id);
export const decksetShortName = (id: SandboxDeckId): string =>
  ([...NAMED_SETS, ...REWARD_DECKSETS].find(deck => deck.id === id)?.name ?? id).replace(/ Deckset$/, '');
export const SANDBOX_DECKSET_GROUPS = [
  { label: 'Generalized Decksets', decks: NAMED_SETS.filter(deck => GENERALIZED_SETS.has(deck.id)) },
  { label: 'Specialized Decksets', decks: NAMED_SETS.filter(deck => !GENERALIZED_SETS.has(deck.id) && !SPECIAL_POOLS.has(deck.id)) },
  { label: 'Special Card Pools', decks: [...NAMED_SETS.filter(deck => SPECIAL_POOLS.has(deck.id)), ...REWARD_DECKSETS] },
] as const;

export const SANDBOX_DECKS: readonly SandboxDeck[] = [
  {
    id: 'all',
    name: 'Every card',
    blurb: 'One of each card in the game.',
    fits: () => true,
  },
  ...SANDBOX_DECKSETS,
  ...SANDBOX_ELEMENTAL_DECKSETS,
  ...REWARD_DECKSETS,
  ...PLAYTEST_DECKS,
  {
    id: 'stackedBuffs',
    name: 'Stacked Buffs',
    blurb: 'Bulwark, Instinct, Sap Strength and Sap. Practice Tier IV and Malaise.',
    copies: 4,
    fits: (_card, id) => id === 'bulwark' || id === 'instinct' || id === 'sapStrength' || id === 'sap',
  },
  {
    id: 'lightning',
    name: 'Lightning',
    blurb: 'Lightning spells, Shock and multi-hit cards to set it off.',
    fits: anyOf(
      hasEffect('shock', 'amplify'),
      (card) => card.element === 'lightning',
      isMultiHit
    ),
  },
  {
    id: 'hex',
    name: 'Hex & curses',
    blurb: 'Curses, Hex, Reap and Vex.',
    fits: anyOf(
      (card) => card.type === 'curse',
      hasEffect('hex', 'reap', 'vex')
    ),
  },
  {
    id: 'fire',
    name: 'Fire',
    blurb: 'Burn and fire spells, plus Bane.',
    fits: anyOf(
      hasEffect('burn'),
      (card) => card.element === 'fire',
      buffsAny('bane')
    ),
  },
  {
    id: 'poison',
    name: 'Poison',
    blurb: 'Poison darts, coats and thorns, plus Bane.',
    fits: anyOf(hasEffect('poison'), buffsAny('bane')),
  },
  {
    id: 'bleed',
    name: 'Bleed',
    blurb: 'Blades and barbs that open wounds, plus Bane.',
    fits: anyOf(hasEffect('bleed'), buffsAny('bane')),
  },
  {
    id: 'afflictions',
    name: 'Afflictions',
    blurb: 'Frost, Weaken, Enfeeble, Vex and Bane.',
    fits: anyOf(
      hasEffect('frost', 'weaken', 'enfeeble', 'vex'),
      (card) => card.element === 'ice',
      buffsAny('bane')
    ),
  },
  {
    id: 'sharp',
    name: 'Sharp melee',
    blurb: 'Blades: every Sharp Melee card.',
    fits: (card) => card.edge === 'sharp',
  },
  {
    id: 'blunt',
    name: 'Blunt melee',
    blurb: 'Single heavy blows, Knockback and Rampage.',
    fits: (card) => card.edge === 'blunt',
  },
  {
    id: 'range',
    name: 'Range',
    blurb: 'Bows plus Hone, Sharpshooter and Accuracy bonuses.',
    fits: anyOf(
      (card) => card.type === 'range',
      buffsAny('hone', 'sharpshooter'),
      hasKeyword('longRange')
    ),
  },
  {
    id: 'movement',
    name: 'Movement',
    blurb: 'Pull, Knockback, Rush, Rampage, Backstep and Instinct.',
    fits: anyOf(
      hasEffect('pull', 'push', 'rush', 'move'),
      hasKeyword('rampage', 'distance'),
      buffsAny('berserker', 'instinct')
    ),
  },
  {
    id: 'defense',
    name: 'Defense',
    blurb: 'Guard, Armor, Protection and Brace.',
    fits: anyOf(
      (card) => card.type === 'defend',
      hasEffect('guard', 'armor', 'protect', 'brace')
    ),
  },
];

// --- PUBLIC API ---
/** The deck with this id (the full deck if unknown). */
const deckOf = (id: SandboxDeckId): SandboxDeck =>
  SANDBOX_DECKS.find((deck) => deck.id === id) ?? SANDBOX_DECKS[0]!;

/** The cards of a test deck: every fitting card in play, DECK_COPIES each. */
export const sandboxDeckCards = (id: SandboxDeckId): CardId[] => {
  if (id === 'trapTest' && !TRAPS_ENABLED) return [];
  if (id === 'eventDeckset') return [...EVENT_DECKSET_CARDS].filter(isActiveCard);
  if (id === 'newCards') return NEW_PREVIEW_CARD_IDS.filter(isActiveCard);
  if (isFeaturedDeckset(id)) return decksetPoolOf(id).filter(isActiveCard);
  const deck = deckOf(id);
  const copies = deck.copies ?? (deck.id === 'all' ? 1 : DECK_COPIES);
  // A Unique card gets one copy whatever the deck's copy count.
  const eligible = ALL_CARD_IDS.filter(cardId => {
    const card = getCard(cardId);
    const allowsQuestReward = id === 'questRewardsPlaytest' ? card.questOnly === true
      : id === 'metatronAppleTest' && (cardId === 'goldenApple' || cardId === 'enchantedGoldenApple');
    return isActiveCard(cardId) && (isCardInPlay(cardId) || allowsQuestReward) && deck.fits(card, cardId);
  });
  return eligible.flatMap(cardId => Array<CardId>(isUniqueCard(cardId) ? 1 : copies).fill(cardId));
};

export const trainingDeckCards = (id: SandboxDeckId): CardId[] =>
  isFeaturedDeckset(id) ? decksetBattleDeck(id).filter(isActiveCard) : sandboxDeckCards(id);

export const CUSTOM_DECK_LIMIT = 100;
export type CustomTrainingDeck = { id: string; name: string; cards: CardId[] };
export type TrainingDeckSelection = {
  deckId: SandboxDeckId;
  activeCustomId: string | null;
  customDecks: CustomTrainingDeck[];
};

/** True for a saved custom deck: 1 to CUSTOM_DECK_LIMIT real cards, one copy of each Unique card. */
export const isCustomDeckList = (cards: unknown): cards is CardId[] =>
  Array.isArray(cards) && cards.length > 0 && cards.length <= CUSTOM_DECK_LIMIT &&
  Array.from(cards).every(isCardId) && keepsUniqueLimit(cards);

export const activeTrainingCards = (selection: TrainingDeckSelection): CardId[] => {
  const usable = selection.customDecks.find(deck => deck.id === selection.activeCustomId)?.cards.filter(isActiveCard);
  return usable?.length ? usable : trainingDeckCards(selection.deckId);
};

export const restoreTrainingDecks = (saved: unknown): TrainingDeckSelection => {
  const initial: TrainingDeckSelection = { deckId: 'all', activeCustomId: null, customDecks: [] };
  if (!saved || typeof saved !== 'object') return initial;
  if ('deckId' in saved) initial.deckId = SANDBOX_DECKS.find(deck => deck.id === saved.deckId)?.id ?? 'all';
  if ('customDecks' in saved && Array.isArray(saved.customDecks)) {
    for (const value of saved.customDecks) {
      if (!value || typeof value.id !== 'string' || !value.id.trim() ||
          initial.customDecks.some(deck => deck.id === value.id) || typeof value.name !== 'string' ||
          !value.name.trim()) continue;
      // A card made Unique after the deck was saved keeps one copy instead of losing the deck.
      const cards = Array.isArray(value.cards) && value.cards.every(isCardId) ? withoutExtraUniques(value.cards) : null;
      if (!isCustomDeckList(cards)) continue;
      initial.customDecks.push({ id: value.id, name: value.name.trim(), cards });
    }
  }
  if ('activeCustomId' in saved)
    initial.activeCustomId = initial.customDecks.find(deck => deck.id === saved.activeCustomId)?.id ?? null;
  return initial;
};

/** Apply a new deck or replace its existing record, preserving copy counts and order. */
export const saveTrainingDeck = (
  selection: TrainingDeckSelection, id: string, name: string, cards: readonly CardId[], editing: boolean
): TrainingDeckSelection => {
  if (!id.trim() || !name.trim() || !isCustomDeckList(cards)) return selection;
  const exists = selection.customDecks.some(deck => deck.id === id);
  if (exists !== editing) return selection;
  const deck = { id, name: name.trim(), cards: [...cards] };
  return { ...selection, activeCustomId: id, customDecks: exists
    ? selection.customDecks.map(current => current.id === id ? deck : current)
    : [...selection.customDecks, deck] };
};
