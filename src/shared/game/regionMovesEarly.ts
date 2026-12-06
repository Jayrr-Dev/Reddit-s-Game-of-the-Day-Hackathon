import type { HeroId } from './heroes.ts';
import type { HeroEffect, HeroMove, HeroWeapon } from './types.ts';

type Pack = Readonly<Partial<Record<HeroId, readonly HeroMove[]>>>;
type Attack = Extract<HeroEffect, { kind: 'attack' }>;
type Status = 'bleed' | 'poison' | 'frost' | 'pin' | 'weaken' | 'disrupt' | 'dispel';
const move = (name: string, ...effects: HeroEffect[]): HeroMove => ({ name, effects });
const hit = (amount: number, hits = 1, weapon: HeroWeapon = 'sharp'): Attack =>
  ({ kind: 'attack', type: 'melee', amount, hits, weapon });
const shot = (amount: number, hits = 1, weapon: HeroWeapon = 'bow', maxRange: 1 | 2 | 3 = 2): Attack =>
  ({ kind: 'attack', type: 'range', amount, hits, weapon, maxRange, ...(weapon === 'longbow' && { longshot: true }) });
const magic = (amount: number, hits = 1): Attack => ({ kind: 'attack', type: 'magic', amount, hits });
const stat = (kind: Status, amount: number): HeroEffect => ({ kind, amount });
const guard = (amount: number, who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'guard', amount, who });
const wrath = (amount: number, who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'wrath', amount, who });
const heal = (amount: number, who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'heal', amount, who });
const cleanse = (who: 'self' | 'allies' = 'self'): HeroEffect => ({ kind: 'cleanse', who });
const advance = (lines: number): HeroEffect => ({ kind: 'advanceSelf', lines });
const push = (lines: number): HeroEffect => ({ kind: 'knockBack', lines });
const pull = (lines: number): HeroEffect => ({ kind: 'pullPlayer', lines });
const ice = (name: string, ...effects: HeroEffect[]): HeroMove => ({ ...move(name, ...effects), element: 'ice' });

/** Already-normalized regional attacks. Apply at move lookup, not through catalog weapon multipliers. */
export const REGION_MOVES_EARLY = {
  0: {
    // Lowlands: the sword line advances, then its back line pulls or corrals the player into it.
    shieldmaiden: [
      move('Brace', guard(7)),
      move('Shield Bash', hit(6, 1, 'blunt'), push(1)),
    ],
    squire: [
      move('Swing', advance(1), hit(5)),
      move('Raise Shield', guard(3), hit(3)),
    ],
    rogue: [
      move('Poisoned Dart', advance(1), shot(3, 1, 'thrown'), stat('poison', 1), stat('weaken', 1)),
      move('Double Stab', hit(3, 2, 'sharp'), { kind: 'retreatSelf', lines: 1 }),
    ],
    archer: [
      move('Volley', shot(2, 3, 'bow', 3)),
      move('Aimed Shot', shot(6, 1, 'bow', 3), stat('pin', 1)),
    ],
    townCrossbowman: [
      move('Volley', shot(7, 1, 'crossbow')),
      move('Aimed Shot', shot(8, 1, 'crossbow'), stat('weaken', 1)),
    ],
    hedgeWizard: [
      move('Arcane Bolts', magic(4, 2)),
      move('Curse of Light', stat('pin', 1), stat('weaken', 1)),
      move('Mana Shield', guard(8)),
    ],
    priest: [
      move('Smite', magic(4), stat('disrupt', 1)),
      move('Mend', heal(4, 'allies'), cleanse('allies')),
    ],
    bard: [
      move('Rousing Ballad', wrath(1, 'allies'), guard(2)),
      move('Mocking Verse', magic(2), stat('weaken', 1)),
    ],
    // Named officers can close the two warm-up stops. Retain all of their dedicated pose cues.
    holt: [
      move('Rally', wrath(1, 'allies'), guard(5)),
      move('Halberd Sweep', advance(1), hit(9)),
      move('Twin Thrust', hit(5, 2)),
    ],
    lysa: [
      move('Hail of Arrows', shot(3, 4, 'longbow', 3)),
      move('Snare', stat('pin', 1), guard(5)),
      move('Piercing Shot', shot(11, 1, 'longbow', 3)),
    ],
    maren: [
      move('Sanctuary', guard(6, 'allies'), heal(5)),
      move('Holy Fire', { kind: 'burn', amount: 5 }, stat('dispel', 1)),
      move('Smite the Wicked', magic(9), pull(1)),
    ],
    brannoc: [
      move('Iron Wall', guard(14)),
      move('Gatebreaker', advance(1), hit(16, 1, 'blunt'), stat('pin', 1)),
      move('Hammer Blows', hit(7, 2, 'blunt')),
    ],
    seris: [
      move('Dance of Blades', hit(4, 4), { kind: 'retreatSelf', lines: 1 }),
      move('Feint', stat('weaken', 2), guard(7)),
      move('Execution', advance(1), hit(18)),
    ],
    valen: [
      move('Radiance', wrath(2), guard(10)),
      move('Lightbringer', magic(8, 2)),
      move('Brand of Light', pull(1), stat('disrupt', 2)),
      move('Final Verdict', advance(1), hit(22)),
    ],
  },
  1: {
    // Glacier March: a telegraphed Frost turn precedes knockback Shatter. Pin is a separate pressure tool.
    glacierWarden: [
      move('Brace', guard(7), stat('frost', 2)),
      move('Shield Bash', hit(5, 1, 'blunt'), push(1)),
    ],
    mammothRider: [
      move('Holy Shield', guard(9), stat('frost', 4)),
      move('Judgment', advance(1), hit(11, 1, 'blunt'), push(1)),
      move('Consecrate', wrath(2)),
    ],
    frostbornSpearman: [
      move('Swing', hit(5), stat('frost', 2)),
      move('Raise Shield', advance(1), guard(3), hit(3)),
    ],
    frostTrapper: [
      move('Rime Dart', advance(1), shot(3, 1, 'thrown'), stat('frost', 4)),
      move('Cold Steel', shot(3, 2, 'thrown'), stat('pin', 1), { kind: 'retreatSelf', lines: 1 }),
    ],
    snowRanger: [
      move('Rime Volley', shot(2, 3, 'bow', 3), stat('frost', 2)),
      move('Cold Shot', shot(4, 1, 'bow', 3), stat('pin', 1)),
    ],
    harpoonWhaler: [
      move('Volley', shot(6, 1, 'crossbow'), stat('frost', 4)),
      move('Aimed Shot', shot(7, 1, 'crossbow'), push(1)),
    ],
    rimeWitch: [
      move('Borrowed Time', guard(5, 'allies')),
      ice('Stasis Pulse', magic(6), stat('frost', 6)),
      move('Reverse Time', heal(7), cleanse()),
      ice('Clockhand Barrage', magic(3, 3)),
    ],
    hearthPriest: [
      ice('Smite', magic(4), stat('frost', 2)),
      move('Mend', heal(4, 'allies'), cleanse('allies')),
    ],
  },
  2: {
    // Veiled Wilds: nimble repeated strikes and small Poison stacks behind a pinning root screen.
    entSapling: [
      move('Brace', guard(7)),
      move('Shield Bash', hit(5, 1, 'blunt'), stat('pin', 1)),
    ],
    groveWarden: [
      move('Swing', hit(5), stat('poison', 1)),
      move('Raise Shield', guard(4), hit(3)),
    ],
    elfBladedancer: [
      move('Twin Knives', advance(1), hit(3, 2), stat('poison', 1), { kind: 'retreatSelf', lines: 1 }),
      move('Leaf Step', guard(4), stat('weaken', 1)),
    ],
    elfArcher: [
      move('Canopy Volley', shot(2, 3, 'longbow', 3), stat('poison', 1)),
      move('Greenwood Shot', shot(3, 2, 'longbow', 3)),
    ],
    thornCaller: [
      move('Grasping Roots', magic(4, 2), stat('pin', 1)),
      move('Briar Mantle', guard(7), stat('poison', 1)),
    ],
    druid: [
      move('Smite', magic(3), stat('poison', 2)),
      move('Mend', heal(4, 'allies'), cleanse('allies')),
    ],
    ivoryWerewolf: [
      move('Rend', hit(4, 2, 'blunt'), stat('poison', 1)),
      move('Blood Scent', wrath(2), guard(4)),
      move('Savage Bite', hit(9, 1, 'blunt'), stat('poison', 2)),
    ],
    wolfCentaur: [
      move('Pack Ward', guard(5, 'allies')),
      move('Grove Mending', heal(5, 'allies'), cleanse('allies')),
      move('Pack Howl', { kind: 'might', amount: 2, who: 'allies' }),
    ],
  },
} as const satisfies Readonly<Record<0 | 1 | 2, Pack>>;
