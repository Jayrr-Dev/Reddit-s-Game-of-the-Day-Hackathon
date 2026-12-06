import type { HeroMove, HeroUnit } from './types.ts';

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
export function approvedSignatureMove(actor: HeroUnit, context?: { travelRows?: number; turn: number }) {
  if (!actor.approvedSignatureCombos || actor.signatureCombo?.spent) return;
  const combo = COMBOS[actor.heroId];
  if (!combo) return;
  const ready = actor.signatureCombo;
  if (!ready) {
    if (actor.heroId === 'ivoryWerewolf' && actor.row !== 'front') return;
    return { ...combo.setup, signatureCombo: 'setup' as const };
  }
  const expired = context && context.turn !== ready.readyTurn;
  const avoided = !!(context && combo.lane && (context.travelRows ?? 0) !== ready.lane);
  const outOfReach = combo.melee && actor.row !== 'front';
  return {
    ...combo.payoff, signatureCombo: 'payoff' as const,
    ...(expired || avoided || outOfReach ? { effects: [] } : {}),
  };
}
