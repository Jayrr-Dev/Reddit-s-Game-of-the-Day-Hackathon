import { TYRELL, TYRELL_ID } from './tyrell.ts';
import { YULAEL_NAME, YULAEL_MOVES } from './angelknightYulael.ts';
import { BALLISTA_WINCH_BACK } from './siegePullRules.ts';
import { WINTERFALL_BOSS_NAME, WINTERFALL_STAG_MOVES } from './winterfallStag.ts';
// ===================================================================
// HERO CATALOG
// The heroes who stand between the villain and the throne. Grunts make
// up the hordes, elites are optional harder fights, and each region of
// the kingdom is guarded by one champion. Moves cycle in order so the
// player can always read what is coming next.
// ===================================================================

import type {
  HeroAttackType,
  HeroArchetype,
  HeroWeapon,
  HeroDef,
  HeroEffect,
  HeroHitAffliction,
  HeroMove,
  HeroRow,
  HeroSize,
  HeroTier,
  PassiveId,
  SummonId,
  UnitType,
} from './types.ts';

import { KEMOR_MOVES, KEMOR_NAME, RUTHLESS_SUN_WARD_START, ruthlessSunMove } from './kemor.ts';
import { APOSTLES_GATE_NAME, HEAVEN_GATES_NAME } from './heavenGates.ts';
import { cervielSecondPhase, cervielSummonMoves } from './heroPhases.ts';
import type { RegionalVariantId } from './regionUnits.ts';
import { buildRegionalUnits, regionalVisualTemplate, LEGACY_REGIONAL_UNIT_IDS, REGIONAL_UNIT_IDS as regionalUnitIds } from './regionUnits.ts';
import { applyUnitOverride, getUnitOverrides } from './unitOverrides.ts';
import { OBSTACLE_BASE_HP } from '../constants/cityObstacles.ts';

// --- EFFECT BUILDERS ---
type HeroAttack = Extract<HeroEffect, { kind: 'attack' }>;
/** Builds an attack of one type (see HeroAttackType for the reach rules). */
const attackOf =
  (type: HeroAttackType) =>
  (amount: number, hits = 1): HeroAttack => ({
    kind: 'attack',
    amount,
    hits,
    type,
  });
/** Homing: the attack's hits can't be dodged (Instinct). */
const homing = (effect: HeroAttack): HeroAttack => ({
  ...effect,
  isHoming: true,
});
/** A Melee attack: only from the front row. */
const strike = attackOf('melee');
/** A Range attack: +25% from the back row, plain (still Range) up close. */
const shoot = attackOf('range');
/** A Magic attack: the same from either row. */
const spell = attackOf('magic');
const hex = (amount: number): HeroEffect => ({ kind: 'hex', amount });
const poison = (amount: number): HeroEffect => ({ kind: 'poison', amount });
const burn = (amount: number): HeroEffect => ({ kind: 'burn', amount });
const dispel = (amount = 1): HeroEffect => ({ kind: 'dispel', amount });
const weaken = (amount: number): HeroEffect => ({ kind: 'weaken', amount });
const bleed = (amount: number): HeroEffect => ({ kind: 'bleed', amount });
const shock = (amount: number): HeroEffect => ({ kind: 'shock', amount });
/** Pin N: the villain can't move for N turns. */
const pin = (amount: number): HeroEffect => ({ kind: 'pin', amount });
/** Fatigue N: the villain draws N fewer cards at the start of its next turn. */
const fatigue = (amount: number): HeroEffect => ({ kind: 'fatigue', amount });
const guard = (
  amount: number,
  who: 'self' | 'allies' = 'self'
): HeroEffect => ({
  kind: 'guard',
  amount,
  who,
});
const wrath = (
  amount: number,
  who: 'self' | 'allies' = 'self'
): HeroEffect => ({
  kind: 'wrath',
  amount,
  who,
});
const heal = (
  amount: number,
  who: 'self' | 'allies' = 'allies'
): HeroEffect => ({
  kind: 'heal',
  amount,
  who,
});

const protect = (who: 'self' | 'allies' = 'allies'): HeroEffect => ({
  kind: 'protect',
  who,
});

const cleanse = (who: 'self' | 'allies' = 'allies'): HeroEffect => ({
  kind: 'cleanse',
  who,
});

/** Marks a move as the hero's signature (it gets its own animation). */
const signature = (heroMove: HeroMove): HeroMove => ({
  ...heroMove,
  isSignature: true,
});

/** Brings every fallen ally back at full HP. */
const revive = (): HeroEffect => ({ kind: 'revive' });

/** Calls `count` of a hero onto the field beside the summoner. */
const summon = (heroId: SummonId | 'zeruelRedSun' | 'zeruelBlueSun', count: number, onceAt?: { row: 'back'; col: 0 | 1 | 2 }): HeroEffect => ({
  kind: 'summon',
  heroId,
  count,
  ...(onceAt ? { onceAt } : {}),
});

/** Knocks the villain back `lines` lines (the heroes end up farther). */
const knockBack = (lines: number): HeroEffect => ({ kind: 'knockBack', lines });

/** Flies up out of reach; the next move dives back down. */
const soar = (airRow?: HeroRow): HeroEffect => ({ kind: 'soar', ...(airRow && { airRow }) });
/** Sets off the villain's Shock at once (Smite). */
const detonate = (): HeroEffect => ({ kind: 'detonate' });

/** Builds a named move. */
const move = (name: string, ...effects: HeroEffect[]): HeroMove => ({
  name,
  effects,
});

/** Where a hero stands: its starting row and how many columns it fills. */
type Placement = {
  row: HeroRow;
  size: HeroSize;
  backCols?: readonly number[];
};

// --- PLACEMENTS ---
// Fighters hold the front; support and ranged heroes keep to the back.
const COLOSSUS_KNUCKLE_DAMAGE = 12;
const FRONT: Placement = { row: 'front', size: 1 };
const BACK: Placement = { row: 'back', size: 1 };
const WIDE_FRONT: Placement = { row: 'front', size: 1.5 };
const WIDE_BACK: Placement = { row: 'back', size: 1.5 };
/** A champion: half of the front row. */
const CHAMPION: Placement = WIDE_FRONT;
/**
 * A boss in a T: the whole front row plus the back row's centre,
 * leaving the back flanks for the heroes it summons.
 */
const BOSS_T: Placement = { row: 'front', size: 3, backCols: [1] };
/** A boss down the centre column: the front and back centre slots. */
const BOSS_COLUMN: Placement = { row: 'front', size: 1, backCols: [0] };

/**
 * Builds a hero definition. Speed sets the turn order (higher acts
 * first): nimble rogues and archers strike before armoured fighters.
 */
const hero = (
  name: string,
  tier: HeroTier,
  maxHp: number,
  hue: number,
  speed: number,
  placement: Placement,
  moves: HeroMove[],
  passives?: readonly PassiveId[]
): HeroDef => ({
  name,
  tier,
  maxHp,
  hue,
  speed,
  moves,
  ...placement,
  ...(passives === undefined ? {} : { passives }),
});

/** Gives a hero Armor N for every fight (see the Armor status). */
const armored = (def: HeroDef, armor: number): HeroDef => ({ ...def, armor });

// --- CATALOG ---
export const MIKHAEL_SKY_CHARGE = 'Skybreak Trinity';
export const MIKHAEL_FINAL_JUDGMENT = "Heaven's Rapture";
export const MIKHAEL_JUDGMENT_PULSES = 18;
export const MIKHAEL_RAPTURE_TRAVEL_MS = 600;
export const MIKHAEL_RAPTURE_PULSE_MS = 300;
export const MIKHAEL_RAPTURE_SKY_OPEN = -2;
export const MIKHAEL_RAPTURE_STAR_FLARE = -3;
export const MIKHAEL_JUDGMENT_HP = 0.2;
export const MIKHAEL_CHARGE_NAME = 'Heavenbreaker Charge';
const DIVINE_SHIELD = move('Divine Shield',
  { kind: 'protect', who: 'self', tier: 6, turns: 2 },
  { kind: 'cleanse', who: 'self', amount: 2 });
// --- OBSTACLES ---
/** An obstacle's only "move": it is never played (obstacles skip the heroes' turn). */
export const OBSTACLE_IDLE_NAME = 'Hold the Line';
const OBSTACLE_IDLE = move(OBSTACLE_IDLE_NAME);

const BASE_HEROES = {
  // GRUNTS (THE HORDE)
  squire: hero('Squire', 'grunt', 24, 210, 4, FRONT, [
    move('Swing', strike(5)),
    move('Raise Shield', guard(4), strike(3)),
  ]),
  bard: hero('Bard', 'grunt', 11, 300, 6, BACK, [
    move('Rousing Ballad', wrath(1, 'allies')),
    move('Mocking Verse', weaken(1), spell(2)),
  ]),
  archer: hero('Archer', 'grunt', 14, 110, 7, BACK, [
    move('Volley', shoot(2, 3)),
    move('Aimed Shot', shoot(7)),
  ]),
  priest: hero('Priest', 'grunt', 12, 50, 5, BACK, [
    move('Smite', spell(4), fatigue(1)),
    move('Mend', heal(5), cleanse()),
  ]),
  shieldmaiden: hero('Shieldmaiden', 'grunt', 20, 190, 3, FRONT, [
    move('Brace', guard(7)),
    move('Hammer Swing', strike(6)),
  ]),
  rogue: hero('Rogue', 'grunt', 12, 140, 9, BACK, [
    move('Poisoned Dart', poison(2), shoot(3)),
    move('Throwing Knives', shoot(3, 2)),
  ]),

  // SUMMONS (ONLY EVER CALLED ONTO THE FIELD BY ANOTHER HERO)
  /**
   * A Biblical Angel: an eye ringed by feathered wings. It looses arrows
   * of light, and every third move bathes every ally in Healing Light
   * (its summoner, Holy Dragon Sol, most of all needs it).
   */
  angelArcher: hero('Biblical Angel', 'grunt', 14, 50, 7, BACK, [
    move('Light Arrow', shoot(1, 6)),
    move('Healing Light', heal(6)),
    // Purify: lifts an affliction off every hero (the dragon above all).
    move('Purify', cleanse()),
    move('Volley of Light', shoot(2, 3)),
  ]),

  // ELITES
  paladin: hero('Paladin', 'elite', 40, 45, 4, WIDE_FRONT, [
    move('Holy Shield', guard(10), strike(5)),
    move('Judgment', strike(13)),
    move('Consecrate', wrath(2)),
  ]),
  archmage: hero('Archmage', 'elite', 32, 260, 6, WIDE_BACK, [
    move('Arcane Bolts', homing(spell(4, 3))),
    move('Curse of Light', hex(4), weaken(1), dispel()),
    move('Mana Shield', guard(12)),
  ]),

  // A one-cell siege engine resists forced movement. Its bolts never fall short
  // (Longrange: it hits from Backline too). Every attack is one bolt: no volleys.
  angelknightYulael: armored(hero(YULAEL_NAME, 'boss', 250, 55, 6, WIDE_FRONT, [...YULAEL_MOVES], ['heavy2', 'vigor']), 4),
  winterfallStag: armored(hero(WINTERFALL_BOSS_NAME, 'boss', 112, 23, 4, WIDE_FRONT, [...WINTERFALL_STAG_MOVES], ['heavy2', 'ironMight']), 3),
  ballista: hero(
    'Ballista',
    'elite',
    100,
    30,
    2,
    { row: 'horizon', size: 1 },
    [
      move('Heavy Bolt', shoot(9), knockBack(1)),
      move('Pinning Bolt', shoot(5), pin(2)),
      // PIERCING BOLT (Sam, 2026-12-08): replaces Fire Bolt. Penetrate ignores
      // Armor/Guard/Protection/Invincible; Longrange comes from the unit trait.
      move('Piercing Bolt', { ...shoot(10), penetrates: true }, knockBack(2)),
      move(BALLISTA_WINCH_BACK, guard(6)),
      move('Barbed Bolt', shoot(7), bleed(4)),
      signature(move('Siege Bolt', shoot(16), knockBack(2))),
    ],
    ['longRange', 'anchored']
  ),

  // CITY OBSTACLES (Sam, 2026-12-06): pinned in the Frontline for good, they
  // never act and only shelter the units behind them until they are broken.
  // Their maxHp here is the Gilded Lowlands value; obstacles.ts scales it
  // with each region's grunts.
  // The Gate works exactly like the Wall (Sam, 2026-12-07): it spans the whole
  // Frontline and Intercepts Range shots. One difference: the units right
  // behind it can still strike past it with Melee (passable).
  gate: armored(hero('Gate', 'grunt', OBSTACLE_BASE_HP.gate, 30, 0, { row: 'front', size: 3 }, [OBSTACLE_IDLE], ['obstacle', 'intercept', 'passable', 'anchored']), 1),
  blockage: hero('Blockage', 'grunt', OBSTACLE_BASE_HP.blockage, 25, 0, FRONT, [OBSTACLE_IDLE], ['obstacle', 'anchored']),
  // The Wall spans the whole Frontline (Sam) and Intercepts Range shots at the units behind it.
  wall: armored(hero('Wall', 'grunt', OBSTACLE_BASE_HP.wall, 220, 0, { row: 'front', size: 3 }, [OBSTACLE_IDLE], ['obstacle', 'intercept', 'anchored']), 2),

  // NAMED OFFICERS (ALSO THE GUARDIANS OF LEGACY RUNS)
  holt: hero('Sergeant', 'officer', 78, 20, 5, CHAMPION, [
    move('Rally', wrath(1, 'allies'), guard(6)),
    move('Halberd Sweep', strike(10)),
    move('Twin Thrust', strike(6, 2)),
  ]),
  lysa: hero('Ranger', 'officer', 54, 120, 8, WIDE_BACK, [
    move('Hail of Arrows', shoot(3, 4)),
    move('Snare', weaken(2), guard(6)),
    move('Piercing Shot', shoot(12)),
  ]),
  maren: hero('Priestess', 'officer', 55, 55, 4, WIDE_BACK, [
    move('Sanctuary', guard(6, 'allies'), heal(6, 'self')),
    move('Holy Fire', burn(5), dispel()),
    move('Smite the Wicked', spell(11)),
  ]),
  // The knight: Armor 3 blunts every Melee and Range blow.
  brannoc: armored(
    hero('Knight', 'officer', 70, 220, 3, CHAMPION, [
      move('Iron Wall', guard(15)),
      move('Gatebreaker', strike(18), pin(1)),
      move('Hammer Blows', strike(8, 2)),
    ]),
    3
  ),
  seris: hero('Assassin', 'officer', 58, 330, 9, CHAMPION, [
    move('Dance of Blades', strike(4, 4)),
    move('Feint', weaken(2), guard(8)),
    move('Execution', strike(20)),
  ]),
  // Shown as the Paladin (Sam, 2026-12-07); its v143 kit lives in paladinOfficer.ts.
  valen: hero('Paladin', 'officer', 90, 48, 6, { row: 'horizon', size: 1.5 }, [
    move('Radiance', wrath(2), guard(12)),
    move('Lightbringer', spell(9, 2)),
    move('Brand of Light', hex(6)),
    move('Final Verdict', strike(25)),
  ]),

  // IVORY HOST (PRACTICE ROSTER; NOT PART OF THE RANKED ROUTE POOLS)
  /** An archer of the Angel Host (same order as the Angel Mage). */
  wingedArcher: hero('Angel Archer', 'grunt', 14, 290, 8, BACK, [
    move('Piercing Light', shoot(5), { kind: 'frost', amount: 4 }),
    move('Heaven\'s Tether', { kind: 'pullPlayer', lines: 1 }),
    move('Barbed Halo', shoot(4), bleed(2)),
  ]),
  swordPrelate: hero('Sword Prelate', 'elite', 36, 55, 5, BACK, [
    move('Absolution', cleanse(), guard(4, 'allies')),
    move('Oathbreaker', spell(6), dispel()),
    move('Penance', spell(8), hex(2)),
  ]),
  hornedSentinel: armored(
    hero('Horned Sentinel', 'elite', 44, 268, 3, WIDE_FRONT, [
      move('Plant the Hammer', guard(10)),
      move('Gate Slam', strike(11), knockBack(1)),
      move('Groundbreaker', strike(8), { kind: 'frost', amount: 4 }),
    ]),
    2
  ),
  stormLancer: hero('Storm Lancer', 'elite', 38, 47, 7, FRONT, [
    move('Conducting Thrust', strike(7), shock(3)),
    move('Forked Javelin', shoot(3, 2), shock(1)),
    move('Thunderclap', detonate()),
  ]),
  sevenEyedOracle: hero('Seven-Eyed Oracle', 'elite', 28, 278, 6, BACK, [
    move('Unravel', { kind: 'disrupt', amount: 2 }),
    move('Foreseen Wound', homing(spell(7)), hex(2)),
    move('Edict of Silence', { kind: 'malaise', amount: 1 }),
  ]),
  holyKing: hero('Holy King Arturus', 'boss', 150, 48, 5, BOSS_COLUMN, [
    move('Royal Aegis', guard(14), protect('self')),
    move('Crownfall', strike(18), knockBack(1)),
    move('King\'s Decree', { kind: 'malaise', amount: 1 }, guard(6)),
    move('Draw Near', { kind: 'pullPlayer', lines: 1 }, wrath(1)),
    move('Oath of Judgment', strike(16), dispel()),
  ], ['heavy2']),

  ivoryWerewolf: hero('Ivory Werewolf', 'officer', 34, 268, 8, WIDE_FRONT, [
    move('Rend', strike(4, 2), bleed(2)),
    move('Blood Scent', wrath(2), guard(5)),
    move('Savage Bite', strike(10), bleed(3)),
  ]),
  wolfCentaur: hero('Wolf-Centaur', 'officer', 43, 260, 6, WIDE_FRONT, [
    move('Hunting Call', { kind: 'pullPlayer', lines: 1 }),
    move('Staff Strike', strike(12), weaken(1)),
    move('Pack Howl', wrath(1, 'allies')),
  ]),

  angelMage: hero('Angel Mage', 'grunt', 22, 55, 6, WIDE_BACK, [
    move('Borrowed Time', protect(), guard(5, 'allies')),
    { ...move('Stasis Pulse', spell(6), { kind: 'frost', amount: 6 }), element: 'ice' },
    move('Reverse Time', heal(10, 'self'), cleanse('self')),
    move('Clockhand Barrage', spell(4, 3)),
  ]),

  mageBorneAstra: hero('Mage Borne Astra', 'boss', 195, 50, 6, BACK, [
    move('Vow of Silence', guard(12), { kind: 'malaise', amount: 1 }),
    move('Astral Echo', homing(spell(6, 3))),
    move('Quiet Covenant', heal(10, 'self'), cleanse('self')),
    signature(move('The Last Word', homing(spell(16)), weaken(1))),
  ]),

  // Cerviel's three bodies are separate units so each can be targeted and defeated.
  grandangelCerviel: hero('Cerviel · Staff', 'summon', 55, 50, 6, BACK, [
    move('Staff of Accord', guard(10, 'allies'), protect()),
    move('Trinity Pulse', homing(spell(7, 2))),
    move('Seal of Concord', heal(8), cleanse()),
    signature(move('Covenant of Light', homing(spell(16)), dispel())),
  ]),
  cervielSword: { ...hero('Grandangel Cerviel', 'boss', 205, 50, 5, FRONT, [
    ...cervielSummonMoves('grandangelCerviel', 'cervielBow'),
    move('Twin Sabre Cuts', strike(6, 2)),
    move('Rending Oath', strike(10), bleed(2)),
    move('Distant Blade Arc', spell(8)),
  ]), secondPhase: cervielSecondPhase('grandangelCerviel', 'cervielBow') },
  cervielBow: hero('Cerviel • Bow', 'summon', 46, 50, 5, BACK, [
    move('Gilded Volley', shoot(4, 2)),
    move('Pinning Arrow', shoot(9), weaken(1)),
  ]),

  grandangelCambiel: hero('Grandangel Cambiel', 'boss', 230, 58, 6, FRONT, [
    move('Gilded Veil', guard(13), hex(3)),
    move('Crescent Cut', strike(10, 2)),
    move('Shadowbind', homing(spell(8)), weaken(1)),
    signature(move('Eclipse', homing(spell(16)), hex(5))),
  ]),

  archangelZeruel: hero('Archangel Zeruel', 'boss', 1500, 64, 7, FRONT, [
    move('Call the Twin Suns',
      summon('zeruelRedSun', 1, { row: 'back', col: 0 }),
      summon('zeruelBlueSun', 1, { row: 'back', col: 2 })),
    move('Halo of Resolve', guard(16), wrath(2)),
    move('Twin Halo Strike', strike(21, 2)),
    move('Violet Judgment', homing(spell(23, 2)), weaken(1)),
    signature(move('Sundering Halo', homing(spell(72)), dispel())),
  ]),

  zeruelRedSun: hero('Alpha', 'summon', 48, 4, 5, BACK, [
    { ...move('Crimson Flare', spell(5), burn(2)), element: 'fire' },
    move('Solar Prominence', guard(7, 'allies')),
  ]),
  zeruelBlueSun: hero('Omega', 'summon', 48, 212, 5, BACK, [
    move('Blue Radiance', spell(6)),
    move('Stellar Mantle', guard(7, 'allies')),
  ]),

  grandangelRaziel: hero('Grandangel Raziel', 'boss', 240, 53, 6, BACK, [
    move('Seal of Secrets', guard(14), protect('self')),
    move('Hidden Word', homing(spell(9, 2)), dispel()),
    move('Radiant Accord', guard(10), cleanse('self')),
    signature(move('Eightfold Revelation', homing(spell(3, 8)))),
  ]),

  grandangelGeonosis: hero('Grandangel Geonosis', 'boss', 245, 54, 6, BACK, [
    move('Glacial Mantle', guard(16), protect('self')),
    { ...move('Whitefall', homing(spell(7, 2))), element: 'ice' },
    move('Cold Silence', guard(10), weaken(2)),
    { ...signature(move('Absolute Winter', homing(spell(16)), dispel())), element: 'ice' },
  ]),

  zadkielOfDominations: hero('Grandangel Zadkiel', 'boss', 260, 56, 6, BACK, [
    move('Edict of Dominion', guard(16), protect('self')),
    move('Sovereign Gaze', homing(spell(8, 2)), weaken(1)),
    move('Mercy of the Host', heal(12, 'self'), cleanse('self')),
    signature(move('Final Edict', homing(spell(18)), dispel())),
  ]),

  fulgurDragonknight: hero('Fulgur Dragonknight', 'boss', 305, 66, 7, FRONT, [
    move('Gather the Storm', guard(14), shock(4)),
    move('Thunderclaw', strike(12), knockBack(1)),
    move('Forked Lightning', homing(spell(7, 3)), shock(2)),
    signature(move('Skybreaker', homing(spell(18)), detonate())),
  ]),

  grandangelCherubiel: hero('Grandangel Cherubiel', 'boss', 245, 52, 6, BACK, [
    move('Shattered Halo', guard(14), shock(3)),
    move('Seraphic Volley', spell(6, 3)),
    move('Sacred Aegis', guard(16), protect('self')),
    signature(move('Judgment of the Halo', homing(spell(14)), detonate())),
  ]),

  colossus: armored(hero('Kuromori Colossus', 'boss', 150, 14, 3, FRONT, [
    move('Stone Knuckle', { ...strike(COLOSSUS_KNUCKLE_DAMAGE), weapon: 'blunt' }),
    move('Brace the Ruins', guard(12)),
    signature(move('Kuromori Slam', { ...strike(20), weapon: 'blunt' }, { kind: 'knockBack', lines: 1 })),
    { ...move('Sealbreaker', { ...strike(6), weapon: 'blunt', maxRange: 2 }, knockBack(2), { kind: 'pin', amount: 1 }), colossusCombo: 'setup' },
    { ...move('Shrine Charge', { kind: 'advanceSelf', lines: 2, backlineOnly: true },
      { ...strike(COLOSSUS_KNUCKLE_DAMAGE * 2), weapon: 'blunt' }), colossusCombo: 'followUp' },
  ], ['heavy2']), 3),

  // THE SEVEN SINS
  greed: hero('Greed', 'boss', 220, 40, 5, BACK, [
    move('Hoard', guard(14)),
    move('Gilded Bolt', spell(9, 2)),
    move('Take What’s Yours', spell(12), dispel()),
    signature(move('Golden Tribute', spell(21), guard(8))),
  ]),

  envy: hero('Envy', 'boss', 195, 125, 4, FRONT, [
    move('Venom Spit', spell(6), poison(3)),
    move('Toxic Lash', strike(10), poison(2), weaken(1)),
    move('Reform', heal(12, 'self')),
    signature(move('Viridian Flood', spell(5, 2), poison(6))),
  ]),

  sloth: armored(hero('Sloth', 'boss', 245, 25, 2, FRONT, [
    move('Basalt Layer', { kind: 'basaltLayer' }, { kind: 'brace', amount: 3 }),
    move('Basalt Cage', { kind: 'pin', amount: 3, basaltCage: true }),
    move('Heavy Drag', { kind: 'pullPlayer', lines: 1 }, { ...strike(12), weapon: 'blunt' }),
    move('Stone Sleep', { kind: 'stoneSleep', currentHpFraction: 0.1, pulses: 3 }),
    { ...move('Pin Set', { kind: 'pin', amount: 1, basaltCage: true }, { kind: 'retreatSelf', lines: 2, fullDistance: true }), bowlingCombo: 'setup' },
    { ...move('Bowling Strike', { kind: 'advanceSelf', lines: 2, backlineOnly: true },
      { ...strike(0), weapon: 'blunt', guardMultiplier: 2, currentHpDamageFraction: 0.15 }), bowlingCombo: 'followUp' },
    signature(move('Adamantium Inertia', { kind: 'inertiaGather' })),
    // The Shatter knocks you back 2, then sets up the Bowling Strike: he charges the 2 lines next turn.
    { ...move('Adamantium Inertia: Shatter', { kind: 'inertiaShatter', burnPercent: 10, knockback: 2 }), element: 'fire', bowlingCombo: 'setup' },
    move('Absorb Pain', { kind: 'absorbPain' }, { kind: 'brace', amount: 2 }),
  ], ['adaptiveStoneskin']), 5),

  pride: hero('The Pinnacle of Strength', 'boss', 225, 310, 8, FRONT, [
    move('Royal Challenge', wrath(3)),
    move('Sovereign’s Cut', strike(12), bleed(2)),
    move('Imperious Guard', guard(12)),
    signature(move('Sovereign’s Verdict', strike(10, 2))),
  ]),

  lust: hero('Lust', 'boss', 190, 350, 6, BACK, [
    move('Silken Beckon', spell(6), bleed(3)),
    move('Veiled Favor', guard(11), protect('self')),
    move('Crimson Thread', spell(4, 2), bleed(3)),
    signature(move('Velvet Thrall', spell(10), bleed(6))),
  ]),

  gluttony: hero('Gluttony', 'boss', 245, 16, 4, FRONT, [
    move('Ravenous Lash', strike(6, 2)),
    move('Hunger Gaze', spell(11), weaken(1)),
    move('Coil Inward', guard(15)),
    signature(move('Devour', strike(16), heal(18, 'self'))),
  ]),

  mageBorneAzula: hero('Mage Borne Azula', 'boss', 180, 49, 6, BACK, [
    move('Sevenfold Ward', guard(12), protect('self')),
    move('Oracle’s Hex', spell(7, 2), hex(3)),
    move('Unravel', homing(spell(10)), dispel()),
    signature(move('The Seventh Eye', homing(spell(15)), hex(5))),
  ]),

  lightLordMori: hero('Light Lord Mori', 'boss', 235, 42, 6, BACK, [
    move('Benediction', guard(8, 'allies'), protect()),
    move('Pale Radiance', spell(6, 2)),
    move('Restoration', heal(8), cleanse()),
    signature(move('Last Light', homing(spell(16)), dispel())),
  ]),

  // BOSSES (TARGET DUMMY SCENARIOS ONLY UNTIL THEY JOIN A REGION)
  apollyonSeraph: hero('Apollyon Seraph', 'officer', 98, 47, 5, FRONT, [
    move('Seal of the Host', guard(10), protect('self')),
    move('Radiant Gaze', spell(7, 2)),
    move('The Last Trumpet', homing(spell(14)), { kind: 'malaise', amount: 1 }),
    move('Scour the Unworthy', spell(10), dispel()),
  ]),

  /**
   * A great ivory dragon boss in a T: the whole front row and the back
   * row's centre. Its Vigor (a boss passive) gives it
   * two moves a turn: it opens by calling two Biblical Angels to its
   * flanks (and calls more whenever a flank is empty when the call
   * comes round again), then breathes holy fire, shields itself, brings
   * down its signature Halo of Judgment (which also raises every fallen
   * ally) and roars itself into a Wrath.
   */
  angelAssassin: hero('Angel Assassin', 'grunt', 21, 280, 9, FRONT, [
    move('Veil', { kind: 'cloak', amount: 2 }),
    move('Silent Strike', strike(4, 2), bleed(1)),
    move('Dagger Cast', shoot(8), bleed(1)),
  ]),

  grandangelApollyon: hero('Grandangel Apollyon', 'boss', 390, 54, 6, FRONT, [
    move('Seal of the Host', guard(22), protect('self')),
    move('Radiant Gaze', spell(12, 3)),
    signature(move('The Last Trumpet', homing(spell(26)), { kind: 'malaise', amount: 2 })),
    move('Scour the Unworthy', spell(19), dispel()),
  ]),
  grandangelSariel: hero('Grandangel Sariel', 'boss', 310, 70, 8, FRONT, [
    move('Veil of Judgment', { kind: 'cloak', amount: 1 }, wrath(2)),
    signature(move('Mercy Denied', strike(15, 2), bleed(3))),
    move('Written Sentence', shoot(19), weaken(1), bleed(2)),
    move('Last Appeal', guard(18), protect('self')),
  ]),

  twinAxeKnight: armored(hero('General Khan', 'boss', 190, 42, 5, FRONT, [
    move('Twin Cleave', strike(9, 2), bleed(2)),
    move('Iron Brace', guard(19)),
    signature(move('Executioner’s Cross', strike(12, 2))),
  ]), 1),
  archangelUriel: hero('Archangel Uriel', 'boss', 1000, 14, 7, FRONT, [
    move('Crimson Ward', guard(15), protect('self')),
    { ...move('Wingfire', spell(35), burn(5)), element: 'fire' },
    signature({ ...move('Radiant Verdict', spell(20, 3)), element: 'fire' }),
  ]),
  // TAXIARCH: sword at the front, spear in Midline, then a living retreat.
  archangelMikhael: {
    ...hero('Archangel Mikhael', 'boss', 2000, 38, 6, FRONT, [
      move('Marshal’s Ward', { kind: 'guard', who: 'self', maxHpFraction: .1 }, { kind: 'protect', who: 'self', turns: 3 }),
      signature(move("The Taxiarch's Ascension", soar(), { kind: 'protect', who: 'self', turns: 3 })),
      signature(move(HEAVEN_GATES_NAME, { kind: 'heavenGates' })),
      move(MIKHAEL_CHARGE_NAME, { kind: 'advanceSelf', lines: 2 }, strike(66)),
      DIVINE_SHIELD,
      signature(move('Judgment from Above', strike(78))),
      move('Divide the Earth', strike(44), knockBack(1)),
      move('Sword of the Host', strike(25, 2)),
      signature(move('The Taxiarch’s Sentence', strike(72), dispel())),
    ]),
    survivesDefeat: true,
    passives: ['divineIntervention'],
    secondPhase: {
      triggerHpFraction: 0.5,
      restoreHpFraction: 0.5,
      row: 'back',
      visual: 'mikhaelSpear',
      moves: [
        move('Light Through the Rift', { ...shoot(35), maxRange: 2 }, burn(5)),
        { ...move(MIKHAEL_SKY_CHARGE, { ...spell(16), maxRange: 2 }, { ...spell(16), maxRange: 2 }, { ...spell(49), maxRange: 2 }), element: 'lightning' },
        DIVINE_SHIELD,
        signature(move('Spear of the Last Seal', { ...shoot(62), maxRange: 2 }, dispel(), knockBack(1))),
        move(APOSTLES_GATE_NAME, { kind: 'apostlesGate' }),
        { ...move(MIKHAEL_FINAL_JUDGMENT, { ...spell(16), hits: MIKHAEL_JUDGMENT_PULSES,
          longshot: true, damageKind: 'burn' }, knockBack(1)), element: 'fire' },
      ],
    },
  },

  holyDragon: hero(
    'Holy Dragon Sol',
    'boss',
    380,
    280,
    5,
    BOSS_T,
    [
      move('Call the Host', summon('angelArcher', 2)),
      // A dragon breathes fire: its breaths lay Burn.
      { ...move('Holy Breath', spell(8, 2), burn(4)), element: 'fire' },
      move('Sanctuary Wings', guard(20)),
      { ...move('Dragonfire', {
        ...spell(5, 3),
        perHit: [{ status: 'burn', amount: 3 }],
      }), element: 'fire' },
      signature(move('Halo of Judgment', revive(), spell(26))),
      move('Radiant Roar', wrath(2)),
      // Blesses the whole host: Wrath and Protection on every hero.
      move('Blessing of the Host', wrath(2, 'allies'), protect()),
    ],
    ['vigor']
  ),
  /**
   * A haloed griffon boss down the centre column, flanked by open
   * slots. One move a turn (only the dragon has Vigor), and it loves
   * its Triple Slice. Its signature Heavenly Drive takes two turns (both
   * signature moves): it flies up out of reach (Aloft), then the next
   * turn dives down with one crushing blow.
   */
  grandGriffon: hero('Grand Griffon Rio', 'boss', 320, 275, 8, BOSS_COLUMN, [
    move('Triple Slice', strike(6, 3)),
    signature(move('Heavenly Drive', soar('back'))),
    signature(move('Heavenly Dive', { ...strike(34), damagePerHorizonPercent: 50 })),
    // LIGHTNING: it lays Shock, and its own triple hits set it off
    move('Thunder Talons', {
      ...strike(5, 3),
      perHit: [{ status: 'shock', amount: 6 }],
    }),
    move('Smite', detonate()),
    move('Storm Wings', guard(18), shock(4)),
    { ...move('Crossed Talon', strike(3, 6)), isTwoHanded: true },
    move('Proud Cry', wrath(2)),
  ]),
  /**
   * A storm giant with a dragon's head, on a T like Sol (it fills the
   * front). Two moves a turn (Vigor). It drives Shock onto the villain
   * with its spear and wings, sets it off with Thunderhead, and its
   * signature Sky Breaker brings down one huge lightning strike.
   */
  tempestWyrm: hero(
    'Tempest Wyrm Vael',
    'boss',
    600,
    215,
    6,
    BOSS_T,
    [
      move('Storm Spear', {
        ...strike(9, 2),
        perHit: [{ status: 'shock', amount: 5 }],
      }),
      move('Tempest Wings', guard(22), shock(4)),
      move('Thunderhead', detonate()),
      signature({ ...move('Sky Breaker', spell(32)), element: 'lightning' }),
      move('Storm Roar', wrath(3)),
    ],
    ['vigor']
  ),
  kemor: {
    ...hero(KEMOR_NAME, 'boss', 180, 349, 5, BOSS_COLUMN, [
      move(KEMOR_MOVES.swipe, { ...strike(9), weapon: 'blunt' }),
      move(KEMOR_MOVES.kick, { ...strike(12), weapon: 'blunt' }, knockBack(1)),
      move(KEMOR_MOVES.soar, soar()),
      { ...move(KEMOR_MOVES.barrier, { kind: 'demonBarrier', amount: 3 }), requiresAloft: true },
      { ...move(KEMOR_MOVES.land, { kind: 'advanceSelf', lines: 2 }, { ...strike(17), weapon: 'blunt' }), requiresAloft: true },
      { ...move(KEMOR_MOVES.palm, spell(8), burn(3)), element: 'fire' },
      ruthlessSunMove(3, 3, undefined, RUTHLESS_SUN_WARD_START),
    ]),
    passives: ['hellsDomain'], trainingOnly: true, weapon: 'blunt',
  },
  // TRAINING (NOT IN THE HORDE)
  punchingDummy: { ...hero('Punching Dummy', 'grunt', 1000, 34, 0, FRONT, [move('Tap', strike(1))]), trainingOnly: true, weapon: 'none' },
} as const satisfies Record<string, HeroDef>;

// --- DERIVED DATA ---
export type LegacyHeroId = keyof typeof BASE_HEROES;
export type HeroId = LegacyHeroId | RegionalVariantId | typeof TYRELL_ID;

export const heroVisualTemplateOf = (id: HeroId): LegacyHeroId =>
  id === TYRELL_ID ? 'squire' : id === 'grandangelApollyon' ? 'apollyonSeraph' : id === 'grandangelSariel' ? 'angelAssassin'
    : Object.hasOwn(BASE_HEROES, id) ? id as LegacyHeroId : regionalVisualTemplate(id as RegionalVariantId);

export { LEGACY_REGIONAL_UNIT_IDS };
export const REGIONAL_UNIT_IDS: readonly Readonly<Record<Exclude<HeroArchetype, 'sniper'>, readonly HeroId[]>>[] = regionalUnitIds;

const LEGACY_ARCHETYPES: Record<LegacyHeroId, HeroArchetype> = {
  angelknightYulael: 'fighter', winterfallStag: 'tank', kemor: 'fighter', colossus: 'tank', punchingDummy: 'tank', squire: 'fighter', bard: 'support', archer: 'ranged', priest: 'support', shieldmaiden: 'tank', rogue: 'assassin',
  angelArcher: 'support', paladin: 'tank', archmage: 'mage', ballista: 'ranged', holt: 'fighter', lysa: 'ranged',
  maren: 'support', brannoc: 'tank', seris: 'assassin', valen: 'mage', wingedArcher: 'ranged', swordPrelate: 'mage',
  hornedSentinel: 'tank', stormLancer: 'fighter', sevenEyedOracle: 'mage', holyKing: 'tank', ivoryWerewolf: 'assassin',
  wolfCentaur: 'fighter', angelMage: 'mage', mageBorneAstra: 'support', grandangelCerviel: 'support', cervielSword: 'fighter',
  cervielBow: 'ranged', grandangelCambiel: 'mage', archangelZeruel: 'mage', zeruelRedSun: 'mage', zeruelBlueSun: 'mage',
  grandangelRaziel: 'support', grandangelGeonosis: 'tank', zadkielOfDominations: 'support', fulgurDragonknight: 'fighter',
  grandangelCherubiel: 'mage', greed: 'mage', sloth: 'tank', pride: 'fighter', lust: 'mage', gluttony: 'fighter',
  envy: 'assassin', lightLordMori: 'support', mageBorneAzula: 'mage', twinAxeKnight: 'fighter', apollyonSeraph: 'mage',
  grandangelApollyon: 'mage', grandangelSariel: 'assassin',
  angelAssassin: 'assassin', archangelUriel: 'mage', archangelMikhael: 'fighter', holyDragon: 'mage',
  grandGriffon: 'assassin', tempestWyrm: 'fighter', gate: 'tank', blockage: 'tank', wall: 'tank',
};

const WEAPON_BY_ROLE: Readonly<Record<HeroArchetype, HeroWeapon>> = {
  fighter: 'sharp', tank: 'blunt', ranged: 'bow', sniper: 'longbow', mage: 'spell', support: 'none', assassin: 'sharp',
};
const LEGACY_WEAPON_OVERRIDES: Partial<Record<LegacyHeroId, HeroWeapon>> = {
  rogue: 'thrown', ballista: 'crossbow', lysa: 'longbow', wolfCentaur: 'blunt',
  gate: 'none', blockage: 'none', wall: 'none',
};

export const heroArchetypeOf = (id: HeroId): HeroArchetype =>
  getCatalogHero(id).archetype ?? LEGACY_ARCHETYPES[heroVisualTemplateOf(id)];

export const heroWeaponOf = (id: HeroId): HeroWeapon =>
  getCatalogHero(id).weapon ?? WEAPON_BY_ROLE[heroArchetypeOf(id)];


/** Classify physical ranged damage without changing accuracy, range, or the projectile art. */
export const rangedProjectileOf = (weapon: HeroWeapon | undefined): 'arrow' | 'bolt' | undefined =>
  weapon === 'bow' || weapon === 'longbow' ? 'arrow'
    : weapon === 'crossbow' || weapon === 'gun' ? 'bolt'
      : undefined;

const legacyWithRoles = Object.fromEntries(
  (Object.keys(BASE_HEROES) as LegacyHeroId[]).map(id => {
    const archetype = LEGACY_ARCHETYPES[id];
    const weapon = LEGACY_WEAPON_OVERRIDES[id] ?? WEAPON_BY_ROLE[archetype];
    return [id, { ...BASE_HEROES[id], archetype, weapon }];
  })
) as { [K in LegacyHeroId]: (typeof BASE_HEROES)[K] & { archetype: HeroArchetype; weapon: HeroWeapon } };

export const HEROES = { ...legacyWithRoles, ...buildRegionalUnits(BASE_HEROES), [TYRELL_ID]: TYRELL };

const HEAVY_KNIGHTS = new Set<HeroId>(['paladin', 'templar', 'hornedSentinel', 'moonKnight', 'sunKnight', 'royalGuard', 'constellationGuard', 'glacierWarden', 'dwarfShieldbearer']);

/** A hero exactly as the catalog defines it, ignoring admin overrides. */
export const getCatalogHero = (id: HeroId): HeroDef => {
  const base: HeroDef = HEROES[id];
  const weight = id === 'sloth' || id === 'mammothRider' ? 'heavy2' : HEAVY_KNIGHTS.has(id) ? 'heavy' : undefined;
  const hero: HeroDef = weight ? { ...base, passives: [...(base.passives ?? []), weight] } : base;
  return hero.archetype !== undefined ? hero : { ...hero, archetype: heroArchetypeOf(id), weapon: heroWeaponOf(id) };
};

/** Looks up a hero definition, with any admin stat override applied. */
export const getHero = (id: HeroId): HeroDef =>
  applyUnitOverride(getCatalogHero(id), getUnitOverrides()[id]);

/** Encounter-specific named units can reuse a base kit without inheriting its rank. */
export const heroTierOf = (unit: { heroId: HeroId; artusPriest?: true }): HeroTier =>
  unit.artusPriest && unit.heroId === 'priest' ? 'officer' : getHero(unit.heroId).tier;

// --- UNIT TYPES ---
/** The order unit type sections appear in. */
export const UNIT_TYPES: readonly UnitType[] = ['angel', 'dragon', 'beast', 'human', 'demiHuman', 'demon', 'sin'];

/** Section headings for grouping heroes by unit type. */
export const UNIT_TYPE_LABELS: Readonly<Record<UnitType, string>> = {
  angel: 'Angels',
  dragon: 'Dragons',
  beast: 'Beasts',
  human: 'Humans',
  demiHuman: 'Demi-humans',
  demon: 'Demons',
  sin: 'Seven Sins',
};

/**
 * What kind of being each hero is, judged from its art and name. Every
 * hero must have one (the satisfies check fails on a missing id), so a
 * new hero can't silently drop out of the grouped lists.
 */
const HERO_UNIT_TYPES = {
  // Humans: the kingdom's soldiers, champions, knights and mages.
  winterfallStag: 'human',
  angelknightYulael: 'angel',
  colossus: 'demiHuman', punchingDummy: 'human',
  squire: 'human',
  bard: 'human',
  archer: 'human',
  priest: 'human',
  shieldmaiden: 'human',
  rogue: 'human',
  paladin: 'human',
  archmage: 'human',
  ballista: 'human',
  holt: 'human',
  lysa: 'human',
  maren: 'human',
  brannoc: 'human',
  seris: 'human',
  valen: 'human',
  swordPrelate: 'human',
  hornedSentinel: 'human',
  stormLancer: 'human',
  sevenEyedOracle: 'human',
  holyKing: 'human',
  twinAxeKnight: 'human',
  // Seven Sins.
  greed: 'sin',
  sloth: 'sin',
  pride: 'sin',
  lust: 'sin',
  gluttony: 'sin',
  envy: 'sin',
  // Demi-humans: human-shaped but born of magic, not of the kingdom.
  mageBorneAstra: 'demiHuman',
  mageBorneAzula: 'demiHuman',
  // Angels: winged heavenly host, plus the summons they bring.
  angelArcher: 'angel',
  wingedArcher: 'angel',
  angelMage: 'angel',
  grandangelCerviel: 'angel',
  cervielSword: 'angel',
  cervielBow: 'angel',
  grandangelCambiel: 'angel',
  archangelZeruel: 'angel',
  zeruelRedSun: 'angel',
  zeruelBlueSun: 'angel',
  grandangelRaziel: 'angel',
  grandangelGeonosis: 'angel',
  zadkielOfDominations: 'angel',
  grandangelCherubiel: 'angel',
  lightLordMori: 'angel',
  apollyonSeraph: 'angel',
  angelAssassin: 'angel',
  grandangelApollyon: 'angel',
  grandangelSariel: 'angel',
  archangelUriel: 'angel',

  archangelMikhael: 'angel',
  // Dragons.
  fulgurDragonknight: 'dragon',
  holyDragon: 'dragon',
  tempestWyrm: 'dragon',
  // Beasts.
  ivoryWerewolf: 'beast',
  wolfCentaur: 'beast',
  grandGriffon: 'beast',
  kemor: 'demon',
  // City obstacles: built by human hands.
  gate: 'human',
  blockage: 'human',
  wall: 'human',
} as const satisfies Record<LegacyHeroId, UnitType>;

/** Looks up what kind of being a hero is. */
export const unitTypeOf = (id: HeroId): UnitType =>
  (HEROES[id] as HeroDef).unitType ?? HERO_UNIT_TYPES[heroVisualTemplateOf(id)];

export const GRUNT_IDS: readonly HeroId[] = [
  'squire',
  'bard',
  'archer',
  'priest',
  'shieldmaiden',
  'rogue',
];

export const ELITE_IDS: readonly HeroId[] = ['paladin', 'archmage', 'ballista'];

/** Champion of each region, in the order the villain conquers them. */
export const CHAMPION_IDS: readonly HeroId[] = [
  'holt',
  'lysa',
  'maren',
  'brannoc',
  'seris',
  'valen',
];

// --- AFFLICTIONS ON HIT ---
/** The hero effects that are afflictions laid on the villain. */
const HIT_AFFLICTIONS: ReadonlySet<HeroEffect['kind']> =
  new Set<HeroHitAffliction>([
    'hex',
    'poison',
    'burn',
    'frost',
    'bleed',
    'shock',
    'weaken',
  ]);

/** True for an affliction effect (Burn 4, Hex 2 ...) a move lays. */
const isHitAffliction = (
  effect: HeroEffect
): effect is Extract<HeroEffect, { kind: HeroHitAffliction }> =>
  HIT_AFFLICTIONS.has(effect.kind);

/**
 * A move's effects with its afflictions folded into its attack, so
 * they land on every hit that lands (Holy Breath 8x2, Burn 4: Burn 4 a
 * hit). A move with no attack keeps them as they are (laid once).
 */
export const foldPerHitAfflictions = (
  effects: readonly HeroEffect[]
): HeroEffect[] => {
  const attackAt = effects.findIndex((effect) => effect.kind === 'attack');
  const attack = effects[attackAt];
  if (attack?.kind !== 'attack') return [...effects];
  const procs = effects.filter(isHitAffliction).map((effect) => ({
    status: effect.kind,
    amount: effect.amount,
  }));
  const folded = { ...attack, perHit: [...(attack.perHit ?? []), ...procs] };
  return effects
    .map((effect) => (effect === attack ? folded : effect))
    .filter((effect) => !isHitAffliction(effect));
};
