import type { Cue } from '../content/bossMoveCues';
// ===================================================================
// USE HIT POPS
// Watches HP and guard and, whenever someone is hit, adds a "pop" that
// floats over them for a moment: the HP lost, and the part their guard
// blocked. Heroes also pop what they gain from their own moves (healing,
// Guard, Wrath) in the same spot, and anyone pops a debuff (Hex,
// Weaken ...) when one is laid on them. A hit that no attack dealt names
// the status that ticked (Hex, Poison, Burn), so it draws that effect. Each pop also drives the effect drawn
// over the character (see ImpactOverlay). Two hooks share the same rules:
//   useHitPops     every hero, each pop placed over that hero's body
//   usePlayerHits  the villain (drawn over the portrait)
// Pops clear themselves after HIT_POP_MS.
// ===================================================================

import { pillarStrikeOf, type LightPillarMode } from '../lib/lightPillar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { didTakeCriticalHit } from '../../shared/game/combatant';
import { newBlastTargets, type FieldExplosion } from '../../shared/game/fieldObjects';
import type { HeavenVolley } from '../../shared/game/heavenGates';
import type {
  BuffId,
  CardType,
  Combatant,
  HeroUnit,
  MagicElement,
  MeleeEdge,
} from '../../shared/game/types';
import type { HitHistory } from '../lib/popSize';
import { fireContactPop, isBurnKill } from '../lib/combatFx';
import { damageFractions, healthImpacts, healthLossSpan, type Health, type HealthImpact, type HealthLossSpan } from '../lib/healthImpacts';
import { VILLAIN_GAINS } from '../lib/gainCircle';
import { HERO_AFFLICTION_BOX_ATTR, HERO_ANCHOR_ATTR, HERO_UID_ATTR, type Point } from './useCardDrag';

// --- TYPES ---
/** A status that harms whoever carries it. */
export type DebuffKind =
  | 'hex'
  | 'poison'
  | 'burn'
  | 'frost'
  | 'shock'
  | 'bleed'
  | 'weaken'
  | 'vex'
  | 'enfeeble';

/** A status that deals damage on its own when it goes off (a tick). */
export type TickKind = 'hex' | 'poison' | 'burn';

/** What a pop shows: a hit, something gained, or a debuff laid on. */
export type PopKind =
  | 'hit'
  | 'heal'
  | 'guard'
  | 'wrath'
  | 'momentum'
  | 'protection'
  | 'brace'
  | 'armor'
  | BuffId
  | DebuffKind
  | 'cleanse'
  | 'dispel'
  | 'disrupt'
  /** Shock went off: a spray of blood over the unit (quiet). */
  | 'shockBurst'
  /** Bleed opened on a hit taken: its damage as its own number. */
  | 'bleedBite'
  | 'hpPayment'
  | 'frostShatter'
  /** A shot Out of Range missed: "Miss" floats up, nothing is drawn. */
  | 'miss'
  | 'dodge';

/**
 * One pop's numbers: for a hit, HP lost and damage the guard soaked up;
 * for a gain, how much was gained (blocked is 0).
 */
export type Hit = {
  kind: PopKind;
  amount: number;
  blocked: number;
  /** A "dodge" pop that was really a Parry block: it reads "Parried", not "Miss". */
  isParry?: true;
  /** For a hit on a hero: the type of the card that dealt it (its colour). */
  source?: CardType | undefined;
  /** For a Magic hit on a hero: the spell's element (its burst's look). */
  element?: MagicElement | undefined;
  /** For a Melee hit on a hero: the card's edge (slice or thud). */
  edge?: MeleeEdge | undefined;
  /** For a hit no attack dealt: the status that ticked (its own effect). */
  tick?: TickKind | undefined;
  /** Use the unique boss attack impact instead of a standard hit. */
  bossImpact?: Cue;
  /** Gate volley and index that supply the blast's exact landing spot. */
  heavenGate?: HeavenVolley | undefined;
  skyChargeBeat?: 0 | 1 | 2 | undefined;
  raptureBeat?: number | undefined;
  /** Stacks remaining after an actual Shock amplification. */
  amplifiedShock?: number;
  /** Stacks on the recipient when Shock applied or just before a burst. */
  shockStacks?: number;
  /** The part of the player HP bar lost to this timed Shock burst. */
  shockSpan?: HealthLossSpan;
  /** The exact segment of player HP lost to a Hex burst. */
  hexSpan?: HealthLossSpan;
  /** The exact segment of player HP lost to Bleed. */
  bleedSpan?: HealthLossSpan;
  /** True when only the effect over the character shows (no number). */
  isQuiet?: boolean;
  /** True when this hit took the target from alive to 0 HP. */
  isKill?: boolean;
  /** True if the attack's critical roll succeeded. */
  isCritical?: boolean;
  grazes?: number;
  /** Hold the number this long after the hit (a light pillar's laser must land first). */
  revealDelayMs?: number;
  /** Share of max HP actually lost to a hit on the player. */
  hpLossFraction?: number;
  /** For a hit: damage the target's Armor soaked (its armor icon). */
  armored?: number;
};

/**
 * A pop on screen: id keys it while it floats, and `typical` is the
 * typical hit when it appeared, which sets its size (see popSize.ts).
 */
export type PlayerHitPop = Hit & { id: number; typical: number; labelSlot?: number };

export type HitPop = PlayerHitPop & {
  isBarrelBlast?: boolean;
  uid: number;
  /** Position of the HP shield when a textual outcome appeared. */
  healthPoint?: Point;
  /** Where on screen (viewport px) the hero's body was when hit. */
  point: Point;
  /** Ground point captured when Knockback's bonus impact lands. */
  debrisPoint?: Point;
  firePoint?: Point;
  fireStyle?: 'meteor' | 'burst' | 'ground';
  fireStacks?: number;
  compactFire?: boolean;
  /** Fireball's landing adds the exploding barrel's blast. */
  barrelBlast?: boolean;
};

/** What we remember about a hero between looks. */
type CardPopFx = { lightPillar?: LightPillarMode | undefined; channelHeat?: number | undefined; centralFire?: boolean; burnOnlyFire?: boolean; areaFire?: boolean; compactFire?: boolean; barrelBlast?: boolean; meteorPoints?: ReadonlyMap<number, Point> | undefined; amplifiesShock?: boolean };

type HeroLook = {
  hp: number;
  guard: number;
  damageTaken: number;
  criticalHitsTaken: number;
  grazesTaken?: number;
  dodgedHits?: number;
  parryBlocks?: number;
  missedShots: number;
  armorSoaked: number;
  wrath: number;
  hex: number;
  poison: number;
  burn: number;
  frost: number;
  shock: number;
  bleed: number;
  weaken: number;
  vex: number;
  enfeeble: number;
  shockBursts: number;
  shockDamageTaken: number;
  cleanseCasts: number;
  dispelCasts: number;
  disruptCasts: number;
  bleedTaken: number;
  hexDamageTaken: number;
  burnDamageTaken: number;
  poisonDamageTaken: number;
  frostShatterDamageTaken: number;
  point: Point | null;
};

// --- CONSTANTS ---
/** How long a damage number stays on screen (matches --animate-hit-pop; Sam asked for a longer linger). */
const HIT_POP_MS = 1200;
const POP_CLUSTER_MS = 240;
export const POP_LABEL_STEP_MS = 40;
export const POP_LABEL_MAX_DELAY_MS = 120;
/**
 * Time between the blows of a multi-hit attack on the villain: each
 * blow pops its own number (and draws its own mark, see PovImpact).
 */
export const BLOW_STAGGER_MS = 160;
/** Debuffs that pop (quietly) when laid on anyone. */
const DEBUFFS: readonly DebuffKind[] = [
  'hex',
  'poison',
  'burn',
  'frost',
  'shock',
  'bleed',
  'vex',
  'weaken',
  'enfeeble',
];

// --- HELPERS ---
/** The numbers a hit is read from (HP, Guard, and damage taken). */
type HitLook = {
  hp: number;
  guard: number;
  damageTaken: number;
  criticalHitsTaken?: number;
  grazesTaken?: number;
  armorSoaked?: number | undefined;
};

/**
 * The hit between two looks, or null if there was none. The damage is
 * what got past Guard, overkill included (from damageTaken, since HP
 * stops at 0); lost guard counts as blocked only when `countsBlocked`
 * (guard also fades on its own at turn changes, which is not a hit).
 */
const hitBetween = (
  before: HitLook,
  after: HitLook,
  countsBlocked: boolean
): Hit | null => {
  const amount = Math.max(0, after.damageTaken - before.damageTaken);
  const guardLost = Math.max(0, before.guard - after.guard);
  const blocked = countsBlocked ? guardLost : 0;
  const isKill = before.hp > 0 && after.hp <= 0;
  const armored = Math.max(
    0,
    (after.armorSoaked ?? 0) - (before.armorSoaked ?? 0)
  );
  return amount > 0 || blocked > 0 || armored > 0
    ? { kind: 'hit', amount, blocked, isKill, armored, isCritical: didTakeCriticalHit(before, after), grazes: Math.max(0, (after.grazesTaken ?? 0) - (before.grazesTaken ?? 0)) }
    : null;
};

/**
 * Shots that missed between two looks (Out of Range), as one "Miss"
 * pop each. Older saves have no count yet: they read as 0.
 */
const missesBetween = (
  before: Pick<Combatant, 'missedShots'>,
  after: Pick<Combatant, 'missedShots'>
): Hit[] =>
  Array.from(
    {
      length: Math.max(0, (after.missedShots ?? 0) - (before.missedShots ?? 0)),
    },
    () => ({ kind: 'miss' as const, amount: 0, blocked: 0 })
  );

/**
 * Hits dodged (Instinct) or parried (Parry) between two looks: one "Miss"
 * pop per dodge, one "Parried" pop per parried blow.
 */
const dodgesBetween = (
  before: Pick<Combatant, 'dodgedHits' | 'parryBlocks'>,
  after: Pick<Combatant, 'dodgedHits' | 'parryBlocks'>
): Hit[] => {
  const dodged = Math.max(0, (after.dodgedHits ?? 0) - (before.dodgedHits ?? 0));
  const parried = Math.max(0, (after.parryBlocks ?? 0) - (before.parryBlocks ?? 0));
  return [
    ...Array.from({ length: dodged }, () => ({ kind: 'dodge' as const, amount: 0, blocked: 0 })),
    ...Array.from({ length: parried }, () => ({ kind: 'dodge' as const, amount: 0, blocked: 0, isParry: true as const })),
  ];
};

/**
 * Splits a hit of several blows into one hit per blow. The engine lands
 * a move's blows in one step, so only their sum is seen; every blow of
 * an attack deals the same, so the sum splits evenly (any remainder on
 * the last), and Guard soaks the first blows until it runs out, as it
 * did in the engine. The blow that crosses zero carries the skull.
 */
export const splitIntoBlows = (hit: Hit, strikes: number, startingHp = hit.amount): Hit[] => {
  if (strikes <= 1) return [hit];
  const total = hit.amount + hit.blocked;
  const perBlow = Math.floor(total / strikes);
  let guardLeft = hit.blocked;
  let hp = startingHp;
  // Armor soaks the same off every blow (any remainder on the last).
  const armored = hit.armored ?? 0;
  const armorPerBlow = Math.floor(armored / strikes);
  return Array.from({ length: strikes }, (_, blow) => {
    const isLast = blow === strikes - 1;
    const damage = isLast ? total - perBlow * (strikes - 1) : perBlow;
    const blocked = Math.min(guardLeft, damage);
    guardLeft -= blocked;
    const isKill = hit.isKill === true && hp > 0 && damage - blocked >= hp;
    hp -= damage - blocked;
    return {
      ...hit,
      grazes: blow < (hit.grazes ?? 0) ? 1 : 0,
      amount: damage - blocked,
      blocked,
      armored: isLast ? armored - armorPerBlow * (strikes - 1) : armorPerBlow,
      isKill,
    };
  });
};

/** What a hero gained between two looks (heal, Guard, Wrath). */
const gainsBetween = (
  before: Pick<HeroLook, 'hp' | 'guard' | 'wrath'>,
  after: Pick<HeroLook, 'hp' | 'guard' | 'wrath'>
): Hit[] => {
  const gains: [PopKind, number][] = [
    ['heal', after.hp - before.hp],
    ['guard', after.guard - before.guard],
    ['wrath', after.wrath - before.wrath],
  ];
  return gains
    .filter(([, amount]) => amount > 0)
    .map(([kind, amount]) => ({ kind, amount, blocked: 0 }));
};

/** What debuff pops read from a unit: its debuffs, Shock bursts, Bleed bites. */
type DebuffLook = Record<DebuffKind, number> & {
  shockBursts: number;
  shockDamageTaken: number;
  cleanseCasts: number;
  dispelCasts: number;
  disruptCasts: number;
  bleedTaken: number;
  hexDamageTaken: number;
  burnDamageTaken: number;
  poisonDamageTaken: number;
  frostShatterDamageTaken: number;
};

/** A unit's debuffs and burst/bite counts, for debuffsBetween. */
const debuffLookOf = (unit: Combatant): DebuffLook => ({
  ...unit.statuses,
  shockBursts: unit.shockBursts ?? 0,
  shockDamageTaken: unit.shockDamageTaken ?? 0,
  cleanseCasts: unit.cleanseCasts ?? 0,
  dispelCasts: unit.dispelCasts ?? 0,
  disruptCasts: unit.disruptCasts ?? 0,
  bleedTaken: unit.bleedTaken ?? 0,
  hexDamageTaken: unit.hexDamageTaken ?? 0,
  burnDamageTaken: unit.burnDamageTaken ?? 0,
  poisonDamageTaken: unit.poisonDamageTaken ?? 0,
  frostShatterDamageTaken: unit.frostShatterDamageTaken ?? 0,
});

/**
 * Pops whose damage the engine lands inside a hit but which show as
 * their own number (in their status colour): taken out of the hit.
 */
const SPLIT_POPS: ReadonlySet<PopKind> = new Set(['shockBurst', 'bleedBite', 'frostShatter', 'hpPayment']);

/** True for a pop that shows damage split out of a hit (see SPLIT_POPS). */
const isSplitPop = (pop: Hit): boolean => SPLIT_POPS.has(pop.kind) || (pop.kind === 'hit' && pop.tick !== undefined);

/**
 * Debuffs laid on between two looks, plus a Shock that went off (the
 * engine counted a burst): effect only, no number.
 */
const debuffsBetween = (before: DebuffLook, after: DebuffLook): Hit[] => {
  const poisonDamage = after.poisonDamageTaken - before.poisonDamageTaken;
  const laid: Hit[] = DEBUFFS.filter(kind => (kind !== 'poison' || poisonDamage <= 0) &&
    (kind !== 'hex' || before.hex === 0)).map((kind) => ({
    kind,
    amount: after[kind] - before[kind],
    blocked: 0,
    isQuiet: true,
    ...(kind === 'shock' && { shockStacks: after.shock }),
  })).filter((debuff) => debuff.amount > 0);
  if (after.cleanseCasts > before.cleanseCasts) laid.push({ kind: 'cleanse', amount: 0, blocked: 0, isQuiet: true });
  if (after.dispelCasts > before.dispelCasts) laid.push({ kind: 'dispel', amount: 0, blocked: 0, isQuiet: true });
  if (after.disruptCasts > before.disruptCasts) laid.push({ kind: 'disrupt', amount: 0, blocked: 0, isQuiet: true });
  const burst = shockBurstBetween(before, after);
  const bite = bleedBiteBetween(before, after);
  const hexDamage = after.hexDamageTaken - before.hexDamageTaken;
  const hex: Hit[] = hexDamage > 0 ? [{ kind: 'hit', amount: hexDamage, blocked: 0, tick: 'hex' }] : [];
  const burnDamage = after.burnDamageTaken - before.burnDamageTaken;
  const burn: Hit[] = burnDamage > 0 ? [{ kind: 'hit', amount: burnDamage, blocked: 0, tick: 'burn' }] : [];
  const poison: Hit[] = poisonDamage > 0 ? [{ kind: 'hit', amount: poisonDamage, blocked: 0, tick: 'poison' }] : [];
  const shatterDamage = after.frostShatterDamageTaken - before.frostShatterDamageTaken;
  const shatter: Hit[] = shatterDamage > 0 ? [{ kind: 'frostShatter', amount: shatterDamage, blocked: 0 }] : [];
  return [...laid, ...(burst ? [burst] : []), ...(bite ? [bite] : []), ...hex, ...burn, ...poison, ...shatter];
};

/** HP Bleed cost between two looks, as its own number (null for none). */
const bleedBiteBetween = (
  before: Pick<DebuffLook, 'bleedTaken'>,
  after: Pick<DebuffLook, 'bleedTaken'>
): Hit | null => {
  const amount = after.bleedTaken - before.bleedTaken;
  return amount > 0 ? { kind: 'bleedBite', amount, blocked: 0 } : null;
};

/**
 * A Shock that went off between two looks: its damage as its own number,
 * in the Shock colour. Only the engine's burst count says so, since
 * Shock also reaches 0 by fading after an action (no burst, no damage).
 */
const shockBurstBetween = (
  before: Pick<DebuffLook, 'shockBursts' | 'shockDamageTaken' | 'shock'>,
  after: Pick<DebuffLook, 'shockBursts' | 'shockDamageTaken'>
): Hit | null =>
  after.shockBursts > before.shockBursts
    ? {
        kind: 'shockBurst',
        amount: after.shockDamageTaken - before.shockDamageTaken,
        shockStacks: before.shock,
        blocked: 0,
        isQuiet: after.shockDamageTaken === before.shockDamageTaken,
      }
    : null;

/**
 * The hit with split pops' damage (a Shock burst, a Bleed bite) taken
 * out, since each shows as its own number (the engine lands them in the
 * same step). Null when nothing is left.
 */
const withoutSplits = (hit: Hit | null, splits: Hit[], startingHp: number): Hit | null => {
  if (!hit || splits.length === 0) return hit;
  const split = splits.reduce((sum, pop) => sum + pop.amount, 0);
  const amount = Math.max(0, hit.amount - split);
  let hp = startingHp - amount;
  for (const pop of splits) {
    pop.isKill = !!hit.isKill && hp > 0 && pop.amount >= hp;
    hp -= pop.amount;
  }
  return amount > 0 || hit.blocked > 0 || (hit.armored ?? 0) > 0
    ? { ...hit, amount, isKill: !!hit.isKill && amount >= startingHp }
    : null;
};

/** How far down a hero's drawn box its hits land (0 top, 1 feet). */
const BODY_FOCUS_Y = 0.58;

export const afflictionPointOf = (uid: number, heightShare = .5): Point | null => {
  const box = document.querySelector(`[${HERO_AFFLICTION_BOX_ATTR}="${uid}"]`);
  const rect = box?.getBoundingClientRect();
  return rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height * heightShare } : null;
};

/** Capture the top center of this enemy's health shield, independent of its sprite. */
export const healthPointOf = (uid: number): Point | null => {
  const rect = document.querySelector(`[data-enemy-health-uid="${uid}"]`)?.getBoundingClientRect();
  return rect?.width ? { x: rect.left + rect.width / 2, y: rect.top } : null;
};

/** Text that belongs at the target's HP, rather than on the point of impact. */
export const healthOutcomeOf = (hit: Pick<Hit, 'kind' | 'grazes' | 'isQuiet' | 'isParry'>) => {
  if (hit.isQuiet) return undefined;
  if (hit.isParry) return 'Parried';
  if (hit.kind === 'miss' || hit.kind === 'dodge') return 'Miss';
  if ((hit.grazes ?? 0) > 0) return 'Graze';
  return undefined;
};

/** The middle of a hero's drawn body, or null if it is not on screen. */
export const bodyPointOf = (uid: number, strikeIndex?: number): Point | null => {
  const body = document.querySelector(
    `[${HERO_UID_ATTR}="${uid}"] [${HERO_ANCHOR_ATTR}]`
  );
  if (!body) return null;
  const rect = body.getBoundingClientRect();
  // A golden-angle step separates consecutive strikes across the torso.
  const angle = ((uid + (strikeIndex ?? 0)) * 137.5 * Math.PI) / 180;
  const dx = strikeIndex === undefined ? 0 : Math.cos(angle) * rect.width * 0.18;
  const dy = strikeIndex === undefined ? 0 : Math.sin(angle) * rect.height * 0.16;
  return {
    x: rect.left + rect.width / 2 + dx,
    y: rect.top + rect.height * BODY_FOCUS_Y + dy,
  };
};

/** Snapshots every hero, keeping the last known point of fallen ones. */
const lookAt = (
  heroes: readonly HeroUnit[],
  before: ReadonlyMap<number, HeroLook>
): Map<number, HeroLook> =>
  new Map(
    heroes.map((unit) => [
      unit.uid,
      {
        hp: unit.hp,
        guard: unit.guard,
        damageTaken: unit.damageTaken,
        criticalHitsTaken: unit.criticalHitsTaken ?? 0,
        grazesTaken: unit.grazesTaken ?? 0,
        dodgedHits: unit.dodgedHits ?? 0,
        parryBlocks: unit.parryBlocks ?? 0,
        missedShots: unit.missedShots ?? 0,
        armorSoaked: unit.armorSoaked ?? 0,
        wrath: unit.statuses.wrath,
        hex: unit.statuses.hex,
        poison: unit.statuses.poison,
        burn: unit.statuses.burn,
        frost: unit.statuses.frost,
        shock: unit.statuses.shock,
        bleed: unit.statuses.bleed,
        weaken: unit.statuses.weaken,
        vex: unit.statuses.vex,
        enfeeble: unit.statuses.enfeeble,
        shockBursts: unit.shockBursts ?? 0,
        shockDamageTaken: unit.shockDamageTaken ?? 0,
        cleanseCasts: unit.cleanseCasts ?? 0,
        dispelCasts: unit.dispelCasts ?? 0,
        disruptCasts: unit.disruptCasts ?? 0,
        bleedTaken: unit.bleedTaken ?? 0,
        hexDamageTaken: unit.hexDamageTaken ?? 0,
        burnDamageTaken: unit.burnDamageTaken ?? 0,
        poisonDamageTaken: unit.poisonDamageTaken ?? 0,
        frostShatterDamageTaken: unit.frostShatterDamageTaken ?? 0,
        point: bodyPointOf(unit.uid) ?? before.get(unit.uid)?.point ?? null,
      },
    ])
  );

/**
 * Hero pops since the last look: hits, and on the heroes' turn what
 * their moves gave them. Removed heroes use the final counters recorded by the engine.
 */
const heroPopsSince = (
  before: ReadonlyMap<number, HeroLook>,
  heroes: readonly HeroUnit[],
  countsBlocked: boolean,
  isHeroTurn: boolean,
  source: CardType | undefined,
  element: MagicElement | undefined,
  edge: MeleeEdge | undefined,
  strikeIndex: number,
  knockbackImpact?: readonly number[],
  cardFx?: CardPopFx
): Omit<HitPop, 'id' | 'typical'>[] =>
  [...before].flatMap(([uid, old]) => {
    const unit = heroes.find((hero) => hero.uid === uid);
    if (!unit) return [];
    const now = {
          hp: unit.hp,
          guard: unit.guard,
          damageTaken: unit.damageTaken,
          criticalHitsTaken: unit.criticalHitsTaken ?? 0,
        grazesTaken: unit.grazesTaken ?? 0,
        dodgedHits: unit.dodgedHits ?? 0,
        parryBlocks: unit.parryBlocks ?? 0,
          missedShots: unit.missedShots ?? 0,
          armorSoaked: unit.armorSoaked ?? 0,
          wrath: unit.statuses.wrath,
          hex: unit.statuses.hex,
          poison: unit.statuses.poison,
          burn: unit.statuses.burn,
          frost: unit.statuses.frost,
          shock: unit.statuses.shock,
          bleed: unit.statuses.bleed,
          weaken: unit.statuses.weaken,
          vex: unit.statuses.vex,
          enfeeble: unit.statuses.enfeeble,
          shockBursts: unit.shockBursts ?? 0,
        shockDamageTaken: unit.shockDamageTaken ?? 0,
        cleanseCasts: unit.cleanseCasts ?? 0,
        dispelCasts: unit.dispelCasts ?? 0,
        disruptCasts: unit.disruptCasts ?? 0,
          bleedTaken: unit.bleedTaken ?? 0,
          hexDamageTaken: unit.hexDamageTaken ?? 0,
          burnDamageTaken: unit.burnDamageTaken ?? 0,
          poisonDamageTaken: unit.poisonDamageTaken ?? 0,
        frostShatterDamageTaken: unit.frostShatterDamageTaken ?? 0,
        };
    const debuffs = debuffsBetween(old, now);
    if (!isHeroTurn && cardFx?.amplifiesShock && old.shock > 0) {
      const amplified = debuffs.find(pop => pop.kind === 'shock');
      if (amplified) amplified.amplifiedShock = now.shock;
    }
    const splits = debuffs.filter(isSplitPop);
    const found = withoutSplits(hitBetween(old, now, countsBlocked), splits, old.hp);
    const hit = found ? { ...found, source, element, edge } : null;
    const gains = isHeroTurn ? gainsBetween(old, now) : [];
    const misses = missesBetween(old, now);
    const dodges = dodgesBetween(old, now);
    // Only measure the DOM for units that actually show feedback this beat.
    if (!hit && !misses.length && !dodges.length && !gains.length && !debuffs.length) return [];
    const centered = (element === 'lightning' && hit && !hit.tick) || debuffs.some(pop => pop.kind === 'shockBurst')
      ? afflictionPointOf(uid) : null;
    const point = centered ?? bodyPointOf(uid, hit && !isHeroTurn ? strikeIndex : undefined)
      ?? old.point ?? (!isHeroTurn ? cardFx?.meteorPoints?.get(uid) : undefined);
    if (!point) return [];
    const body = hit && knockbackImpact?.includes(uid)
      ? document.querySelector(`[data-hero-uid="${uid}"] [data-hero-visual-box]`)?.getBoundingClientRect()
      : undefined;
    const debrisPoint = body ? { x: body.left + body.width / 2, y: body.bottom } : undefined;
    const isFireCast = !isHeroTurn && source === 'magic' && element === 'fire' && !cardFx?.centralFire;
    const isMeteor = isFireCast && !!cardFx?.areaFire;
    const burnApplied = now.burn > old.burn;
    const contact = isFireCast
      ? fireContactPop(hit, debuffs, isMeteor ? [...misses, ...dodges] : [], !!cardFx?.burnOnlyFire && burnApplied)
      : undefined;
    const fireHit = contact ?? debuffs.find(isBurnKill);
    const fireStyle = contact ? (isMeteor ? 'meteor' : 'burst') : 'ground';
    const firePoint = fireHit && (fireStyle === 'meteor'
      ? cardFx?.meteorPoints?.get(uid) ?? afflictionPointOf(uid, 1) ?? old.point ?? point
      : fireStyle === 'ground' ? afflictionPointOf(uid, 1) ?? old.point ?? point
        : point);
    const fireStacks = fireStyle === 'ground' ? old.burn : Math.max(1, now.burn);
    return [...(hit ? [hit] : []), ...misses, ...dodges, ...gains, ...debuffs].map(
      (pop) => ({
        ...pop,
        uid,
        ...(healthOutcomeOf(pop) && { healthPoint: healthPointOf(uid) ?? point }),
        point: pop.kind === 'shock' || pop.kind === 'shockBurst' || pop.kind === 'disrupt' ? afflictionPointOf(uid) ?? point : point,
        ...(pop === fireHit && firePoint && { firePoint, fireStacks, fireStyle, compactFire: isMeteor && !!cardFx?.compactFire, barrelBlast: isMeteor && !!cardFx?.barrelBlast }),
        ...(pop === hit && debrisPoint && { debrisPoint }),
      })
    );
  });

// --- LIGHT PILLAR REVEAL ---
/** A Magic damage hit (not a status tick): the hits a light pillar answers. */
export const isPillarSpellHit = (pop: Pick<Hit, 'kind' | 'tick' | 'source'>) => pop.kind === 'hit' && !pop.tick && pop.source === 'magic';

/** Holds each pillar spell hit's number until its laser lands, target by target in hit order. */
const withPillarReveal = <T extends Hit & { uid: number }>(hits: T[], cardFx: CardPopFx | undefined): T[] => {
  const mode = cardFx?.lightPillar;
  if (!mode) return hits;
  const order = [...new Set(hits.filter(isPillarSpellHit).map(hit => hit.uid))];
  return hits.map(hit => isPillarSpellHit(hit)
    ? { ...hit, revealDelayMs: pillarStrikeOf(order.indexOf(hit.uid), mode, cardFx.channelHeat) } : hit);
};

// --- SHARED HOOK ---
/**
 * A list of pops that each remove themselves after HIT_POP_MS. Each is
 * stamped with the typical hit from `history`, then its damage is
 * recorded there for the pops that follow.
 */
const usePopQueue = <T extends Hit & { uid?: number }>(history: HitHistory) => {
  const [pops, setPops] = useState<(T & { id: number; typical: number; labelSlot: number })[]>([]);
  const clustersRef = useRef(new Map<number, { at: number; slot: number }>());
  const nextIdRef = useRef(0);

  /** Shows new pops; each leaves on its own timer. */
  const add = useCallback(
    (fresh: readonly T[]) => {
      const typical = history.typical();
      const now = performance.now();
      const clusters = clustersRef.current;
      for (const [group, last] of clusters) {
        if (now - last.at >= POP_CLUSTER_MS) clusters.delete(group);
      }
      const keyed = fresh.map((pop) => {
        const group = pop.uid ?? -1;
        const labelSlot = pop.isQuiet ? 0 : (clusters.get(group)?.slot ?? -1) + 1;
        if (!pop.isQuiet) clusters.set(group, { at: now, slot: labelSlot });
        return { ...pop, id: nextIdRef.current++, typical, labelSlot };
      });
      history.record(
        fresh
          .filter((pop) => pop.kind === 'hit')
          .map((pop) => pop.amount + pop.blocked)
      );
      setPops((current) => [...current, ...keyed]);
      const ids = keyed.map((pop) => pop.id);
      // No cleanup on purpose: a newer hit must not cancel this removal.
      window.setTimeout(
        () =>
          setPops((current) => current.filter((pop) => !ids.includes(pop.id))),
        HIT_POP_MS + POP_LABEL_MAX_DELAY_MS + Math.max(0, ...fresh.map(pop => pop.revealDelayMs ?? 0))
      );
    },
    [history]
  );

  return [pops, add] as const;
};

// --- HOOKS ---
/**
 * The numbers to show over heroes right now. `isHeroTurn` is true
 * while the heroes' turn plays out: their guard fading then is not a
 * block, and what their moves give them (heal, Guard, Wrath) pops.
 * `cardType` is the type of the card you played last, which colours
 * its hits (`element`, a Magic card's, shapes its bursts; `edge`, a
 * Melee card's, picks slice or thud); on the heroes' turn the only harm to them is Hex ticking,
 * so those hits take the Curse colour.
 */
export const useHitPops = (
  heroes: readonly HeroUnit[],
  turn: number,
  isHeroTurn: boolean,
  cardType: CardType | undefined,
  element: MagicElement | undefined,
  edge: MeleeEdge | undefined,
  history: HitHistory,
  strikeIndex: number,
  fallen: readonly HeroUnit[],
  knockbackImpact?: readonly number[],
  cardFx?: CardPopFx,
  fieldExplosions?: readonly FieldExplosion[]
): HitPop[] => {
  const [pops, add] = usePopQueue<Omit<HitPop, 'id' | 'typical'>>(history);
  const lastLookRef = useRef(new Map<number, HeroLook>());
  const lastTurnRef = useRef(turn);
  const lastExplosions = useRef(fieldExplosions);

  // HERO CHANGES -> NEW POPS
  useEffect(() => {
    const countsBlocked = lastTurnRef.current === turn && !isHeroTurn;
    const blastTargets = new Set(newBlastTargets(lastExplosions.current, fieldExplosions));
    const iceTargets = new Set([
      ...newBlastTargets(lastExplosions.current, fieldExplosions, 'iceGolem'),
      ...newBlastTargets(lastExplosions.current, fieldExplosions, 'cryobomb'),
    ]);
    const trapTargets = new Set(newBlastTargets(lastExplosions.current, fieldExplosions, 'trap'));
    lastExplosions.current = fieldExplosions;
    const hits = heroPopsSince(
      lastLookRef.current,
      [...heroes, ...fallen],
      countsBlocked,
      isHeroTurn,
      isHeroTurn ? 'curse' : cardType,
      isHeroTurn ? undefined : element,
      isHeroTurn ? undefined : edge,
      strikeIndex,
      knockbackImpact,
      cardFx
    ).map<Omit<HitPop, 'id' | 'typical'>>(pop => pop.kind === 'hit' && !pop.tick && blastTargets.has(pop.uid)
      ? { ...pop, source: undefined, edge: undefined, element: undefined, isBarrelBlast: true }
      : pop.kind === 'hit' && !pop.tick && iceTargets.has(pop.uid)
        ? { ...pop, source: 'magic', edge: undefined, element: 'ice' }
        : pop.kind === 'hit' && !pop.tick && trapTargets.has(pop.uid)
          ? { ...pop, source: 'utility', edge: undefined, element: undefined } : pop)
      // COUNTER FEEDBACK: on the heroes' own turn a direct (non-tick) hit on a hero is the villain's
      // Thorns/Retaliate/Reflect biting back, so it also sparks in the Thorns colour (Sam, 2026-12-08).
      .flatMap(pop => isHeroTurn && pop.kind === 'hit' && !pop.tick && pop.amount > 0
        ? [pop, { ...pop, kind: 'thorns' as const, amount: 0, blocked: 0, isQuiet: true }] : [pop]);
    lastLookRef.current = lookAt(heroes, lastLookRef.current);
    lastTurnRef.current = turn;
    if (hits.length > 0) add(isHeroTurn ? hits : withPillarReveal(hits, cardFx));
  }, [heroes, turn, isHeroTurn, cardType, element, edge, strikeIndex, fallen, knockbackImpact, cardFx, fieldExplosions, add]);

  return pops;
};

/**
 * What the villain gained between two looks: HP healed ("+N"), buffs
 * and Wrath, plus Guard (quiet: Guard has its own "+N" pop by the
 * Guard chip).
 */
const villainGainsBetween = (before: Combatant, after: Combatant): Hit[] => {
  const buffs = VILLAIN_GAINS.map((kind) => ({
    kind,
    amount: kind === 'protection' && (after.statuses[kind] > before.statuses[kind] ||
      (after.cardProtectionCasts ?? 0) > (before.cardProtectionCasts ?? 0))
      ? after.statuses[kind] : after.statuses[kind] - before.statuses[kind],
    blocked: 0,
  }));
  const guard = {
    kind: 'guard' as const,
    amount: after.guard - before.guard,
    blocked: 0,
    isQuiet: true,
  };
  // Consume Curses shows its heal even at full HP (the Hex it drew out).
  const consumeHealed = (after.consumeHeals ?? 0) > (before.consumeHeals ?? 0) ? after.lastConsumeHeal ?? 0 : 0;
  const healed = {
    kind: 'heal' as const,
    amount: Math.max(after.hp - before.hp, consumeHealed),
    blocked: 0,
  };
  return [healed, ...buffs, guard].filter((gain) => gain.amount > 0);
};

/**
 * The numbers to show over the villain right now: hits taken, "+N" for
 * HP healed and every buff or Wrath gained, and quiet pops for Guard
 * and debuffs.
 * `source` is how the hero attack landing now lands (Melee, Range or
 * Magic), which colours the hit; null for untyped harm such as Hex.
 */
export const usePlayerHits = (
  player: Combatant,
  turn: number,
  source: CardType | null,
  history: HitHistory,
  strikes = 1,
  element?: MagicElement,
  edge?: MeleeEdge,
  impactDelay = 0,
  bossImpact?: Cue,
  heavenGate?: HeavenVolley,
  skyChargeBeat?: -1 | 0 | 1 | 2,
  raptureBeat?: number
): { pops: PlayerHitPop[]; health: Health } => {
  const [pops, add] = usePopQueue<Hit>(history);
  const [health, setHealth] = useState<Health>({ hp: player.hp, maxHp: player.maxHp });
  const lastRef = useRef({ player, turn });
  const impactTimers = useRef(new Set<number>());
  useEffect(() => {
    const timers = impactTimers.current;
    return () => { timers.forEach(id => window.clearTimeout(id)); timers.clear(); };
  }, []);

  // VILLAIN CHANGES -> NEW POPS (a multi-hit pops once per blow)
  useEffect(() => {
    const last = lastRef.current;
    const allDebuffs = debuffsBetween(
      debuffLookOf(last.player),
      debuffLookOf(player)
    );
    const paidHp = Math.max(0, (player.hpPaid ?? 0) - (last.player.hpPaid ?? 0));
    const splits = allDebuffs.filter(isSplitPop);
    if (paidHp > 0) splits.unshift({ kind: 'hpPayment', amount: paidHp, blocked: 0 });
    const debuffs = allDebuffs.filter((pop) => !isSplitPop(pop));
    const found = withoutSplits(
      hitBetween(last.player, player, last.turn === turn),
      splits, last.player.hp
    );
    const [firstBlow, ...laterBlows] = found
      ? splitIntoBlows({ ...found, source: source ?? undefined, element, edge,
        heavenGate: heavenGate && heavenGate.index >= 0 ? heavenGate : undefined,
        skyChargeBeat: skyChargeBeat === -1 ? undefined : skyChargeBeat, raptureBeat }, strikes, last.player.hp)
      : [];
    const gains = villainGainsBetween(last.player, player);
    const misses = missesBetween(last.player, player);
    const dodges = dodgesBetween(last.player, player);
    lastRef.current = { player, turn };
    const fresh = [
      ...(firstBlow ? [bossImpact ? { ...firstBlow, bossImpact } : firstBlow] : []),
      ...misses,
      ...dodges,
      ...gains,
      ...debuffs,
    ];
    // Keep incoming projectile hit visuals and their cues on the same beat.
    // Each queued impact survives subsequent turns but not teardown.
    const batches = new Map<number, Hit[]>();
    const collect = (hits: Hit[], delay: number) => {
      if (hits.length) batches.set(delay, [...(batches.get(delay) ?? []), ...hits]);
    };
    collect(fresh, impactDelay);
    laterBlows.forEach((blow, index) => collect([blow], impactDelay + (index + 1) * BLOW_STAGGER_MS));
    let precedingDamage = found?.amount ?? 0;
    const splitPops = splits.map(pop => {
      const prior = precedingDamage;
      precedingDamage += pop.amount;
      if (pop.kind === 'bleedBite') return { ...pop, bleedSpan: healthLossSpan(last.player, player, pop.amount, prior) };
      if (pop.kind === 'shockBurst' || pop.tick === 'hex') {
        const span = healthLossSpan(last.player, player, pop.amount, prior);
        return pop.kind === 'shockBurst' ? { ...pop, shockSpan: span } : { ...pop, hexSpan: span };
      }
      return pop.tick === 'burn' && raptureBeat !== undefined && raptureBeat >= 0 ? { ...pop, raptureBeat } : pop;
    });
    collect(splitPops, impactDelay + laterBlows.length * BLOW_STAGGER_MS);
    const hpDamageOf = (hit: Hit) => hit.kind === 'hit' || isSplitPop(hit) ? hit.amount : 0;
    const beats = [...batches].map(([delay, hits]) => ({ delay, damage: hits.reduce((total, hit) =>
      total + hpDamageOf(hit), 0) }));
    const changes = healthImpacts(last.player, player, beats.length ? beats : [{ delay: impactDelay, damage: 0 }]);
    for (const change of changes) if (!batches.has(change.delay)) batches.set(change.delay, []);
    const present = (hits: Hit[], impact?: HealthImpact) => {
      if (hits.length) {
        const fractions = damageFractions(hits.map(hpDamageOf), impact?.hpChange ?? 0, player.maxHp);
        add(hits.map((hit, index) => ({ ...hit, hpLossFraction: fractions[index] ?? 0 })));
      }
      // Retain the raw sum while effects overlap; clipping here can erase a heal
      // that was shown before a prior projectile reached its target.
      if (impact) setHealth(previous => ({
        maxHp: previous.maxHp + impact.maxChange, hp: previous.hp + impact.hpChange,
      }));
    };
    for (const [delay, hits] of batches) {
      const impact = changes.find(change => change.delay === delay);
      if (!delay) { present(hits, impact); continue; }
      const timers = impactTimers.current;
      const id = window.setTimeout(() => { timers.delete(id); present(hits, impact); }, delay);
      timers.add(id);
    }
  }, [player, turn, source, strikes, element, edge, impactDelay, bossImpact, heavenGate, skyChargeBeat, raptureBeat, add]);

  return { pops, health: { ...health, hp: Math.max(0, Math.min(health.maxHp, health.hp)) } };
};
