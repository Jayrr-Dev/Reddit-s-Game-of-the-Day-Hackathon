import { rowDepth } from './battlefield.ts';
import type { HeroMove, HeroUnit } from './types.ts';
import { reworkedRangerOpener } from './rangerRework.ts';

type Combo = { setup: HeroMove; payoff: HeroMove; lane?: true; melee?: true };
const move = (name: string, ...effects: HeroMove['effects']): HeroMove => ({ name, effects, isSignature: true });
const attack = (type: 'range' | 'magic' | 'melee', amount: number, hits = 1) =>
  ({ kind: 'attack', type, amount, hits }) as const;

const COMBOS: Readonly<Record<string, Combo>> = {
  holt: {
    setup: move('Hold the Line', { kind: 'guard', who: 'allies', amount: 6, sameLine: true }),
    payoff: move('Break the Line', attack('melee', 10), { kind: 'knockBack', lines: 1 }),
    melee: true,
  },
  lysa: {
    setup: move('Snare', { kind: 'weaken', amount: 2 }, { kind: 'guard', who: 'self', amount: 6 }),
    payoff: move('Marked Volley', attack('range', 3, 4)),
  },
  ivoryWerewolf: {
    setup: move('Rend', attack('melee', 4, 2), { kind: 'bleed', amount: 2 }),
    payoff: move('Blood Hunt', attack('melee', 10)),
    melee: true,
  },
  wolfCentaur: {
    setup: move('Hunting Call', { kind: 'pullPlayer', lines: 1 }),
    payoff: move('Pack Ambush', attack('melee', 10, 2)),
    lane: true, melee: true,
  },
  apollyonSeraph: {
    setup: move('Blade Fan'),
    payoff: move('Sixfold Verdict', attack('magic', 3, 6)),
    lane: true,
  },
  ballista: {
    setup: move('Wind Up'),
    payoff: move('Pinning Bolt', attack('range', 10), { kind: 'pin', amount: 1 }),
  },
};

/** Single scripted opener: neither step consumes or replaces a normal rotation slot. */
export const cannonBacklashDamage = (actor: HeroUnit) =>
  actor.approvedSignatureCombos && actor.heroId === 'dwarfCannon' && !actor.inReserve ? 8 : 0;

export const isNextToCannon = (actor: HeroUnit, target: HeroUnit) =>
  actor.uid !== target.uid && !target.inReserve &&
  Math.abs(rowDepth(actor.row) - rowDepth(target.row)) + Math.abs(actor.col - target.col) === 1;

export function approvedSignatureMove(actor: HeroUnit, heroes: readonly HeroUnit[], context?: { travelRows?: number; turn: number }) {
  if (!actor.approvedSignatureCombos || actor.signatureCombo?.spent) return;
  const combo = COMBOS[actor.heroId];
  if (!combo) return;
  const ready = actor.signatureCombo;
  if (!ready) {
    // Preserve Apollyon's authored opening defense and his encounter's angel support.
    if (actor.heroId === 'apollyonSeraph' && actor.moveIndex === 0) return;
    if (actor.heroId === 'ivoryWerewolf' && actor.row !== 'front') return;
    return { ...reworkedRangerOpener(actor, combo.setup), signatureCombo: 'setup' as const };
  }
  const expired = context && context.turn !== ready.readyTurn;
  const avoided = !!(context && combo.lane && (context.travelRows ?? 0) !== ready.lane);
  const outOfReach = combo.melee && actor.row !== 'front';
  const wolves = actor.heroId === 'wolfCentaur' ? heroes.filter(unit =>
    unit.uid !== actor.uid && unit.hp > 0 && !unit.inReserve && unit.row === 'front' &&
    (unit.heroId === 'ivoryWerewolf' || unit.heroId === 'wolfCentaur')).length : 0;
  const effects = expired || avoided || outOfReach ? [] : actor.heroId === 'wolfCentaur'
    ? [attack('melee', 10, 1 + Math.min(2, wolves))]
    : combo.payoff.effects;
  return { ...combo.payoff, signatureCombo: 'payoff' as const, effects };
}

export function documentedSignatureMoves(actor: HeroUnit): HeroMove[] {
  const combo = COMBOS[actor.heroId];
  return !combo ? [] : [
    { ...reworkedRangerOpener(actor, combo.setup), signatureCombo: 'setup' },
    { ...combo.payoff, signatureCombo: 'payoff' },
  ];
}
