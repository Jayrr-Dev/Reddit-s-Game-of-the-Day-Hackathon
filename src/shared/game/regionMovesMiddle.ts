import type { HeroId } from './heroes.ts';
import type { HeroEffect, HeroMove } from './types.ts';

type RegionalMovePack = Readonly<Record<number, Readonly<Partial<Record<HeroId, readonly HeroMove[]>>>>>;
type Attack = Extract<HeroEffect, { kind: 'attack' }>;
type Target = 'self' | 'allies';
const move = (name: string, ...effects: HeroEffect[]): HeroMove => ({ name, effects });
const melee = (amount: number, weapon: 'sharp' | 'blunt', hits = 1): Attack =>
  ({ kind: 'attack', type: 'melee', amount, hits, weapon });
const ranged = (amount: number, hits: number, range: Pick<Attack, 'longshot' | 'maxRange' | 'weapon'>): Attack =>
  ({ kind: 'attack', type: 'range', amount, hits, ...range });
const magic = (amount: number, hits = 1, homing = false): Attack =>
  ({ kind: 'attack', type: 'magic', amount, hits, ...(homing && { isHoming: true }) });
const guard = (amount: number, who: Target = 'self'): HeroEffect => ({ kind: 'guard', who, amount });
const heal = (amount: number, who: Target = 'allies'): HeroEffect => ({ kind: 'heal', who, amount });
const cleanse = (who: Target = 'allies'): HeroEffect => ({ kind: 'cleanse', who });
const push: HeroEffect = { kind: 'knockBack', lines: 1 };
const longshot = { longshot: true } as const;
const crossbow = { maxRange: 2 } as const;
const musket = { maxRange: 3, weapon: 'gun', longshot: true } as const;

export const REGION_MOVES_MIDDLE = {
  // Threefold Reach: shield a line, mend it, or unpick the player's buffs.
  // Inquisitor keeps the separately authored Elite kit, including Edict of Might.
  3: {
    battleNun: [
      move('Brace', guard(7)),
      move('Shield Bash', melee(5, 'blunt'), guard(2)),
    ],
    templar: [
      move('Holy Shield', guard(8), melee(5, 'blunt')),
      move('Judgment', melee(12, 'blunt')),
      move('Consecrate', guard(3, 'allies'), cleanse('self')),
    ],
    penitentBlade: [
      move('Penance', { kind: 'advanceSelf', lines: 1 }, melee(3, 'sharp', 2), { kind: 'bleed', amount: 1 }, { kind: 'retreatSelf', lines: 1 }),
      move('Vow', guard(4), heal(2, 'self')),
    ],
    reliquarySister: [
      move('Volley', ranged(4, 1, crossbow), guard(2)),
      move('Aimed Shot', ranged(9, 1, crossbow), { kind: 'dispel', amount: 1 }),
    ],
    sevenEyedOracle: [
      move('Unravel', { kind: 'disrupt', amount: 2 }),
      move('Foreseen Wound', magic(7, 1, true), { kind: 'hex', amount: 1 }),
      move('Edict of Silence', { kind: 'malaise', amount: 1 }, guard(5)),
    ],
    choirNun: [
      move('Rousing Ballad', heal(2)),
      move('Mocking Verse', magic(3), { kind: 'weaken', amount: 1 }),
    ],
    priest: [
      move('Smite', magic(4), { kind: 'fatigue', amount: 1 }),
      move('Mend', heal(4), cleanse()),
    ],
  },
  // Dominion Escarpment: heavy displacement, distinct gun downtime, and runic support.
  // Dwarf Cannon's existing four-move fire/reload kit is deliberately not an override.
  4: {
    dwarfShieldbearer: [
      move('Brace', guard(8)),
      move('Shield Bash', melee(5, 'blunt'), push),
    ],
    dwarfMiner: [
      move('Swing', melee(5, 'blunt'), push),
      move('Raise Shield', guard(5), melee(3, 'blunt')),
    ],
    tunnelCutter: [
      move('Tunnel Ambush', melee(4, 'sharp', 2), { kind: 'bleed', amount: 1 }, { kind: 'retreatSelf', lines: 1 }),
      move('Take Cover', guard(5), cleanse('self')),
    ],
    dwarfCrossbow: [
      move('Volley', ranged(4, 1, crossbow)),
      move('Aimed Shot', ranged(9, 1, crossbow), push),
    ],
    dwarfMusketeer: [
      move('Musket Fire', ranged(10, 1, musket)),
      move('Reload', guard(2)),
    ],
    runesmith: [
      { ...move('Scalding Rune', magic(7), { kind: 'burn', amount: 2 }), element: 'fire' },
      move('Rune Ward', guard(8), { kind: 'wrath', amount: 1, who: 'self' }),
    ],
    runePriest: [
      move('Rune Stitch', heal(4), cleanse()),
      move('Rune Ward', guard(4, 'allies')),
      move('Chisel Stave', magic(4), { kind: 'dispel', amount: 1 }),
    ],
  },
  // Astral Highlands: tell the player when charged offense is coming; longshots punish retreat.
  5: {
    constellationGuard: [
      move('Plant the Hammer', guard(8), guard(1, 'allies')),
      move('Gate Slam', melee(10, 'blunt'), push),
      move('Groundbreaker', melee(7, 'blunt'), { kind: 'frost', amount: 4 }),
    ],
    starBlade: [
      move('Swing', melee(5, 'sharp'), { kind: 'hex', amount: 1 }),
      move('Raise Shield', guard(4), melee(3, 'sharp')),
    ],
    griffonKnight: [
      move('Take Wing', { kind: 'soar' }),
      move('Starfall Dive', melee(13, 'sharp'), { kind: 'shock', amount: 3 }),
    ],
    starArcher: [
      // Enemy shots have Longrange, not player-card Piercing; retain the legacy move name.
      move('Piercing Light', ranged(5, 2, longshot), { kind: 'frost', amount: 2 }),
      move("Heaven's Tether", { kind: 'pullPlayer', lines: 1 }, guard(3)),
      move('Barbed Halo', ranged(3, 2, longshot), { kind: 'bleed', amount: 2 }),
    ],
    astralMage: [
      move('Borrowed Time', { kind: 'protect', who: 'self' }, guard(3, 'allies')),
      { ...move('Stasis Pulse', magic(6), { kind: 'frost', amount: 4 }), element: 'ice' },
      move('Reverse Time', heal(7, 'self'), cleanse('self')),
      { ...move('Clockhand Barrage', magic(5, 3)), isSignature: true },
    ],
    archmage: [
      { ...move('Arcane Bolts', magic(4, 3, true)), isSignature: true },
      move('Curse of Light', { kind: 'hex', amount: 3 }, { kind: 'dispel', amount: 1 }),
      move('Mana Shield', guard(10)),
    ],
    starCleric: [
      move('Light Arrow', ranged(2, 3, longshot)),
      move('Healing Light', heal(5)),
      move('Purify', cleanse(), guard(3)),
      move('Volley of Light', ranged(3, 2, longshot)),
    ],
  },
} as const satisfies RegionalMovePack;
