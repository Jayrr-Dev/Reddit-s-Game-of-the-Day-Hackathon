import type { HeroId } from './heroes.ts';
import type { HeroEffect, HeroMove } from './types.ts';

type Attack = Extract<HeroEffect, { kind: 'attack' }>;
type Pack = Record<6 | 7 | 8, Partial<Record<HeroId, readonly HeroMove[]>>>;
const move = (name: string, ...effects: HeroEffect[]): HeroMove => ({ name, effects });
const melee = (amount: number, hits = 1, weapon: 'sharp' | 'blunt' = 'sharp'): Attack =>
  ({ kind: 'attack', type: 'melee', amount, hits, weapon });
const shot = (amount: number, hits = 1, traits: Pick<Attack, 'longshot' | 'maxRange' | 'weapon'> = {}): Attack =>
  ({ kind: 'attack', type: 'range', amount, hits, ...traits });
const magic = (amount: number, hits = 1): Attack => ({ kind: 'attack', type: 'magic', amount, hits });
const elemental = (name: string, element: NonNullable<HeroMove['element']>, ...effects: HeroEffect[]): HeroMove =>
  ({ name, element, effects });
const guard = (amount: number, who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'guard', amount, who });
const bleed = (amount: number): HeroEffect => ({ kind: 'bleed', amount });
const burn = (amount: number): HeroEffect => ({ kind: 'burn', amount });
const hex = (amount: number): HeroEffect => ({ kind: 'hex', amount });
const shock = (amount: number): HeroEffect => ({ kind: 'shock', amount });
const knock = { kind: 'knockBack', lines: 1 } as const;
const pull = { kind: 'pullPlayer', lines: 1 } as const;
const soar = { kind: 'soar' } as const;

/** Campaign move cycles only. The summit's Apollyon and summoned Angel Archer retain their authored kits. */
export const REGION_MOVES_LATE = {
  6: {
    royalGuard: [
      move('Plant the Hammer', guard(10)),
      move('Gate Slam', melee(9, 1, 'blunt'), knock),
      move('Groundbreaker', melee(8, 1, 'blunt'), { kind: 'weaken', amount: 1 }),
    ],
    duneSpearman: [
      move('Swing', melee(5), bleed(1)),
      move('Raise Shield', guard(4), melee(3)),
      move('Hook the Hem', melee(4), pull),
    ],
    desertBlade: [
      move('Sand Step', guard(4), { kind: 'cloak', amount: 1 }),
      elemental('Searing Steel', 'fire', melee(4, 2), bleed(1), burn(1), { kind: 'retreatSelf', lines: 1 }),
      move('Dune Cut', { kind: 'advanceSelf', lines: 1 }, melee(7), bleed(2)),
    ],
    sandStriderRider: [
      move('Hunting Call', pull),
      move('Staff Strike', melee(11, 1, 'blunt'), bleed(2)),
      move('Pack Howl', guard(4, 'allies'), { kind: 'wrath', amount: 1, who: 'allies' }),
    ],
    sandArcher: [
      move('Sundown Volley', shot(2, 3), bleed(1)),
      move('Ember Arrows', shot(3, 2), burn(1)),
    ],
    princesMarksman: [
      move('Piercing Light', shot(4, 2, { longshot: true }), bleed(1)),
      move('Barbed Halo', shot(3, 2, { longshot: true }), bleed(2)),
      move('Draw Bead', guard(4)),
    ],
    sunMage: [
      move('Sunward', guard(5, 'allies')),
      elemental('Solar Pulse', 'fire', magic(6), burn(3)),
      elemental('Ash Needle', 'fire', magic(5), burn(1)),
    ],
    sunPriest: [
      elemental('Smite', 'fire', magic(4), burn(1)),
      move('Mend', { kind: 'heal', amount: 5, who: 'allies' }, { kind: 'cleanse', who: 'allies' }),
    ],
  },
  7: {
    moonKnight: [
      move('Plant the Hammer', guard(10)),
      move('Gate Slam', melee(8, 1, 'blunt'), knock),
      move('Groundbreaker', melee(8, 1, 'blunt'), hex(2)),
    ],
    sunKnight: [
      move('Holy Shield', guard(10), melee(4)),
      move('Judgment', melee(12), shock(2)),
      move('Consecrate', { kind: 'wrath', amount: 1, who: 'self' }, guard(5)),
    ],
    drakeSquire: [
      move('Swing', melee(5), shock(1)),
      move('Raise Shield', guard(4), melee(3)),
      move('Roost Hook', melee(4), pull),
    ],
    wyvernRider: [
      move('Take Wing', soar),
      move('Thunder Dive', melee(13), shock(3)),
      move('Fold Wings', guard(6)),
    ],
    drakeArcher: [
      move('Volley', shot(6, 1, { maxRange: 2, weapon: 'crossbow' }), shock(1)),
      move('Aimed Shot', shot(10, 1, { maxRange: 2, weapon: 'crossbow' })),
    ],
    eclipseMage: [
      move('Curse of Light', hex(3), { kind: 'weaken', amount: 1 }),
      elemental('Arcane Bolts', 'lightning', magic(3, 3), shock(1)),
      move('Mana Shield', guard(10)),
    ],
    dragonTamer: [
      move('Rousing Ballad', guard(4, 'allies'), { kind: 'wrath', amount: 1, who: 'allies' }),
      move('Mocking Verse', magic(3), hex(1)),
      move('Recall the Brood', { kind: 'cleanse', who: 'allies' }),
    ],
  },
  8: {
    // Only an independently placed angel uses this. Boss summons retain the source cycle.
    angelArcher: [
      move('Light Arrow', shot(1, 5, { longshot: true })),
      move('Healing Light', { kind: 'heal', amount: 4, who: 'allies' }, guard(3, 'allies')),
      move('Purify', { kind: 'cleanse', who: 'allies' }),
      move('Volley of Light', shot(2, 3), { kind: 'dispel', amount: 1 }),
    ],
    hornedSentinel: [
      move('Plant the Hammer', guard(12)),
      move('Gate Slam', melee(10, 1, 'blunt'), knock),
      move('Groundbreaker', melee(9, 1, 'blunt'), { kind: 'weaken', amount: 1 }),
    ],
    wingedLancer: [
      move('Take Wing', soar),
      move('Conducting Thrust', melee(12)),
      move('Forked Javelin', shot(4, 2)),
    ],
    angelAssassin: [
      move('Veil', { kind: 'cloak', amount: 1 }),
      move('Silent Strike', { kind: 'advanceSelf', lines: 1 }, melee(4, 2), bleed(1)),
      move('Dagger Cast', shot(7), { kind: 'dispel', amount: 1 }, { kind: 'retreatSelf', lines: 1 }),
    ],
    wingedArcher: [
      move('Piercing Light', shot(6, 1, { longshot: true })),
      move("Heaven's Tether", pull),
      move('Barbed Halo', shot(5), bleed(2)),
    ],
    angelMage: [
      move('Borrowed Time', guard(6, 'allies'), { kind: 'protect', who: 'self' }),
      elemental('Stasis Pulse', 'ice', magic(6), { kind: 'frost', amount: 4 }),
      move('Reverse Time', { kind: 'heal', amount: 7, who: 'self' }, { kind: 'cleanse', who: 'self' }),
      move('Clockhand Barrage', magic(4, 3)),
    ],
  },
} as const satisfies Pack;
