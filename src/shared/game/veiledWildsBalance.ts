import type { HeroId } from './heroes.ts';
import type { HeroEffect, HeroMove } from './types.ts';

export const VEILED_WILDS_BALANCE_VERSION = 67;
export const VEILED_WILDS_REGION = 2;

export const VEILED_WILDS_HP: Readonly<Partial<Record<HeroId, number>>> = {
  entSapling: 82, groveWarden: 77, elfBladedancer: 48, elfArcher: 32, druid: 50,
  thornCaller: 109, ivoryWerewolf: 145, wolfCentaur: 145,
  elfQueen: 145,
};

export const VEILED_WILDS_BOSS_MIGHT: Readonly<Partial<Record<HeroId, number>>> = {
  elfQueen: 1.2, mageBorneAzula: 1.28, grandangelRaziel: 1.59, envy: 1.85,
};

type Kind = 'attack' | 'guard' | 'poison' | 'pin' | 'heal' | 'wrath' | 'might' | 'bleed';
type MoveTuning = Partial<Record<Kind, number>> & { add?: readonly HeroEffect[] };
const tuning: Readonly<Partial<Record<HeroId, Readonly<Record<string, MoveTuning>>>>> = {
  entSapling: { Brace: { guard: 14 }, 'Shield Bash': { attack: 11, add: [{ kind: 'poison', amount: 1 }] } },
  groveWarden: { Swing: { attack: 11, poison: 2 }, 'Raise Shield': { attack: 7, guard: 9 } },
  elfBladedancer: { 'Twin Knives': { attack: 7, poison: 3 }, 'Leaf Step': { guard: 9 } },
  elfArcher: { 'Canopy Volley': { attack: 4, poison: 3 }, 'Greenwood Shot': { attack: 7 } },
  druid: { Smite: { attack: 9, poison: 3 }, Mend: { heal: 9 } },
  thornCaller: { 'Grasping Roots': { attack: 10, pin: 2 }, 'Briar Mantle': { guard: 18, poison: 3 } },
  ivoryWerewolf: { Rend: { attack: 10, poison: 3 }, 'Blood Scent': { wrath: 3, guard: 12 }, 'Savage Bite': { attack: 23, poison: 4 } },
  wolfCentaur: { 'Pack Ward': { guard: 13 }, 'Grove Mending': { heal: 12 }, 'Pack Howl': { might: 4 } },
  elfQueen: { 'Hail of Arrows': { attack: 5, bleed: 0, add: [{ kind: 'poison', amount: 2 }] },
    Snare: { guard: 10 }, Crownshot: { attack: 7, bleed: 0, add: [{ kind: 'poison', amount: 3 }] } },
  envy: { 'Venom Spit': { attack: 8, poison: 4 }, 'Toxic Lash': { attack: 12 },
    'Viridian Flood': { poison: 7 } },
  // Azula and Raziel remain Hex and divine bosses rather than sharing the forest's Poison kit.
  mageBorneAzula: { Unravel: { attack: 11 } },
  grandangelRaziel: { 'Radiant Accord': { guard: 12 } },
};

export function veiledWildsMoves(id: HeroId, moves: readonly HeroMove[]): readonly HeroMove[] {
  const kit = tuning[id];
  if (!kit) return moves;
  return moves.map(move => {
    const values = kit[move.name];
    if (!values) return move;
    const effects = move.effects.flatMap((effect): HeroEffect[] => {
      if (!('amount' in effect)) return [effect];
      const amount = values[effect.kind as Kind];
      if (amount === undefined) return [effect];
      if (amount === 0) return [];
      if (effect.kind === 'guard') return [{ kind: 'guard', who: effect.who, amount }];
      return [{ ...effect, amount }];
    });
    return { ...move, effects: [...effects, ...(values.add ?? [])] };
  });
}
