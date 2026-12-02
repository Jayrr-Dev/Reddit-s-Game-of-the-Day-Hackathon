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
const AUTHORED_KITS = new Set<HeroId>(['apollyonSeraph', 'inquisitor', 'dwarfCannon']);

export const regionalMovesOf = (heroId: HeroId, definition: HeroDef, region?: number): readonly HeroMove[] => {
  // Use the original reference for protected units, replay/legacy and generic training.
  if (region === undefined || definition.trainingOnly || definition.tier === 'boss' ||
      definition.tier === 'summon' || AUTHORED_KITS.has(heroId)) return definition.moves;
  return CITY_ESCORTS[region]?.[heroId] ?? MOVES[region]?.[heroId] ?? definition.moves;
};
