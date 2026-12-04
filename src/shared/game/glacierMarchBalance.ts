import type { HeroId } from './heroes.ts';
import type { HeroDef, HeroEffect, HeroMove } from './types.ts';

/** Act 2 only. The original catalog and regional kits are kept for issued runs. */
export const GLACIER_MARCH_BALANCE_VERSION = 66;
export const GLACIER_MARCH_REGION = 1;

export const GLACIER_MARCH_HP: Readonly<Partial<Record<HeroId, number>>> = {
  glacierWarden: 38,
  frostbornSpearman: 45,
  frostTrapper: 27,
  snowRanger: 25,
  harpoonWhaler: 23,
  rimeWitch: 27,
  hearthPriest: 24,
  mammothRider: 78,
};

export const GLACIER_MARCH_BOSS_MIGHT: Readonly<Partial<Record<HeroId, number>>> = {
  heroOfTheNorth: 1.29,
  grandangelGeonosis: 1.09,
  sloth: .94,
};

type Edit = (effects: readonly HeroEffect[]) => HeroEffect[];
const attack = (amount: number): Edit => effects =>
  effects.map(effect => effect.kind === 'attack' ? { ...effect, amount } : effect);
const guard = (amount: number): Edit => effects =>
  effects.map(effect => effect.kind === 'guard' ? { kind: 'guard', who: effect.who, amount } : effect);
const add = (...extra: HeroEffect[]): Edit => effects => [...effects, ...extra];
const edits: Readonly<Partial<Record<HeroId, Readonly<Record<string, Edit>>>>> = {
  glacierWarden: { Brace: guard(10), 'Shield Bash': attack(8) },
  frostbornSpearman: { Swing: attack(8), 'Raise Shield': attack(4) },
  frostTrapper: { 'Rime Dart': attack(5), 'Cold Steel': attack(4) },
  snowRanger: { 'Rime Volley': attack(3), 'Cold Shot': attack(6) },
  harpoonWhaler: { Volley: attack(9), 'Aimed Shot': attack(10) },
  rimeWitch: { 'Stasis Pulse': attack(7) },
  hearthPriest: { Smite: attack(7), Mend: effects => effects.map(effect => effect.kind === 'heal' ? { ...effect, amount: 6 } : effect) },
  mammothRider: { 'Holy Shield': guard(13), Judgment: attack(17) },
  heroOfTheNorth: { 'Frost Axe': attack(10), 'Final Verdict': add({ kind: 'knockBack', lines: 1 }) },
  grandangelGeonosis: {
    Whitefall: add({ kind: 'frost', amount: 2 }),
    'Cold Silence': effects => effects.filter(effect => effect.kind !== 'weaken'),
    'Absolute Winter': effects => [...attack(17)(effects), { kind: 'knockBack', lines: 1 }],
  },
};

/** Preserve action names, element, signature flags and animation cues. */
export function glacierMarchMoves(id: HeroId, moves: readonly HeroMove[]): readonly HeroMove[] {
  const kit = edits[id];
  if (!kit) return moves;
  return moves.map(move => {
    const edit = kit[move.name];
    return edit ? { ...move, effects: edit(move.effects) } : move;
  });
}

export function glacierMarchBaseHp(id: HeroId, fallback: HeroDef['maxHp']): number {
  return GLACIER_MARCH_HP[id] ?? fallback;
}
