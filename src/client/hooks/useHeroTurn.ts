// ===================================================================
// USE HERO TURN
// Plays the heroes' turn out one hero at a time. The engine resolves a
// whole turn at once; endTurnSteps() also returns every beat in
// between, so when you press End Turn this hook shows those beats in
// order, staggered: each hero starts its attack a moment after the one
// before, so attacks overlap but the speed order still reads. Only then
// does it send the real endTurn action. The final beat is exactly the
// state the engine (and the server's replay) ends on.
// ===================================================================

import { HELLS_DOMAIN, KEMOR_ASHFALL_LAND_MS, KEMOR_MOVES, RUTHLESS_SUN, RUTHLESS_SUN_REVEAL_MS, RUTHLESS_SUN_WINDUP_MS } from '../../shared/game/kemor';
import { YULAEL_ASCENT, YULAEL_BOSS_ID, YULAEL_CHARGE, YULAEL_VERDICT } from '../../shared/game/angelknightYulael';
import { yulaelAttackMs } from '../content/yulaelAttackMotion';
import { TYRELL_ID } from '../../shared/game/tyrell';
import { tyrellFootworkSide, tyrellClipMs, tyrellClipOf, type TyrellFootworkSide } from '../content/tyrellMotion';
import { STAG_CLAMP, WINTERFALL_BOSS_ID } from '../../shared/game/winterfallStag';
import { newCryobombs, type FieldExplosion } from '../../shared/game/fieldObjects';
import { CRYOBOMB_WINDUP_MS } from '../lib/cryobombMotion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ATTACK_MS, SWORD_FIRST_IMPACT_MS, TRANSFORMATION_MS } from '../content/cervielBladePoses';
import { endTurnSteps, sealedTurnsOf, waitLandingTargets, type TurnStep } from '../../shared/game/combat';
import { heroWeaponOf, MIKHAEL_RAPTURE_TRAVEL_MS, MIKHAEL_RAPTURE_PULSE_MS, MIKHAEL_RAPTURE_SKY_OPEN, MIKHAEL_RAPTURE_STAR_FLARE } from '../../shared/game/heroes';
import { HEAVEN_GATES_ELEMENT, gateFlightMs, gateImpactMs } from '../../shared/game/heavenGates';
import type { RunAction } from '../../shared/game/run';
import type { CombatState, HeroMove } from '../../shared/game/types';
import { regionalSpriteOf } from '../content/regionalSprites';
import { MIKHAEL_SWORD_DURATION_MS } from '../content/mikhaelMotion';
import { bossMoveCue, type Cue, type MoveMoment } from '../content/bossMoveCues';
import {
  humanoidLookOf,
  MELEE_SWINGS,
  wolfAttackOf,
  type HeroAction,
} from '../content/heroLooks';

import { CATACLYSM_CARD } from '../lib/meteorShower';
import { DEMON_ARROW_FALL_MS, demonArrowTarget, LASTING_IMPACT_MS, waitMotion, waitReleaseHoldMs } from '../lib/waitMotion';
import { COLOSSUS_CHARGE_MS } from '../content/colossusMotion';
import { HEX_SHOT_FLIGHT_MS } from '../lib/combatFx';
import { hexVolleyWaves, laysHex, type HexHit } from '../lib/hexVolley';
import type { CardId } from '../../shared/game/cards';
import { mammothApproachOf } from '../components/game/combat/mammothMotion';
import { RIO_THUNDERCRY } from '../../shared/game/rioThundercry';
import { RIO_THUNDERCRY_DURATION_MS, rioThundercryHold, type RioThundercryPhase } from '../content/rioThundercryMotion';
import { RIO_PROUD_CRY } from '../content/rioIntroCue';
import { ARTUS_EXECUTION_BEAT_MS, ARTUS_EXECUTION_NAME, ARTUS_EXECUTION_WINDUP_NAME, ARTUS_EXECUTION_WINDUP_MS } from '../content/artusExecutionMotion';
import { RIO_BOLT_IMPACT_MS, RIO_BOLT_TRAVEL_MS, RIO_CHARGE_APPROACH_MS, RIO_CHARGE_RECOVERY_MS, RIO_CIRCLES_OPEN_MS, type RioCharge } from '../lib/rioTwinMotion';

// --- TYPES ---
/** One beat of playback: an engine step, or a signature's charge-up. */
type Beat = TurnStep & { rioThundercry?: { phase: RioThundercryPhase; key: number }; tyrellPlayback?: { key: number; holdMs: number; footworkSide?: TyrellFootworkSide }; rioBoltLaunch?: true; rioChargeImpact?: RioCharge['side']; rioRepeatedHit?: true; mammothCharge?: boolean; cryobombsPriming?: readonly FieldExplosion[]; isCharge?: boolean; cervielVolleyKey?: number; impactCardId?: CardId; waitCast?: NonNullable<TurnStep['waitReleases']>[number] };
const MAMMOTH_CHARGE_MS = 440;

type Playback = { steps: Beat[]; index: number };

// --- CONSTANTS ---
/** Gap between one hero's attack starting and the next one's (ms). */
const HERO_STAGGER_MS = 200;
/** How long one attack animation runs (matches --animate-hero-lunge). */
export const HERO_ATTACK_MS = 560;
export const HERO_SHOT_RELEASE_MS = Math.round(HERO_ATTACK_MS * 0.57);
export const HERO_SHOT_FLIGHT_MS = 220;
/**
 * A signature move first charges up for this long (nothing lands yet),
 * then fires like any other move. Matches the halo charge in index.css.
 */
export const SIGNATURE_CHARGE_MS = 900;
/** Upkeep at the start is a quick beat. */
const QUIET_BEAT_MS = 150;
export const GOLEM_STEP_MS = 450;
const GOLEM_SETTLE_MS = 70;
export const GOLEM_WINDUP_MS = 290;
const BURN_UPKEEP_BEAT_MS = 460;
const LETHAL_BURN_BEAT_MS = 700;

// --- HELPERS ---

/** True when `next` is the first impact of a Hex card going off on its own. */
const startsHexVolley = (step: Beat | undefined, next: Beat | undefined): boolean =>
  !!next?.impactCardId && next.impactCardId !== step?.impactCardId && laysHex(next.impactCardId);

/** Each impact's cursed units for the Hex volley starting after beat `index`. */
const hexVolleyAfter = (steps: readonly Beat[], index: number): HexHit[][] => {
  const cardId = steps[index + 1]?.impactCardId;
  const run = steps.slice(index + 1);
  const end = run.findIndex((beat) => beat.impactCardId !== cardId);
  const impacts = (end === -1 ? run : run.slice(0, end)).map((beat) => beat.state);
  const before = steps[index]?.state;
  return before ? hexVolleyWaves(before, impacts) : [];
};

/**
 * How long to hold a beat before the next one. The last hero's beat
 * waits for its attack to finish before the new turn starts.
 */
const beatMs = (steps: readonly Beat[], index: number): number => {
  const step = steps[index];
  const next = steps[index + 1];
  const before = steps[index - 1];
  if (step?.rioThundercry) return step.rioThundercry.phase === 'impact' && !next && step.state.player.hp <= 0
    ? 1400 : rioThundercryHold(step.rioThundercry.phase);
  if (step?.tyrellPlayback) return step.tyrellPlayback.holdMs;
  if (step?.cryobombsPriming) return CRYOBOMB_WINDUP_MS;
  if (step?.rioAirCue?.kind === 'bolt') return step.rioBoltLaunch ? RIO_BOLT_TRAVEL_MS : RIO_BOLT_IMPACT_MS;
  if (step?.rioAirCue?.kind === 'charge') return RIO_CHARGE_APPROACH_MS;
  if (step?.rioChargeImpact) return RIO_CHARGE_RECOVERY_MS;
  if (step?.rioAirCue?.kind === 'lightning-reposition') return 1120;
  if (step?.rioAirCue?.kind === 'skies-open' || step?.rioAirCue?.kind === 'lightning-open') return RIO_CIRCLES_OPEN_MS;
  if (step?.waitCast) {
    const { spell, state } = step.waitCast;
    return waitReleaseHoldMs(spell.cardId, waitLandingTargets(state, spell).length, sealedTurnsOf(spell, state.turn));
  }
  if (next?.impactCardId === CATACLYSM_CARD && step?.impactCardId !== CATACLYSM_CARD) return waitMotion(CATACLYSM_CARD).flight;
  if (step?.impactCardId) return LASTING_IMPACT_MS;
  if (step?.isCharge && step.move?.name === RUTHLESS_SUN) {
    const sun = step.move.effects.find(effect => effect.kind === 'ruthlessSun');
    return RUTHLESS_SUN_WINDUP_MS + (sun?.power === 3 ? RUTHLESS_SUN_REVEAL_MS : 0);
  }
  if (step?.isCharge && step.move?.effects.some(effect => effect.kind === 'inertiaShatter')) return 440;
  if (step?.bowlingRollBeat === 'tuck') return 220;
  if (step?.bowlingRollBeat === 'roll') return 510;
  // One long beam; the last pulse pushes the player before its light dies away.
  if (step?.judgmentBeat === MIKHAEL_RAPTURE_STAR_FLARE) return 520;
  if (step?.judgmentBeat === MIKHAEL_RAPTURE_SKY_OPEN) return MIKHAEL_RAPTURE_TRAVEL_MS;
  if (step?.judgmentBeat !== undefined) return step.judgmentBeat < 0 ? 1250 : next?.judgmentBeat === undefined ? 1050 : MIKHAEL_RAPTURE_PULSE_MS;
  if (step?.stormBeat !== undefined) return step.stormBeat === 0 ? 340 : 85;
  if (step?.skyChargeBeat !== undefined) return step.skyChargeBeat === -1 ? 470 : step.skyChargeBeat === 2 ? 630 : 285;
  if (step?.heavenVolley) {
    const apostles = step.heavenVolley.sealOffset !== undefined;
    if (step.heavenVolley.index < 0) return gateFlightMs(apostles);
    return next?.heavenVolley ? gateImpactMs(next.heavenVolley.index, apostles) - gateImpactMs(step.heavenVolley.index, apostles)
      : step.state.player.hp <= 0 ? 950 : apostles ? 360 : 260;
  }
  if (before && step?.state.heroes.some(hero => hero.phase === 2 &&
    before.state.heroes.some(unit => unit.uid === hero.uid && unit.phase !== 2))) return TRANSFORMATION_MS;
  if (step && !next && (step.state.heroes.length === 0 || step.state.player.hp <= 0)) return 1400;
  if (step?.burnUpkeepUid !== undefined)
    return step.state.heroes.some(unit => unit.uid === step.burnUpkeepUid) ? BURN_UPKEEP_BEAT_MS : LETHAL_BURN_BEAT_MS;
  if (step?.move?.name === HELLS_DOMAIN) return 360;
  if (step?.fieldAction === 'move') return GOLEM_STEP_MS + GOLEM_SETTLE_MS;
  if (step?.fieldAction === 'windup') return GOLEM_WINDUP_MS;
  if (step?.fieldAction === 'attack') return 420;
  if (step?.fieldAction === 'intercept' || step?.fieldAction === 'taunt') return 620;
  if (!step || step.actorUid === null) return next?.impactCardId === 'winterbindArrow' ? DEMON_ARROW_FALL_MS
    // A Hex card's banshees need their flight before the first impact lands.
    : startsHexVolley(step, next) ? HEX_SHOT_FLIGHT_MS : QUIET_BEAT_MS;
  if (step.cervielVolleyKey !== undefined)
    return step.isCharge ? SWORD_FIRST_IMPACT_MS : ATTACK_MS - SWORD_FIRST_IMPACT_MS;
  // Leave enough time for the Ashfall landing cue and hit before the next actor.
  if (step.move?.name === KEMOR_MOVES.land) return Math.max(HERO_ATTACK_MS, KEMOR_ASHFALL_LAND_MS + 180);
  if (step.move?.name === ARTUS_EXECUTION_WINDUP_NAME) return ARTUS_EXECUTION_WINDUP_MS;
  if (step.move?.name === ARTUS_EXECUTION_NAME && !step.isCharge) return ARTUS_EXECUTION_BEAT_MS;
  if (step.mammothCharge) return MAMMOTH_CHARGE_MS;
  if (step.colossusChargeBeat === 'advance') return COLOSSUS_CHARGE_MS;
  const actor = step.state.heroes.find((unit) => unit.uid === step.actorUid);
  if (actor?.heroId === YULAEL_BOSS_ID) {
    if (step.isCharge) return step.move?.name === YULAEL_VERDICT ? 460 : 250;
    if (step.move?.name === YULAEL_ASCENT) return 700;
    return yulaelAttackMs(step.move?.name);
  }
  if (step.isCharge) return SIGNATURE_CHARGE_MS;
  if (actor?.heroId === 'grandGriffon' && step.move?.name === RIO_PROUD_CRY) return RIO_THUNDERCRY_DURATION_MS;
  // Keep the landing/contact visible before a follow-up Lightning launch starts.
  // This changes playback only; the existing hit, sound and impact remain at 260 ms.
  if (actor?.heroId === 'grandGriffon' && (step.move?.name === 'Heavenly Dive' ||
      (step.move?.name === 'Thunder Talons' && !step.rioAttackHit))) return HERO_ATTACK_MS;
  if (actor?.heroId === 'archangelMikhael' && actor.phase !== 2 && step.attackType === 'melee') return MIKHAEL_SWORD_DURATION_MS;
  return next && next.actorUid !== null ? HERO_STAGGER_MS : HERO_ATTACK_MS;
};

/**
 * How one hero's move animates. The melee swing turns with the hero and
 * the turn number, so a hero never swings the same way twice in a row
 * and neighbours swinging together differ. An archer forced into Melee
 * (a Range attack made up close) still looks like it shoots point-blank.
 */
const actionOf = (step: Beat, uid: number): HeroAction => {
  const unit = step.state.heroes.find((hero) => hero.uid === uid);
  const weapon = unit && regionalSpriteOf(unit.heroId) ? heroWeaponOf(unit.heroId) : undefined;
  const isBowman = weapon ? weapon === 'bow' || weapon === 'longbow' || weapon === 'crossbow' || weapon === 'gun' || weapon === 'thrown' : unit && humanoidLookOf(unit.heroId)?.prop === 'longbow';
  const elementalEffect = step.move?.effects.find(effect => effect.kind === 'burn' || effect.kind === 'frost' || effect.kind === 'shock');
  const element = step.move?.element ?? (elementalEffect?.kind === 'burn' ? 'fire' : elementalEffect?.kind === 'frost' ? 'ice' : elementalEffect?.kind === 'shock' ? 'lightning' : undefined);
  const style = step.attackType ?? 'support';
  const wolfAttack = wolfAttackOf(unit?.heroId, step.move?.name);
  let khanAttackPhase: HeroAction['khanAttackPhase'];
  if (unit?.heroId === 'twinAxeKnight') {
    if (step.move?.isSignature) khanAttackPhase = step.isCharge ? 'charge' : 'slam';
    else if (style === 'melee') khanAttackPhase = 'cleave';
  }
  return {
    style: isBowman && style === 'melee' ? 'range' : style,
    ...(unit && { heroId: unit.heroId }),
    ...(step.attackType === 'range' && { attackHits: strikesOf(step.move ?? null) }),
    swing:
      MELEE_SWINGS[(uid + step.state.turn) % MELEE_SWINGS.length] ?? 'slash',
    isSignature: step.move?.isSignature ?? false,
    ...(step.judgmentBeat === undefined && step.move?.effects.some(effect => effect.kind === 'guard' || effect.kind === 'protect' ||
      effect.kind === 'wrath' || effect.kind === 'might' || effect.kind === 'cloak') &&
      !step.move.effects.some(effect => effect.kind === 'soar') && { isBuffing: true }),
    ...(step.move?.isSignature || step.move?.effects.some(effect => effect.kind === 'inertiaShatter')
      ? { isCharging: step.isCharge === true } : {}),
    isTwoHanded: step.move?.isTwoHanded ?? false,
    ...(step.move && { moveName: step.move.name }),
    ...(step.tyrellPlayback && { tyrellPlayback: step.tyrellPlayback.key }),
    ...(step.tyrellPlayback?.footworkSide !== undefined && { tyrellFootworkSide: step.tyrellPlayback.footworkSide }),
    ...(step.rioThundercry && { rioThundercry: step.rioThundercry.phase }),
    ...(step.mammothCharge && { mammothCharge: true }),
    ...(step.colossusChargeBeat === 'advance' && { colossusCharging: true }),
    ...(element && { element }),
    ...(step.move?.effects.some(effect => effect.kind === 'heal' || effect.kind === 'cleanse') && { isHealing: true }),
    ...(step.move?.effects.some(effect => effect.kind === 'summon') && { isSummoning: true }),
    ...(step.move?.effects.some(effect => effect.kind === 'hex' || effect.kind === 'weaken' || effect.kind === 'pin') && { isDebuffing: true }),
    ...(step.skyChargeBeat !== undefined && { skyChargeBeat: step.skyChargeBeat }),
    ...(step.rioAirCue?.kind === 'charge' && { rioCharge: { side: step.rioAirCue.side, impact: false } }),
    ...(step.rioChargeImpact && { rioCharge: { side: step.rioChargeImpact, impact: true } }),
    ...(step.bowlingRollBeat && { bowlingRollBeat: step.bowlingRollBeat }),
    ...(wolfAttack === undefined ? {} : { wolfAttack }),
    ...(khanAttackPhase === undefined ? {} : { khanAttackPhase }),
    ...(step.cervielVolleyKey === undefined ? {} : { cervielVolleyKey: step.cervielVolleyKey }),
  };
};

/**
 * Heroes whose move is still playing at beat `index` (they overlap),
 * each with how it animates: its attack type, or 'support' for a move
 * with no attack (Guard, heal, Wrath, debuffs).
 */
const actingAt = (
  steps: readonly Beat[],
  index: number
): ReadonlyMap<number, HeroAction> => {
  const overlap = Math.ceil(HERO_ATTACK_MS / HERO_STAGGER_MS);
  const first = Math.max(0, index - overlap + 1);
  return new Map(
    steps
      .slice(first, index + 1)
      .flatMap((step, offset) =>
        step.actorUid === null || step.heavenVolley || step.rioAirCue?.kind === 'bolt' || step.rioRepeatedHit ||
        (step.tyrellPlayback && step.tyrellPlayback.key !== steps[index]?.tyrellPlayback?.key)
          ? []
          : [[step.actorUid, { ...actionOf(step, step.actorUid), playbackBeat: step.rioThundercry?.key ?? first + offset }] as const]
      )
  );
};

/**
 * Puts a charge-up beat before every signature move: the hero is already
 * acting (its halo gathers light) but the field still shows the state
 * from before the move, so the damage lands when the move fires.
 */
const withSignatureCharges = (steps: readonly TurnStep[]): Beat[] => {
  const sidesByClip = new Map<number, TyrellFootworkSide | undefined>();
  return steps.flatMap((step, index): Beat[] => {
    if (step.waitReleases?.length || step.lastingPulses?.length) {
      const quiet = { actorUid: null, attackType: null, move: null } as const;
      return [
        ...(step.lastingPulses ?? []).flatMap(pulse => [
          { ...quiet, state: pulse.before },
          ...pulse.impacts.map(state => ({ ...quiet, state, impactCardId: pulse.cardId })),
        ]),
        ...(step.waitReleases ?? []).flatMap(waitCast => [
          { ...quiet, state: waitCast.state, waitCast },
          ...(waitCast.impacts ?? []).map(state => ({ ...quiet, state, impactCardId: waitCast.spell.cardId })),
        ]),
        step,
      ];
    }
    const before = steps[index - 1];
    if (!before) return [step];
    // One authored strip stays mounted across windup, movement and impact beats.
    const tyrellClip = step.move && step.actorUid !== null &&
      step.state.heroes.some(unit => unit.uid === step.actorUid && unit.heroId === TYRELL_ID)
      ? tyrellClipOf(step.move.name) : undefined;
    if (tyrellClip && step.actorUid !== null) {
      const actorUid = step.actorUid;
      const firstContact = tyrellClip.contacts[0]!;
      const total = tyrellClipMs(tyrellClip);
      const secondContact = tyrellClip.contacts[1] ?? total;
      const withHold = (entry: TurnStep, key: number, holdMs: number): Beat => {
        let footworkSide = sidesByClip.get(key);
        if (!sidesByClip.has(key) && step.move?.effects.some(effect => effect.kind === 'attack')) {
          const unit = step.state.heroes.find(hero => hero.uid === actorUid);
          footworkSide = unit && tyrellFootworkSide(unit, step.state.heroes, Math.random());
          sidesByClip.set(key, footworkSide);
        }
        return { ...entry, tyrellPlayback: { key, holdMs: Math.max(1, holdMs), ...(footworkSide !== undefined && { footworkSide }) } };
      };
      const windup = { ...step, state: before.state, attackType: null } as const;
      if (step.tyrellAdvance) {
        const travelAt = tyrellClip.travelAt ?? 80;
        return [withHold(windup, index, travelAt), withHold(step, index, firstContact - travelAt)];
      }
      if (before.tyrellAdvance && before.actorUid === step.actorUid) {
        return [withHold(step, index - 1, total - firstContact)];
      }
      if (step.tyrellAttackHit === 1 && before.tyrellAttackHit === 0 && before.actorUid === step.actorUid) {
        return [withHold(step, index - 1, total - secondContact)];
      }
      const anotherHit = step.tyrellAttackHit === 0 && steps[index + 1]?.tyrellAttackHit === 1 &&
        steps[index + 1]?.actorUid === step.actorUid;
      return [withHold(windup, index, firstContact), withHold(step, index, (anotherHit ? secondContact : total) - firstContact)];
    }
    if (step.move?.name === RIO_THUNDERCRY && step.attackType === 'magic' && step.actorUid !== null) {
      const preHit = { ...step, state: before.state, attackType: null } as const;
      const key = -index - 1;
      return [
        { ...preHit, rioThundercry: { phase: 'prime', key } },
        { ...preHit, rioThundercry: { phase: 'release', key } },
        { ...step, rioThundercry: { phase: 'impact', key } },
      ];
    }
    // Preserve the engine's one-hit steps. A bolt gets exactly one visual flight from its own seal.
    if (step.rioAirCue?.kind === 'bolt') return [{ ...step, state: before.state, rioBoltLaunch: true }, step];
    if (step.rioAirCue) return [step];
    if (step.rioAttackHit && before.rioAirCue?.kind === 'charge') return [{ ...step, rioChargeImpact: before.rioAirCue.side }];
    if (step.rioAttackHit) {
      let previousIndex = index - 1;
      while (steps[previousIndex]?.rioAirCue?.kind === 'bolt') previousIndex--;
      const previousHit = steps[previousIndex];
      return [previousHit?.rioAttackHit && previousHit.move === step.move ? { ...step, rioRepeatedHit: true } : step];
    }
    // Move Yulael into range before the charge strike and its impact are shown.
    if (step.move?.name === YULAEL_CHARGE && step.attackType && step.actorUid !== null) {
      const landed = step.state.heroes.find(unit => unit.uid === step.actorUid);
      const previous = before.state.heroes.find(unit => unit.uid === step.actorUid);
      if (landed?.heroId === YULAEL_BOSS_ID && previous && landed.row !== previous.row) {
        const heroes = before.state.heroes.map(unit => unit.uid === landed.uid ? { ...unit, row: landed.row, col: landed.col } : unit);
        return [{ ...step, attackType: null, isCharge: true, state: { ...before.state, heroes } }, step];
      }
    }
    // Show the existing mounted advance on its own beat, before damage and Guard settle.
    if (step.move?.name === 'Judgment' && step.actorUid !== null) {
      const rider = step.state.heroes.find(unit => unit.uid === step.actorUid && unit.heroId === 'mammothRider');
      const previous = before.state.heroes.find(unit => unit.uid === step.actorUid);
      const mountedAdvance = step.move.effects.some(effect => effect.kind === 'advanceSelf' && effect.mountedCharge);
      if (rider && previous && mammothApproachOf(previous, rider, mountedAdvance)) {
        if (!step.attackType) return [{ ...step, mammothCharge: true }];
        const heroes = before.state.heroes.map(unit => unit.uid === rider.uid ? { ...unit, row: rider.row } : unit);
        return [{ ...step, attackType: null, isCharge: true, mammothCharge: true, state: { ...before.state, heroes } }, step];
      }
    }
    if (step.move?.effects.some(effect => effect.kind === 'inertiaShatter') &&
        before.state.heroes.some(unit => unit.uid === step.actorUid && unit.guard > 0)) {
      return [{ ...step, state: before.state, attackType: null, isCharge: true }, step];
    }
    if (step.move?.visual === 'cervielBladeVolley') {
      const volley = { ...step, cervielVolleyKey: index };
      return [{ ...volley, attackType: null, state: before.state, isCharge: true }, volley];
    }
    if (!step.move?.isSignature) return [step];
    if (step.move.name === RUTHLESS_SUN) {
      const sun = step.move.effects.find(effect => effect.kind === 'ruthlessSun');
      const heroes = before.state.heroes.map(unit => unit.uid === step.actorUid
        ? { ...unit, ruthlessSun: unit.ruthlessSun ?? 1, ruthlessSunPower: sun?.power ?? 3 } : unit);
      return [{ ...step, attackType: null, isCharge: true, state: { ...before.state, heroes } }, step];
    }
    const charge: Beat = {
      ...step,
      attackType: null,
      state: before.state,
      isCharge: true,
    };
    return [charge, step];
  });
};

/** How many blows a move strikes: the hits of all its attacks. */
const strikesOf = (heroMove: HeroMove | null): number =>
  (heroMove?.effects ?? []).reduce(
    (total, effect) => total + (effect.kind === 'attack' ? effect.hits : 0),
    0
  );

const BLADE_PROPS = new Set(['sword', 'greatsword', 'daggers', 'halberd', 'rapier']);

function isBladeAttack(step: Beat | undefined): boolean {
  if (!step || step.isCharge || step.attackType !== 'melee' || step.actorUid === null) return false;
  const move = step.move?.name ?? '';
  if (/\b(slice|slash|claw|claws|talon|talons|cleave)\b/i.test(move)) return true;
  if (/\b(bash|punch|kick|slam|blow)\b/i.test(move)) return false;
  const unit = step.state.heroes.find((hero) => hero.uid === step.actorUid);
  return !!unit && BLADE_PROPS.has(humanoidLookOf(unit.heroId)?.prop ?? '');
}

/** Matches the drop transition in index.css (FLIGHT). */
export const GRIFFON_DIVE_LAND_MS = 260;

/** The sound a beat's move makes at `moment`, if its boss has its own. */
const moveCueOf = (
  step: Beat | undefined,
  moment: MoveMoment
): Cue | undefined => {
  if (!step?.move || step.actorUid === null) return;
  const actor = step.state.heroes.find((unit) => unit.uid === step.actorUid);
  return actor && bossMoveCue(actor.heroId, step.move.name, moment);
};

/** The sound to play as a beat begins: a charge-up, or the move itself. */
export const beatCueOf = (step: Beat | undefined): Cue | undefined => {
  if (step?.rioThundercry) return step.rioThundercry.phase === 'release'
    ? { sound: 'griffonTakeoff', gain: .74, rate: 1.06 } : undefined;
  const sun = step?.move?.effects.find(effect => effect.kind === 'ruthlessSun');
  if (sun && (sun.stage < 3 || step?.isCharge)) {
    return { sound: 'kemorSunSurge', gain: [.53, .7, .88][sun.power - 1]!, rate: [1, .96, .9][sun.power - 1]! };
  }
  return moveCueOf(step, step?.isCharge ? 'charge' : 'start');
};

/** The sound a boss's move makes on contact, in place of the usual hit. */
const bossImpactOf = (step: Beat | undefined): Cue | undefined =>
  step?.isCharge ? undefined : moveCueOf(step, 'impact');

/** Nobody acting (shared so the empty case keeps one identity). */
const NOBODY_ACTING: ReadonlyMap<number, HeroAction> = new Map();

// --- HOOK ---
/**
 * Returns the combat state to draw (a beat of the hero turn while one
 * plays, otherwise the real state), the heroes attacking now, whether
 * a turn is playing, and endTurn() to start one.
 */
export const useHeroTurn = (
  combat: CombatState,
  onAction: (action: RunAction) => void
) => {
  const [playback, setPlayback] = useState<Playback | null>(null);
  const step = playback?.steps[playback.index];
  const previous = playback?.steps[playback.index - 1];
  const next = playback?.steps[playback.index + 1];
  const arrowTarget = step && next?.impactCardId === 'winterbindArrow' ? demonArrowTarget(step.state, next.state) : undefined;
  const hexVolley = playback && startsHexVolley(step, next) ? hexVolleyAfter(playback.steps, playback.index) : undefined;
  const isMikhaelDescent = !!step?.attackType && !step.isCharge && step.state.heroes.some(unit =>
    unit.uid === step.actorUid && unit.heroId === 'archangelMikhael' && unit.statuses.aloft === 0 &&
    previous?.state.heroes.some(prior => prior.uid === unit.uid && prior.statuses.aloft > 0));
  const gateLaunch = useRef<{ seed: number; at: number } | undefined>(undefined);

  // NEXT BEAT AFTER A PAUSE; AFTER THE LAST ONE, COMMIT THE REAL ACTION
  useEffect(() => {
    if (!playback || !step) return;
    const isLast = playback.index >= playback.steps.length - 1;
    const volley = step.heavenVolley;
    const nextVolley = playback.steps[playback.index + 1]?.heavenVolley;
    if (volley?.index === -1) gateLaunch.current = { seed: volley.seed, at: performance.now() };
    const launch = gateLaunch.current;
    // The entire volley shares a launch time with the bolts. Scheduling each hit
    // relative to the previous React commit made late impacts drift past the flight.
    const delay = volley && nextVolley && launch?.seed === nextVolley.seed
      ? Math.max(0, launch.at + gateImpactMs(nextVolley.index, nextVolley.sealOffset !== undefined) - performance.now())
      : beatMs(playback.steps, playback.index);
    const timer = window.setTimeout(
      () => {
        if (isLast) {
          onAction({ type: 'endTurn' });
          setPlayback(null);
          return;
        }
        setPlayback({ ...playback, index: playback.index + 1 });
      },
      delay
    );
    return () => window.clearTimeout(timer);
  }, [playback, step, onAction]);

  /** Starts playing the heroes' turn (ignored while one is playing). */
  const endTurn = useCallback(() => {
    if (playback) return;
    const steps = endTurnSteps(combat);
    if (steps.length === 0) return;
    const beats = withSignatureCharges(steps);
    const withCryobombs = beats.flatMap((beat, index): Beat[] => {
      const before = beats[index - 1]?.state ?? combat;
      const cryobombsPriming = newCryobombs(before.fieldExplosions, beat.state.fieldExplosions);
      return cryobombsPriming.length ? [{ actorUid: null, attackType: null, move: null, state: before, cryobombsPriming }, beat] : [beat];
    });
    setPlayback({ steps: withCryobombs, index: 0 });
  }, [combat, playback]);

  return {
    shown: step?.state ?? combat,
    stagClampFrost: !!step && !step.isCharge && step.move?.name === STAG_CLAMP &&
      step.state.heroes.some(unit => unit.uid === step.actorUid && unit.heroId === WINTERFALL_BOSS_ID) &&
      step.state.player.statuses.frost > (previous?.state ?? combat).player.statuses.frost,
    fieldWindupUids: step?.fieldWindupUids,
    fieldCastUid: step?.fieldAction === 'intercept' ? step.fieldCastUid : undefined,
    fieldTauntUid: step?.fieldAction === 'taunt' ? step.fieldCastUid : undefined,
    cryobombsPriming: step?.cryobombsPriming,
    interceptedShots: step?.state.fieldHits?.filter(hit => hit.impact?.kind === 'enemy' && hit.impact.shooterUid !== undefined &&
      hit.id > (previous?.state.fieldHits?.at(-1)?.id ?? combat.fieldHits?.at(-1)?.id ?? 0)),
    waitCast: step?.waitCast,
    impactCardId: step?.impactCardId,
    slothInertiaImpact: step && !step.isCharge && step.move?.effects.some(effect => effect.kind === 'inertiaShatter') &&
      (previous?.state ?? combat).heroes.some(unit => unit.uid === step.actorUid && unit.guard > 0)
      ? `${step.state.turn}:${step.actorUid}` : undefined,
    demonVolleyPlaying: step?.impactCardId === 'winterbindArrow' || next?.impactCardId === 'winterbindArrow',
    nextDemonArrow: playback && next && arrowTarget !== undefined
      ? { state: next.state, targetUid: arrowTarget, delay: Math.max(0, beatMs(playback.steps, playback.index) - DEMON_ARROW_FALL_MS) }
      : undefined,
    /** A Lasting card about to go off on this turn (its pulse sound plays once per pulse). */
    nextLastingPulse: playback && next?.impactCardId && next.impactCardId !== step?.impactCardId
      ? { key: `${playback.index}:${next.state.turn}`, cardId: next.impactCardId, before: step?.state } : undefined,
    /** A Lasting Hex card about to go off: its card, the cursed units per impact, and when to launch. */
    nextHexVolley: playback && next?.impactCardId && hexVolley?.some((wave) => wave.length)
      ? { key: `${playback.index}:${next.state.turn}`, cardId: next.impactCardId, waves: hexVolley,
        delay: Math.max(0, beatMs(playback.steps, playback.index) - HEX_SHOT_FLIGHT_MS) }
      : undefined,
    /** Heroes moving right now, each with its animation style. */
    acting: playback ? actingAt(playback.steps, playback.index) : NOBODY_ACTING,
    /** How the attack on screen right now lands (it colours your hits). */
    attackType: step?.attackType ?? null,
    thunderTalons: step?.move?.name === 'Thunder Talons' && step.attackType === 'melee' && !step.rioAttackHit,
    knockbackElement: step?.move?.element ?? (step?.move?.effects.some(effect => effect.kind === 'attack' && effect.element === 'ice') ? 'ice' : undefined),
    // The sword hits the arena even if the player takes no damage.
    artusGroundImpact: playback && step?.move?.name === ARTUS_EXECUTION_NAME && !step.isCharge &&
      step.state.player.damageTaken <= (previous?.state ?? combat).player.damageTaken &&
      step.state.player.guard >= (previous?.state ?? combat).player.guard
      ? { key: `${step.state.turn}:${playback.index}`, outOfReach: step.attackType === null } : undefined,
    bossImpact: step?.skyChargeBeat === 2 ? { sound: 'tempestSkyBreaker', gain: .91 } as Cue : bossImpactOf(step),
    /** The beat on screen, when its move has a sound of its own to start. */
    cueBeat: isMikhaelDescent || beatCueOf(step) ? step : undefined,
    isMikhaelDescent,
    bladeStep: isBladeAttack(step) ? step : undefined,
    angelMageCasting: !!step && !step.isCharge && step.attackType === 'magic' &&
      step.state.heroes.some(unit => unit.uid === step.actorUid && unit.heroId === 'angelMage'),
    lightningStep: step && !step.isCharge && step.attackType === 'magic' &&
      step.state.heroes.some(unit => unit.uid === step.actorUid && unit.heroId === 'fulgurDragonknight')
      ? step : undefined,
    regionalMagicStep: !!step && !step.isCharge && step.attackType === 'magic' &&
      step.state.heroes.some(unit => unit.uid === step.actorUid && !!regionalSpriteOf(unit.heroId)),
    arrowStep: step && !step.isCharge && step.attackType && step.actorUid !== null && actionOf(step, step.actorUid).style === 'range' ? step : undefined,
    element: step?.attackType === 'magic' ? (step.heavenVolley ? step.heavenVolley.sealOffset === undefined ? HEAVEN_GATES_ELEMENT : undefined : step.actorUid !== null ? actionOf(step, step.actorUid).element : step.move?.element) : undefined,
    /** How many blows the attack on screen right now strikes (0: none). */
    strikes: step?.rioThundercry ? Number(step.rioThundercry.phase === 'impact') : step?.tyrellPlayback ? (step.attackType ? 1 : 0) : step?.rioAttackHit ? 1 : step?.rioAirCue ? 0 : step?.stormBeat !== undefined ? 1 : step?.judgmentBeat !== undefined ? (step.judgmentBeat < 0 ? 0 : 1) : step?.skyChargeBeat !== undefined ? (step.skyChargeBeat < 0 ? 0 : 1) : step?.heavenVolley && step.heavenVolley.index >= 0 ? 1 : strikesOf(step?.move ?? null),
    rioBolt: playback && step?.rioBoltLaunch && step.rioAirCue?.kind === 'bolt' && step.actorUid !== null
      ? { uid: step.actorUid, side: step.rioAirCue.side, key: `${step.state.turn}:${playback.index}`, ...(step.rioAirCue.pair && { pair: step.rioAirCue.pair }) } : undefined,
    rioBoltImpact: playback && step?.rioAirCue?.kind === 'bolt' && !step.rioBoltLaunch
      ? `${step.state.turn}:${playback.index}` : undefined,
    heavenVolley: step?.heavenVolley,
    skyChargeBeat: step?.skyChargeBeat,
    judgmentBeat: step?.judgmentBeat,
    judgmentClosing: step?.judgmentBeat !== undefined && playback?.steps[(playback?.index ?? 0) + 1]?.judgmentBeat === undefined,
    isPlaying: playback !== null,
    endTurn,
  } as const;
};
