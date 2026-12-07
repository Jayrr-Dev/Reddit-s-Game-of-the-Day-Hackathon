import { advanceHeroes, cellsOf, drawColumnOf, isCellOpen } from './battlefield.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOfRarity, getCard, type CardId } from './cards.ts';
import { canPlayCard, heroAttackOf, plannedInterceptUid, plannedSummonSkills, endTurnSteps, plannedHeroMove, playCard, skipWait, startCombat } from './combat.ts';
import { decksetBattleDeck } from './decksetProfiles.ts';
import { describeCard, describeCardSummon } from './describe.ts';
import { isRunAction } from './run.ts';
import { activateGolemIntercept, activeGolemInterceptor, attackWithFieldGolems, fieldUnitAnchors, moveAroundFieldObjects, FIELD_SLOTS, fieldObjectDamage, fieldFrostOnHit, frostSummonMaxHp, hitFieldObject, openPlacementSlots, repairFieldSummon, tickFieldTriggers } from './fieldObjects.ts';
import type { CombatState } from './types.ts';

const fight = (card: CardId, frost = 0): CombatState => {
  const state = startCombat({ hp: 100, maxHp: 100, deck: [card], heroIds: ['squire'], might: 1, seed: 19 });
  return { ...state, energy: 10, heroes: state.heroes.map(unit => ({
    ...unit, row: 'front', col: 1, hp: 100, maxHp: 100, statuses: { ...unit.statuses, frost },
  })) };
};

void test('Frostguard offers a Frost spell, a summon, and two magic Knockback spells without changing saved-run loot', () => {
  for (const id of ['rimeRam', 'rimeFamiliar', 'wintersGrasp', 'avalancheBell'] as const) {
    assert.ok(decksetBattleDeck('frostSet').includes(id));
    assert.ok(!cardsOfRarity(getCard(id).rarity).includes(id));
    assert.equal(getCard(id).type, 'magic');
  }
});

void test("Winter Dominion applies area Frost without skipping enemy turns", () => {
  const state = fight('wintersGrasp');
  const played = playCard({ ...state, heroes: [state.heroes[0]!, { ...state.heroes[0]!, uid: 99, col: 0 }] }, 0, 0);
  assert.deepEqual(describeCard('wintersGrasp'), ['Frost 12', 'ALL units']);
  assert.equal(played.heroes[0]?.frozenTurns ?? 0, 0);
  assert.deepEqual(played.heroes.map(unit => unit.statuses.frost), [12, 12]);
  assert.ok(endTurnSteps(played).some(step => step.actorUid === state.heroes[0]!.uid && step.move?.name !== 'Frozen'));
});

void test('Rime Ram and Avalanche Bell shatter existing Frost with Knockback', () => {
  for (const id of ['rimeRam', 'avalancheBell'] as const) {
    const state = fight(id, 10);
    const played = playCard(state, 0, state.heroes[0]!.uid);
    assert.equal(played.heroes[0]?.statuses.frost, 0);
    assert.equal(played.heroes[0]?.frostShatterDamageTaken, id === 'rimeRam' ? 16 : 12, 'the Ice hit adds Frost before Shatter');
  }
});

void test('Rime Familiar summons into a free tile and builds Frost with its attack', () => {
  const initial = fight('rimeFamiliar');
  assert.ok(canPlayCard(initial, 0));
  const slot = openPlacementSlots(initial).find(slot => FIELD_SLOTS[slot]?.row === 'front') ?? openPlacementSlots(initial)[0];
  assert.notEqual(slot, undefined);
  const placed = playCard(initial, 0, slot!);
  assert.equal(placed.fieldObjects?.[0]?.kind, 'rimeFamiliar');
  const tile = FIELD_SLOTS[slot!]!;
  const state: CombatState = { ...placed, heroes: placed.heroes.map(unit => ({
    ...unit, row: tile.row, col: tile.col === 0 ? 1 : tile.col - 1,
  })) };
  const after = attackWithFieldGolems(state);
  assert.equal(after.heroes[0]?.statuses.frost, 14);
  assert.ok(describeCardSummon(getCard('rimeFamiliar'))?.description.includes('Frost 14'));
});

void test('Frost summons trade direct damage for setup and preserve older stats', () => {
  const player = fight('rimeFamiliar').player;
  const legacy = { ...player, legacyFrostSummons: true as const };
  for (const [kind, current, old] of [
    ['rimeFamiliar', [2, 14], [4, 2]], ['iceBenny', [3, 12], [6, 0]], ['iceGolem', [0, 16], [15, 0]],
  ] as const) {
    assert.deepEqual([fieldObjectDamage(kind, player), fieldFrostOnHit(kind, player)], current);
    assert.deepEqual([fieldObjectDamage(kind, legacy), fieldFrostOnHit(kind, legacy)], old);
  }
});

void test('Frost summon damage scales with the caster, but Magic Damage does not multiply Frost stacks', () => {
  const player = { ...fight('rimeFamiliar').player, borrowedStats: { magicPercent: 100 } };
  const previous = { ...player, legacyIceSummonScaling: true as const };
  for (const [kind, current, frost, old] of [
    ['rimeFamiliar', 4, 14, 2], ['iceBenny', 6, 12, 3],
  ] as const) {
    assert.equal(fieldObjectDamage(kind, player), current);
    assert.equal(fieldFrostOnHit(kind, player), frost);
    assert.equal(fieldObjectDamage(kind, previous), old);
    assert.ok(describeCardSummon(getCard(kind), player)?.description.includes('Magic Damage ' + current));
  }
});

void test('Ice summon HP scales with Elemental only and hits do not spend Trigger', () => {
  const initial = fight('iceBenny');
  const player = { ...initial.player, borrowedStats: { elementalPercent: 50, magicPercent: 100 } };
  for (const [kind, expected] of [['rimeFamiliar', 18], ['iceBenny', 24], ['iceGolem', 36]] as const) {
    assert.equal(frostSummonMaxHp(kind, player), expected);
    assert.ok(!describeCard(kind, player).includes(expected + ' HP'), 'summon cards hide HP');
  }
  const placed = playCard({ ...initial, player }, 0, openPlacementSlots(initial)[0]!);
  const object = placed.fieldObjects![0]!;
  assert.deepEqual([object.hp, object.maxHp, object.hitsRemaining], [24, 24, 5]);
  const hit = hitFieldObject(placed, object.uid, { kind: 'enemy', type: 'melee' }, 7);
  assert.deepEqual([hit.fieldObjects![0]!.hp, hit.fieldObjects![0]!.hitsRemaining], [17, 5]);
  assert.equal(repairFieldSummon(hit, object.uid, 20).fieldObjects![0]!.hp, 24);
  const ticked = tickFieldTriggers(hit);
  assert.deepEqual([ticked.fieldObjects![0]!.hp, ticked.fieldObjects![0]!.hitsRemaining], [17, 4]);
  assert.deepEqual(hitFieldObject(ticked, object.uid, { kind: 'enemy', type: 'melee' }, 17).fieldObjects, []);
  assert.deepEqual([0, 1, 2, 3].reduce(next => tickFieldTriggers(next), ticked).fieldObjects, []);
});

void test('a golem taunts a melee enemy directly behind it, not another lane or a ranged enemy', () => {
  const initial = fight('iceBenny');
  const squire = { ...initial.heroes[0]!, row: 'back' as const, col: 1.5 };
  const object = { uid: initial.nextUid, kind: 'iceBenny' as const, slot: 3, hp: 16, maxHp: 16, hitsRemaining: 3 };
  const state = { ...initial, heroes: [squire], fieldObjects: [object] };
  assert.equal(plannedHeroMove(squire, state.heroes, state.fieldObjects)?.fieldTargetUid, object.uid);
  const attack = endTurnSteps(state).find(step => step.actorUid === squire.uid && step.move?.name === 'Attack Ice Benny');
  assert.ok(attack);
  assert.equal(attack.state.player.hp, initial.player.hp);
  const damage = attack.move?.effects.reduce((total, effect) => effect.kind === 'attack'
    ? total + heroAttackOf(squire, effect).perHit * effect.hits : total, 0);
  assert.ok(damage && damage > 1);
  assert.equal(attack.state.fieldObjects?.[0]?.hp, 16 - damage);
  assert.equal(attack.state.fieldHits?.filter(hit => hit.uid === object.uid).reduce((total, hit) => total + (hit.hpDamage ?? 0), 0), damage);
  assert.equal(plannedHeroMove({ ...squire, col: -.5 }, state.heroes, state.fieldObjects)?.fieldTargetUid, undefined);
  const archer = { ...squire, heroId: 'archer' as const };
  assert.equal(plannedHeroMove(archer, [archer], state.fieldObjects)?.fieldTargetUid, undefined);
});

void test('Ice Golem casts Intercept once and protects its lane through two enemy turns', () => {
  for (const [heroId, type] of [['archmage', 'magic'], ['archer', 'range']] as const) {
    const combat = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: [heroId], might: 1, seed: 1 });
    combat.heroes = combat.heroes.map(hero => ({ ...hero, row: 'back', col: 0 }));
    const object = { uid: combat.nextUid, slot: 1, kind: 'iceGolem' as const, hp: 60, maxHp: 60, hitsRemaining: 3 };
    const state = { ...combat, fieldObjects: [object] };
    const action = { type: 'golemIntercept', uid: object.uid } as const;
    assert.ok(isRunAction(action));
    const armed = activateGolemIntercept(state, object.uid);
    assert.equal(activeGolemInterceptor(armed)?.uid, object.uid);
    assert.equal(activateGolemIntercept(armed, object.uid), armed);
    const steps = endTurnSteps(armed);
    assert.ok(steps.some(step => step.state.fieldHits?.some(hit => hit.uid === object.uid &&
      hit.impact?.kind === 'enemy' && hit.impact.type === type && hit.impact.intercepted)));
    const finished = steps.at(-1)!.state;
    assert.equal(finished.player.hp, 100);
    assert.ok((finished.fieldObjects?.[0]?.hp ?? 0) < 60);
    assert.equal(finished.fieldObjects?.[0]?.hitsRemaining, 2);
    assert.equal(activeGolemInterceptor(finished)?.interceptTurnsLeft, 1);
    assert.equal(activateGolemIntercept(finished, object.uid), finished);
    const lastHitId = finished.fieldHits?.at(-1)?.id ?? 0;
    const second = endTurnSteps({ ...finished, heroes: finished.heroes.map(hero => ({ ...hero, moveIndex: 0, row: 'back', col: 0 })) }).at(-1)!.state;
    assert.equal(second.player.hp, 100);
    assert.ok(second.fieldHits?.some(hit => hit.id > lastHitId && hit.uid === object.uid && hit.impact?.kind === 'enemy' && hit.impact.intercepted));
    assert.equal(activeGolemInterceptor(second), undefined);
    assert.equal(activateGolemIntercept(second, object.uid), second);

  }
});

void test('an active Ice Golem can intercept on its last Trigger and then expires', () => {
  const combat = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['archmage'], might: 1, seed: 1 });
  combat.heroes = combat.heroes.map(hero => ({ ...hero, row: 'back', col: 0 }));
  const object = { uid: combat.nextUid, slot: 1, kind: 'iceGolem' as const, hp: 60, maxHp: 60, hitsRemaining: 1 };
  const armed = activateGolemIntercept({ ...combat, fieldObjects: [object] }, object.uid);
  const steps = endTurnSteps(armed);
  assert.ok(steps.some(step => step.state.fieldHits?.some(hit => hit.uid === object.uid && hit.impact?.kind === 'enemy')));
  const finished = steps.at(-1)!.state;
  assert.equal(finished.player.hp, 100);
  assert.deepEqual(finished.fieldObjects, []);
});

void test('each HP summon has one Intercept charge and loses HP instead of the player', () => {
  const combat = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['archmage'], might: 1, seed: 1 });
  combat.heroes = combat.heroes.map(hero => ({ ...hero, row: 'back', col: 0 }));
  const uid = combat.nextUid;
  for (const kind of ['iceBenny', 'rimeFamiliar', 'kilnWitness', 'sedgeSaint', 'shadeclutch'] as const) {
    const frost = kind === 'iceBenny' || kind === 'rimeFamiliar';
    const object = { uid, slot: 1, kind, hitsRemaining: frost ? 3 : 60,
      ...(frost ? { hp: 60, maxHp: 60 } : {}),
      ...(kind === 'kilnWitness' ? { expiresAtTurn: combat.turn + 3 } : {}) };
    const armed = activateGolemIntercept({ ...combat, fieldObjects: [object] }, uid);
    assert.equal(activeGolemInterceptor(armed)?.uid, uid, kind);
    const finished = endTurnSteps(armed).at(-1)!.state;
    assert.equal(finished.player.hp, 100, kind);
    assert.ok(finished.fieldHits?.some(hit => hit.uid === uid && hit.impact?.kind === 'enemy'), kind);
    assert.equal(activateGolemIntercept(finished, uid), finished, kind);
  }
  const wall = { ...combat, fieldObjects: [{ uid, slot: 1, kind: 'iceWall' as const, hitsRemaining: 3 }] };
  assert.equal(activateGolemIntercept(wall, uid), wall);
});

void test('Intercept previews and casts for bows, angel shots, and Magic, before the enemy acts', () => {
  for (const heroId of ['archer', 'angelArcher', 'archmage'] as const) {
    let cast = 0;
    let skipped = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const combat = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: [heroId], might: 1, seed });
      const hero = combat.heroes[0]!;
      const object = { uid: combat.nextUid, slot: 1, kind: 'iceGolem' as const, hp: 60, maxHp: 60, hitsRemaining: 3 };
      const state = { ...combat, heroes: [{ ...hero, row: 'back' as const, col: 0 }], fieldObjects: [object] };
      const steps = endTurnSteps(state);
      const castIndex = steps.findIndex(step => step.fieldAction === 'intercept');
      assert.equal(plannedInterceptUid(state), steps[castIndex]?.fieldCastUid);
      assert.equal(plannedInterceptUid({ ...state, waveArrival: true }), undefined);
      assert.equal(plannedInterceptUid({ ...state, fieldObjects: [{ ...object, interceptSpent: true }] }), undefined);
      if (castIndex < 0) { skipped++; continue; }
      cast++;
      const beat = steps[castIndex]!;
      assert.equal(beat.fieldCastUid, object.uid);
      assert.equal(beat.move?.name, 'Intercept');
      assert.equal(activeGolemInterceptor(beat.state)?.uid, object.uid);
      assert.ok(steps.findIndex(step => step.actorUid === hero.uid) > castIndex);
      assert.ok(steps.some(step => step.state.fieldHits?.some(hit => hit.uid === object.uid &&
        hit.impact?.kind === 'enemy' && hit.impact.intercepted)), heroId);
      assert.ok(!steps.some(step => step.fieldAction === 'attack'));
      assert.equal(endTurnSteps(state).findIndex(step => step.fieldAction === 'intercept'), castIndex);
    }
    assert.ok(cast > 0 && skipped > 0, heroId);
  }
});

void test('Intercept does not cast or redirect Ranged or Magic from another lane', () => {
  for (const heroId of ['archer', 'archmage'] as const) {
    for (let seed = 1; seed <= 12; seed++) {
      const combat = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: [heroId], might: 1, seed });
      const hero = { ...combat.heroes[0]!, row: 'back' as const, col: 2 };
      const object = { uid: combat.nextUid, slot: 1, kind: 'iceGolem' as const, hp: 60, maxHp: 60, hitsRemaining: 3 };
      const state = { ...combat, heroes: [hero], fieldObjects: [object] };
      assert.equal(plannedInterceptUid(state), undefined);
      const armed = activateGolemIntercept(state, object.uid);
      const finished = endTurnSteps(armed).at(-1)!.state;
      assert.ok(!finished.fieldHits?.some(hit => hit.uid === object.uid && hit.impact?.kind === 'enemy'));
      assert.equal(finished.fieldObjects?.[0]?.hp, 60);
    }
  }
});

void test('grounded enemies and the renderer respect every creature summon tile', () => {
  const initial = fight('iceBenny');
  const squire = { ...initial.heroes[0]!, row: 'back' as const, col: 1 };
  for (const kind of ['iceGolem', 'iceBenny', 'rimeFamiliar', 'sedgeSaint', 'shadeclutch', 'kilnWitness', 'brambleFamiliar', 'lanternWhelp', 'cinderHound', 'chapelSentinel'] as const) {
    const object = { uid: initial.nextUid, slot: 2, kind, hp: 24, maxHp: 24, hitsRemaining: 3 };
    const state = { ...initial, heroes: [squire], fieldObjects: [object] };
    assert.equal(plannedHeroMove(squire, state.heroes, state.fieldObjects)?.fieldTargetUid, object.uid, kind);
    const moved = moveAroundFieldObjects(state, field => advanceHeroes(field));
    const anchors = fieldUnitAnchors(state, false);
    assert.equal(moved[0]?.row, 'front');
    assert.notEqual(moved[0]?.col, 1, kind);
    const drawn = { ...moved[0]!, col: drawColumnOf(moved[0]!, [...moved, ...anchors]) };
    assert.ok(cellsOf(drawn).every(cell => isCellOpen(anchors, cell)), kind);
  }
});

void test('Taunt casts as its own skill and redirects nearby melee for three enemy turns', () => {
  const initial = startCombat({ hp: 100, maxHp: 100, deck: [], heroIds: ['squire', 'archer'], might: 1, seed: 8 });
  const squire = { ...initial.heroes[0]!, row: 'front' as const, col: 0 };
  const archer = { ...initial.heroes[1]!, row: 'back' as const, col: 2 };
  const source = { uid: initial.nextUid, slot: 2, kind: 'iceGolem' as const, hp: 100, maxHp: 100, hitsRemaining: 5 };
  const state = { ...initial, heroes: [squire, archer], fieldObjects: [source] };
  assert.equal(plannedHeroMove(squire, state.heroes, state.fieldObjects)?.fieldTargetUid, undefined);
  assert.equal(plannedSummonSkills(state)?.tauntUid, source.uid);
  const steps = endTurnSteps(state);
  const cast = steps.find(step => step.fieldAction === 'taunt')!;
  assert.ok(cast);
  assert.equal(cast.fieldCastUid, source.uid);
  assert.equal(cast.state.heroes.find(unit => unit.uid === squire.uid)?.summonTaunt?.turns, 3);
  assert.equal(cast.state.heroes.find(unit => unit.uid === archer.uid)?.summonTaunt, undefined);
  assert.ok(!steps.some(step => step.fieldAction === 'attack'));
  assert.ok(steps.find(step => step.actorUid === squire.uid)?.state.fieldHits?.some(hit => hit.uid === source.uid && (hit.hpDamage ?? 0) > 0));
  const first = steps.at(-1)!.state;
  const afterSecond = endTurnSteps(first).at(-1)!.state;
  assert.equal(first.heroes.find(unit => unit.uid === squire.uid)?.summonTaunt?.turns, 2);
  assert.equal(afterSecond.heroes.find(unit => unit.uid === squire.uid)?.summonTaunt?.turns, 1);
  assert.equal(endTurnSteps(afterSecond).at(-1)!.state.heroes.find(unit => unit.uid === squire.uid)?.summonTaunt, undefined);
});

void test('Ice Golem picks one defensive opening when Wait releases its summon', () => {
  for (const [heroId, col, expected] of [
    ['archer', 0, 'intercept'], ['archmage', 0, 'intercept'], ['squire', 0, 'taunt'], ['archer', 2, 'none'],
  ] as const) {
    const initial = startCombat({ hp: 100, maxHp: 100, deck: ['iceGolem'], heroIds: [heroId], might: 1, seed: 1 });
    const ready: CombatState = { ...initial, energy: 10, heroes: initial.heroes.map(hero => ({ ...hero, row: 'back', col })) };
    const queued = playCard(ready, 0, 1, [1]);
    assert.equal(queued.fieldObjects?.length ?? 0, 0);
    const placed = skipWait(queued, queued.pendingWaitPlays![0]!.id);
    const golem = placed.fieldObjects?.[0];
    assert.equal(golem?.kind, 'iceGolem', heroId);
    assert.equal(golem.hitsRemaining, 5);
    assert.equal(golem.interceptTurnsLeft, expected === 'intercept' ? 2 : undefined, heroId);
    assert.deepEqual(placed.heroes[0]?.summonTaunt, expected === 'taunt' ? { sourceUid: golem.uid, turns: 3 } : undefined, heroId);
  }
});
