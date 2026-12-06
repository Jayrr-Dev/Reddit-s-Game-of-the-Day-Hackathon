import type { BaseCardEffect, CardDef, CardType, MagicElement, MeleeEdge } from './types.ts';

// --- ROLL TABLE ---
export type RandomOutcome = {
  effect: BaseCardEffect;
  profile?: { type: CardType; edge?: MeleeEdge; element?: MagicElement };
};

/** Use the rolled damage type, element and reach instead of the carrier card's. */
export function randomOutcomeCard(card: CardDef, outcome: RandomOutcome): CardDef {
  if (!outcome.profile) return card;
  const { edge: _edge, element: _element, ...base } = card;
  return { ...base, ...outcome.profile, reach: outcome.profile.type !== 'melee' };
}

/** Each entry is equally likely. Only combat effects go here, never card lifecycle rules. */
export function randomOutcomes(amount: number): readonly RandomOutcome[] {
  const damage = { kind: 'damage', amount, hits: 1, target: 'one' } as const;
  return [
    { effect: damage, profile: { type: 'melee', edge: 'sharp' } },
    { effect: damage, profile: { type: 'melee', edge: 'blunt' } },
    { effect: damage, profile: { type: 'range' } },
    { effect: damage, profile: { type: 'magic' } },
    { effect: damage, profile: { type: 'magic', element: 'fire' } },
    { effect: damage, profile: { type: 'magic', element: 'ice' } },
    { effect: damage, profile: { type: 'magic', element: 'lightning' } },
    { effect: { kind: 'heal', amount } },
    { effect: { kind: 'burn', amount, target: 'one' } },
    { effect: { kind: 'frost', amount, target: 'one' } },
    { effect: { kind: 'shock', amount, target: 'one' } },
    { effect: { kind: 'bleed', amount, target: 'one' } },
    { effect: { kind: 'poison', amount, target: 'one' } },
    { effect: { kind: 'hex', amount, target: 'one' } },
    { effect: { kind: 'vex', amount, target: 'one' } },
    { effect: { kind: 'weaken', amount, target: 'one' } },
    { effect: { kind: 'pin', amount, target: 'one' } },
    { effect: { kind: 'malaise', amount, target: 'one' } },
    { effect: { kind: 'disrupt', amount, target: 'one' } },
    { effect: { kind: 'buff', buff: 'might', amount, duration: 'turn' } },
    { effect: { kind: 'buff', buff: 'surge', amount, duration: 'turn' } },
    { effect: { kind: 'buff', buff: 'hone', amount, duration: 'turn' } },
    { effect: { kind: 'buff', buff: 'reinforce', amount, duration: 'turn' } },
    { effect: { kind: 'guard', amount } },
    { effect: { kind: 'draw', amount } },
  ];
}
