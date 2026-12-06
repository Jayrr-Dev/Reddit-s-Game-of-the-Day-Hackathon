// ===================================================================
// USE CARD HITS
// Lets a multi-hit card land one hit at a time. The engine resolves a
// card in one go; playCardSteps() also returns the state after each
// hit, so this hook shows those beats a moment apart (each one pops its
// own number) and only then sends the real playCard action. A single
// hit that fells nobody goes straight through with no delay; one that
// fells a hero shows its beat first, so the full blow (overkill and
// all) pops before the hero leaves the field.
// ===================================================================

import { newCryobombs, type FieldExplosion } from '../../shared/game/fieldObjects';
import { CRYOBOMB_WINDUP_MS } from '../lib/cryobombMotion';
import { useCallback, useEffect, useState } from 'react';
import { getCard } from '../../shared/game/cards';
import { playCardSteps, repeatsRemaining } from '../../shared/game/combat';
import { rowDepth } from '../../shared/game/battlefield';
import { meteorDelayOf, meteorImpactBeats } from '../lib/meteorShower';
import { prefersReducedMotion } from '../lib/motion';
import { CLEARED_FIELD_HOLD_MS } from './useFallenHeroes';
import { didShockBurst, isDefeated } from '../../shared/game/combatant';
import type { PlayCardAction, RunAction } from '../../shared/game/run';
import type { CombatState } from '../../shared/game/types';

// --- TYPES ---
type Playback = {
  action: PlayCardAction;
  before: CombatState;
  /** The beats before the real result (that one comes from the commit). */
  beats: CombatState[];
  knockbackImpacts: ReadonlyMap<number, readonly number[]>;
  displacements: ReadonlySet<number>;
  index: number;
  cryobombsPriming: ReadonlyMap<number, readonly FieldExplosion[]>;
  isPriming: boolean;
  meteorCount: number;
  firstImpactAt: number;
  keepRepeatInHand: boolean;
};

// --- CONSTANTS ---
/** Gap between one hit landing and the next (ms). Quick, so it stays snappy. */
export const HIT_STAGGER_MS = 180;
/** A quick, distinct beat between chained bolts. */
const SHOCK_STAGGER_MS = 145;
/** Match the field's lane transition before the Knockback impact pops. */
const KNOCKBACK_SLIDE_MS = 500;

/** Leave the final damage number visible before the victory screen replaces combat. */
const isLastLethalBeat = ({ beats, index }: Playback): boolean => {
  const heroes = beats[index]?.heroes;
  return index === beats.length - 1 && !!heroes?.length && heroes.every(isDefeated);
};

/** True when the beat after this one sets off a hero's Shock (a chain link). */
const isShockNext = ({ beats, index }: Playback): boolean => {
  const now = beats[index];
  const next = beats[index + 1];
  if (!now || !next) return false;
  return next.heroes.some((unit) => {
    const old = now.heroes.find((hero) => hero.uid === unit.uid);
    return old !== undefined && didShockBurst(old, unit);
  });
};

/** A backward slide with damage on the next beat should finish before impact. */
const isKnockbackSlide = ({ beats, index }: Playback): boolean => {
  const before = beats[index - 1];
  const moved = beats[index];
  const impact = beats[index + 1];
  if (!before || !moved || !impact) return false;
  return moved.heroes.some(unit => {
    const old = before.heroes.find(hero => hero.uid === unit.uid);
    const next = impact.heroes.find(hero => hero.uid === unit.uid);
    return old && next && rowDepth(unit.row) > rowDepth(old.row) && unit.row === next.row &&
      (next.damageTaken > unit.damageTaken || next.guard < unit.guard);
  });
};

/** How long this beat holds before the next one (or the commit). */
const holdMsOf = (playback: Playback, hasFollowingWave: boolean): number => {
  const { beats, before, index, meteorCount } = playback;
  if (index + 1 < meteorCount) {
    // Share the launch clock with the projectile, instead of accumulating render delays.
    return Math.max(16, playback.firstImpactAt + meteorDelayOf(index + 1) - performance.now());
  }
  const prior = beats[index - 1] ?? before;
  const justPulled = beats[index + 1] && beats[index]?.heroes.some(unit =>
    prior.heroes.some(old => old.uid === unit.uid && rowDepth(unit.row) < rowDepth(old.row)));
  if ((justPulled || playback.displacements.has(index)) && !prefersReducedMotion()) return KNOCKBACK_SLIDE_MS;
  if (isLastLethalBeat(playback)) return hasFollowingWave ? HIT_STAGGER_MS : CLEARED_FIELD_HOLD_MS;
  if (isKnockbackSlide(playback) && !prefersReducedMotion()) return KNOCKBACK_SLIDE_MS;
  return isShockNext(playback) ? SHOCK_STAGGER_MS : HIT_STAGGER_MS;
};

// --- HOOK ---
/**
 * Returns the state to draw (a hit beat while one plays, else the real
 * state), whether hits are playing, and playCard() to start one.
 */
export const useCardHits = (
  combat: CombatState,
  onAction: (action: RunAction) => void,
  hasFollowingWave: boolean
) => {
  const [playback, setPlayback] = useState<Playback | null>(null);
  const beat = playback?.isPriming ? playback.beats[playback.index - 1] ?? playback.before : playback?.beats[playback.index];

  // NEXT HIT AFTER A BEAT; AFTER THE LAST ONE, COMMIT THE REAL PLAY
  useEffect(() => {
    if (!playback) return;
    const timer = window.setTimeout(() => {
      if (playback.isPriming) { setPlayback({ ...playback, isPriming: false }); return; }
      const isLast = playback.index >= playback.beats.length - 1;
      if (isLast) {
        onAction(playback.action);
        setPlayback(null);
        return;
      }
      const index = playback.index + 1;
      setPlayback({ ...playback, index, isPriming: playback.cryobombsPriming.has(index) });
    }, playback.isPriming ? CRYOBOMB_WINDUP_MS : holdMsOf(playback, hasFollowingWave));
    return () => window.clearTimeout(timer);
  }, [playback, onAction, hasFollowingWave]);

  /** Plays a card: hit by hit when it has several, otherwise at once. */
  const playCard = useCallback(
    (action: PlayCardAction, meteorOrder?: readonly number[], firstImpactAt = performance.now()) => {
      if (playback) return;
      const knockbackImpacts = new Map<number, readonly number[]>();
      const displacements = new Set<number>();
      const steps = playCardSteps(
        combat,
        action.handIndex,
        action.targetUid,
        action.targetUids,
        action.imbueIndex,
        (index, targets) => knockbackImpacts.set(index, targets),
        index => displacements.add(index)
      );
      const raw = steps.slice(0, -1);
      const final = steps.at(-1);
      const slot = action.handIndex;
      const card = combat.hand[slot];
      const copy = combat.copies?.hand[slot];
      const keepRepeatInHand = !!final && card !== undefined && getCard(card).repeatAfterPlay?.name === 'Repeat'
        && final.hand[slot] === card && final.copies?.hand[slot] === copy
        && repeatsRemaining(final, card, copy) === repeatsRemaining(combat, card, copy) - 1;
      if (final && newCryobombs((raw.at(-1) ?? combat).fieldExplosions, final.fieldExplosions).length) raw.push(final);
      const meteorBeats = meteorOrder && raw[0] ? meteorImpactBeats(combat, raw[0], meteorOrder) : [];
      const extra = Math.max(0, meteorBeats.length - 1);
      const beats = meteorBeats.length ? [...meteorBeats, ...raw.slice(1)] : raw;
      const fellsSomeone = beats.some((beat) =>
        beat.heroes.some((unit) => isDefeated(unit))
      );
      const cryobombsPriming = new Map<number, readonly FieldExplosion[]>();
      beats.forEach((beat, index) => {
        const fresh = newCryobombs((beats[index - 1] ?? combat).fieldExplosions, beat.fieldExplosions);
        if (fresh.length) cryobombsPriming.set(index, fresh);
      });
      if (beats.length <= 1 && !fellsSomeone && !displacements.size && !cryobombsPriming.size) {
        onAction(action);
        return;
      }
      setPlayback({
        action, before: combat, beats, index: 0, cryobombsPriming, isPriming: cryobombsPriming.has(0), meteorCount: meteorBeats.length, firstImpactAt, keepRepeatInHand,
        knockbackImpacts: extra ? new Map([...knockbackImpacts].map(([beat, targets]) => [beat + extra, targets])) : knockbackImpacts,
        displacements: extra ? new Set([...displacements].map(beat => beat + extra)) : displacements,
      });
    },
    [combat, playback, onAction]
  );

  return {
    shown: beat && playback?.keepRepeatInHand ? {
      ...beat,
      hand: playback.before.hand,
      handImbues: playback.before.handImbues,
      ...(playback.before.handFatigue && { handFatigue: playback.before.handFatigue }),
      ...(playback.before.copies && { copies: playback.before.copies }),
    } : beat ?? combat,
    cryobombsPriming: playback?.isPriming ? playback.cryobombsPriming.get(playback.index) : undefined,
    strikeIndex: playback?.index ?? 0,
    knockbackImpact: playback?.isPriming ? undefined : playback?.knockbackImpacts.get(playback.index),
    knockbackImpactNext: !!playback?.knockbackImpacts.has(playback.index + 1),
    isPlaying: playback !== null,
    playCard,
  } as const;
};
