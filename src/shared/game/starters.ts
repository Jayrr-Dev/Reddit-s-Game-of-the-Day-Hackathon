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
  Warrior: ['cleave', 'foldingGuard'],
  Mage: ['frostBolt', 'repulse'],
  Hexer: ['whisperHex', 'beckon'],
  Archer: ['barbedVolley', 'threadTheNeedle'],
};

export const starterPool = (name: StarterName): CardId[] => [
  ...new Set<CardId>([
    signatures[name],
    'backhand',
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
    return cards;
  }
  if (name === 'Warrior') return [...STARTER_DECK];
  return [
    signatures[name],
    signatures[name],
    signatures[name],
    signatures[name],
    'backhand',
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
  const allowed = new Set([...starterPool(name), ...(upgraded ? classStarterCards[name] : [])]);
  return (
    Array.isArray(cards) &&
    cards.length === STARTER_DECK.length &&
    cards.every((id) => allowed.has(id)) &&
    classStarterCards[name].every(id => cards.filter(card => card === id).length <= 1) &&
    cards.filter((id) => id === signatures[name]).length >= 3 &&
    cards.filter((id) => id === 'healingPotion').length <= 1 &&
    keepsUniqueLimit(cards)
  );
}
