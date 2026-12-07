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
export function starterDeck(name: StarterName, upgraded = true): CardId[] {
  if (upgraded) {
    const cards = starterDeck(name, false);
    // One signature duplicate and one basic Guard become class-defining tools.
    cards[cards.indexOf(signatures[name])] = classStarterCards[name][0];
    cards[cards.indexOf('darkCloak')] = classStarterCards[name][1];
    for (const [out, into] of CLASS_SWAPS[name] ?? []) cards[cards.indexOf(out)] = into;
    return cards;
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
export function validStarter(
  name: StarterName,
  cards: unknown,
  upgraded = true
): cards is CardId[] {
  // The signature has its own floor below, so it is never capped as a class card
  // (Archer keeps an Arrow Shot where other classes put their first class card).
  const classCards = upgraded
    ? [...classStarterCards[name], ...(CLASS_SWAPS[name] ?? []).map(([, into]) => into)].filter(id => id !== signatures[name])
    : [];
  const allowed = new Set([...starterPool(name), ...classCards]);
  // Class cards may appear at most as often as the default deck has them;
  // the signature must stay at least as common as there (capped at 3).
  const standard = starterDeck(name, upgraded);
  const countIn = (deck: readonly unknown[], id: CardId) => deck.filter(card => card === id).length;
  return (
    Array.isArray(cards) &&
    cards.length === STARTER_DECK.length &&
    cards.every((id) => allowed.has(id)) &&
    classCards.every(id => countIn(cards, id) <= countIn(standard, id)) &&
    countIn(cards, signatures[name]) >= Math.min(3, countIn(standard, signatures[name])) &&
    cards.filter((id) => id === 'healingPotion').length <= 1 &&
    keepsUniqueLimit(cards)
  );
}
