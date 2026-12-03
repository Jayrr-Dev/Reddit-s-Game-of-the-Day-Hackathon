import type { CardDef, CardEffect } from './types.ts';

// --- FIXED EVENT DECKSET UTILITIES ---
/** World encounter rewards only: one fixed use and no campaign/shop/starter pool. */
function eventUtility(name: string, cost: number, effect: CardEffect, frontlineOnly?: true): CardDef {
  return {
    name, cost, type: 'utility', pool: 'player', rarity: 'common', effects: [effect],
    keywords: ['exhaust'], uses: 1, fixedUses: true, questOnly: true,
    targets: 1, reach: false, ...(frontlineOnly && { frontlineOnly }),
  };
}

// Keep the two shelter traps separate from the training examples and every standard drop/shop table.
export const WOLF_AT_THE_WINDOW_TRAP_IDS = ['sillSpike', 'pineLoop'] as const;

export const EVENT_COMMON_UTILITY_CARDS = {
  sillSpike: { ...eventUtility('Sill Spike', 1, { kind: 'place', count: 1, object: 'sillSpike' }), rarity: 'uncommon' },
  pineLoop: { ...eventUtility('Pine Loop', 1, { kind: 'place', count: 1, object: 'pineLoop' }), rarity: 'uncommon' },
  reedSickle: eventUtility('Reed Sickle', 1, { kind: 'damage', target: 'one', amount: 5, hits: 1 }, true),
  reedWick: eventUtility('Reed Wick', 0, { kind: 'heal', amount: 3 }),
  thornHusk: eventUtility('Thorn Husk', 1, { kind: 'poison', target: 'one', amount: 2 }),
  clayShell: eventUtility('Clay Shell', 0, { kind: 'guard', amount: 5 }),
  glasswingFlask: eventUtility('Glasswing Flask', 0, { kind: 'heal', amount: 5, percentMaxHp: true }),
  roostTongs: eventUtility('Roost Tongs', 0, { kind: 'guard', amount: 4 }),
  whiteEmberFlask: eventUtility('White Ember Flask', 0, { kind: 'burn', target: 'one', amount: 3 }),
  offcutBandage: eventUtility('Bandage', 0, { kind: 'heal', amount: 5 }),
  spareWedge: { ...eventUtility('Spare Wedge', 1, { kind: 'heal', amount: 5, percentMaxHp: true }), effects: [{ kind: 'heal', amount: 5, percentMaxHp: true }, { kind: 'guard', amount: 3 }] },
  woundThread: eventUtility('Wound Thread', 1, { kind: 'heal', amount: 8 }),
  snowSlits: eventUtility('Snow Slits', 0, { kind: 'turnAccuracy', amount: 10 }),
  marshCounterdose: eventUtility('Marsh Counterdose', 0, { kind: 'removePoison', amount: 2 }),
  hailkeepersKnuckle: { ...eventUtility("Hailkeeper's Knuckle", 2, { kind: 'freeze', target: 'one', amount: 1 }), rarity: 'epic', element: 'ice', uses: 3 },
  foldStar: { ...eventUtility('Fold Star', 1, { kind: 'guard', amount: 16 }), rarity: 'epic', uses: 2, effects: [{ kind: 'guard', amount: 16 }, { kind: 'draw', amount: 1 }] },
} satisfies Record<string, CardDef>;

export const EVENT_COMMON_UTILITY_CARD_IDS = [
  'reedSickle', 'reedWick', 'thornHusk', 'clayShell', 'glasswingFlask', 'roostTongs', 'whiteEmberFlask',
  'marshCounterdose', 'hailkeepersKnuckle', 'foldStar', 'snowSlits',
  'offcutBandage', 'spareWedge', 'woundThread', ...WOLF_AT_THE_WINDOW_TRAP_IDS,
] as const satisfies readonly (keyof typeof EVENT_COMMON_UTILITY_CARDS)[];
