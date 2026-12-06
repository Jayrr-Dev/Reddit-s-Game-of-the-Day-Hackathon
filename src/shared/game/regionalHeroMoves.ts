import type { HeroId } from './heroes.ts';
import type { HeroDef, HeroMove } from './types.ts';
import { REGION_MOVES_EARLY } from './regionMovesEarly.ts';
import { REGION_MOVES_MIDDLE } from './regionMovesMiddle.ts';
import { REGION_MOVES_LATE } from './regionMovesLate.ts';

type RegionalPack = Readonly<Partial<Record<HeroId, readonly HeroMove[]>>>;

// Mori's escorts occur outside the procedural rosters. Keep their named moves
// and read their new effects from the same registry as the other inhabitants.
const CITY_ESCORTS: Readonly<Partial<Record<number, RegionalPack>>> = {
  6: {
    paladin: [
      { name: 'Holy Shield', effects: [{ kind: 'guard', who: 'self', amount: 10 }, { kind: 'attack', type: 'melee', amount: 5, hits: 1, weapon: 'sharp' }, { kind: 'bleed', amount: 2 }] },
      { name: 'Judgment', effects: [{ kind: 'attack', type: 'melee', amount: 13, hits: 1, weapon: 'sharp' }, { kind: 'bleed', amount: 3 }] },
      { name: 'Consecrate', element: 'fire', effects: [{ kind: 'burn', amount: 3 }, { kind: 'wrath', who: 'self', amount: 2 }] },
    ],
    hornedSentinel: [
      { name: 'Plant the Hammer', effects: [{ kind: 'guard', who: 'self', amount: 10 }] },
      { name: 'Gate Slam', effects: [{ kind: 'attack', type: 'melee', amount: 11, hits: 1, weapon: 'blunt' }, { kind: 'knockBack', lines: 1 }] },
      { name: 'Groundbreaker', element: 'fire', effects: [{ kind: 'attack', type: 'melee', amount: 8, hits: 1, weapon: 'blunt' }, { kind: 'burn', amount: 3 }] },
    ],
  },
  8: {
    paladin: [
      { name: 'Holy Shield', effects: [{ kind: 'guard', who: 'allies', amount: 8 }, { kind: 'attack', type: 'melee', amount: 5, hits: 1, weapon: 'sharp' }] },
      { name: 'Judgment', effects: [{ kind: 'attack', type: 'melee', amount: 13, hits: 1, weapon: 'sharp' }, { kind: 'dispel', amount: 1 }] },
      { name: 'Consecrate', effects: [{ kind: 'cleanse', who: 'allies' }, { kind: 'wrath', who: 'self', amount: 2 }] },
    ],
  },
};
const MOVES: Readonly<Partial<Record<number, RegionalPack>>> = {
  ...REGION_MOVES_EARLY, ...REGION_MOVES_MIDDLE, ...REGION_MOVES_LATE,
};
/** Units whose art shows an actual rider and mount. Wandering beasts are not riders. */
export const MOUNTED_CHARGES = {
  mammothRider: { lines: 1, attacks: ['Judgment'] },
  sandStriderRider: { lines: 2, attacks: ['Staff Strike'] },
  griffonKnight: { lines: 2, attacks: ['Starfall Dive'] },
  wyvernRider: { lines: 2, attacks: ['Thunder Dive'] },
  dragonRiderCaptain: { lines: 1, attacks: ['Sky Rend', 'Dragonfall'] },
  fulgurDragonknight: { lines: 1, attacks: ['Thunderclaw'] },
} as const satisfies Partial<Record<HeroId, { lines: 1 | 2; attacks: readonly string[] }>>;
const MOUNTED_KITS: Partial<Record<HeroId, { lines: 1 | 2; attacks: readonly string[] }>> = MOUNTED_CHARGES;

function withMountedCharge(heroId: HeroId, moves: readonly HeroMove[]): readonly HeroMove[] {
  const mount = MOUNTED_KITS[heroId];
  if (!mount) return moves;
  return moves.map(move => mount.attacks.includes(move.name) &&
    move.effects.some(effect => effect.kind === 'attack' && effect.type === 'melee') ? {
      ...move, effects: [{ kind: 'advanceSelf', lines: mount.lines, mountedCharge: true }, ...move.effects.filter(effect => effect.kind !== 'advanceSelf')],
    } : move);
}
const AUTHORED_KITS = new Set<HeroId>(['apollyonSeraph', 'inquisitor', 'dwarfCannon']);

export const regionalMovesOf = (heroId: HeroId, definition: HeroDef, region?: number, mounted = true): readonly HeroMove[] => {
  const protectedKit = region === undefined || definition.trainingOnly || definition.tier === 'boss' ||
      definition.tier === 'summon' || AUTHORED_KITS.has(heroId);
  const moves = protectedKit ? definition.moves : CITY_ESCORTS[region]?.[heroId] ?? MOVES[region]?.[heroId] ?? definition.moves;
  return mounted ? withMountedCharge(heroId, moves) : moves;
};
