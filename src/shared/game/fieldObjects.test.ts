import assert from 'node:assert/strict';
import { test } from 'node:test';
import { autoTargets, canPlayCard, finishPlayerTurn, endTurn, endTurnSteps, playCard, playCardSteps, skipWait, startCombat, startPlayerTurn, targetsFor, wouldFell } from './combat.ts';
import { CARDS, getCard } from './cards.ts';
import { buffedAttackDamage, takeHit } from './combatant.ts';
import { canMove, move, moveFree, offeredMovement } from './movement.ts';
import { describeCard, GLOSSARY } from './describe.ts';
import { FIELD_OBJECTS, FIELD_SLOTS, advanceFieldGolems, attackWithFieldGolems, fieldObjectDamage, fieldSlotOf, iceWardGuard, hitFieldObject, isTrap, newBlastTargets, newCryobombs, openFieldSlots, openPlacementSlots, placeFieldObjects, shoveFieldObject, tickFieldTriggers, triggerEnteredTraps } from './fieldObjects.ts';
import { decksetOwnerOf } from './decksetCatalog.ts';
import { isRunAction } from './run.ts';
import { runUsesSpent } from './uses.ts';
import { sandboxReducer } from './sandbox.ts';
import type { CombatState } from './types.ts';

// --- FIXTURE ---
/** A confirmed frontline attacker, its ally, and a protected back-row target. */
function barrelFight(): CombatState {
  const state = startCombat({ hp: 90, maxHp: 90, deck: ['explodingBarrel', 'explodingBarrel', 'explodingBarrel', 'explodingBarrel'],
    heroIds: ['squire', 'squire', 'archer'], might: 1, seed: 4 });
  const heroes = state.heroes.map((unit, index) => ({
    ...unit, hp: 80, maxHp: 80, row: index < 2 ? 'front' as const : 'back' as const, col: index,
  }));
  return { ...state, heroes, energy: 10 };
}

// --- TESTS ---
void test('Matchbox places on the frontline with Trigger 10 and grants its supplies once', () => {
  const fight = barrelFight();
  const start: CombatState = { ...fight, hand: ['finalMatch'], usesSpent: { finalMatch: 2 }, drawPile: Array(14).fill('backhand') };
  const slot = openPlacementSlots(start)[0]!;
  assert.deepEqual(describeCard('finalMatch'), ['Place 1', 'Trigger 10', 'Draw 4', 'Energy 4', 'Consume 3/3']);
  const placed = playCard(start, 0, slot, [slot]);
  assert.equal(placed.energy, start.energy - 3);
  // Its last run use destroys the copy outright, so it skips the Removed pile.
  assert.deepEqual(placed.removedPile, []);
  assert.deepEqual(placed.exhausted, ['finalMatch']);
  assert.equal(placed.fieldObjects?.[0]?.kind, 'matchbox');
  assert.equal(placed.fieldObjects?.[0]?.hitsRemaining, 10);
  const aged = tickFieldTriggers(placed);
  assert.equal(aged.fieldObjects?.[0]?.hitsRemaining, 9);
  let state = aged;
  for (let i = 0; i < 8; i++) state = hitFieldObject(state, placed.nextUid - 1);
  assert.equal(state.fieldObjects?.[0]?.hitsRemaining, 1);
  assert.equal(state.pendingFieldSupply, undefined);
  const emptied = tickFieldTriggers(state);
  assert.deepEqual(emptied.fieldObjects, []);
  assert.deepEqual(emptied.pendingFieldSupply, { energy: 4, draw: 4 });
  const { pendingFieldSupply: _queued, ...control } = emptied;
  const before = startPlayerTurn(control);
  const after = startPlayerTurn(emptied);
  assert.equal(after.energy - before.energy, 2);
  assert.equal(before.bonusEnergyGained, undefined);
  assert.equal(after.bonusEnergyGained, 2, 'show the portion of the Matchbox bonus that fits');
  assert.equal(startPlayerTurn({ ...emptied, reserve: 4 - before.energy }).bonusEnergyGained, 1, 'only the bonus that fits above the refill');
  assert.equal(before.drawPile.length - after.drawPile.length, 4);
  assert.equal(after.pendingFieldSupply, undefined);
});
void test('Matchbox carries spent uses into new fights and destroys its exact copy on the third', () => {
  let spent = {};
  for (let use = 1; use <= 3; use++) {
    const fight = startCombat({ hp: 90, maxHp: 90, deck: ['finalMatch'], heroIds: ['squire'],
      might: 1, seed: 4, copyImbues: {}, usesSpent: spent });
    const slot = openPlacementSlots(fight)[0]!;
    const after = playCard({ ...fight, energy: 3 }, 0, slot, [slot]);
    assert.ok(after.fieldObjects?.some(object => object.kind === 'matchbox'));
    assert.deepEqual(after.copies?.destroyed, use === 3 ? [0] : []);
    assert.deepEqual(after.removedPile, []);
    assert.deepEqual(after.exhausted, use === 3 ? ['finalMatch'] : []);
    spent = runUsesSpent(after.usesSpent);
    assert.deepEqual(spent, use === 3 ? {} : { finalMatch: use });
  }
});

void test('Repair 1 adds a Trigger to exactly the chosen summon and cannot target traps or enemies', () => {
  assert.equal(GLOSSARY.Repair?.category, 'keyword');
  const original = CARDS.iceWard;
  Object.assign(CARDS, { iceWard: { ...original, effects: [{ kind: 'repair', amount: 1 }] } });
  try {
    const initial = barrelFight();
    const ready: CombatState = {
      ...initial, hand: ['iceWard'],
      fieldObjects: [
        { uid: 100, slot: FIELD_SLOTS[0]!.id, kind: 'iceGolem', hitsRemaining: 3 },
        { uid: 101, slot: FIELD_SLOTS[1]!.id, kind: 'cryobomb', hitsRemaining: 2 },
        { uid: 102, slot: FIELD_SLOTS[2]!.id, kind: 'spikeTrap', hitsRemaining: 1 },
      ],
    };
    assert.equal(canPlayCard({ ...ready, fieldObjects: [] }, 0), false);
    assert.equal(canPlayCard(ready, 0), true);
    assert.deepEqual(describeCard('iceWard'), ['Repair 1']);
    assert.deepEqual(targetsFor(ready, 'iceWard').map(unit => unit.uid), [100, 101]);
    assert.deepEqual(autoTargets(ready, 0), [101]);
    assert.equal(playCard(ready, 0, 102), ready);
    assert.equal(playCard(ready, 0, ready.heroes[0]!.uid), ready);
    const after = playCard(ready, 0, 100);
    assert.equal(after.energy, ready.energy - 1);
    assert.deepEqual(after.fieldObjects?.map(unit => unit.hitsRemaining), [4, 2, 1]);
    assert.equal(after.fieldObjects?.[0]?.triggerCapacity, 5);
    assert.equal(after.fieldHits, ready.fieldHits, 'repair is not a hit or a Trigger pulse');
    assert.deepEqual(tickFieldTriggers(after).fieldObjects?.map(unit => unit.hitsRemaining), [3, 1, 1]);
  } finally {
    Object.assign(CARDS, { iceWard: original });
  }
});
void test('Exploding Barrel is a Utility card with the new Place and On Death rules', () => {
  assert.equal(decksetOwnerOf('explodingBarrel'), 'otherSet');
  assert.deepEqual(describeCard('explodingBarrel'), ['Place 1', 'Trigger 3', 'Consume 3/3']);
  assert.equal(GLOSSARY['On Death']?.category, 'modifier');
  assert.equal(GLOSSARY.Place?.category, 'keyword');
  assert.equal(GLOSSARY.Trigger?.category, 'keyword');
});

void test('Place takes exactly one valid slot, pays normally, and rejects invalid or occupied slots', () => {
  // Its last use: the Barrel leaves the fight once placed.
  const start = { ...barrelFight(), usesSpent: { explodingBarrel: 2 } };
  for (const invalid of [-2, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 1.5]) assert.equal(playCard(start, 0, invalid), start);
  assert.equal(playCard(start, 0, 3, [4]), start);
  const placed = playCard(start, 0, 3);
  assert.deepEqual(playCardSteps(start, 0, 3).at(-1), placed);
  assert.equal(placed.energy, start.energy - 2);
  assert.equal(placed.hand.length, start.hand.length - 1);
  assert.deepEqual(placed.fieldObjects, [{ uid: start.nextUid, slot: 3, kind: 'explodingBarrel', hitsRemaining: 3 }]);
  assert.deepEqual(placed.exhausted, []);
  assert.deepEqual(placed.removedPile, ['explodingBarrel']);
  assert.equal(placed.discardPile.length, 0);
  assert.deepEqual(openFieldSlots(placed), [4, 7, 8, 9]);
  assert.equal(playCard(placed, 0, 3), placed);
  const full = { ...placed, fieldObjects: openFieldSlots(start).map((slot, index) => ({ ...placed.fieldObjects![0]!, slot, uid: start.nextUid + index })) };
  assert.equal(canPlayCard(full, 0), false);
  assert.equal(playCard(full, 0, 3), full);
});

void test('Third hit detonates once, deals 50 on its own line, and reopens its spot', () => {
  const state = playCard(barrelFight(), 0, 3);
  const barrel = state.fieldObjects![0]!;
  const scuffed = hitFieldObject(state, barrel.uid);
  assert.equal(scuffed.fieldObjects![0]!.hitsRemaining, 2);
  const hurt = hitFieldObject(scuffed, barrel.uid);
  assert.equal(hurt.fieldObjects![0]!.hitsRemaining, 1);
  assert.equal(hurt.fieldExplosions, undefined);
  const popped = hitFieldObject(hurt, barrel.uid);
  assert.deepEqual(popped.heroes.map(hero => hero.hp), [30, 30, 80]);
  assert.deepEqual(popped.fieldExplosions, [{ uid: barrel.uid, slot: 3, targets: state.heroes.slice(0, 2).map(unit => unit.uid) }]);
  assert.deepEqual(newBlastTargets(hurt.fieldExplosions, popped.fieldExplosions), state.heroes.slice(0, 2).map(unit => unit.uid));
  assert.deepEqual(newBlastTargets(popped.fieldExplosions, popped.fieldExplosions), []);
  assert.deepEqual(popped.fieldHits, [1, 2, 3].map(id => ({ id, uid: barrel.uid, slot: 3 })));
  assert.deepEqual(openFieldSlots(popped), openFieldSlots(barrelFight()));
  assert.equal(hitFieldObject(popped, barrel.uid), popped);
  assert.equal(FIELD_OBJECTS.explodingBarrel.triggerHits, 3);
});

void test('one Trigger tick per player turn, and a tick at 1 HP detonates before enemies act', () => {
  const placed = playCard(barrelFight(), 0, 3);
  const barrel = placed.fieldObjects![0]!;
  const turns = endTurnSteps(placed);
  assert.equal(turns[0]?.state.fieldObjects?.[0]?.hitsRemaining, 2);
  assert.deepEqual(turns.at(-1)?.state.fieldHits?.map(hit => hit.impact), [{ kind: 'turnEnd' }]);
  const lit = hitFieldObject(hitFieldObject(placed, barrel.uid), barrel.uid);
  const blast = endTurnSteps(lit)[0]?.state;
  assert.deepEqual(blast?.fieldObjects, []);
  assert.deepEqual(blast?.fieldExplosions, [{ uid: barrel.uid, slot: 3, targets: placed.heroes.slice(0, 2).map(unit => unit.uid) }]);
  assert.deepEqual(blast?.heroes.map(hero => hero.hp), [30, 30, 80]);
});

void test('ordinary enemy attacks ignore the barrel and still hit the player', () => {
  const state = playCard(barrelFight(), 0, 3);
  const steps = endTurnSteps(state);
  const finished = endTurn(state);
  assert.ok(finished.player.hp < state.player.hp);
  assert.equal(finished.fieldObjects?.[0]?.hitsRemaining, 2);
  assert.equal(finished.fieldExplosions, undefined);
  assert.deepEqual(steps.at(-1)?.state, finished);
});

void test('a melee unit targets a barrel only when the barrel is directly in its path', () => {
  const initial = barrelFight();
  const [squire, , archer] = initial.heroes;
  const blocked = { ...initial, heroes: [{ ...squire!, row: 'back' as const, col: 2 }, { ...archer!, col: 0 }] };
  const placed = playCard(blocked, 0, 3);
  const moves = endTurnSteps(placed);
  const attack = moves.find(step => step.actorUid === squire!.uid);
  assert.equal(attack?.move?.name, 'Attack Barrel');
  assert.equal(attack?.state.fieldObjects?.[0]?.hitsRemaining, 1);
  assert.deepEqual(attack?.state.fieldHits?.at(-1)?.impact, { kind: 'enemy', type: 'melee', edge: 'sharp' });
  assert.ok(moves.some(step => step.actorUid === archer!.uid && step.state.player.hp < placed.player.hp));
  const elsewhere = playCard(blocked, 0, 1);
  assert.equal(endTurn(elsewhere).fieldObjects?.[0]?.hitsRemaining, 2);
});

void test('an aimed three-hit attack can set off a friendly barrel, but area and support cards cannot target it', () => {
  const prepared = playCard(barrelFight(), 0, 3);
  const uid = prepared.fieldObjects![0]!.uid;
  const withAttack: CombatState = { ...prepared, hand: ['flurry'] };
  assert.ok(targetsFor(withAttack, 'flurry').some(unit => unit.uid === uid));
  assert.ok(!targetsFor(withAttack, 'cataclysm').some(unit => unit.uid === uid));
  assert.equal(playCard({ ...withAttack, hand: ['clearMind'] }, 0, uid).hand[0], 'clearMind');
  assert.equal(wouldFell(withAttack, 0, [uid], uid), true);
  const result = playCard(withAttack, 0, uid);
  assert.equal(result.fieldObjects?.length, 0);
  assert.equal(result.fieldExplosions?.[0]?.uid, uid);
  assert.equal(result.fieldHits?.length, 3);
  assert.deepEqual(result.heroes.map(unit => unit.hp), [30, 30, 80]);
  assert.deepEqual(result.heroes.map(unit => unit.statuses.poison), [0, 0, 0]);
});
void test('a Midline barrel blasts Midline, not Frontline or Backline', () => {
  const placed = playCard(barrelFight(), 0, 3);
  const prepared = { ...placed, fieldObjects: placed.fieldObjects?.map(object => ({ ...object, slot: 4 })) ?? [] };
  const uid = prepared.fieldObjects![0]!.uid;
  let state: CombatState = prepared;
  for (let i = 0; i < 3; i += 1) state = hitFieldObject(state, uid);
  assert.deepEqual(state.heroes.map(unit => unit.hp), [80, 80, 30]);
  assert.deepEqual(state.fieldExplosions, [{ uid, slot: 4, targets: [prepared.heroes[2]!.uid] }]);
});

void test('Knockback can land on an open barrel tile and burst it immediately', () => {
  const placed = playCard(barrelFight(), 0, 3);
  const start = { ...placed, fieldObjects: placed.fieldObjects?.map(object => ({ ...object, slot: 4 })) ?? [] };
  const barrel = start.fieldObjects![0]!;
  const aim = start.heroes[0]!.uid;
  const steps = playCardSteps({ ...start, hand: ['repulse'] }, 0, aim);
  const finished = steps.at(-1)!;
  assert.equal(finished.fieldObjects?.length, 0);
  assert.deepEqual(finished.fieldExplosions, [{ uid: barrel.uid, slot: 4, targets: [aim, start.heroes[2]!.uid] }]);
  assert.equal(finished.fieldHits, undefined);
  const knocked = finished.heroes.find(unit => unit.uid === aim);
  assert.equal(knocked?.row, 'back');
  assert.equal(knocked?.col, 0);
  assert.ok(knocked!.hp < 30);
  assert.equal(finished.heroes[1]?.hp, 80);
});

void test('placement can use any of the staggered open tiles', () => {
  const state = { ...barrelFight(), heroes: [] };
  const front = FIELD_SLOTS.filter(slot => slot.row === 'front').map(slot => slot.id);
  const mid = FIELD_SLOTS.filter(slot => slot.row === 'back').map(slot => slot.id);
  const far = FIELD_SLOTS.filter(slot => slot.row === 'horizon').map(slot => slot.id);
  assert.deepEqual([front.length, mid.length, far.length], [3, 4, 3]);
  assert.deepEqual(openFieldSlots(state), [...front, ...mid, ...far]);
  assert.deepEqual(openPlacementSlots(state), front);
});

void test('Place 2 requires two distinct, open spots and pays for the card only once', () => {
  const card = getCard('explodingBarrel');
  const printed = card.effects;
  const place = { kind: 'place', count: 2, object: 'explodingBarrel' } as const;
  card.effects = [place];
  try {
    const setup = { ...barrelFight(), usesSpent: { explodingBarrel: 2 } };
    const before: CombatState = { ...setup, heroes: setup.heroes.map((unit, index) => ({
      ...unit, row: index === 0 ? 'front' : 'back', col: [1, 0, 2][index]!,
    })) };
    assert.equal(playCard(before, 0, 3), before);
    assert.equal(playCard(before, 0, 3, [3, 3]), before);
    assert.equal(playCard(before, 0, 3, [3, 2]), before);
    assert.equal(playCard(before, 0, 3, [3, 4, 7]), before);
    assert.equal(placeFieldObjects(before, place, [3]), before);
    const result = playCard(before, 0, 3, [3, 1]);
    assert.deepEqual(result.fieldObjects?.map(object => object.slot), [3, 1]);
    assert.equal(result.energy, before.energy - card.cost);
    assert.equal(result.removedPile.length, 1);
    assert.deepEqual(playCardSteps(before, 0, 3, [3, 1]).at(-1), result);
    const crowded = { ...before, fieldObjects: [1].map((slot, index) => ({
      ...result.fieldObjects![0]!, slot, uid: before.nextUid + index,
    })) };
    assert.deepEqual(openPlacementSlots(crowded), [3]);
    assert.ok(openFieldSlots(crowded).length > 1);
    assert.equal(canPlayCard(crowded, 0), false);
  } finally {
    card.effects = printed;
  }
});

void test('an aimed Knockback strikes once, then strikes again where the barrel lands', () => {
  const fresh = barrelFight();
  const placeable: CombatState = { ...fresh, heroes: fresh.heroes.map((unit, index) => index === 2 ? { ...unit, row: 'horizon' } : unit) };
  const before = playCard(placeable, 0, 3);
  const uid = before.fieldObjects![0]!.uid;
  const hand: CombatState = { ...before, hand: ['repulse'] };
  assert.ok(targetsFor(hand, 'repulse').some(unit => unit.uid === uid));
  const hit = playCard(hand, 0, uid);
  assert.equal(hit.fieldObjects?.[0]?.uid, uid);
  assert.equal(hit.fieldObjects?.[0]?.hitsRemaining, 1);
  assert.deepEqual(hit.fieldHits?.map(event => event.slot), [3, hit.fieldObjects?.[0]?.slot]);
  assert.deepEqual(hit.fieldHits?.map(event => event.impact), [{ kind: 'card', cardId: 'repulse' }, { kind: 'knockback' }]);
  assert.ok(hit.fieldObjects?.[0]?.slot === 6 || hit.fieldObjects?.[0]?.slot === 10);
  assert.equal(hit.fieldExplosions, undefined);
  assert.equal(shoveFieldObject(shoveFieldObject(hit, uid, 1), uid, 1).fieldObjects?.[0]?.slot, 7);
  const primed = hitFieldObject(hand, uid);
  const popped = playCard(primed, 0, uid);
  assert.equal(popped.fieldObjects?.length, 0);
  assert.deepEqual(popped.fieldExplosions, [{ uid, slot: hit.fieldObjects![0]!.slot }]);
});

void test('Ice Wall places all three pieces atomically and melts on the third player turn without dealing damage', () => {
  const initial = barrelFight();
  const heroes = initial.heroes.map((unit, i) => ({ ...unit, row: i === 2 ? 'back' as const : 'horizon' as const }));
  const start: CombatState = { ...initial, heroes, hand: ['iceWall'] };
  assert.deepEqual(describeCard('iceWall'), ['Place 3', 'Trigger 3']);
  assert.equal(getCard('iceWall').element, 'ice');
  assert.deepEqual(openPlacementSlots(start), [1, 2, 3]);
  assert.equal(playCard(start, 0, 1, [2]), start);
  const placed = playCard(start, 0, 1, [1, 2, 3]);
  assert.equal(placed.energy, start.energy - 2);
  assert.deepEqual(placed.fieldObjects?.map(({ kind, slot }) => [kind, slot]), [['iceWall', 1], ['iceWall', 2], ['iceWall', 3]]);
  // Test the countdown independently of arrows or melee collisions.
  const first = tickFieldTriggers(placed);
  assert.deepEqual(first.fieldObjects?.map(object => object.hitsRemaining), [2, 2, 2]);
  const second = tickFieldTriggers(first);
  assert.deepEqual(second.fieldObjects?.map(object => object.hitsRemaining), [1, 1, 1]);
  const third = tickFieldTriggers(second);
  assert.deepEqual(third.fieldObjects, []);
  assert.deepEqual(third.fieldExplosions?.map(event => event.kind), ['iceWall', 'iceWall', 'iceWall']);
  assert.deepEqual(third.heroes, placed.heroes);
});

void test('Ice Wall intercepts shots in its column until the section breaks', () => {
  const initial = barrelFight();
  const archer = { ...initial.heroes[2]!, row: 'back' as const, col: 1 };
  const before: CombatState = { ...initial, heroes: [archer], hand: ['iceWall'] };
  const placed = playCard(before, 0, 1, [1, 2, 3]);
  const step = endTurnSteps(placed).find(beat => beat.actorUid === archer.uid && beat.attackType === 'range');
  assert.ok(step);
  const intercepted = step.state.fieldHits?.filter(event => event.impact?.kind === 'enemy' && event.impact.shooterUid === archer.uid);
  assert.equal(intercepted?.length, 2);
  assert.ok(intercepted.every(event => event.slot === 2));
  assert.equal(step.state.fieldObjects?.some(wall => wall.slot === 2), false);
  assert.ok(step.state.player.hp < before.player.hp);
  assert.equal(step.state.fieldObjects?.find(wall => wall.slot === 1)?.hitsRemaining, 2);
  assert.ok(endTurn(before).player.hp < step.state.player.hp);
});


void test('Ice Golem takes one forward or lateral step, never backward or through an occupied seat', () => {
  const initial = barrelFight();
  const golem = { uid: initial.nextUid, slot: 2, kind: 'iceGolem' as const, hitsRemaining: 3 };
  const enemy = { ...initial.heroes[0]!, row: 'horizon' as const, col: 1 };
  const start = { ...initial, heroes: [enemy], fieldObjects: [golem] };
  const moved = advanceFieldGolems(start).fieldObjects![0]!;
  assert.equal(fieldSlotOf(moved.slot)?.row, 'back');
  assert.equal(moved.hitsRemaining, 3);
  assert.equal(endTurnSteps(start)[0]?.fieldAction, 'move');
  const blocked = { ...start, fieldObjects: [golem, ...[5, 6].map((slot, i) =>
    ({ uid: golem.uid + i + 1, slot, kind: 'iceWall' as const, hitsRemaining: 3 }))] };
  assert.equal(advanceFieldGolems(blocked), blocked);
  const right = { ...start, heroes: [{ ...enemy, row: 'front' as const, col: 2 }], fieldObjects: [{ ...golem, slot: 4 }] };
  const left = { ...start, heroes: [{ ...enemy, row: 'front' as const, col: 0 }], fieldObjects: [{ ...golem, slot: 10 }] };
  assert.equal(advanceFieldGolems(right).fieldObjects?.[0]?.slot, 5);
  assert.equal(advanceFieldGolems(left).fieldObjects?.[0]?.slot, 6);
  const behind = { ...start, heroes: [{ ...enemy, row: 'front' as const }], fieldObjects: [{ ...golem, slot: 8 }] };
  assert.equal(advanceFieldGolems(behind), behind);
});

void test('Ice Golem slams nearby enemies on each end turn before losing Trigger', () => {
  const initial = barrelFight();
  const heroes = initial.heroes.map((unit, i) => ({
    ...unit, heroId: 'archer' as const, row: i === 0 ? 'front' as const : i === 1 ? 'back' as const : 'horizon' as const, col: 1,
  }));
  const start: CombatState = { ...initial, heroes, hand: ['iceGolem'] };
  assert.equal(getCard('iceGolem').element, 'ice');
  assert.deepEqual(describeCard('iceGolem'), ['Place 1', '24 HP', 'Trigger 5', 'Magic Damage 5', 'Frost 12', 'Wait 2']);
  const sealed = playCard(start, 0, 1);
  const placed = skipWait(sealed, sealed.pendingWaitPlays![0]!.id);
  const golem = placed.fieldObjects?.[0];
  assert.equal(golem?.kind, 'iceGolem');
  const steps = endTurnSteps(placed);
  const first = steps.find(step => step.fieldAction === 'attack')?.state;
  assert.ok(first);
  assert.deepEqual(first.heroes.map(unit => unit.hp), [75, 75, 80]);
  assert.deepEqual(first.heroes.map(unit => unit.statuses.frost), [12, 12, 0]);
  assert.equal(first.fieldObjects?.[0]?.hitsRemaining, 5);
  assert.equal(steps.find(step => !step.fieldAction)?.state.fieldObjects?.[0]?.hitsRemaining, 4);
  const windup = steps.find(step => step.fieldAction === 'windup');
  assert.deepEqual(windup?.fieldWindupUids, [golem.uid]);
  assert.deepEqual(windup?.state.heroes.map(unit => unit.hp), [80, 80, 80]);
  const second = attackWithFieldGolems({ ...tickFieldTriggers(first), turn: first.turn + 1 });
  assert.deepEqual(second.heroes.map(unit => unit.hp), [69, 69, 80]);
  assert.deepEqual(newBlastTargets(first.fieldExplosions, second.fieldExplosions, 'iceGolem'), heroes.slice(0, 2).map(unit => unit.uid));
  const third = attackWithFieldGolems({ ...tickFieldTriggers(second), turn: second.turn + 1 });
  const fourthTick = tickFieldTriggers(tickFieldTriggers(third));
  assert.equal(fourthTick.fieldObjects?.[0]?.hitsRemaining, 1);
  const expired = tickFieldTriggers(fourthTick);
  assert.deepEqual(expired.fieldObjects, []);
  assert.equal(expired.fieldExplosions?.at(-1)?.kind, "iceGolemDeath");
  assert.deepEqual(expired.heroes.map(unit => unit.hp), [63, 63, 80]);
  assert.equal(attackWithFieldGolems(expired), expired);
});

void test('Charge and Back Step move the golem along with the enemy formation without ticking it', () => {
  const initial = barrelFight();
  const enemy = { ...initial.heroes[0]!, row: 'front' as const, col: 2 };
  const start: CombatState = { ...initial, heroes: [enemy], hand: ['iceGolem'] };
  const sealed = playCard(start, 0, 1);
  const placed = skipWait(sealed, sealed.pendingWaitPlays![0]!.id);
  const golem = placed.fieldObjects?.[0];
  assert.ok(golem);
  const retreated = moveFree(placed, 'backStep');
  assert.equal(retreated.heroes[0]?.row, 'back');
  assert.equal(fieldSlotOf(retreated.fieldObjects![0]!.slot)?.row, 'back');
  assert.equal(retreated.fieldObjects?.[0]?.hitsRemaining, 5);
  const charged = moveFree(retreated, 'charge');
  assert.equal(charged.heroes[0]?.row, 'front');
  assert.equal(fieldSlotOf(charged.fieldObjects![0]!.slot)?.row, 'front');
  assert.equal(charged.fieldObjects?.[0]?.uid, golem.uid);
  assert.equal(charged.fieldObjects?.[0]?.hitsRemaining, 5);
  assert.equal(charged.fieldHits, undefined);
});

void test('Ice Beacon adds exactly 3 Wrath while present; Ice Ward grants Guard on every Trigger tick', () => {
  const initial = barrelFight();
  const heroes = initial.heroes.map(unit => ({ ...unit, row: 'back' as const }));
  const start = { ...initial, player: { ...initial.player, guard: 2,
    statuses: { ...initial.player.statuses, wrath: 4 } }, heroes,
    hand: ['iceBeacon' as const, 'iceWard' as const] };
  const beacon = playCard(start, 0, 1);
  assert.equal(beacon.player.fieldWrath, 3);
  for (const type of ['melee', 'range', 'magic'] as const) assert.equal(buffedAttackDamage(10, beacon.player, type), buffedAttackDamage(10, start.player, type) + 3);
  const both = playCard(beacon, 0, 2);
  assert.equal(both.player.guard, 2);
  const first = tickFieldTriggers(both);
  const second = tickFieldTriggers(first);
  assert.equal(first.player.guard, 7);
  assert.equal(second.player.guard, 12);
  assert.equal(second.player.fieldWrath, 3);
  const expired = tickFieldTriggers(second);
  assert.equal(expired.player.guard, 17);
  assert.equal(buffedAttackDamage(10, expired.player, 'melee'), buffedAttackDamage(10, start.player, 'melee'));
  assert.equal(expired.player.fieldWrath, undefined);
  assert.deepEqual(expired.fieldObjects, []);
  assert.equal(tickFieldTriggers(expired), expired);
});

void test('Epic Ice Golem waits two turns, keeps its chosen tile, and starts with Trigger 5', () => {
  const initial = barrelFight();
  const heroes = initial.heroes.map(unit => ({ ...unit, row: 'back' as const }));
  const start = { ...initial, heroes, hand: ['iceGolem' as const] };
  const sealed = playCard(start, 0, 2);
  assert.equal(getCard('iceGolem').rarity, 'epic');
  assert.ok(!sealed.fieldObjects?.length);
  assert.equal(sealed.pendingWaitPlays?.[0]?.resolvesOnTurn, start.turn + 2);
  const waiting = startPlayerTurn(sealed);
  assert.ok(!waiting.fieldObjects?.length);
  const summoned = startPlayerTurn(waiting);
  assert.equal(summoned.fieldObjects?.[0]?.slot, 2);
  assert.equal(summoned.fieldObjects?.[0]?.hitsRemaining, 5);
  const replacement = startPlayerTurn({ ...waiting, fieldObjects: [{ uid: 99, slot: 2, kind: 'iceWall', hitsRemaining: 3 }] });
  assert.equal(replacement.fieldObjects?.find(unit => unit.kind === 'iceGolem')?.slot, 1);
  const filled = [1, 2, 3].map((slot) => ({ uid: 90 + slot, slot, kind: 'iceWall' as const, hitsRemaining: 3 }));
  assert.deepEqual(finishPlayerTurn({ ...start, fieldObjects: filled }).hand, ['iceGolem']);
  assert.deepEqual(finishPlayerTurn({ ...start, energy: 0 }).hand, []);
  const blocked = startPlayerTurn({ ...waiting, fieldObjects: filled });
  assert.equal(blocked.pendingWaitPlays?.length, 1);
  assert.ok(blocked.fieldObjects?.every(unit => unit.kind !== 'iceGolem'));
  const clear = { ...blocked, fieldObjects: filled.slice(1) };
  const released = skipWait(clear, blocked.pendingWaitPlays![0]!.id);
  assert.equal(released.fieldObjects?.find(unit => unit.kind === 'iceGolem')?.slot, 1);
  assert.equal(released.energy, clear.energy);
});

void test('the golem counts for the movement offer, bounds Charge, and prevents a second Charge', () => {
  const initial = barrelFight();
  const enemy = { ...initial.heroes[0]!, heroId: 'ballista' as const, row: 'horizon' as const, col: 1 };
  const golem = { uid: initial.nextUid, slot: 1, kind: 'iceGolem' as const, hitsRemaining: 3 };
  const start = { ...initial, heroes: [enemy], fieldObjects: [golem] };
  assert.equal(offeredMovement(start), 'backStep');
  assert.equal(canMove(start, 'charge'), false);
  assert.equal(move(start, 'charge'), start);
  assert.equal(moveFree(start, 'charge'), start);
  const retreated = move(start, 'backStep');
  assert.equal(fieldSlotOf(retreated.fieldObjects![0]!.slot)?.row, 'back');
  assert.equal(retreated.heroes[0]?.row, 'horizon');
  assert.equal(retreated.travelRows, -1);
  const boosted = { ...retreated, player: { ...retreated.player, statuses: { ...retreated.player.statuses, move: 1 } } };
  assert.equal(offeredMovement(boosted), 'charge');
  const charged = moveFree(boosted, 'charge');
  assert.equal(fieldSlotOf(charged.fieldObjects![0]!.slot)?.row, 'front');
  assert.equal(charged.heroes[0]?.row, 'back', 'extra rows cannot overrun the allied front line');
  assert.equal(offeredMovement(charged), 'backStep');
  assert.equal(moveFree(charged, 'charge'), charged);
  assert.equal(charged.fieldObjects?.[0]?.hitsRemaining, 3);
});

void test('Epic Cryobomb triggers exactly once at 4, damaging and frosting its centered diamond', () => {
  const initial = barrelFight();
  const heroes = initial.heroes.map((unit, i) => ({
    ...unit, row: i === 0 ? 'front' as const : i === 1 ? 'back' as const : 'horizon' as const, col: i === 1 ? 0 : 1,
  }));
  const start: CombatState = { ...initial, heroes, hand: ['cryobomb'] };
  assert.equal(getCard('cryobomb').rarity, 'epic');
  assert.deepEqual(describeCard('cryobomb'), ['Place 1', 'Trigger 4', 'Frost 30 · Damage 15']);
  const placed = playCard(start, 0, 1);
  assert.equal(placed.fieldObjects?.[0]?.hitsRemaining, 4);
  const primed = tickFieldTriggers(tickFieldTriggers(tickFieldTriggers(placed)));
  assert.equal(primed.fieldObjects?.[0]?.hitsRemaining, 1);
  assert.deepEqual(primed.heroes.map(enemy => enemy.hp), [80, 80, 80]);
  const blasted = tickFieldTriggers(primed);
  assert.deepEqual(blasted.fieldObjects, []);
  assert.deepEqual(blasted.heroes.map(enemy => enemy.hp), [65, 65, 80]);
  assert.deepEqual(blasted.heroes.map(enemy => enemy.statuses.frost), [30, 30, 0]);
  assert.equal(newCryobombs(primed.fieldExplosions, blasted.fieldExplosions).length, 1);
  assert.equal(newCryobombs(blasted.fieldExplosions, blasted.fieldExplosions).length, 0);
  assert.equal(tickFieldTriggers(blasted), blasted);
});

void test('an enemy pulling or knocking the player back leaves allied summons on their current tiles', () => {
  const initial = barrelFight();
  for (const [moveIndex, expected] of [[3, 'charge'], [0, 'backStep']] as const) {
    const ballista = { ...initial.heroes[0]!, heroId: 'ballista' as const, row: 'horizon' as const, col: 1, moveIndex, legacySiegePull: true as const };
    const archer = { ...initial.heroes[2]!, row: moveIndex === 3 ? 'back' as const : 'front' as const, col: 0 };
    const placed = placeFieldObjects({ ...initial, heroes: [ballista, archer] }, { kind: 'place', count: 1, object: 'cryobomb' }, [3]);
    const steps = endTurnSteps(placed);
    const before = steps[steps.findIndex(step => step.state.forcedMovement?.move === expected) - 1]?.state;
    const effect = steps.find(step => step.state.forcedMovement?.move === expected)?.state;
    assert.equal(effect?.forcedMovement?.distance, 1);
    assert.equal(effect?.fieldObjects?.[0]?.slot, 3);
    assert.equal(effect?.fieldObjects?.[0]?.hitsRemaining, 3);
    assert.deepEqual(effect?.fieldObjects, before?.fieldObjects);
  }
});

void test('a Ballista bolt intercepted by Ice Wall pushes only that wall if there is room', () => {
  const initial = barrelFight();
  const ballista = { ...initial.heroes[0]!, heroId: 'ballista' as const, row: 'horizon' as const, col: 1, moveIndex: 0 };
  const wall = { uid: initial.nextUid, slot: 5, kind: 'iceWall' as const, hitsRemaining: 3 };
  const bomb = { uid: initial.nextUid + 1, slot: 3, kind: 'cryobomb' as const, hitsRemaining: 4 };
  const states = endTurnSteps({ ...initial, heroes: [ballista], fieldObjects: [wall, bomb] });
  const impact = states.find(step => step.actorUid === ballista.uid && step.move?.name === 'Heavy Bolt')?.state;
  assert.ok(impact);
  assert.equal(impact.forcedMovement, undefined);
  assert.equal(impact.player.hp, initial.player.hp);
  assert.deepEqual(impact.fieldExplosions, [{ uid: wall.uid, slot: 1, kind: 'iceWall' }]);
  assert.deepEqual(impact.fieldObjects, [{ ...bomb, hitsRemaining: 3 }]);
});

void test('all placed unit kinds stop Charge on the Frontline; movement never spends their Trigger', () => {
  const initial = barrelFight();
  const enemy = { ...initial.heroes[0]!, heroId: 'ballista' as const, row: 'horizon' as const, col: 1 };
  const start = { ...initial, heroes: [enemy] };
  const summonKinds = Object.keys(FIELD_OBJECTS) as (keyof typeof FIELD_OBJECTS)[];
  for (const object of summonKinds.filter(kind => !isTrap(kind))) {
    const placed = placeFieldObjects(start, { kind: 'place', count: 1, object }, [1]);
    assert.equal(offeredMovement(placed), 'backStep', object);
    assert.equal(canMove(placed, 'charge'), false, object);
    assert.equal(moveFree(placed, 'charge'), placed, object);
    const steppedBack = moveFree(placed, 'backStep');
    assert.equal(fieldSlotOf(steppedBack.fieldObjects?.[0]?.slot ?? 0)?.row, 'back', object);
    const charged = moveFree(steppedBack, 'charge');
    assert.equal(fieldSlotOf(charged.fieldObjects?.[0]?.slot ?? 0)?.row, 'front', object);
    assert.equal(charged.fieldObjects?.[0]?.hitsRemaining, FIELD_OBJECTS[object].triggerHits, object);
    assert.equal(canMove(charged, 'charge'), false, object);
  }
});

void test('Ice Benny costs one energy and hits only the nearest adjacent enemy before ticking Trigger', () => {
  const initial = barrelFight();
  const start: CombatState = { ...initial, hand: ['iceBenny'], heroes: [
    { ...initial.heroes[0]!, heroId: 'archer', row: 'front', col: 1 },
    { ...initial.heroes[1]!, heroId: 'archer', row: 'back', col: -.5 },
  ] };
  assert.equal(getCard('iceBenny').rarity, 'uncommon');
  assert.deepEqual(describeCard('iceBenny'), ['Place 1', '16 HP', 'Trigger 5', 'Magic Damage 3', 'Frost 12']);
  const placed = playCard(start, 0, 1);
  assert.equal(placed.energy, start.energy - 1);
  assert.equal(placed.fieldObjects?.[0]?.kind, 'iceBenny');
  assert.equal(placed.fieldObjects?.[0]?.hitsRemaining, 5);
  const slam = endTurnSteps(placed).find(step => step.fieldAction === 'attack')?.state;
  assert.ok(slam);
  assert.deepEqual(slam.heroes.map(unit => unit.hp), [77, 80]);
  assert.deepEqual(slam.heroes.map(unit => unit.statuses.frost), [12, 0]);
  assert.deepEqual(slam.fieldExplosions?.at(-1)?.targets, [start.heroes[0]!.uid]);
  assert.equal(slam.fieldObjects?.[0]?.hitsRemaining, 5);
  const fourTicks = [0, 1, 2, 3].reduce(tickFieldTriggers, placed);
  assert.equal(fourTicks.fieldObjects?.[0]?.hitsRemaining, 1);
  const expired = tickFieldTriggers(fourTicks);
  assert.deepEqual(expired.fieldObjects, []);
  assert.equal(expired.fieldExplosions?.at(-1)?.kind, 'iceGolemDeath');
});

void test('Cryobomb hits two steps from its center once and clips the diamond at the board edges', () => {
  const initial = barrelFight();
  const unit = initial.heroes[0]!;
  const cells = [['front', 0], ['front', 1], ['back', 0], ['back', 2.5], ['horizon', 0], ['horizon', 1], ['horizon', 2]] as const;
  const heroes = cells.map(([row, col], index) => ({ ...unit, row, col, uid: index + 4 }));
  const result = tickFieldTriggers({ ...initial, heroes, fieldObjects: [{ uid: 20, slot: 1, kind: 'cryobomb', hitsRemaining: 1 }] });
  assert.deepEqual(result.heroes.map(hero => hero.hp), [65, 65, 65, 80, 65, 80, 80]);
  assert.deepEqual(result.heroes.map(hero => hero.statuses.frost), [30, 30, 30, 0, 30, 0, 0]);
  assert.deepEqual(result.fieldExplosions?.at(-1)?.targets, [4, 5, 6, 8]);
});

void test('player and Beacon Wrath increase slam and detonation damage, not Frost', () => {
  const fight = barrelFight();
  const player = { ...fight.player, fieldWrath: 3, statuses: { ...fight.player.statuses, wrath: 2 } };
  const base = { ...fight, player, heroes: [fight.heroes[1]!] };
  for (const [kind, amount, frost] of [['iceBenny', 3, 12], ['iceGolem', 5, 12], ['cryobomb', 15, 30], ['explodingBarrel', 50, 0]] as const) {
    const start = { ...base, fieldObjects: [{ uid: 20, kind, slot: 1, hitsRemaining: 1 }] };
    const result = kind === 'iceBenny' || kind === 'iceGolem' ? attackWithFieldGolems(start) : tickFieldTriggers(start);
    assert.equal(result.heroes[0]?.hp, 80 - amount - 5, kind);
    assert.equal(result.heroes[0]?.statuses.frost, frost);
  }
});

void test('one Ice Wall action fills every open front slot without replacing blockers', () => {
  const initial = barrelFight();
  const heroes = [{ ...initial.heroes[0]!, row: 'horizon' as const }];
  const start: CombatState = { ...initial, heroes, hand: ['iceWall'] };
  for (const blocked of [[], [2], [1, 2], [1, 2, 3]]) {
    const holders = blocked.map(slot => ({ uid: 40 + slot, slot, kind: 'iceWard' as const, hitsRemaining: 3 }));
    const current = { ...start, fieldObjects: holders };
    const open = openPlacementSlots(current);
    assert.equal(canPlayCard(current, 0), open.length > 0);
    const played = playCard(current, 0, open[0] ?? 1);
    if (!open.length) { assert.equal(played, current); continue; }
    assert.equal(played.energy, current.energy - 2);
    assert.deepEqual(played.fieldObjects?.filter(item => item.kind === 'iceWard'), holders);
    assert.deepEqual(played.fieldObjects?.filter(item => item.kind === 'iceWall').map(item => item.slot), open);
  }
});

void test('ice summons use player Magic Damage and the hand previews the same numbers', () => {
  const fight = barrelFight();
  const player = { ...fight.player, borrowedStats: { magicPercent: 50 }, fieldWrath: 3 };
  const base = { ...fight, player, heroes: [fight.heroes[1]!] };
  for (const [kind, expected] of [['iceBenny', 7], ['iceGolem', 10], ['cryobomb', 18], ['explodingBarrel', 78]] as const) {
    const start = { ...base, fieldObjects: [{ uid: 20, kind, slot: 1, hitsRemaining: 1 }] };
    const result = kind === 'iceBenny' || kind === 'iceGolem' ? attackWithFieldGolems(start) : tickFieldTriggers(start);
    assert.equal(fieldObjectDamage(kind, player), expected, kind);
    assert.equal(result.heroes[0]?.hp, 80 - expected, kind);
  }
  assert.ok(describeCard('iceBenny', player).includes('Magic Damage 7'));
  assert.match(describeCard('cryobomb', player).join(' '), /Frost 30.*Damage 18/);
});

void test('Ice Ward previews scaled Guard, grants it on a hit or end-turn tick, and expires unspent Guard at turn start', () => {
  const fight = barrelFight();
  const player = { ...fight.player, guard: 2, borrowedStats: { shieldFlat: 7 }, statuses: { ...fight.player.statuses, reinforce: 3 } };
  const heroes = fight.heroes.map(unit => ({ ...unit, row: 'back' as const }));
  const start: CombatState = { ...fight, player, heroes, hand: ['iceWard'] };
  assert.equal(iceWardGuard(player), 15);
  assert.ok(describeCard('iceWard', player).includes('Guard 15 per Trigger'));
  assert.ok(describeCard('iceWard').includes('Guard 5 per Trigger'));
  const ward = playCard(start, 0, 1);
  assert.equal(ward.player.guard, 2);
  assert.equal(ward.fieldObjects?.[0]?.kind, 'iceWard');
  const turnBeat = endTurnSteps(ward).find(step => step.state.fieldExplosions?.some(event => event.guardGranted === 15));
  assert.equal(turnBeat?.state.player.guard, 17);
  assert.equal(turnBeat?.actorUid, null);
  const first = tickFieldTriggers(ward);
  assert.equal(first.fieldObjects?.[0]?.hitsRemaining, 2);
  assert.equal(first.player.guard, 17);
  assert.equal(first.fieldExplosions?.at(-1)?.kind, 'iceWardPulse');
  assert.equal(startPlayerTurn(first).player.guard, 0);
  const hit = takeHit(first.player, 7, 'magic');
  assert.equal(hit.guard, 10);
  assert.equal(hit.hp, first.player.hp);
  assert.equal(startPlayerTurn({ ...first, player: hit }).player.guard, 0);
  const braced = { ...first, player: { ...first.player, statuses: { ...first.player.statuses, brace: 1 } } };
  assert.equal(startPlayerTurn(braced).player.guard, 17);
  const uid = ward.fieldObjects![0]!.uid;
  const struck = playCard({ ...ward, energy: 10, hand: ['flurry'] }, 0, uid);
  assert.deepEqual(struck.fieldExplosions?.map(event => [event.kind, event.triggerLeft, event.guardGranted]), [
    ['iceWardPulse', 2, 15], ['iceWardPulse', 1, 15], ['iceWard', 0, 15],
  ]);
  assert.equal(struck.player.guard, 47);
  assert.deepEqual(struck.fieldObjects, []);
});


// --- GROUND TRAPS ---
/** One grounded melee enemy starts immediately behind the center Frontline tile. */
function trapFight(card: 'spikeTrap' | 'emberTrap' | 'snareTrap', legacyStoryPolish = true): CombatState {
  const state = startCombat({ hp: 90, maxHp: 90, deck: [card, 'forcePull'], heroIds: ['squire'], might: 1, seed: 4, legacyStoryPolish });
  return { ...state, hand: [card, 'forcePull'], heroes: state.heroes.map(unit => ({ ...unit, hp: 80, maxHp: 80, row: 'back', col: 1 })), energy: 10 };
}

void test('Current combats reject trap cards without spending or placing them', () => {
  for (const card of ['spikeTrap', 'emberTrap', 'snareTrap', 'lanternMine', 'sillSpike', 'pineLoop'] as const) {
    const start: CombatState = { ...trapFight('spikeTrap', false), hand: [card, 'forcePull'] };
    assert.equal(playCard(start, 0, 2), start, card);
  }
});

void test('Trap 1 uses one charge, permits normal enemy advance, and ignores turns and attacks', () => {
  const start = trapFight('spikeTrap');
  assert.deepEqual(describeCard('spikeTrap'), ['Trap 1', 'Damage 12', 'Consume 3/3']);
  assert.equal(GLOSSARY.Trap?.category, 'keyword');
  const placed = playCard(start, 0, 2);
  const trap = placed.fieldObjects![0]!;
  assert.equal(tickFieldTriggers(placed), placed);
  assert.equal(hitFieldObject(placed, trap.uid, { kind: 'knockback' }), placed);
  assert.ok(!targetsFor(placed, 'backhand').some(unit => unit.uid === trap.uid));
  const turn = endTurnSteps(placed);
  assert.ok(turn.every(step => step.move?.name !== 'Attack Spike Trap'));
  const finished = turn.at(-1)!.state;
  assert.equal(finished.heroes[0]?.row, 'front');
  assert.equal(finished.heroes[0]?.hp, 68);
  assert.deepEqual(finished.fieldObjects, []);
  assert.equal(finished.fieldExplosions?.at(-1)?.kind, 'trap');
  assert.equal(finished.fieldExplosions?.at(-1)?.trapFx, 'spikes');
});

void test('Trap 2 spends one charge on Pull, persists under a standing enemy, and fires again on re-entry', () => {
  const placed = playCard(trapFight('emberTrap'), 0, 2);
  const enemy = placed.heroes[0]!;
  const pulled = playCard(placed, 0, enemy.uid);
  assert.equal(pulled.heroes[0]?.row, 'front');
  assert.equal(pulled.heroes[0]?.statuses.burn, 3);
  assert.equal(pulled.fieldObjects?.[0]?.hitsRemaining, 1);
  const sameTile = { ...pulled, heroes: pulled.heroes.map(unit => ({ ...unit })) };
  assert.equal(triggerEnteredTraps(pulled, sameTile), sameTile);
  assert.equal(tickFieldTriggers(sameTile), sameTile);
  const lifted = { ...sameTile, heroes: sameTile.heroes.map(unit => ({ ...unit, statuses: { ...unit.statuses, aloft: 1 } })) };
  assert.equal(triggerEnteredTraps(sameTile, lifted), lifted);
  const grounded = triggerEnteredTraps(lifted, sameTile);
  assert.deepEqual(grounded.fieldObjects, []);
  assert.equal(grounded.heroes[0]?.statuses.burn, 6);
  assert.deepEqual(grounded.fieldExplosions?.map(event => event.triggerLeft), [1, 0]);
  assert.deepEqual(grounded.fieldExplosions?.map(event => event.trapFx), ['fire', 'fire']);
});


void test('Only traps can be set on a free Midline tile; neither can be set on the Backline', () => {
  const state = trapFight('snareTrap');
  assert.deepEqual(describeCard('snareTrap'), ['Trap 1', 'Pin 2', 'Consume 3/3']);
  assert.ok(!openPlacementSlots(state).includes(4));
  assert.equal(playCard(state, 0, 7), state);
  assert.equal(playCard(state, 0, 4).fieldObjects?.[0]?.slot, 4);
  const barrel: CombatState = { ...state, hand: ['explodingBarrel'] };
  assert.equal(playCard(barrel, 0, 4), barrel);
});

void test('Snare Trap pins for two enemy turns without taking HP', () => {
  const prepared = playCard(trapFight('snareTrap'), 0, 2);
  const entering: CombatState = { ...prepared, heroes: prepared.heroes.map(unit => ({ ...unit, row: 'front', col: 1 })) };
  const sprung = triggerEnteredTraps(prepared, entering);
  assert.deepEqual(sprung.fieldObjects, []);
  assert.equal(sprung.fieldExplosions?.at(-1)?.trapFx, 'snare');
  assert.equal(sprung.heroes[0]?.statuses.pin, 2);
  assert.equal(sprung.heroes[0]?.hp, prepared.heroes[0]?.hp);
  const next = endTurn(sprung);
  assert.equal(next.heroes[0]?.statuses.pin, 1);
  assert.equal(endTurn(next).heroes[0]?.statuses.pin, 0);
});


void test('a lone Archer pulled onto the displayed center tile springs its trap', () => {
  const start = trapFight('spikeTrap');
  const archerFight: CombatState = { ...start, heroes: start.heroes.map(unit => ({ ...unit, heroId: 'archer', col: 0 })) };
  const placed = playCard(archerFight, 0, 2);
  const archer = placed.heroes[0]!;
  const result = playCard(placed, 0, archer.uid);
  assert.equal(result.heroes[0]?.row, 'front');
  assert.equal(result.heroes[0]?.col, 0, 'the stored column stays left of its displayed center');
  assert.equal(result.fieldExplosions?.at(-1)?.slot, 2);
  assert.deepEqual(result.fieldExplosions?.at(-1)?.targets, [archer.uid]);
  assert.deepEqual(result.fieldObjects, []);
});

void test('a centered 1.5-size unit springs a trap that only its footprint edge covers', () => {
  const start = trapFight('emberTrap');
  const wide: CombatState = { ...start, heroes: start.heroes.map(unit => ({ ...unit, heroId: 'paladin' })) };
  const placed = playCard(wide, 0, 1);
  assert.equal(placed.fieldObjects?.[0]?.slot, 1);
  const landing: CombatState = { ...placed, heroes: placed.heroes.map(unit => ({ ...unit, row: 'front' })) };
  const sprung = triggerEnteredTraps(placed, landing);
  assert.equal(sprung.fieldObjects?.[0]?.hitsRemaining, 1);
  assert.equal(sprung.heroes[0]?.statuses.burn, 3);
  assert.equal(sprung.fieldExplosions?.at(-1)?.slot, 1);
  const stillOnTile = { ...sprung, heroes: sprung.heroes.map(unit => ({ ...unit })) };
  assert.equal(triggerEnteredTraps(sprung, stillOnTile), stillOnTile);
});

void test('a wide unit touching just the trap tile border does not spring it', () => {
  const start = trapFight('spikeTrap');
  const wide: CombatState = { ...start, heroes: start.heroes.map(unit => ({ ...unit, heroId: 'paladin' })) };
  const placed = playCard(wide, 0, 1);
  const enemy = placed.heroes[0]!;
  const moving: CombatState = { ...placed, heroes: [
    { ...enemy, row: 'front', col: 1 },
    { ...enemy, uid: enemy.uid + 100, heroId: 'squire', row: 'front', col: 2.5 },
  ] };
  assert.equal(triggerEnteredTraps(placed, moving), moving);
});

void test('Pull 2 springs a trap on the Midline even when the enemy would end on the Frontline', () => {
  for (const card of ['spikeTrap', 'snareTrap'] as const) {
    const start = trapFight(card);
    const fight: CombatState = { ...start, heroes: start.heroes.map(unit => ({ ...unit, row: 'horizon' })) };
    const placed = playCard(fight, 0, 5);
    const target = placed.heroes[0]!;
    const steps = playCardSteps(placed, 0, target.uid);
    const firstTrigger = steps.find(step => step.fieldExplosions?.some(event => event.kind === 'trap'));
    assert.equal(firstTrigger?.heroes[0]?.row, 'back');
    const done = steps.at(-1)!;
    assert.equal(done.heroes[0]?.row, 'front', 'Pin from a Snare no longer stops the pull');
    assert.equal(done.heroes[0]?.statuses.pin, card === 'snareTrap' ? 2 : 0);
    assert.equal(done.fieldExplosions?.filter(event => event.kind === 'trap').length, 1);
    assert.equal(done.heroes[0]?.hexDamageTaken, 2, 'one Pull still triggers Hex only once');
    assert.deepEqual(done.fieldObjects, []);
  }
});


void test('a Frontline trap locks Charge until Disarm removes it without using energy or firing', () => {
  const start = trapFight('spikeTrap');
  const placed = playCard(start, 0, 2);
  const uid = placed.fieldObjects![0]!.uid;
  assert.equal(canMove(start, 'charge'), true);
  assert.equal(canMove(placed, 'charge'), false);
  assert.equal(moveFree(placed, 'charge'), placed);
  assert.equal(isRunAction({ type: 'disarmTrap', uid }), true);
  assert.equal(isRunAction({ type: 'disarmTrap', uid: -1 }), false);
  const disarmed = sandboxReducer(placed, { type: 'disarmTrap', uid });
  assert.equal(disarmed.energy, placed.energy);
  assert.equal(disarmed.fieldExplosions, undefined);
  assert.deepEqual(disarmed.fieldObjects, []);
  assert.equal(canMove(disarmed, 'charge'), true);
});

void test('directed Knockback shoves an allied trap underneath a grounded enemy and springs it', () => {
  const start = trapFight('spikeTrap');
  const prepared: CombatState = { ...start, hand: ['spikeTrap', 'ruin'] };
  const placed = playCard(prepared, 0, 2);
  const trap = placed.fieldObjects![0]!;
  const enemy = placed.heroes[0]!;
  assert.ok(!targetsFor(placed, 'backhand').some(target => target.uid === trap.uid));
  assert.ok(targetsFor(placed, 'ruin').some(target => target.uid === trap.uid));
  const result = playCard(placed, 0, trap.uid);
  assert.deepEqual(result.fieldObjects, []);
  assert.equal(result.heroes[0]?.row, 'back');
  assert.equal(result.heroes[0]?.hp, enemy.hp - 12);
  assert.equal(result.fieldHits?.at(-1)?.noTrigger, true);
  assert.equal(fieldSlotOf(result.fieldExplosions?.at(-1)?.slot ?? 0)?.row, 'back');
  assert.deepEqual(result.fieldExplosions?.at(-1)?.targets, [enemy.uid]);
});
