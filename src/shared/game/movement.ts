// ===================================================================
// MOVEMENT
// The villain's moves on the battlefield itself, as data. Each move
// says which formation it needs, how it reshapes the field and what it
// grants. To add a move, add an entry to MOVEMENTS (and its id to
// MovementId); cost, availability and the action log handle it.
//
// SHARED BUTTON COST: each Charge or Back Step button use counts toward one streak, whatever its
// kind. Each move costs its base cost plus MOVEMENT_STREAK_COST per
// move made in a row. The streak survives the turn it was made and the
// next one; it resets only after one full turn with no movement.
// Example: Charge on turn 3 (1), Back Step on turn 3 (2), Charge on
// turn 4 (3). Nothing on turn 5. Turn 6: back to 1. Endurance takes 1
// off the base cost (runs before PAID_MOVES_CONQUEST_VERSION: base 0,
// Endurance off the streak surcharge instead).
// ===================================================================

import { equipmentValue } from './equipmentCatalog.ts';
import { taxiarchPlayerLine } from './mikhaelCampaign.ts';
import { appendCombatHistory, recordEffects } from './combatHistory.ts';
import { chargeGuardOf, iFramesOf, lightFeetRanksOf, movementDiscountOf, movementGuardOf } from './skills.ts';
import { addGuard, thawAfterPlayerAction, revealActionCloak, shedShockOnMovement } from './combatant.ts';
import { hasFrontlineTrap, isTrap, summonTravel, summonsFitFormation, moveAroundFieldObjects, nearestSummonDepth, shiftSummonsWithFormation } from './fieldObjects.ts';
import { activeRows, aloftApproachOf, aloftDistance, battleDistanceOf, fallBack, maxAloftDistanceOf, shiftUnifiedAloft, isAloft, isDeep, rowDepth, stepForward } from './battlefield.ts';
import { canPlayCard, canPlayCardOnSelf, canReleaseWaitPlay, combatOutcome, waitSkipCost } from './combat.ts';
import {
  BACK_STEP_COST,
  BACK_STEP_ROWS,
  CHARGE_COST,
  CHARGE_ROWS,
  LEGACY_FREE_MOVE_COST,
  MOVEMENT_STREAK_COST,
} from './rules.ts';
import type {
  CombatState,
  Combatant,
  HeroUnit,
  MovementId,
  StatusId,
} from './types.ts';

// --- TYPES ---
/** One movement's rules. */
export type MovementDef = {
  /** Energy it costs with no streak running. */
  baseCost: number;
  /** It is offered only while the heroes stand like this. */
  fitsFormation: (heroes: readonly HeroUnit[], pinHoldsFormation?: boolean) => boolean;
  /** How the heroes' places change when the villain moves. */
  reshape: (heroes: HeroUnit[], extraRows?: number, pinHoldsFormation?: boolean) => HeroUnit[];
  /**
   * The bonus for a successful move. Backstep's Reflex comes from Light Feet (skillGrant).
   */
  grants?: { status: StatusId; amount: number };
};

// --- HELPERS ---
/** True when anyone stands in a different row after a move. */
const changesRows = (
  before: readonly HeroUnit[],
  after: readonly HeroUnit[]
): boolean => after.some((unit, index) => {
  const prior = before[index];
  return prior && (unit.row !== prior.row || aloftApproachOf(unit) !== aloftApproachOf(prior));
});

const canApproachMikhaelLegacy = (unit: HeroUnit) =>
  !unit.unifiedAloft && unit.heroId === 'archangelMikhael' && isAloft(unit) && activeRows().includes('horizon');

const canApproachRioLegacy = (unit: HeroUnit) =>
  !unit.unifiedAloft && unit.heroId === 'grandGriffon' && !!unit.rioChargeApproach && isAloft(unit);

const withAloftApproach = (heroes: HeroUnit[], steps: number) =>
  heroes.map(unit => {
    if (unit.unifiedAloft) return shiftUnifiedAloft(unit, steps);
    if (!canApproachMikhaelLegacy(unit) && !canApproachRioLegacy(unit)) return unit;
    const current = aloftApproachOf(unit);
    const cap = canApproachRioLegacy(unit) ? Math.max(current, unit.statuses.aloft - 1) : Infinity;
    const approachedAloft = Math.max(0, Math.min(cap, current + steps));
    return approachedAloft === current ? unit : { ...unit, approachedAloft };
  });

/** True when a Back Step would move anyone (someone has room behind). */
const hasRoomToFallBack = (heroes: readonly HeroUnit[], pinHoldsFormation?: boolean): boolean =>
  changesRows(heroes, fallBack(heroes, BACK_STEP_ROWS, undefined, true, false, pinHoldsFormation));

// --- REGISTRY ---
export const MOVEMENTS: Record<MovementId, MovementDef> = {
  /**
   * Rush an empty front row: the field closes in up to CHARGE_ROWS rows
   * (until someone stands in front), and the next Melee card hits harder.
   */
  charge: {
    baseCost: CHARGE_COST,
    // Only when it would close in on someone (Anchored heroes hold their line).
    fitsFormation: (heroes) =>
      heroes.every(unit => isAloft(unit) || unit.row !== 'front') &&
      (changesRows(heroes, stepForward(heroes, CHARGE_ROWS)) ||
        heroes.some(unit => (unit.unifiedAloft && isAloft(unit) && battleDistanceOf(unit) > 1) || canApproachMikhaelLegacy(unit) ||
          (canApproachRioLegacy(unit) && aloftDistance(unit.statuses.aloft, aloftApproachOf(unit)) > 1))),
    reshape: (heroes, extraRows = 0) =>
      withAloftApproach(stepForward(heroes, CHARGE_ROWS + extraRows), CHARGE_ROWS + extraRows),
    grants: { status: 'momentum', amount: 1 },
  },
  /**
   * Fall back one row wherever there is room, including from Midline.
   * A deep boss on the Frontline can still show a locked Backstep.
   */
  backStep: {
    baseCost: BACK_STEP_COST,
    fitsFormation: (heroes, pinHoldsFormation) =>
      hasRoomToFallBack(heroes, pinHoldsFormation) ||
      heroes.some(unit => !isAloft(unit) && unit.row === 'front' && isDeep(unit)) ||
      heroes.some(unit => (unit.unifiedAloft && isAloft(unit) && battleDistanceOf(unit) < maxAloftDistanceOf(unit)) ||
        ((canApproachMikhaelLegacy(unit) || canApproachRioLegacy(unit)) && aloftApproachOf(unit) > 0)),
    reshape: (heroes, extraRows = 0, pinHoldsFormation) =>
      withAloftApproach(fallBack(heroes, BACK_STEP_ROWS + extraRows, undefined, true, false, pinHoldsFormation), -(BACK_STEP_ROWS + extraRows)),
  },
};

/** What a locked move says while a boss reaches into the back row. */
const BLOCKED_BY_FOOTPRINT: Record<MovementId, string> = {
  charge: 'No room to move the enemy formation forward.',
  backStep: 'No room to move the enemy formation back.',
};

/** Why the villain can't move while Pinned. */
export const PINNED_REASON = 'Pinned: You cannot move.';

/** Every movement id, in the order they are offered. */
export const MOVEMENT_IDS = Object.keys(MOVEMENTS) as MovementId[];

// --- QUERIES ---
/** True for a known movement id (validates logged actions). */
export const isMovementId = (value: unknown): value is MovementId =>
  typeof value === 'string' && MOVEMENT_IDS.includes(value as MovementId);

/**
 * How many moves in a row are running. The last move counts while it
 * was made this turn or last turn; a full turn without one resets it.
 */
const streakOf = (state: CombatState): number => {
  const last = state.lastMovement;
  const isRunning = last !== null && state.turn - last.turn <= 1;
  return isRunning ? last.streak : 0;
};

/**
 * Base cost plus streak surcharge, after Endurance. Current runs: base 1,
 * Endurance takes 1 off the base. Legacy runs: base 0, Endurance takes 1
 * off the streak surcharge (kept so old replays match).
 */
const discountedMoveCost = (state: CombatState, move: MovementId): number => {
  const discount = movementDiscountOf(state.player.skillPicks);
  const surcharge = streakOf(state) * MOVEMENT_STREAK_COST;
  if (state.player.legacyFreeMoves) return LEGACY_FREE_MOVE_COST + Math.max(0, surcharge - discount);
  return Math.max(0, MOVEMENTS[move].baseCost - discount) + surcharge;
};

/** The real cost before Rush, including discounts and Fatigue. */
const movementCostWithoutRush = (state: CombatState, move: MovementId): number =>
  discountedMoveCost(state, move) +
      // FATIGUE ALL Movement: Charge and Back Step cost more this turn.
      (state.movementFatigue ?? 0) + (state.player.borrowedStats?.movementToll ?? 0);

/** Rush only pays for a move that would otherwise spend energy. */
export const movementUsesRush = (state: CombatState, move: MovementId): boolean =>
  !state.trainingInfiniteEnergy && state.player.statuses.rush > 0 && movementCostWithoutRush(state, move) > 0;

export const movementCost = (state: CombatState, move: MovementId): number =>
  state.player.statuses.rush > 0 ? 0 : movementCostWithoutRush(state, move);

/** Spends one Rush stack (none left: nothing changes). */
export const spendRush = (player: Combatant): Combatant => ({
  ...player,
  statuses: {
    ...player.statuses,
    rush: Math.max(0, player.statuses.rush - 1),
  },
});

/** True while the formation allows `move` (cost aside). */
const isFormationFor = (state: CombatState, move: MovementId): boolean => {
  const summonDepth = nearestSummonDepth(state);
  if (move === 'charge' && summonDepth === 0) return false;
  if (state.heroes.some(unit => unit.taxiarch)) {
    return move === 'backStep' ? taxiarchPlayerLine(state) < 2 : taxiarchPlayerLine(state) > 0 || MOVEMENTS[move].fitsFormation(state.heroes, state.player.pinHoldsFormation);
  }
  return state.heroes.length > 0 && (MOVEMENTS[move].fitsFormation(state.heroes, state.player.pinHoldsFormation) ||
    (move === 'backStep' && summonDepth === 0));
};

/** The movement the field offers right now, if any (cost aside). */
export const offeredMovement = (state: CombatState): MovementId | null =>
  state.heroes.some(unit => unit.taxiarch) && taxiarchPlayerLine(state) < 2
    ? 'backStep'
    : MOVEMENT_IDS.find((move) => isFormationFor(state, move)) ?? null;

export const offeredMovements = (state: CombatState): MovementId[] => {
  const primary = offeredMovement(state);
  return primary ? [primary, ...MOVEMENT_IDS.filter(move => move !== primary && isFormationFor(state, move))] : [];
};

/**
 * Why an offered move can't be made at all (cost aside), or null. A
 * boss that reaches into the row behind it (see isDeep) moves as a
 * whole only when the field has a row for its reach. On a field too
 * shallow (two rows) the move would change nothing: shown but locked.
 */
export const movementBlockReason = (
  state: CombatState,
  move: MovementId
): string | null => {
  // PIN: a pinned villain can't move at all.
  if (state.player.statuses.pin > 0) return PINNED_REASON;
  if (move === 'charge' && hasFrontlineTrap(state)) return 'A trap blocks Charge. Disarm it to advance.';
  if (move === 'charge' && nearestSummonDepth(state) === 0) return 'A summon occupies the Frontline.';
  const hasMultiRowUnit = state.heroes.some(isDeep);
  const reshaped = reshapeForPlayerMove(state, move);
  const isStuck = !changesRows(state.heroes, reshaped.heroes) && summonTravel(state, reshaped) === 0;
  const canTacticallyMove = state.heroes.some(unit => unit.taxiarch);
  const blockedByObjects = state.fieldObjects?.some(object => !isTrap(object.kind)) && !canTacticallyMove;
  return (hasMultiRowUnit || blockedByObjects) && isStuck ? BLOCKED_BY_FOOTPRINT[move] : null;
};

/**
 * True when the field has room for `move`: fight on, the formation fits
 * and no boss holds the rows (cost aside).
 */
export const hasRoomFor = (state: CombatState, move: MovementId): boolean =>
  combatOutcome(state) === 'ongoing' &&
  isFormationFor(state, move) &&
  movementBlockReason(state, move) === null;

/** True when the villain can make `move`: there's room, and it's paid. */
export const canMove = (state: CombatState, move: MovementId): boolean =>
  hasRoomFor(state, move) && (!!state.trainingInfiniteEnergy || state.energy >= movementCost(state, move));

// --- ACTIONS ---
/** Measure the formation shift using the unit that travelled farthest. */
function formationTravel(state: CombatState, heroes: readonly HeroUnit[]) {
  const previous = new Map(
    state.heroes.map((unit) => [unit.uid, unit])
  );
  const tactical = state.heroes.some(unit => unit.taxiarch);
  return Math.max(
    tactical ? 1 : 0,
    ...heroes.map(unit => {
      const prior = previous.get(unit.uid);
      if (!prior) return 0;
      return unit.unifiedAloft ? Math.abs(battleDistanceOf(unit) - battleDistanceOf(prior)) : isAloft(unit)
        ? Math.abs(aloftApproachOf(unit) - aloftApproachOf(prior))
        : Math.abs(rowDepth(unit.row) - rowDepth(prior.row));
    })
  );
}

/** Enemy and summoned units share the same voluntary formation shift. */
function reshapeForPlayerMove(state: CombatState, moveId: MovementId, extra = 0) {
  const summonDepth = nearestSummonDepth(state);
  if (moveId === 'charge' && summonDepth === 0) return state;
  const limit = moveId === 'charge' ? Math.min(extra, summonDepth - CHARGE_ROWS) : extra;
  const reshape = (field: HeroUnit[]) => MOVEMENTS[moveId].reshape(field, limit, state.player.pinHoldsFormation);
  if (!state.fieldObjects?.some(object => !isTrap(object.kind))) return { ...state, heroes: reshape(state.heroes) };
  const heroes = reshape(state.heroes);
  const delta = moveId === 'charge'
    ? -Math.min(summonDepth, Math.max(CHARGE_ROWS, formationTravel(state, heroes))) : BACK_STEP_ROWS + extra;
  const shifted = shiftSummonsWithFormation({ ...state, heroes }, delta);
  return summonsFitFormation(shifted) ? shifted : { ...state, heroes: moveAroundFieldObjects(state, reshape) };
}

/** Move the formations together without changing summon countdowns. */
const shiftFormation = (state: CombatState, moveId: MovementId, extraRows = 0) => {
  const moved = reshapeForPlayerMove(state, moveId, (state.player.statuses.move ?? 0) + extraRows);
  const { heroes, fieldObjects } = moved;
  const distance = Math.max(formationTravel(state, heroes), summonTravel(state, moved));
  const tactical = state.heroes.some(unit => unit.taxiarch);
  const player = distance > 0 ? shedShockOnMovement(state.player) : state.player;
  const travelRows =
    (state.travelRows ?? 0) + (moveId === 'charge' ? distance : -distance);
  // RUINS: Charging carries the villain past broken Walls and Gates, so their ruins are gone.
  const passesRuin = moveId === 'charge' && (state.ruins?.length ?? 0) > 0;
  return {
    heroes,
    ...(fieldObjects && { fieldObjects }),
    ...(passesRuin && { ruins: [] }),
    travelRows,
    ...(state.player.worldCurse?.marchPercent && { worldCurseFlags: { ...state.worldCurseFlags, movedTurn: state.turn } }),
    ...(tactical && { taxiarchLine: Math.max(0, Math.min(2, taxiarchPlayerLine(state) + (moveId === 'backStep' ? BACK_STEP_ROWS + extraRows : extraRows ? -Math.max(1, distance) : -1))) }),
    player: {
      ...player,
      statuses: { ...player.statuses, move: 0 },
    },
  };
};

/**
 * SKILL TREE GRANTS per move. SHIELD RUSH: every Charge adds Guard.
 * DODGE ROLL: every Back Step adds Parry (Invincible on pre-v164 runs).
 */
const skillGrant = (state: CombatState, moveId: MovementId): CombatState => {
  const guard =
    moveId === 'charge' ? chargeGuardOf(state.player.skillPicks, state.player.legacyCombatSkills ? 0 : state.player.maxHp) : 0;
  if (guard) return { ...state, player: addGuard(state.player, guard) };
  if (moveId !== 'backStep') return state;
  // BACKSTEP SKILLS: Dodge Roll stacks Parry (legacy runs: Invincible); Light Feet grants Reflex (dodge set by its ranks).
  const stacks = iFramesOf(state.player.skillPicks);
  const hasLightFeet = lightFeetRanksOf(state.player.skillPicks) > 0;
  if (!stacks && !hasLightFeet) return state;
  const { statuses } = state.player;
  const legacy = state.player.legacyDodgeRoll;
  return {
    ...state,
    player: {
      ...state.player,
      statuses: {
        ...statuses,
        invincible: statuses.invincible + (legacy ? stacks : 0),
        parry: (statuses.parry ?? 0) + (legacy ? 0 : stacks),
        reflex: hasLightFeet ? 1 : statuses.reflex,
      },
    },
  };
};

/** Build at most two ordinary stacks, without overriding Double Damage. */
function gainMomentumStack(state: CombatState): CombatState {
  const { player } = state;
  if (player.statuses.momentum >= 2) return state;
  const stackedMomentum = player.statuses.momentum > 0 ? 2 : 1;
  return { ...state, player: { ...player, stackedMomentum,
    statuses: { ...player.statuses, momentum: stackedMomentum } } };
}

/** Refresh ordinary movement bonuses without adding stacks. */
const grant = (
  state: CombatState,
  grants: MovementDef['grants']
): CombatState => {
  if (!grants) return state;
  const { statuses } = state.player;
  const raised = Math.max(statuses[grants.status], grants.amount);
  return {
    ...state,
    player: {
      ...state.player,
      statuses: { ...statuses, [grants.status]: raised },
    },
  };
};

/**
 * Makes `move`: pays its cost, extends the shared streak, reshapes the
 * field and grants its status. Does nothing if the move isn't allowed.
 */
export const move = (state: CombatState, moveId: MovementId): CombatState => {
  if (!canMove(state, moveId)) return state;
  const def = MOVEMENTS[moveId];
  const cost = state.trainingInfiniteEnergy ? 0 : movementCost(state, moveId);
  const usesRush = movementUsesRush(state, moveId);
  const paid: CombatState = {
    ...state,
    energy: state.energy - cost,
    playHistory: appendCombatHistory(state.playHistory, {
      turn: state.turn,
      move: moveId,
      cost,
    }),
    lastMovement: {
      move: moveId,
      turn: state.turn,
      streak: streakOf(state) + 1,
    },
    ...shiftFormation(usesRush ? { ...state, player: spendRush(state.player) } : state, moveId),
  };
  const moved = skillGrant(moveId === 'charge' ? grantMomentum(paid) : grant(paid, def.grants), moveId);
  const equipped = defensiveManeuversAfter(equipmentAfterMovement(moved, moveId));
  return recordEffects(state, thawAfterPlayerAction(state, { ...equipped, player: revealActionCloak(equipped.player) }));
};

/** Charge and Momentum cards share the capped Momentum stack. */
export const grantMomentum = (state: CombatState): CombatState =>
  state.player.legacyChargeMomentum ? grant(state, MOVEMENTS.charge.grants) : gainMomentumStack(state);

/** Upgrade existing Momentum without creating a separate, stackable buff. */
export const empowerMomentum = (state: CombatState): CombatState => {
  const raised = grant(state, { status: 'momentum', amount: 2 });
  return raised.player.stackedMomentum ? { ...raised, player: { ...raised.player, stackedMomentum: undefined } } : raised;
};

/** DOUBLE DAMAGE (v138+): every hit is doubled while this Momentum lasts, on top of Momentum's own Melee bonus. */
export const doubleDamageMomentum = (state: CombatState): CombatState =>
  ({ ...state, player: { ...state.player, momentumDoubleDamage: true } });

/** Makes a card's movement at its card cost without touching the button streak. */
export const moveFromCard = (
  state: CombatState,
  moveId: MovementId,
  rows?: number,
): CombatState => {
  const baseRows = moveId === 'charge' ? CHARGE_ROWS : BACK_STEP_ROWS;
  return moveFree(state, moveId, Math.max(0, (rows ?? baseRows) - baseRows));
};

/**
 * Makes `move` without a separate movement payment (card effect or keyword): only
 * when there's room, at no cost and outside the movement streak. Does
 * nothing when there's no room.
 */
export const moveFree = (
  state: CombatState,
  moveId: MovementId,
  extraRows = 0,
): CombatState => {
  if (!hasRoomFor(state, moveId)) return state;
  const def = MOVEMENTS[moveId];
  const moved: CombatState = {
    ...state,
    freeMove: { move: moveId },
    ...shiftFormation(state, moveId, extraRows),
  };
  const granted = moveId === 'charge' ? grantMomentum(moved) : grant(moved, def.grants);
  return defensiveManeuversAfter(equipmentAfterMovement(skillGrant(granted, moveId), moveId));
};

/** A successful button/card move grants Guard after any carried stance is discarded. */
function defensiveManeuversAfter(state: CombatState): CombatState {
  if (!state.player.defensiveManeuvers) return state;
  const guard = movementGuardOf(state.player.skillPicks);
  return guard ? { ...state, player: addGuard(state.player, guard) } : state;
}

/** Voluntary Backstep breaks the carried stance, including Backstep cards. */
function equipmentAfterMovement(state: CombatState, moveId: MovementId): CombatState {
  if (moveId !== 'backStep') return state;
  return { ...state, equipmentBackstepTurn: state.turn, player: equipmentValue(state.player.equipment, 'guardCarry') ? { ...state.player, guard: 0 } : state.player };
}

// --- TURN ---
/**
 * True while the villain still has something to do this turn: a card
 * in hand it can play (affordable, with a target), or a movement it can
 * make. When false the view ends the turn on its own.
 */
export const hasPlayLeft = (state: CombatState): boolean =>
  combatOutcome(state) === 'ongoing' &&
  (state.hand.some(
    (_, index) => canPlayCard(state, index) || canPlayCardOnSelf(state, index)
  ) ||
    state.pendingWaitPlays?.some(spell => canReleaseWaitPlay(state, spell) && waitSkipCost(state, spell) <= state.energy) ||
    MOVEMENT_IDS.some((moveId) => canMove(state, moveId)));
