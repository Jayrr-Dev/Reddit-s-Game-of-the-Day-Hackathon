import { STARTER_DECK, type CardId } from './cards.ts';
import { keepsUniqueLimit } from './unique.ts';
import { SLOW_RECOVERY_MAGE_CONQUEST_VERSION } from '../constants/slowRecoveryMage.ts';
import { TEN_CARD_STARTERS_CONQUEST_VERSION } from '../constants/tenCardStarters.ts';
import { VOLLEY_ARCHER_CONQUEST_VERSION } from '../constants/volleyArcher.ts';
import { FORCE_PUSH_HEXER_CONQUEST_VERSION } from '../constants/forcePushHexer.ts';

export const starterNames = ['Warrior', 'Mage', 'Hexer', 'Archer'] as const;
export type StarterName = (typeof starterNames)[number];
export const signatures = {
  Warrior: 'backhand',
  Mage: 'arcaneBolt',
  Hexer: 'mourningCurse',
  Archer: 'arrowShot',
} as const;
export const isStarterName = (s: unknown): s is StarterName =>
  starterNames.some((name) => name === s);
const classStarterCards: Record<StarterName, readonly [CardId, CardId]> = {
  Warrior: ['cleave', 'jump'],
  Mage: ['frostBolt', 'repulse'],
  Hexer: ['whisperHex', 'beckon'],
  // Archer keeps all its Arrow Shots (Sam, 2026-12-07: no Barbed Volley).
  Archer: ['arrowShot', 'repellingShot'],
};

// Further upgraded swaps per class, applied in order: [card taken out, card put in].
const CLASS_SWAPS: Partial<Record<StarterName, readonly (readonly [CardId, CardId])[]>> = {
  // Warrior (Sam, 2026-12-07): 4 Bash, 1 Cleave, 1 Charging Slash.
  Warrior: [['chainsOfGrief', 'backhand'], ['chargingBash', 'backhand']],
  Archer: [['arrowShot', 'boltShot'], ['arrowShot', 'boltShot'], ['backhand', 'arrowRain']],
};

// --- TEN-CARD CUTS ---
// Sam (2026-12-07): starter decks hold 10 cards. Each card listed here is taken
// out of the 11-card upgraded deck once (Archer loses Arrow Rain and a Bolt Shot,
// then gets a 4th Arrow Shot back so it still has 10).
const TEN_CARD_CUTS: Record<StarterName, readonly CardId[]> = {
  Warrior: ['backhand'],
  Mage: ['arcaneBolt'],
  Hexer: ['backhand'],
  Archer: ['arrowRain', 'boltShot'],
};
// Cards added back after the cuts, so every class lands on exactly 10.
const TEN_CARD_ADDS: Partial<Record<StarterName, readonly CardId[]>> = {
  Archer: ['arrowShot'],
};
// --- LATE STARTER SWAPS ---
// Swaps applied to the 10-card deck, each from its own Conquest version, oldest first.
// A run replays with the swaps its version had, so older logs stay valid.
// - Sam (2026-12-07): the Mage starter trades Rime Salvo for Slow Recovery.
// - Sam (2026-12-07): the Archer starter trades one Arrow Shot for Volley.
// - Sam (2026-12-07): the Hexer starter trades Chains of Grief (now a Common) for Force Push.
const LATE_STARTER_SWAPS: readonly {
  readonly version: number;
  readonly swaps: Partial<Record<StarterName, readonly (readonly [CardId, CardId])[]>>;
}[] = [
  { version: SLOW_RECOVERY_MAGE_CONQUEST_VERSION, swaps: { Mage: [['frostBolt', 'slowRecovery']] } },
  { version: VOLLEY_ARCHER_CONQUEST_VERSION, swaps: { Archer: [['arrowShot', 'volley']] } },
  { version: FORCE_PUSH_HEXER_CONQUEST_VERSION, swaps: { Hexer: [['chainsOfGrief', 'forcePush']] } },
];
/** Every Conquest version that changed a 10-card starter, so validation can accept each shape. */
const LATE_SWAP_VERSIONS = [TEN_CARD_STARTERS_CONQUEST_VERSION, ...LATE_STARTER_SWAPS.map(entry => entry.version)];
/** The late swaps for a class that apply to a run issued at `version`. */
const lateSwapsOf = (name: StarterName, version: number): readonly (readonly [CardId, CardId])[] =>
  LATE_STARTER_SWAPS.filter(entry => entry.version <= version).flatMap(entry => entry.swaps[name] ?? []);
/** Card count of a starter deck: 10 for new runs, 11 for runs issued before the cut. */
export const starterDeckSize = (tenCards: boolean): number => (tenCards ? 10 : STARTER_DECK.length);

/** Removes one copy of each cut card, then appends the class's add-backs. */
const cutToTen = (name: StarterName, cards: CardId[]): CardId[] => {
  const kept = [...cards];
  for (const out of TEN_CARD_CUTS[name]) kept.splice(kept.indexOf(out), 1);
  return [...kept, ...(TEN_CARD_ADDS[name] ?? [])];
};

/** Swaps each late pair in place, so the deck order stays the same. */
const withLateSwaps = (name: StarterName, cards: CardId[], version: number): CardId[] => {
  const swapped = [...cards];
  for (const [out, into] of lateSwapsOf(name, version)) swapped[swapped.indexOf(out)] = into;
  return swapped;
};

export const starterPool = (name: StarterName): CardId[] => [
  ...new Set<CardId>([
    ...(name === 'Warrior' ? STARTER_DECK : []),
    signatures[name],
    'backhand',
    // Mage's starter AoE; Bash stays in the pool so older Mage logs still replay.
    ...(name === 'Mage' ? ['arcaneBurst' as const] : []),
    'darkCloak',
    'chainsOfGrief',
    'mourningCurse',
    'healingPotion',
  ]),
];
/**
 * The default starter deck. `upgraded` adds the class cards (Story polish runs);
 * `tenCards` applies the 10-card cut (runs from TEN_CARD_STARTERS_CONQUEST_VERSION);
 * `swapsVersion` is the run's Conquest version: late swaps issued at or before it apply (default: all of them).
 */
export function starterDeck(name: StarterName, upgraded = true, tenCards = upgraded, swapsVersion = Infinity): CardId[] {
  if (upgraded) {
    const cards = starterDeck(name, false);
    // One signature duplicate and one basic Guard become class-defining tools.
    cards[cards.indexOf(signatures[name])] = classStarterCards[name][0];
    cards[cards.indexOf('darkCloak')] = classStarterCards[name][1];
    for (const [out, into] of CLASS_SWAPS[name] ?? []) cards[cards.indexOf(out)] = into;
    if (!tenCards) return cards;
    const ten = cutToTen(name, cards);
    return withLateSwaps(name, ten, swapsVersion);
  }
  if (name === 'Warrior') return [...STARTER_DECK];
  return [
    signatures[name],
    signatures[name],
    signatures[name],
    signatures[name],
    // Mage opens with an AoE spell where the others carry Bash.
    name === 'Mage' ? 'arcaneBurst' : 'backhand',
    name === 'Hexer' ? 'chainsOfGrief' : signatures[name],
    'darkCloak',
    'darkCloak',
    'darkCloak',
    'darkCloak',
    'healingPotion',
  ];
}
/** Whether a chosen starter deck fits the class's pool, caps and size for these rules. */
export function validStarter(
  name: StarterName,
  cards: unknown,
  upgraded = true,
  tenCards = upgraded,
  swapsVersion = Infinity
): cards is CardId[] {
  // The signature has its own floor below, so it is never capped as a class card
  // (Archer keeps an Arrow Shot where other classes put their first class card).
  const swaps = [...(CLASS_SWAPS[name] ?? []), ...(tenCards ? lateSwapsOf(name, swapsVersion) : [])];
  const classCards = upgraded
    ? [...classStarterCards[name], ...swaps.map(([, into]) => into)].filter(id => id !== signatures[name])
    : [];
  const allowed = new Set([...starterPool(name), ...classCards]);
  // Class cards may appear at most as often as the default deck has them;
  // the signature must stay at least as common as there (capped at 3).
  const standard = starterDeck(name, upgraded, tenCards, swapsVersion);
  const countIn = (deck: readonly unknown[], id: CardId) => deck.filter(card => card === id).length;
  return (
    Array.isArray(cards) &&
    cards.length === starterDeckSize(tenCards) &&
    cards.every((id) => allowed.has(id)) &&
    classCards.every(id => countIn(cards, id) <= countIn(standard, id)) &&
    countIn(cards, signatures[name]) >= Math.min(3, countIn(standard, signatures[name])) &&
    cards.filter((id) => id === 'healingPotion').length <= 1 &&
    keepsUniqueLimit(cards)
  );
}

/** Any 10-card shape a Conquest version issued, or the 11-card shape older runs logged. */
export const knownStarter = (name: StarterName, cards: unknown): cards is CardId[] =>
  LATE_SWAP_VERSIONS.some(version => validStarter(name, cards, true, true, version)) || validStarter(name, cards, true, false);
