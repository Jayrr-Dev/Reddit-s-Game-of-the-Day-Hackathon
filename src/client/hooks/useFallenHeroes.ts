// ===================================================================
// USE FALLEN HEROES
// The engine removes a hero the moment it dies, so it would just vanish.
// This hook keeps each fallen hero around as a "ghost" (its last known
// state, at 0 HP) while its death animation plays in its spot (longer
// for a boss). Ghosts are display only: no taps, no targeting.
// ===================================================================

import { useEffect, useState } from 'react';
import { newBlastTargets, type FieldExplosion } from '../../shared/game/fieldObjects';
import type { HeroUnit } from '../../shared/game/types';
import { isBoss } from '../content/heroLooks';
import { prefersReducedMotion } from '../lib/motion';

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
/** Stand-in death length when the player asked for less motion. */
const REDUCED_MOTION_DEATH_MS = 200;
/** Let the blast's damage number read before the model starts to fall. */
const BLAST_DEATH_PAUSE_MS = 280;

// --- TYPES ---
type Fallen = {
  lastHeroes: readonly HeroUnit[];
  lastExplosions: readonly FieldExplosion[] | undefined;
  hitPause: HeroUnit[];
  ghosts: HeroUnit[];
};

// --- HELPERS ---
/** Heroes in `before` that are gone from `after`, at 0 HP. */
const newlyFallen = (
  before: readonly HeroUnit[],
  after: readonly HeroUnit[]
): HeroUnit[] =>
  before
    .filter((unit) => !after.some((alive) => alive.uid === unit.uid))
    .map((unit) => ({ ...unit, hp: 0, guard: 0 }));

/** How long one hero's death plays. */
const deathMsOf = (unit: HeroUnit): number =>
  isBoss(unit) ? BOSS_DEATH_MS : HERO_DEATH_MS;

/**
 * DEATH HANDOFF
 * How long a cleared field waits before the next wave or horde arrives,
 * so every death plays out in full instead of overlapping the newcomers.
 */
export const deathHandoffMs = (bossFell: boolean): number => {
  if (prefersReducedMotion()) return REDUCED_MOTION_DEATH_MS + REINFORCEMENT_BREATH_MS;
  const deathMs = bossFell ? BOSS_DEATH_MS : HERO_DEATH_MS;
  return Math.max(CLEARED_FIELD_HOLD_MS, deathMs + REINFORCEMENT_BREATH_MS);
};

// --- HOOK ---
/** Returns the heroes whose death animation is playing right now. */
export const useFallenHeroes = (heroes: readonly HeroUnit[], explosions?: readonly FieldExplosion[]) => {
  const [fallen, setFallen] = useState<Fallen>({
    lastHeroes: heroes,
    lastExplosions: explosions,
    hitPause: [],
    ghosts: [],
  });

  // The horde changed: add ghosts now ("adjust state while rendering"),
  // so the hero never blinks out for a frame before its ghost appears.
  let current = fallen;
  if (fallen.lastHeroes !== heroes || fallen.lastExplosions !== explosions) {
    const dead = newlyFallen(fallen.lastHeroes, heroes);
    const blastTargets = new Set([
      ...newBlastTargets(fallen.lastExplosions, explosions),
      ...newBlastTargets(fallen.lastExplosions, explosions, 'iceGolem'),
      ...newBlastTargets(fallen.lastExplosions, explosions, 'cryobomb'),
      ...newBlastTargets(fallen.lastExplosions, explosions, 'trap'),
    ]);
    const pausedByBlast = dead.filter(unit => blastTargets.has(unit.uid));
    current = { lastHeroes: heroes, lastExplosions: explosions,
      hitPause: pausedByBlast.length ? [...fallen.hitPause, ...pausedByBlast] : fallen.hitPause,
      ghosts: [...fallen.ghosts, ...dead.filter(unit => !blastTargets.has(unit.uid))],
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

  return { ghosts: current.ghosts, hitPause: current.hitPause };
};
