import { PLACED_BOMBS, placedBombOf, type PlacedBombId } from './bombCards.ts';
import { TRAPS_ENABLED } from './trapAvailability.ts';
import { scaleStoryCurioAmount, storyCurioModifierPercent } from './storyCurioTimedModifiers.ts';
import { equipmentValue } from './equipmentCatalog.ts';
import { healEffectBase } from './character.ts';
import type { CardDef, Combatant, CombatState, HeroAttackType, HeroUnit, MeleeEdge } from './types.ts';
import type { CardId } from './cards.ts';
import { activeRows, cellsOf, combatRowOf, drawColumnOf, isAloft, isAnchored, isCellOpen, isPinned, preferredRow, rowDepth, rowShifted, type Cell } from './battlefield.ts';
import { applyUnnamedRingPoison } from './unnamedRing.ts';
import { addFixedGuard, revealActionCloak, addStatus, buffedAttackDamage, createCombatant, combatantBonuses, directHitTraitDamage, elementalDamageFactor, elementalStacks, guardAmount, heal, hexBurst, takeHit } from './combatant.ts';
import { BATTLEFIELD_COLUMNS, BATTLEFIELD_ROWS } from './rules.ts';

// --- FIELD OBJECTS ---
export type OnDeathEffect = { kind: 'damage'; amount: number; target: 'line' | 'adjacent' };
export type PlaceEffect = { kind: 'place'; count: number; object: PlacedBombId | 'colossus' | 'kilnWitness' | 'sedgeSaint' | 'shadeclutch' | 'brambleFamiliar' | 'lanternWhelp' | 'chapelSentinel' | 'cinderHound' | 'matchbox' | 'cryobomb' | 'explodingBarrel' | 'iceWall' | 'iceGolem' | 'iceBenny' | 'rimeFamiliar' | 'iceBeacon' | 'iceWard' | 'spikeTrap' | 'emberTrap' | 'snareTrap' | 'sillSpike' | 'pineLoop' };
export type FieldObject = { uid: number; slot: number; kind: PlaceEffect['object']; hitsRemaining: number; hp?: number; maxHp?: number; interceptActive?: true; interceptTurnsLeft?: 1 | 2; interceptSpent?: true; frostBonus?: number; triggerCapacity?: number; firstHitSpent?: true; guard?: number; expiresAtTurn?: number };
export type TrapFx = 'spikes' | 'fire' | 'snare';
export type StorySummonArt = 'colossus' | 'brambleFamiliar' | 'lanternWhelp' | 'chapelSentinel' | 'cinderHound';
export type FieldExplosion = { summon?: StorySummonArt; uid: number; slot: number; targets?: readonly number[]; kind?: 'matchbox' | 'iceWall' | 'iceGolem' | 'iceGolemDeath' | 'iceBeacon' | 'iceWard' | 'iceWardPulse' | 'cryobomb' | 'trap'; turn?: number; mini?: true; guardGranted?: number; triggerLeft?: number; trapFx?: TrapFx; bombKind?: PlacedBombId };
export type FieldImpact = { kind: 'card'; cardId: CardId } | { kind: 'enemy'; type: HeroAttackType; edge?: MeleeEdge | undefined; shooterUid?: number; intercepted?: true } | { kind: 'knockback' } | { kind: 'turnEnd' };
export type FieldHit = { id: number; uid: number; slot: number; impact?: FieldImpact; noTrigger?: true; hpDamage?: number };
const FIELD_HIT_HISTORY_LIMIT = 24;
const isHpSummon = (kind: FieldObject['kind']): kind is 'sedgeSaint' | 'kilnWitness' => kind === 'sedgeSaint' || kind === 'kilnWitness' || kind === 'shadeclutch';

export const FIELD_OBJECTS = {
  ...PLACED_BOMBS,
  shadeclutch: { name: 'Shadeclutch', triggerHits: 18, onDeath: null, turnAttack: { kind: 'damage', amount: 6, target: 'adjacent' }, firstHitDisrupt: 1 },
  kilnWitness: { name: 'Kiln Witness', triggerHits: 24, onDeath: null, interceptsRange: true, fixedGuard: 8, lifetime: 3 },
  sedgeSaint: { name: 'Sedge Saint', triggerHits: 18, onDeath: null, turnAttack: { kind: 'damage', amount: 6, target: 'adjacent' }, firstHitPoison: 5 },
  brambleFamiliar: { name: 'Bramble Familiar', triggerHits: 6, onDeath: null, turnAttack: { kind: 'damage', amount: 8, target: 'adjacent' }, allyHealPercent: 10 },
  lanternWhelp: { name: 'Lantern Whelp', triggerHits: 3, onDeath: null, turnAttack: { kind: 'damage', amount: 9, target: 'adjacent' }, burn: 3 },
  colossus: { name: 'Kuromori Colossus', triggerHits: 5, onDeath: null, turnAttack: { kind: 'damage', amount: 13, target: 'adjacent' } },
  chapelSentinel: { name: 'Chapel Sentinel', triggerHits: 3, onDeath: null, interceptsRange: true, triggeredGuard: 7 },
  cinderHound: { name: 'Cinder Hound', triggerHits: 3, onDeath: null, turnAttack: { kind: 'damage', amount: 13, target: 'adjacent' }, burn: 2 },
  cryobomb: { name: 'Cryobomb', triggerHits: 4, onDeath: { kind: 'damage', amount: 15, target: 'adjacent' }, frost: 30 },
  matchbox: { name: 'Matchbox', triggerHits: 10, onDeath: null, supplyOnEmpty: { energy: 4, draw: 4 } },
  explodingBarrel: { name: 'Exploding Barrel', triggerHits: 3, onDeath: { kind: 'damage', amount: 50, target: 'line' } },
  rimeFamiliar: { name: 'Rimebound Brute', triggerHits: 3, onDeath: null, turnAttack: { kind: 'damage', amount: 2, target: 'adjacent' }, frostOnAttack: 14 },
  iceBenny: { name: 'Ice Benny', triggerHits: 5, onDeath: null, turnAttack: { kind: 'damage', amount: 3, target: 'adjacent' }, frostOnAttack: 12 },
  // ICE GOLEM: Frost only, no direct damage (Sam, 2026-12-07). Frost 12 -> 16 offsets part of the lost 5 Damage.
  iceGolem: { name: 'Ice Golem', triggerHits: 5, onDeath: null, turnAttack: { kind: 'damage', amount: 0, target: 'adjacent' }, frostOnAttack: 16 },
  iceBeacon: { name: 'Glacial Monolith', triggerHits: 3, onDeath: null, wrathAura: 3 },
  iceWard: { name: 'Siege Ward', triggerHits: 3, onDeath: null, triggeredGuard: 5 },
  iceWall: { name: 'Ice Rampart', triggerHits: 3, onDeath: null, interceptsRange: true },
  spikeTrap: { name: 'Spike Trap', triggerHits: 1, onDeath: null, onEntry: { damage: 12, fx: 'spikes' } },
  emberTrap: { name: 'Ember Trap', triggerHits: 2, onDeath: null, onEntry: { damage: 5, burn: 3, fx: 'fire' } },
  snareTrap: { name: 'Snare Trap', triggerHits: 1, onDeath: null, onEntry: { damage: 0, pin: 2, fx: 'snare' } },
  sillSpike: { name: 'Sill Spike', triggerHits: 1, onDeath: null, onEntry: { damage: 8, fx: 'spikes' } },
  pineLoop: { name: 'Pine Loop', triggerHits: 1, onDeath: null, onEntry: { damage: 0, pin: 2, fx: 'snare' } },
} as const satisfies Record<PlaceEffect['object'], { name: string; triggerHits: number; onDeath: OnDeathEffect | null; interceptsRange?: true; turnAttack?: OnDeathEffect; wrathAura?: number; triggeredGuard?: number; allyHealPercent?: number; burn?: number; firstHitPoison?: number; firstHitDisrupt?: number; fixedGuard?: number; lifetime?: number; frostOnAttack?: number; supplyOnEmpty?: { energy: number; draw: number }; frost?: number; onEntry?: { damage: number; burn?: number; pin?: number; fx: TrapFx } }>;

/** The full-size golem and Benny share locomotion, placement and timing. */
export const isIceGolem = (kind: FieldObject['kind']): kind is 'colossus' | 'iceGolem' | 'iceBenny' | 'rimeFamiliar' | 'sedgeSaint' | 'shadeclutch' | 'brambleFamiliar' | 'lanternWhelp' | 'cinderHound' =>
  kind === 'colossus' || kind === 'iceGolem' || kind === 'iceBenny' || kind === 'rimeFamiliar' || kind === 'sedgeSaint' || kind === 'shadeclutch' || kind === 'brambleFamiliar' || kind === 'lanternWhelp' || kind === 'cinderHound';

export const isChapelSentinel = (kind: FieldObject['kind']) => kind === 'chapelSentinel';
export const eventSummonArt = (kind: FieldObject['kind']): StorySummonArt | undefined =>
  kind === 'colossus' ? 'colossus' : kind === 'kilnWitness' ? 'chapelSentinel' :
  kind === 'sedgeSaint' ? 'brambleFamiliar' : kind === 'shadeclutch' ? 'lanternWhelp' :
    kind === 'brambleFamiliar' || kind === 'lanternWhelp' || kind === 'cinderHound' || kind === 'chapelSentinel' ? kind : undefined;

/** Traps are grounded hazards, not units or obstructions. */
export const isTrap = (kind: FieldObject['kind']): kind is 'spikeTrap' | 'emberTrap' | 'snareTrap' | 'sillSpike' | 'pineLoop' => 'onEntry' in FIELD_OBJECTS[kind];

/** Return a trap's effect, if this placement is a trap. */
export function trapPayload(kind: FieldObject['kind'], player?: Combatant): { damage: number; burn?: number; pin?: number; fx: TrapFx } | undefined {
  const definition = FIELD_OBJECTS[kind];
  if (!('onEntry' in definition)) return;
  if (kind !== 'emberTrap') return definition.onEntry;
  const trap = FIELD_OBJECTS.emberTrap.onEntry;
  const hit = player ? directHitTraitDamage(trap.damage, player, undefined, 1, 'fire') : trap.damage;
  return { ...trap, damage: Math.floor(hit * elementalDamageFactor(player, 'fire')), burn: elementalStacks(trap.burn, 'burn', player) };
}

/** Match a trap to the enemy footprint shown on the battlefield. */
function coversTrapTile(unit: HeroUnit, tile: FieldSlot, field: readonly HeroUnit[]) {
  return !unit.inReserve && !isAloft(unit) &&
    cellsOf({ ...unit, col: drawColumnOf(unit, field) }).some(cell =>
      // Footprint cells are half a column wide, and a centered 1.5-wide
      // unit can start on a quarter-column. Touching an edge alone is not entry.
      cell.row === tile.row && cell.col < tile.col + 1 && cell.col + .5 > tile.col);
}

/** Spend one charge per new grounded enemy, including one displaced onto the tile. */
export function triggerEnteredTraps(before: CombatState, after: CombatState): CombatState {
  if ((!TRAPS_ENABLED && !after.player.legacyStoryPolish) || !after.fieldObjects?.length || (before.heroes === after.heroes && before.fieldObjects === after.fieldObjects)) return after;
  return after.fieldObjects.reduce((current, object) => {
    const payload = trapPayload(object.kind, current.player);
    const tile = payload && fieldSlotOf(object.slot);
    if (!payload || !tile) return current;
    const movedTrap = before.fieldObjects?.some(prior => prior.uid === object.uid && prior.slot !== object.slot);
    const entrants = current.heroes.filter(unit => {
      const old = before.heroes.find(hero => hero.uid === unit.uid);
      return unit.hp > 0 && old && (movedTrap || !coversTrapTile(old, tile, before.heroes)) && coversTrapTile(unit, tile, after.heroes);
    }).sort((a, b) => a.uid - b.uid);
    let next = current;
    let remaining = object.hitsRemaining;
    for (const entrant of entrants) {
      if (remaining <= 0) break;
      remaining--;
      let struck = payload.damage > 0 ? takeHit(entrant, payload.damage, 'utility') : entrant;
      if (payload.burn && struck.hp > 0) struck = addStatus(struck, 'burn', payload.burn);
      if (payload.pin && struck.hp > 0) struck = addStatus(struck, 'pin', payload.pin);
      next = {
        ...next,
        heroes: next.heroes.map(unit => unit.uid === entrant.uid ? struck : unit),
        fieldExplosions: [...(next.fieldExplosions ?? []).slice(-9),
          { uid: object.uid, slot: object.slot, kind: 'trap', targets: [entrant.uid], triggerLeft: remaining, trapFx: payload.fx }],
      };
    }
    if (remaining === object.hitsRemaining) return current;
    return { ...next, fieldObjects: next.fieldObjects?.flatMap(unit => unit.uid !== object.uid ? [unit]
      : remaining > 0 ? [{ ...unit, hitsRemaining: remaining }] : []) ?? [] };
  }, after);
}

/** The player's advance stops at an armed Frontline trap. */
export const hasFrontlineTrap = (state: CombatState): boolean =>
  !!state.fieldObjects?.some(object => isTrap(object.kind) && fieldSlotOf(object.slot)?.row === 'front');

/** Remove an allied trap without spending charges, energy, or triggering it. */
export function disarmTrap(state: CombatState, uid: number): CombatState {
  const object = state.fieldObjects?.find(unit => unit.uid === uid);
  if (object && !isTrap(object.kind) && equipmentValue(state.player.equipment, 'detonate') && state.equipmentCounters?.detonate !== state.turn &&
      (FIELD_OBJECTS[object.kind].onDeath || object.kind === 'matchbox')) {
    const fired = detonateFieldObject(state, object);
    return { ...fired, equipmentCounters: { ...fired.equipmentCounters, detonate: state.turn }, player: { ...revealActionCloak(fired.player), equipmentDetonated: true } };
  }
  const trap = object && isTrap(object.kind) ? object : undefined;
  return trap ? { ...state, player: revealActionCloak(state.player), fieldObjects: state.fieldObjects?.filter(unit => unit.uid !== uid) ?? [] } : state;
}

export type FieldSlot = Cell & { id: number; position: number };

// The middle line uses staggered seats at the column boundaries. Leave the
// original IDs intact and assign only the new fourth middle seat a new ID.
export const FIELD_SLOTS: readonly FieldSlot[] = BATTLEFIELD_ROWS.flatMap((row, depth) => {
  const columns = row === 'back' ? [-.5, .5, 1.5, 2.5] : [0, 1, 2];
  return columns.map((col, index) => ({ id: index === BATTLEFIELD_COLUMNS ? 10 : depth * BATTLEFIELD_COLUMNS + index + 1, row, col, position: index + 1 }));
});

/** Golem attacks recur; barrel explosions and melts are one-offs. */
export const fieldBurstId = (event: FieldExplosion) => event.uid + ':' + (event.triggerLeft !== undefined ? 'ward-' + event.triggerLeft : event.turn ?? 'last');

/** A Cryobomb entering the event list is about to burst in playback. */
export function newCryobombs(before?: readonly FieldExplosion[], after?: readonly FieldExplosion[]) {
  if (!after?.length || after === before) return [];
  return after.filter(event => event.kind === 'cryobomb' && !before?.some(old => fieldBurstId(old) === fieldBurstId(event)));
}

/** Units caught in blast events that were not present on the preceding frame. */
export function newBlastTargets(before?: readonly FieldExplosion[], after?: readonly FieldExplosion[], kind?: FieldExplosion['kind']) {
  if (!after?.length || after === before) return [];
  return after.flatMap(event => event.kind !== kind || before?.some(old => fieldBurstId(old) === fieldBurstId(event)) ? [] : event.targets ?? []);
}

/** Resolve a stable placement seat without relying on display order. */
export const fieldSlotOf = (id: number) => FIELD_SLOTS.find(slot => slot.id === id);

/** A flank seat occupies only its in-bounds half cell. */
function seatColumns(col: number) {
  return [col, col + .5].filter(half => half >= 0 && half < BATTLEFIELD_COLUMNS);
}

/** Return the placement instruction, if any. */
export const placeEffectOf = (card: CardDef) =>
  card.effects.find((effect): effect is PlaceEffect => effect.kind === 'place');

/** Check both halves of the tile and the unit's displayed footprint. */
export function openFieldSlots(state: CombatState, includeTraps = true) {
  const formation = [...state.heroes, ...fieldUnitAnchors(state, false)];
  const displayed = state.heroes.map(hero => ({ ...hero, col: drawColumnOf(hero, formation) }));
  return FIELD_SLOTS.filter(({ id, row, col }) => activeRows().includes(row) &&
    !state.fieldObjects?.some(object => object.slot === id && (includeTraps || !isTrap(object.kind))) &&
    [state.heroes, displayed].every(field => seatColumns(col).every(half => isCellOpen(field, { row, col: half }))))
    .map(slot => slot.id);
}

/** Traps can be placed one line deeper than summons and barrels. */
export const openPlacementSlots = (state: CombatState, effect?: PlaceEffect) => {
  if ((effect?.object === 'sedgeSaint' && state.sedgeSaintSummoned) ||
      (effect?.object === 'kilnWitness' && state.kilnWitnessSummoned) || (effect?.object === 'shadeclutch' && state.shadeclutchSummoned)) return [];
  const midline = effect && isTrap(effect.object);
  return openFieldSlots(state).filter(slot => {
    const row = fieldSlotOf(slot)?.row;
    return row === 'front' || (midline && row === 'back');
  });
};

/** Repair adds to a living summon without spending a Trigger or firing its effect. */
export function repairFieldSummon(state: CombatState, uid: number, amount: number): CombatState {
  const summon = state.fieldObjects?.find(object => object.uid === uid && object.hitsRemaining > 0 && !isTrap(object.kind));
  if (!summon || !Number.isSafeInteger(amount) || amount <= 0) return state;
  if (summon.hp !== undefined && summon.maxHp !== undefined) {
    const hp = Math.min(summon.maxHp, summon.hp + amount);
    return hp === summon.hp ? state : { ...state, fieldObjects: state.fieldObjects!.map(object => object === summon ? { ...object, hp } : object) };
  }
  const hitsRemaining = isHpSummon(summon.kind)
    ? Math.min(FIELD_OBJECTS[summon.kind].triggerHits, summon.hitsRemaining + amount)
    : summon.hitsRemaining + amount;
  if (hitsRemaining === summon.hitsRemaining) return state;
  const triggerCapacity = Math.max(summonTriggerCapacity(summon), hitsRemaining);
  return { ...state, fieldObjects: state.fieldObjects!.map(object =>
    object === summon ? { ...object, hitsRemaining, triggerCapacity } : object) };
}

export const summonStartingTrigger = (kind: FieldObject['kind'], player?: Combatant): number =>
  player?.legacyIceSummonDurability && (kind === 'iceGolem' || kind === 'iceBenny') ? 3 : FIELD_OBJECTS[kind].triggerHits;

export const summonTriggerCapacity = (object: FieldObject): number =>
  object.triggerCapacity ?? FIELD_OBJECTS[object.kind].triggerHits;

/** Adapt stationary allies to the existing seat solver, never the enemy roster. */
export function fieldUnitAnchors(state: Pick<CombatState, 'fieldObjects'>, includeBarrels = true, includeTraps = false): HeroUnit[] {
  return (state.fieldObjects ?? []).flatMap(object => {
    if ((!includeTraps && isTrap(object.kind)) || (!includeBarrels && object.kind === 'explodingBarrel')) return [];
    const slot = fieldSlotOf(object.slot);
    if (!slot) return [];
    const blocker: HeroUnit = { ...createCombatant(object.hp ?? object.hitsRemaining, object.maxHp ?? summonTriggerCapacity(object)), uid: object.uid, heroId: 'ballista',
      row: slot.row, col: slot.col, might: 1, moveIndex: 0, isFieldObject: true };
    return [blocker];
  });
}

/** Supply stationary allies to formation geometry without adding enemy turns. */
export function fieldWithObjects(state: CombatState, includeBarrels = true): HeroUnit[] {
  const anchors = fieldUnitAnchors(state, includeBarrels);
  return anchors.length ? [...state.heroes, ...anchors] : state.heroes;
}

/** Run a positional change without exposing allied objects as enemy targets. */
export function moveAroundFieldObjects(state: CombatState, move: (field: HeroUnit[]) => HeroUnit[], includeBarrels = true): HeroUnit[] {
  const field = fieldWithObjects(state, includeBarrels);
  const moved = move(field);
  if (field === moved) return state.heroes;
  return field === state.heroes ? moved : moved.filter(unit => !state.fieldObjects?.some(object => object.uid === unit.uid));
}

export const minimumPlacementCount = (effect: PlaceEffect) => effect.object === 'iceWall' ? 1 : effect.count;

/** Check if the card has enough open tiles to play. */
export const hasPlacementRoom = (state: CombatState, effect: PlaceEffect) =>
  effect.count > 0 && openPlacementSlots(state, effect).length >= minimumPlacementCount(effect);

/** Reject partial, repeated, or already occupied tile selections. */
export function canPlaceFieldObjects(state: CombatState, effect: PlaceEffect, slots: readonly number[]) {
  const open = openPlacementSlots(state, effect);
  const required = effect.object === 'iceWall' ? Math.min(open.length, effect.count) : effect.count;
  return required > 0 && slots.length === required && new Set(slots).size === slots.length &&
    slots.every(slot => open.includes(slot));
}

/** The aura is separate from normal Wrath, so expiring or cleansing other buffs cannot eat it. */
function withWrathAura(state: CombatState, objects: readonly FieldObject[]): CombatState {
  const wrath = objects.reduce((sum, object) => sum + (object.kind === 'iceBeacon' ? FIELD_OBJECTS.iceBeacon.wrathAura : 0), 0);
  if (wrath === (state.player.fieldWrath ?? 0)) return { ...state, fieldObjects: objects };
  const { fieldWrath: _previous, ...player } = state.player;
  return { ...state, fieldObjects: objects, player: { ...player, ...(wrath > 0 && { fieldWrath: wrath }) } };
}

/** Put every object on the field together, or make no changes. */
export function placeFieldObjects(state: CombatState, effect: PlaceEffect, slots: readonly number[]): CombatState {
  if (!canPlaceFieldObjects(state, effect, slots)) return state;
  const kind = isTrap(effect.object) ? 'trap' : 'trigger';
  const shadeclutch = effect.object === 'shadeclutch';
  const hpSummon = isHpSummon(effect.object);
  const extra = !hpSummon && state.equipmentCounters?.[kind] !== state.turn && !state.equipmentAutomatic ? equipmentValue(state.player.equipment, kind) : 0;
  const frostBonus = effect.object === 'cryobomb' && !state.equipmentAutomatic && state.equipmentCounters?.frostSacristan !== state.turn ? equipmentValue(state.player.equipment, 'frostSacristan') * 2 : 0;
  const downside = kind === 'trigger' && !hpSummon ? equipmentValue(state.player.equipment, 'detonate') + (frostBonus ? 1 : 0) : 0;
  const baseTrigger = summonStartingTrigger(effect.object, state.player);
  const hitsRemaining = Math.max(1, baseTrigger + extra - downside);
  const maxHp = frostSummonMaxHp(effect.object, state.player);
  const objects: FieldObject[] = slots.map((slot, index) => ({ uid: state.nextUid + index, slot, kind: effect.object, hitsRemaining, ...(maxHp !== undefined && { hp: maxHp, maxHp }), ...(effect.object === 'kilnWitness' && { expiresAtTurn: state.turn + FIELD_OBJECTS.kilnWitness.lifetime }), ...(frostBonus && { frostBonus }), ...((extra || downside || baseTrigger !== FIELD_OBJECTS[effect.object].triggerHits) && { triggerCapacity: hitsRemaining }) }));
  return withWrathAura({ ...state, ...(effect.object === 'sedgeSaint' && { sedgeSaintSummoned: true as const }),
    ...(effect.object === 'kilnWitness' && { kilnWitnessSummoned: true as const }), ...(shadeclutch && { shadeclutchSummoned: true as const, player: addFixedGuard(state.player, 8) }), ...((frostBonus || extra) && { equipmentCounters: { ...state.equipmentCounters, ...(frostBonus && { frostSacristan: state.turn }), ...(extra && { [kind]: state.turn }) } }), nextUid: state.nextUid + objects.length }, [...state.fieldObjects ?? [], ...objects]);
}

/** Slide an armed trap one row at a time, including under a grounded enemy. */
function shoveTrap(state: CombatState, object: FieldObject, rows: number, direction: 1 | -1): CombatState {
  let current = state;
  let tile = fieldSlotOf(object.slot);
  for (let step = 0; step < rows && tile; step++) {
    const row = rowShifted(tile.row, direction);
    if (!row) break;
    const col = tile.col;
    const seats = FIELD_SLOTS.filter(seat => seat.row === row && !current.fieldObjects?.some(other => other.slot === seat.id));
    const hasEnemy = (seat: FieldSlot) => current.heroes.some(unit => unit.hp > 0 && coversTrapTile(unit, seat, current.heroes));
    const next = seats.sort((a, b) => Math.abs(a.col - col) - Math.abs(b.col - col) || Number(hasEnemy(b)) - Number(hasEnemy(a)) || a.id - b.id)[0];
    if (!next) break;
    const moved = { ...current,
      ...(direction === 1 && { followUpReady: true }),
      fieldObjects: current.fieldObjects?.map(item => item.uid === object.uid ? { ...item, slot: next.id } : item) ?? [],
    };
    current = triggerEnteredTraps(current, moved);
    if (!current.fieldObjects?.some(item => item.uid === object.uid)) break;
    tile = next;
  }
  return current;
}

/** Push an existing object back to the closest open tile on the next reachable line. */
export function shoveFieldObject(state: CombatState, uid: number, rows: number, direction: 1 | -1 = 1): CombatState {
  const object = state.fieldObjects?.find(item => item.uid === uid);
  let tile = object && fieldSlotOf(object.slot);
  if (!object || !tile) return state;
  if (isTrap(object.kind)) return shoveTrap(state, object, rows, direction);
  const open = new Set(openFieldSlots(state, false));
  for (let step = 0; step < rows;) {
    let next: FieldSlot | undefined;
    for (let distance = 1; distance <= rows - step; distance += 1) {
      const row = rowShifted(tile.row, direction * distance);
      if (!row) break;
      const column = tile.col;
      next = FIELD_SLOTS.filter(spot => spot.row === row && open.has(spot.id))
        .sort((a, b) => Math.abs(a.col - column) - Math.abs(b.col - column) || a.position - b.position)[0];
      if (next) { step += distance; break; }
    }
    if (!next) break;
    tile = next;
  }
  const slot = tile.id;
  if (slot === object.slot) return state;
  return { ...state, ...(direction === 1 && { followUpReady: true }), fieldObjects: state.fieldObjects?.map(item => item.uid === uid ? { ...item, slot } : item) ?? [] };
}

/** Only an object in the enemy's immediately nearer tile can block its advance. */
export function blockingFieldObject(unit: HeroUnit, objects: readonly FieldObject[]): FieldObject | undefined {
  if (!objects.length || unit.inReserve || isAloft(unit) || isAnchored(unit) || isPinned(unit) ||
      rowDepth(unit.row) <= rowDepth(preferredRow(unit))) return undefined;
  const row = rowShifted(unit.row, -1);
  if (!row) return undefined;
  const route = cellsOf({ ...unit, row }).filter(cell => cell.row === row);
  return objects.find(({ slot, kind }) => {
    if (isTrap(kind)) return false;
    const tile = fieldSlotOf(slot);
    return tile?.row === row && route.some(cell => cell.col === tile.col || cell.col === tile.col + .5);
  });
}

export function inSummonTauntReach(unit: HeroUnit, object: FieldObject): boolean {
  const tile = fieldSlotOf(object.slot);
  return !!tile && golemCanReach(unit) && inFieldAttack(unit, tile, FIELD_OBJECTS.iceGolem.turnAttack);
}

export function tauntingSummon(unit: HeroUnit, objects: readonly FieldObject[]): FieldObject | undefined {
  if (!unit.summonTaunt || !golemCanReach(unit)) return undefined;
  return objects.find(object => object.uid === unit.summonTaunt?.sourceUid && (object.hp ?? 0) > 0);
}

/** Summons with their own HP have one Intercept charge. */
export function fieldSummonHasIntercept(object: FieldObject): boolean {
  return (object.hp !== undefined && isFrostSummon(object.kind)) || isHpSummon(object.kind);
}

function interceptHealth(object: FieldObject): number {
  return object.hp ?? object.hitsRemaining;
}

/** Spend the summon's own charge to guard the villain through two enemy turns. */
export function canActivateGolemIntercept(object: FieldObject): boolean {
  return fieldSummonHasIntercept(object) && interceptHealth(object) > 0 && object.hitsRemaining > 0 && !object.interceptSpent;
}

export function activateGolemIntercept(state: CombatState, uid: number): CombatState {
  const source = state.fieldObjects?.find(object => object.uid === uid);
  if (!source || !canActivateGolemIntercept(source) || state.fieldObjects?.some(object => object.interceptActive)) return state;
  return { ...state, fieldObjects: state.fieldObjects!.map(object => object === source
    ? { ...object, interceptActive: true, interceptTurnsLeft: 2 as const, interceptSpent: true } : object) };
}

export function activeGolemInterceptor(state: Pick<CombatState, 'fieldObjects'>, shooter?: HeroUnit): FieldObject | undefined {
  return state.fieldObjects?.find(object => fieldSummonHasIntercept(object) && object.interceptActive && interceptHealth(object) > 0 &&
    (!shooter || fieldObjectInShotPath(object, shooter)));
}

/** Shared firing path for active Intercept and static walls. */
export function fieldObjectInShotPath(object: FieldObject, shooter: HeroUnit): boolean {
  const tile = fieldSlotOf(object.slot);
  if (!tile || rowDepth(tile.row) > rowDepth(combatRowOf(shooter))) return false;
  const column = shooter.col + (cellsOf(shooter).filter(cell => cell.row === shooter.row).length - 1) / 4;
  return column >= tile.col && column < tile.col + 1;
}

/** Find the nearest section in the shooter's column on the way to the player. */
export function interceptingFieldObject(state: CombatState, shooter: HeroUnit) {
  return (state.fieldObjects ?? []).flatMap(object => {
    const tile = fieldSlotOf(object.slot);
    if (!tile || !('interceptsRange' in FIELD_OBJECTS[object.kind]) || !fieldObjectInShotPath(object, shooter)) return [];
    return [{ object, depth: rowDepth(tile.row) }];
  }).sort((a, b) => b.depth - a.depth)[0]?.object;
}

/** Resolve the trigger after removing its source, so it can never fire twice. */
export function hitFieldObject(state: CombatState, uid: number, impact?: FieldImpact, hpDamage = 0): CombatState {
  const objects = state.fieldObjects ?? [];
  const object = objects.find(item => item.uid === uid);
  if (!object || (isTrap(object.kind) && impact?.kind !== 'card')) return state;
  if (isHpSummon(object.kind) && hpDamage <= 0) return state;
  const hpBefore = object.hp;
  const isHpHit = hpBefore !== undefined && impact?.kind !== 'turnEnd';
  const hpLost = hpBefore === undefined ? 0 : Math.min(hpBefore, Math.max(0, Math.ceil(hpDamage) - (object.guard ?? 0)));
  const hits = state.fieldHits ?? [];
  const id = (hits.at(-1)?.id ?? 0) + 1;
  const recorded: CombatState = { ...state,
    fieldHits: [...hits.slice(1 - FIELD_HIT_HISTORY_LIMIT), { id, uid: object.uid, slot: object.slot, ...(impact && { impact }), ...((isTrap(object.kind) || isHpHit) && { noTrigger: true }), ...(isHpHit && hpLost > 0 && { hpDamage: hpLost }) }],
  };
  if (isTrap(object.kind)) return recorded;
  if (object.hp !== undefined && impact?.kind !== 'turnEnd') {
    if (hpDamage <= 0) return recorded;
    const damage = Math.ceil(hpDamage);
    const guard = object.guard ?? 0;
    const hp = object.hp - hpLost;
    if (hp <= 0) return detonateFieldObject(recorded, object);
    return { ...recorded, fieldObjects: objects.map(item => item === object
      ? { ...item, hp, ...(guard > 0 && { guard: Math.max(0, guard - damage) }) } : item) };
  }
  if (object.hp !== undefined && impact?.kind === 'turnEnd') {
    if (object.hitsRemaining <= 1 && !object.interceptActive) return detonateFieldObject(recorded, object);
    return { ...recorded, fieldObjects: objects.map(item => item === object
      ? { ...item, hitsRemaining: Math.max(0, item.hitsRemaining - 1) } : item) };
  }
  const struck = (object.kind === 'iceWard' || isChapelSentinel(object.kind)) ? pulseIceWard(recorded, object) : recorded;
  const attackDamage = isHpSummon(object.kind) ? Math.max(1, Math.ceil(hpDamage)) : 1;
  const guard = object.guard ?? 0;
  const durabilityLoss = Math.max(0, attackDamage - guard);
  if (object.hitsRemaining > durabilityLoss) {
    return { ...struck, fieldObjects: objects.map(item => item === object
      ? { ...object, hitsRemaining: object.hitsRemaining - durabilityLoss,
          ...(guard > 0 && { guard: Math.max(0, guard - attackDamage) }) }
      : item) };
  }
  return detonateFieldObject(struck, object);
}

/** True-HP guard refreshes like other Guard; remove an expired Witness before the next player turn. */
export function openFieldGuardTurn(state: CombatState): CombatState {
  const expired = (state.fieldObjects ?? []).filter(object => object.interceptActive && object.hitsRemaining <= 0);
  if (expired.length) state = expired.reduce(detonateFieldObject, state);
  if (state.heroes.some(unit => unit.summonTaunt)) {
    state = { ...state, heroes: state.heroes.map(unit => {
      if (!unit.summonTaunt) return unit;
      const { summonTaunt, ...rest } = unit;
      return summonTaunt.turns > 1 ? { ...rest, summonTaunt: { ...summonTaunt, turns: summonTaunt.turns - 1 } } : rest;
    }) };
  }
  if (state.fieldObjects?.some(object => object.interceptActive)) {
    state = { ...state, fieldObjects: state.fieldObjects.map(object => {
      if (!object.interceptActive) return object;
      if (object.interceptTurnsLeft === 2) return { ...object, interceptTurnsLeft: 1 as const };
      const { interceptActive: _expired, interceptTurnsLeft: _turns, ...rest } = object;
      return rest;
    }) };
  }
  if (!state.fieldObjects?.some(object => object.kind === 'kilnWitness')) return state;
  return { ...state, fieldObjects: state.fieldObjects.flatMap(object => object.kind !== 'kilnWitness' ? [object]
    : state.turn >= (object.expiresAtTurn ?? state.turn) ? []
    : [{ ...object, guard: FIELD_OBJECTS.kilnWitness.fixedGuard }]) };
}

/** Each legacy summon loses one Trigger point at turn end; traps only spend charges on entry. */
export function tickFieldTriggers(state: CombatState): CombatState {
  return (state.fieldObjects ?? []).reduce((current, object) => hitFieldObject(current, object.uid, { kind: 'turnEnd' }), state);
}

/** A close-range sweep uses actual rows and physical footprints, including diagonals. */
function inFieldAttack(unit: HeroUnit, tile: FieldSlot, effect: OnDeathEffect) {
  if (effect.target === 'line') return combatRowOf(unit) === tile.row;
  return cellsOf(unit).some(cell => Math.abs(rowDepth(cell.row) - rowDepth(tile.row)) <= 1 &&
    Math.abs(cell.col + .25 - (tile.col + .5)) <= 1.25);
}

/** The nearest placed unit counts like a grounded unit for closing distance. */
export function nearestSummonDepth(state: CombatState) {
  return Math.min(Infinity, ...(state.fieldObjects ?? []).flatMap(object => {
    if (isTrap(object.kind)) return [];
    const row = fieldSlotOf(object.slot)?.row;
    return row ? [rowDepth(row)] : [];
  }));
}

/** How far a placed unit shifted, relative to the player. */
export function summonTravel(before: CombatState, after: CombatState) {
  return Math.max(0, ...(after.fieldObjects ?? []).flatMap(object => {
    const prior = before.fieldObjects?.find(old => old.uid === object.uid);
    const from = prior && fieldSlotOf(prior.slot);
    const to = fieldSlotOf(object.slot);
    return from && to ? [Math.abs(rowDepth(from.row) - rowDepth(to.row))] : [];
  }));
}

/** Shift all placed units with the formation, without counting a Trigger or taking a combat step. */
export function shiftSummonsWithFormation(state: CombatState, delta: number): CombatState {
  if (!delta) return state;
  const direction = Math.sign(delta);
  const summons = (state.fieldObjects ?? []).filter(object => !isTrap(object.kind)).map(object => ({ object, tile: fieldSlotOf(object.slot) }));
  summons.sort((a, b) => direction * (rowDepth(b.tile?.row ?? 'front') - rowDepth(a.tile?.row ?? 'front')));
  return summons.reduce((current, { object, tile }) => {
    if (!tile) return current;
    const open = new Set(openFieldSlots(current, false));
    const furthest = Math.min(Math.abs(delta), direction < 0 ? rowDepth(tile.row) : activeRows().length - rowDepth(tile.row) - 1);
    for (let step = furthest; step > 0; step -= 1) {
      const row = rowShifted(tile.row, direction * step);
      const seat = FIELD_SLOTS.filter(candidate => candidate.row === row && open.has(candidate.id))
        .sort((a, b) => Math.abs(tile.col - a.col) - Math.abs(tile.col - b.col) || a.id - b.id)[0];
      if (!seat) continue;
      return { ...current, fieldObjects: current.fieldObjects?.map(item => item.uid === object.uid ? { ...item, slot: seat.id } : item) ?? [] };
    }
    return current;
  }, state);
}

/** Check the golem’s final seat after the regular roster shifts. */
export function summonsFitFormation(state: CombatState) {
  const hasGolem = state.fieldObjects?.some(object => isIceGolem(object.kind));
  if (!hasGolem) return true;
  const available = new Set(openFieldSlots({ ...state, fieldObjects: state.fieldObjects!.filter(object => !isIceGolem(object.kind)) }, false));
  return state.fieldObjects!.every(object => !isIceGolem(object.kind) || available.has(object.slot));
}

/** Grounded enemies are the only targets a golem can walk towards or swing at. */
const golemCanReach = (unit: HeroUnit) => unit.hp > 0 && !unit.inReserve && !isAloft(unit);

/** Distance from a seat to the nearest occupied part of an enemy. */
function fieldDistance(tile: FieldSlot, unit: HeroUnit) {
  return Math.min(...cellsOf(unit).map(cell =>
    Math.hypot(rowDepth(cell.row) - rowDepth(tile.row), cell.col + .25 - (tile.col + .5))));
}

/** Take one open forward or side step; once in slam range, hold position. */
function advanceGolem(state: CombatState, golem: FieldObject): CombatState {
  const tile = fieldSlotOf(golem.slot);
  if (!tile) return state;
  const enemy = state.heroes.filter(golemCanReach)
    .map(unit => ({ unit, distance: fieldDistance(tile, unit) }))
    .sort((a, b) => a.distance - b.distance || a.unit.uid - b.unit.uid)[0];
  if (!enemy || inFieldAttack(enemy.unit, tile, FIELD_OBJECTS.iceGolem.turnAttack)) return state;
  const open = new Set(openFieldSlots(state, false));
  const nextRow = rowShifted(tile.row, 1);
  const next = FIELD_SLOTS.filter(slot => open.has(slot.id) && (
    (slot.row === tile.row && Math.abs(slot.col - tile.col) === 1) ||
    (slot.row === nextRow && Math.abs(slot.col - tile.col) <= .5)
  )).map(slot => ({ slot, distance: fieldDistance(slot, enemy.unit) }))
    .filter(candidate => candidate.distance < enemy.distance)
    .sort((a, b) => a.distance - b.distance || rowDepth(b.slot.row) - rowDepth(a.slot.row) || a.slot.id - b.slot.id)[0];
  if (!next) return state;
  return { ...state, fieldObjects: state.fieldObjects?.map(object =>
    object.uid === golem.uid ? { ...object, slot: next.slot.id } : object) ?? [] };
}

/** Advance all golems in placement order, so no two claim one square. */
export function advanceFieldGolems(state: CombatState) {
  return (state.fieldObjects ?? []).reduce((current, object) => isIceGolem(object.kind) ? advanceGolem(current, object) : current, state);
}

const OLD_ICE_SUMMON_ATTACK = {
  rimeFamiliar: { damage: 4, frost: 2 }, iceBenny: { damage: 6, frost: 0 }, iceGolem: { damage: 15, frost: 0 },
} as const;

export const isFrostSummon = (kind: FieldObject['kind']): kind is keyof typeof OLD_ICE_SUMMON_ATTACK =>
  kind === 'iceBenny' || kind === 'iceGolem' || kind === 'rimeFamiliar';

const ICE_SUMMON_BASE_HP = { rimeFamiliar: 12, iceBenny: 16, iceGolem: 24 } as const;

/** Max HP is set when summoned using Elemental %, independent of Magic Damage. */
export function frostSummonMaxHp(kind: FieldObject['kind'], player?: Combatant): number | undefined {
  if (kind === 'colossus') return 54;
  if (!isFrostSummon(kind) || player?.legacyIceSummonDurability) return;
  const percent = player ? combatantBonuses(player).elementalPercent : 0;
  return Math.max(1, Math.round(ICE_SUMMON_BASE_HP[kind] * (100 + percent) / 100));
}

export const frostSummonUsesMagic = (kind: FieldObject['kind'], player?: Combatant) =>
  isFrostSummon(kind) && !player?.legacyFrostSummons && !player?.legacyIceSummonScaling;

const oldIceSummonAttack = (kind: FieldObject['kind'], player?: Combatant) =>
  player?.legacyFrostSummons && isFrostSummon(kind) ? OLD_ICE_SUMMON_ATTACK[kind] : undefined;

export function fieldFrostOnHit(kind: FieldObject['kind'], player?: Combatant): number {
  const definition = FIELD_OBJECTS[kind];
  const amount = oldIceSummonAttack(kind, player)?.frost ?? ('frostOnAttack' in definition ? definition.frostOnAttack : 0);
  return amount > 0 ? elementalStacks(amount, 'frost', player) : 0;
}

/** Resolve the same per-hit Magic and Wrath scaling for summon intents and combat. */
export function fieldObjectDamage(kind: FieldObject['kind'], player?: Combatant): number {
  const definition = FIELD_OBJECTS[kind];
  const base = oldIceSummonAttack(kind, player)?.damage ?? ('turnAttack' in definition ? definition.turnAttack.amount : definition.onDeath?.amount ?? 0);
  const bomb = placedBombOf(kind);
  const element = kind === 'cinderHound' || kind === 'lanternWhelp' ? 'fire'
    : kind === 'cryobomb' || (isFrostSummon(kind) && !frostSummonUsesMagic(kind, player)) ? 'ice'
    : bomb && 'element' in bomb ? bomb.element : undefined;
  if (base <= 0 || !player) return base;
  const damage = buffedAttackDamage(base, player, kind === 'colossus' ? 'melee' : 'magic', false, 1, kind === 'colossus' ? 'blunt' : undefined, element);
  return isIceGolem(kind) ? Math.floor(scaleStoryCurioAmount(damage,
    storyCurioModifierPercent(player.storyCurioFight, 'summonDamage'))) : damage;
}

/** Ice Ward uses the same Guard bonuses as a one-time Guard card. */
export function fieldTriggeredGuard(kind: FieldObject['kind'], player?: Combatant): number {
  const definition = FIELD_OBJECTS[kind];
  const base = 'triggeredGuard' in definition ? definition.triggeredGuard : 0;
  return player ? guardAmount(base, player) : base;
}

export const iceWardGuard = (player?: Combatant) => fieldTriggeredGuard('iceWard', player);

/** Each live golem swings once before Trigger counts down. */
export function attackWithFieldGolems(state: CombatState, alreadyActedUids: readonly number[] = []): CombatState {
  return (state.fieldObjects ?? []).reduce((current, object) => {
    if (alreadyActedUids.includes(object.uid) || !isIceGolem(object.kind)) return current;
    const tile = fieldSlotOf(object.slot);
    if (!tile) return current;
    const effect = FIELD_OBJECTS[object.kind].turnAttack;
    const adjacent = current.heroes.filter(unit => golemCanReach(unit) && inFieldAttack(unit, tile, effect));
    const targets = ((object.kind === 'iceBenny' || object.kind === 'rimeFamiliar' || object.kind === 'cinderHound' || object.kind === 'brambleFamiliar' || object.kind === 'sedgeSaint' || object.kind === 'shadeclutch')
      ? adjacent.sort((a, b) => fieldDistance(tile, a) - fieldDistance(tile, b) || a.uid - b.uid).slice(0, 1)
      : adjacent).map(unit => unit.uid);
    if (!targets.length) return current;
    const damage = fieldObjectDamage(object.kind, current.player);
    const frost = fieldFrostOnHit(object.kind, current.player);
    const definition = FIELD_OBJECTS[object.kind];
    const summon = eventSummonArt(object.kind);
    const firstHitDisrupt = 'firstHitDisrupt' in definition && !object.firstHitSpent ? definition.firstHitDisrupt : 0;
    const firstHitPoison = 'firstHitPoison' in definition && !object.firstHitSpent ? definition.firstHitPoison : 0;
    const player = 'allyHealPercent' in definition && current.player.hp > 0
      ? heal(current.player, healEffectBase({ amount: definition.allyHealPercent, percentMaxHp: true }, current.player.maxHp))
      : current.player;
    const afterSummonHit: CombatState = { ...current, player, ...((firstHitPoison || firstHitDisrupt) && { fieldObjects: current.fieldObjects?.map(item =>
      item.uid === object.uid ? { ...item, firstHitSpent: true as const } : item) ?? [] }), heroes: current.heroes.map(unit => {
      if (!targets.includes(unit.uid)) return unit;
      // A Frost-only summon (0 damage) applies its status without a hit landing.
      const hit = damage > 0 ? takeHit(unit, damage, object.kind === 'colossus' ? 'melee' : 'magic') : unit;
      if (hit.hp <= 0) return hit;
      if (firstHitDisrupt && unit.uid === targets[0]) return hexBurst({
        ...hit, disruptedOutput: (hit.disruptedOutput ?? 0) + firstHitDisrupt, disruptCasts: (hit.disruptCasts ?? 0) + 1,
      }, current.player);
      if (firstHitPoison && unit.uid === targets[0]) return addStatus(hit, 'poison', firstHitPoison);
      if (frost > 0 && (unit.statuses.invincible === 0 || current.player.legacyFrostSummons)) return addStatus(hit, 'frost', frost);
      if ('burn' in definition) return addStatus(hit, 'burn', elementalStacks(definition.burn, 'burn', current.player));
      return hit;
    }),
      fieldExplosions: [...(current.fieldExplosions ?? []).slice(-9), { uid: object.uid, slot: object.slot, targets, kind: 'iceGolem', turn: state.turn, ...(summon && { summon }), ...((object.kind === 'iceBenny' || object.kind === 'rimeFamiliar') && { mini: true }) }],
    };
    return firstHitPoison ? applyUnnamedRingPoison(current, afterSummonHit, targets[0]) : afterSummonHit;
  }, state);
}

export type CryobombBlastBand = { row: Cell['row']; left: number; right: number };

/** Expand two tiles from the bomb, clipping the diamond to the battlefield. */
export function cryobombBlastBands(tile: Cell): readonly CryobombBlastBand[] {
  const radius = 2;
  const column = Math.max(0, Math.min(BATTLEFIELD_COLUMNS - 1, Math.round(tile.col)));
  return activeRows().toReversed().flatMap(row => {
    const radiusInRow = radius - Math.abs(rowDepth(row) - rowDepth(tile.row));
    if (radiusInRow < 0) return [];
    return [{ row, left: Math.max(0, column - radiusInRow), right: Math.min(BATTLEFIELD_COLUMNS, column + radiusInRow + 1) }];
  });
}

/** Use unit centers on the narrow band so a staggered boundary cannot tag both neighbors. */
export function inCryobombBlast(unit: HeroUnit, bands: readonly CryobombBlastBand[]) {
  if (unit.inReserve) return false;
  const footprint = cellsOf(unit);
  return bands.some(band => {
    const columns = footprint.filter(cell => cell.row === band.row).map(cell => cell.col + .25);
    if (!columns.length) return false;
    if (band.left === 0 && band.right === BATTLEFIELD_COLUMNS) return true;
    const center = (Math.min(...columns) + Math.max(...columns)) / 2;
    return center >= band.left && center < band.right;
  });
}

/** Resolve the placed unit's last effect once and free its tile. */
function pulseIceWard(state: CombatState, object: FieldObject): CombatState {
  const triggerLeft = object.hitsRemaining - 1;
  const guardGranted = fieldTriggeredGuard(object.kind, state.player);
  const summon = eventSummonArt(object.kind);
  const player = guardGranted > 0 ? addFixedGuard(state.player, guardGranted) : state.player;
  return { ...state, player, fieldExplosions: [...(state.fieldExplosions ?? []).slice(-9), {
    uid: object.uid, slot: object.slot, kind: triggerLeft === 0 ? 'iceWard' : 'iceWardPulse', triggerLeft, ...(summon && { summon }),
    ...(guardGranted > 0 && { guardGranted }),
  }] };
}

function detonateFieldObject(state: CombatState, object: FieldObject): CombatState {
  if (isHpSummon(object.kind)) return { ...state, fieldObjects: (state.fieldObjects ?? []).filter(item => item.uid !== object.uid) };
  if (isTrap(object.kind)) return state;
  const summon = eventSummonArt(object.kind);
  if (isIceGolem(object.kind)) return {
    ...state, fieldObjects: (state.fieldObjects ?? []).filter(item => item.uid !== object.uid),
    heroes: state.heroes.map(unit => {
      if (unit.summonTaunt?.sourceUid !== object.uid) return unit;
      const { summonTaunt: _cleared, ...rest } = unit;
      return rest;
    }),
    fieldExplosions: [...(state.fieldExplosions ?? []).slice(-9), { uid: object.uid, slot: object.slot, kind: 'iceGolemDeath', ...(summon && { summon }), ...((object.kind === 'iceBenny' || object.kind === 'rimeFamiliar') && { mini: true }) }],
  };
  if (object.kind === 'matchbox') {
    const { energy, draw } = FIELD_OBJECTS.matchbox.supplyOnEmpty;
    return { ...state, fieldObjects: (state.fieldObjects ?? []).filter(item => item.uid !== object.uid),
      pendingFieldSupply: { energy: energy + (state.pendingFieldSupply?.energy ?? 0), draw: draw + (state.pendingFieldSupply?.draw ?? 0) },
      fieldExplosions: [...(state.fieldExplosions ?? []).slice(-9), { uid: object.uid, slot: object.slot, kind: 'matchbox' }] };
  }
  if (object.kind === 'iceWard' || isChapelSentinel(object.kind)) return { ...state, fieldObjects: (state.fieldObjects ?? []).filter(item => item.uid !== object.uid) };
  if (object.kind === 'iceBeacon') {
    return withWrathAura({ ...state, fieldExplosions: [...(state.fieldExplosions ?? []).slice(-9),
      { uid: object.uid, slot: object.slot, kind: object.kind }] }, (state.fieldObjects ?? []).filter(item => item.uid !== object.uid));
  }
  const effect = FIELD_OBJECTS[object.kind].onDeath;
  const bomb = placedBombOf(object.kind);
  const tile = fieldSlotOf(object.slot);
  const blastBands = tile && object.kind === 'cryobomb' ? cryobombBlastBands(tile) : undefined;
  const targets: number[] = [];
  const damage = fieldObjectDamage(object.kind, state.player);
  const heroes = state.heroes.map(unit => {
    if (!effect || !tile || unit.hp <= 0 || isAloft(unit) || (bomb && unit.inReserve) || !(blastBands ? inCryobombBlast(unit, blastBands) : inFieldAttack(unit, tile, effect))) return unit;
    targets.push(unit.uid);
    if (object.kind === 'cryobomb') return addStatus(takeHit(unit, damage, 'magic'), 'frost', elementalStacks(FIELD_OBJECTS.cryobomb.frost + (object.frostBonus ?? 0), 'frost', state.player));
    const hit = damage > 0 ? takeHit(unit, damage, 'utility') : unit;
    if (!bomb || hit.hp <= 0) return hit;
    return addStatus(hit, bomb.status, elementalStacks(bomb.stacks, bomb.status, state.player));
  });
  const afterBlast: CombatState = {
    ...state,
    fieldObjects: (state.fieldObjects ?? []).filter(item => item.uid !== object.uid),
    fieldExplosions: [...(state.fieldExplosions ?? []).slice(-5), { uid: object.uid, slot: object.slot, ...(targets.length > 0 && { targets }), ...(object.kind === 'emberCask' || object.kind === 'rimeGlobe' || object.kind === 'stormLantern' || object.kind === 'sootcapCenser'
        ? { bombKind: object.kind } : object.kind !== 'explodingBarrel' ? { kind: object.kind } : {}) }],
    heroes,
  };
  return applyUnnamedRingPoison(state, afterBlast);
}

/** A Knockback can land on an allied barrel instead of being blocked by it. */
export function burstKnockbackBarrels(before: CombatState, after: CombatState): CombatState {
  if (!after.fieldObjects?.length) return after;
  const displaced = after.heroes.filter(unit => {
    const prior = before.heroes.find(hero => hero.uid === unit.uid);
    return prior && !unit.inReserve && !isAloft(unit) && (unit.row !== prior.row || unit.col !== prior.col);
  });
  if (!displaced.length) return after;
  const landings = displaced.flatMap(cellsOf);
  return after.fieldObjects.reduce((state, object) => {
    const tile = fieldSlotOf(object.slot);
    const collided = object.kind === 'explodingBarrel' && tile && landings.some(cell => cell.row === tile.row && (cell.col === tile.col || cell.col === tile.col + .5));
    return collided ? detonateFieldObject(state, object) : state;
  }, after);
}
