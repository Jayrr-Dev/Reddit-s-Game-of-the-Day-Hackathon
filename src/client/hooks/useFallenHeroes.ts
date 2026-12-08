import { TYRELL_ID } from '../../shared/game/tyrell';
import { TYRELL_DEFEAT_MS } from '../content/tyrellDefeatMotion';
// ===================================================================
// USE FALLEN HEROES
// The engine removes a hero the moment it dies, so it would just vanish.
// This hook keeps each fallen hero around as a "ghost" (its last known
// state, at 0 HP) while its death animation plays in its spot (longer
// for a boss). Ghosts are display only: no taps, no targeting.
// ===================================================================

import { useEffect, useRef, useState } from 'react';
import { newBlastTargets, type FieldExplosion } from '../../shared/game/fieldObjects';
import type { HeroUnit } from '../../shared/game/types';
import { isBoss } from '../content/heroLooks';
import { prefersReducedMotion } from '../lib/motion';
import { pillarStrikeOf, type LightPillarMode } from '../lib/lightPillar';

// --- CONSTANTS ---
/** How long a death plays (matches --animate-hero-death). */
export const HERO_DEATH_MS = 520;
/** How long a boss's death plays (matches --animate-boss-death). */
export const BOSS_DEATH_MS = 1800;
/** A short beat after the last death before reinforcements march in. */
const REINFORCEMENT_BREATH_MS = 140;
/**
 * The least time a cleared field holds before anything replaces it (the
 * next wave, horde or the victory screen), so a wipe reads as a moment.
 */
export const CLEARED_FIELD_HOLD_MS = 1400;
/**
 * The least time a cleared field holds before the next wave or horde marches
 * in. Shorter than the victory hold: the march-in and banner carry the beat.
 */
const NEXT_WAVE_HOLD_MS = 760;
/** Stand-in death length when the player asked for less motion. */
const REDUCED_MOTION_DEATH_MS = 200;
/** Let the blast's damage number read before the model starts to fall. */
const BLAST_DEATH_PAUSE_MS = 280;

// --- TYPES ---
type Fallen = {
  lastHeroes: readonly HeroUnit[];
  lastExplosions: readonly FieldExplosion[] | undefined;
  hitPause: HeroUnit[];
  /** Killed by a light pillar: standing at their last HP until its laser lands. */
  pillarPause: PillarPause[];
  ghosts: HeroUnit[];
};
/** A hero held up until its pillar strikes, then it falls. */
type PillarPause = { unit: HeroUnit; delayMs: number };
/** The light pillar the current spell drops, if any (see lib/lightPillar). */
export type PillarDrop = { mode: LightPillarMode; heat?: number | undefined };

// --- HELPERS ---
/** Heroes in `before` that are gone from `after`, at 0 HP. */
const newlyFallen = (
  before: readonly HeroUnit[],
  after: readonly HeroUnit[],
  actualFallen: readonly HeroUnit[] | undefined
): HeroUnit[] =>
  before
    .filter((unit) => !after.some((alive) => alive.uid === unit.uid))
    .map((unit) => {
      // A living Leo leaving with his fallen king is a retreat, not a death.
      const flees = 'artusPriest' in unit && unit.artusPriest === true && unit.hp > 0 &&
        before.some(king => king.heroId === 'holyKing' && king.uid === unit.summonerUid && !after.some(active => active.uid === king.uid)) &&
        !actualFallen?.some(slain => slain.uid === unit.uid);
      return { ...unit, hp: 0, guard: 0, ...(flees && { secretRetreat: true as const }) };
    });

/** How long one hero's death plays. */
const deathMsOf = (unit: HeroUnit): number =>
  isBoss(unit) ? BOSS_DEATH_MS : unit.heroId === TYRELL_ID ? TYRELL_DEFEAT_MS : HERO_DEATH_MS;

/**
 * DEATH HANDOFF
 * How long a cleared field waits before the next wave or horde arrives,
 * so every death plays out in full instead of overlapping the newcomers,
 * without a dead pause before the march-in.
 */
export const deathHandoffMs = (bossFell: boolean): number => {
  if (prefersReducedMotion()) return REDUCED_MOTION_DEATH_MS + REINFORCEMENT_BREATH_MS;
  const deathMs = bossFell ? BOSS_DEATH_MS : HERO_DEATH_MS;
  return Math.max(NEXT_WAVE_HOLD_MS, deathMs + REINFORCEMENT_BREATH_MS);
};

/**
 * PILLAR ORDER
 * When each fallen hero's laser lands. Lasers strike hit heroes in the
 * order their numbers pop (useHitPops): survivors first, then the fallen.
 */
const pillarPausesOf = (before: readonly HeroUnit[], after: readonly HeroUnit[], dead: readonly HeroUnit[], pillar: PillarDrop): PillarPause[] => {
  const struck = after.filter(unit => (before.find(prior => prior.uid === unit.uid)?.hp ?? unit.hp) > unit.hp).map(unit => unit.uid);
  const order = [...struck, ...dead.map(unit => unit.uid)];
  return dead.map(unit => ({
    // Keep its last HP so the bar drops with the laser, not before it.
    unit: before.find(prior => prior.uid === unit.uid) ?? unit,
    delayMs: pillarStrikeOf(order.indexOf(unit.uid), pillar.mode, pillar.heat),
  }));
};

// --- HOOK ---
/** Returns the heroes whose death animation is playing right now. */
export const useFallenHeroes = (heroes: readonly HeroUnit[], explosions?: readonly FieldExplosion[], pillar?: PillarDrop, actualFallen?: readonly HeroUnit[]) => {
  const [fallen, setFallen] = useState<Fallen>({
    lastHeroes: heroes,
    lastExplosions: explosions,
    hitPause: [],
    pillarPause: [],
    ghosts: [],
  });

  // The horde changed: add ghosts now ("adjust state while rendering"),
  // so the hero never blinks out for a frame before its ghost appears.
  let current = fallen;
  if (fallen.lastHeroes !== heroes || fallen.lastExplosions !== explosions) {
    const dead = newlyFallen(fallen.lastHeroes, heroes, actualFallen);
    const blastTargets = new Set([
      ...newBlastTargets(fallen.lastExplosions, explosions),
      ...newBlastTargets(fallen.lastExplosions, explosions, 'iceGolem'),
      ...newBlastTargets(fallen.lastExplosions, explosions, 'cryobomb'),
      ...newBlastTargets(fallen.lastExplosions, explosions, 'trap'),
    ]);
    const leoRetreat = (unit: HeroUnit) => unit.secretRetreat && 'artusPriest' in unit && unit.artusPriest === true;
    const retreats = dead.filter(leoRetreat);
    const pausedByBlast = dead.filter(unit => !leoRetreat(unit) && blastTargets.has(unit.uid));
    const unblasted = dead.filter(unit => !leoRetreat(unit) && !blastTargets.has(unit.uid));
    // A light pillar kill waits for its laser before the death plays.
    const pausedByPillar = pillar && !prefersReducedMotion() ? pillarPausesOf(fallen.lastHeroes, heroes, unblasted, pillar) : [];
    current = { lastHeroes: heroes, lastExplosions: explosions,
      hitPause: pausedByBlast.length ? [...fallen.hitPause, ...pausedByBlast] : fallen.hitPause,
      pillarPause: pausedByPillar.length ? [...fallen.pillarPause, ...pausedByPillar] : fallen.pillarPause,
      ghosts: [...fallen.ghosts, ...retreats, ...(pausedByPillar.length ? [] : unblasted)],
    };
    setFallen(current);
  }

  const paused = current.hitPause;
  useEffect(() => {
    if (!paused.length) return;
    const timer = window.setTimeout(() => setFallen(state => ({
      ...state, hitPause: [], ghosts: [...state.ghosts, ...state.hitPause],
    })), BLAST_DEATH_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [paused]);

  // PILLAR KILLS: each falls (becomes a ghost at 0 HP) as its laser lands.
  // Each paused hero gets one timer, kept across re-renders so a delay never restarts.
  const pillarPaused = current.pillarPause;
  const pillarTimers = useRef(new Map<number, number>());
  useEffect(() => {
    for (const { unit, delayMs } of pillarPaused) {
      if (pillarTimers.current.has(unit.uid)) continue;
      pillarTimers.current.set(unit.uid, window.setTimeout(() => {
        pillarTimers.current.delete(unit.uid);
        setFallen(state => ({
          ...state,
          pillarPause: state.pillarPause.filter(paused => paused.unit.uid !== unit.uid),
          ghosts: [...state.ghosts, { ...unit, hp: 0, guard: 0 }],
        }));
      }, delayMs));
    }
  }, [pillarPaused]);
  useEffect(() => {
    const timers = pillarTimers.current;
    return () => { timers.forEach(timer => window.clearTimeout(timer)); timers.clear(); };
  }, []);

  // EACH GHOST LEAVES WHEN ITS ANIMATION ENDS
  // (all at once, after the longest death among them)
  const ghostUids = current.ghosts.map((unit) => unit.uid).join(',');
  const longestDeathMs = Math.max(0, ...current.ghosts.map(deathMsOf));
  useEffect(() => {
    if (!ghostUids) return;
    const timer = window.setTimeout(
      () => setFallen((state) => ({ ...state, ghosts: [] })),
      longestDeathMs
    );
    return () => window.clearTimeout(timer);
  }, [ghostUids, longestDeathMs]);

  return { ghosts: current.ghosts, hitPause: [...current.hitPause, ...current.pillarPause.map(paused => paused.unit)] };
};
