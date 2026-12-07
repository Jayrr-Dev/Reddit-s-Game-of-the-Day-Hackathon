import { STARTER_DECK, type CardId } from './cards.ts';
import { keepsUniqueLimit } from './unique.ts';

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
// --- SLOW RECOVERY SWAPS ---
// Sam (2026-12-07): the Mage starter trades Rime Salvo for Slow Recovery.
// Applied to the 10-card deck only, for runs from SLOW_RECOVERY_MAGE_CONQUEST_VERSION.
const SLOW_RECOVERY_SWAPS: Partial<Record<StarterName, readonly (readonly [CardId, CardId])[]>> = {
  Mage: [['frostBolt', 'slowRecovery']],
};
/** Card count of a starter deck: 10 for new runs, 11 for runs issued before the cut. */
export const starterDeckSize = (tenCards: boolean): number => (tenCards ? 10 : STARTER_DECK.length);

/** Removes one copy of each cut card, then appends the class's add-backs. */
const cutToTen = (name: StarterName, cards: CardId[]): CardId[] => {
  const kept = [...cards];
  for (const out of TEN_CARD_CUTS[name]) kept.splice(kept.indexOf(out), 1);
  return [...kept, ...(TEN_CARD_ADDS[name] ?? [])];
};

/** Swaps each Slow Recovery pair in place, so the deck order stays the same. */
const withSlowRecovery = (name: StarterName, cards: CardId[]): CardId[] => {
  const swapped = [...cards];
  for (const [out, into] of SLOW_RECOVERY_SWAPS[name] ?? []) swapped[swapped.indexOf(out)] = into;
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
 * `slowRecovery` then applies the Slow Recovery swaps (runs from SLOW_RECOVERY_MAGE_CONQUEST_VERSION).
 */
export function starterDeck(name: StarterName, upgraded = true, tenCards = upgraded, slowRecovery = tenCards): CardId[] {
  if (upgraded) {
    const cards = starterDeck(name, false);
    // One signature duplicate and one basic Guard become class-defining tools.
    cards[cards.indexOf(signatures[name])] = classStarterCards[name][0];
    cards[cards.indexOf('darkCloak')] = classStarterCards[name][1];
    for (const [out, into] of CLASS_SWAPS[name] ?? []) cards[cards.indexOf(out)] = into;
    if (!tenCards) return cards;
    const ten = cutToTen(name, cards);
    return slowRecovery ? withSlowRecovery(name, ten) : ten;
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
  slowRecovery = tenCards
): cards is CardId[] {
  // The signature has its own floor below, so it is never capped as a class card
  // (Archer keeps an Arrow Shot where other classes put their first class card).
  const swaps = [...(CLASS_SWAPS[name] ?? []), ...(tenCards && slowRecovery ? SLOW_RECOVERY_SWAPS[name] ?? [] : [])];
  const classCards = upgraded
    ? [...classStarterCards[name], ...swaps.map(([, into]) => into)].filter(id => id !== signatures[name])
    : [];
  const allowed = new Set([...starterPool(name), ...classCards]);
  // Class cards may appear at most as often as the default deck has them;
  // the signature must stay at least as common as there (capped at 3).
  const standard = starterDeck(name, upgraded, tenCards, slowRecovery);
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

/** The current shape, the 10-card shape before Slow Recovery, or the 11-card shape older runs logged. */
export const knownStarter = (name: StarterName, cards: unknown): cards is CardId[] =>
  validStarter(name, cards) || validStarter(name, cards, true, true, false) || validStarter(name, cards, true, false);
