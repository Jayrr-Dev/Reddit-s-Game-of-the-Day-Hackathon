import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOfRarity, getCard, isCardInPlay } from './cards.ts';
import { createRun, canChooseStoryCurio, isRunAction, runReducer, sinCurioGold, type RunState } from './run.ts';
import { CURIO_COOLDOWN_CONQUEST_VERSION, STORY_CURIOS_CONQUEST_VERSION, STORY_CURIO_PACT_CONQUEST_VERSION, buildAreaBattles, type AreaSite } from './conquestAreas.ts';
import { EVENT_LIBRARY, drawCurioEvent } from './eventLibrary.ts';
import { FIELD_OBJECTS, FIELD_SLOTS, attackWithFieldGolems, tickFieldTriggers, interceptingFieldObject, openPlacementSlots } from './fieldObjects.ts';
import { playCard, startCombat } from './combat.ts';
import { describeCard, describeCardSummon } from './describe.ts';
import { worldCurseFor } from './worldCurses.ts';
import { CENTER_OUTDOOR_CURIO } from './roadsideCurios.ts';
import { STORY_CURIOS, storyCurioFor, storyCurioChoices, storyCurioHpCost } from './storyCurios.ts';

const site: AreaSite = { name: 'River Bridge', map: 'River Bridge', kind: 'field', flavour: '' };
const version = STORY_CURIOS_CONQUEST_VERSION;
const originalCurios = STORY_CURIOS.filter(event => event.since === undefined);

function atEvent(id: string): RunState {
  const base = createRun('story-curio-test:' + id, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  return { ...base, deck: [], hp: Math.ceil(base.maxHp / 2), storyCurioGold: 100,
    curioEventsSeen: [id], phase: { kind: 'area-camp', explored: 1, storyCurio: { id } } };
}

void test('50 new encounters have unique IDs and are Story-only additions with real known regions', () => {
  assert.equal(originalCurios.length, 50);
  assert.equal(new Set(STORY_CURIOS.map(event => event.id)).size, STORY_CURIOS.length);
  const allIds = EVENT_LIBRARY.map(event => event.id);
  assert.equal(allIds.length, new Set(allIds).size);
  for (const entry of originalCurios) {
    const context = { site, ...(entry.region && { regionName: entry.region }) };
    const skipped = allIds.filter(id => id !== entry.id);
    assert.equal(drawCurioEvent({ ...context, version }, skipped, 7, true)?.id, entry.id);
    assert.equal(drawCurioEvent({ ...context, version }, allIds, 7, true), undefined);
    assert.equal(drawCurioEvent({ ...context, version: CURIO_COOLDOWN_CONQUEST_VERSION }, skipped, 7, true), undefined);
    assert.equal(drawCurioEvent({ ...context, version, fromRest: true }, skipped, 7, true), undefined);
    if (entry.region) assert.equal(drawCurioEvent({ site, version, regionName: 'not that region' }, skipped, 7, true), undefined);
  }
});

void test('all 100 choice branches apply only after commitment; Leave is free and outcomes cannot repeat', () => {
  for (const entry of originalCurios) {
    const run = atEvent(entry.id);
    const left = runReducer(run, { type: 'storyCurioChoice', choice: 'leave' });
    assert.ok(left.phase.kind === 'area-camp' && !left.phase.storyCurio);
    assert.equal(left.hp, run.hp);
    assert.deepEqual(left.deck, run.deck);
    assert.deepEqual(left.curioEventsSeen, [entry.id]);
    assert.equal(sinCurioGold(left), 100);
    for (const i of [0, 1] as const) {
      const option = entry.choices[i];
      assert.ok(option);
      assert.ok(canChooseStoryCurio(run, option), entry.title);
      const action = { type: 'storyCurioChoice', choice: i } as const;
      const next = runReducer(run, action);
      assert.ok(isRunAction(action));
      assert.ok(next.phase.kind === 'area-camp' && next.phase.storyCurio?.result);
      assert.equal(runReducer(next, action), next, entry.title);
      assert.ok(next.hp <= run.maxHp && next.hp > 0);
      if (option.effect.kind === 'card') assert.deepEqual(next.deck, [option.effect.card]);
      else assert.deepEqual(next.deck, []);
      if (option.effect.kind === 'heal') assert.ok(next.hp > run.hp);
      if (option.effect.kind === 'gold') assert.equal(sinCurioGold(next), 100 + option.effect.amount);
      if (option.effect.kind === 'bless') assert.equal(next.shrineBlessedFights, 2);
      if (option.cost?.kind === 'hp') assert.equal(next.hp, run.hp - storyCurioHpCost(run.maxHp, option.cost.amount));
      if (option.cost?.kind === 'gold') assert.equal(sinCurioGold(next), 100 - option.cost.amount);
      const continued = runReducer(next, { type: 'storyCurioChoice', choice: 'continue' });
      assert.ok(continued.phase.kind === 'area-camp' && !continued.phase.storyCurio);
    }
  }
  assert.ok(!isRunAction({ type: 'storyCurioChoice', choice: 3 }));
});

void test('a real new Story Curio opens the event, and bad costs cannot grant the card', () => {
  const id = 'curio-the-borrowed-dawn';
  let next: RunState | undefined;
  for (let i = 0; i < 200; i++) {
    const initial = createRun('story-curio-roll:' + i, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const battles = buildAreaBattles(site, initial.dailyKey, 1, 0, version);
    const state: RunState = { ...initial, foundHexBox: true, curioEventsSeen: EVENT_LIBRARY.filter(e => e.id !== id).map(e => e.id),
      phase: { kind: 'area-camp', explored: 0 }, area: { site, stop: { kind: 'horde', heroIds: [], site }, battles, battle: battles.length - 1, wave: 0 } };
    const rolled = runReducer(state, { type: 'areaCamp', choice: 'explore', room: CENTER_OUTDOOR_CURIO, chooseReward: true, eventLibrary: true, curatedEvents: true });
    if (rolled.phase.kind === 'area-camp' && rolled.phase.storyCurio?.id === id) { next = rolled; break; }
  }
  assert.ok(next);
  const noHp: RunState = { ...next, hp: 1 };
  assert.equal(runReducer(noHp, { type: 'storyCurioChoice', choice: 0 }), noHp);
  const noGold = { ...atEvent('curio-the-ashen-kennel'), storyCurioGold: 0 };
  assert.equal(runReducer(noGold, { type: 'storyCurioChoice', choice: 0 }), noGold);
});

void test('all original options have unique flavor, and eight optional pacts grant a curse once without changing v44', () => {
  const flavors = originalCurios.flatMap(event => event.choices.map(option => option.detail));
  assert.equal(flavors.length, 100);
  assert.equal(new Set(flavors).size, 100);
  for (const detail of flavors) assert.ok(detail.length > 0 && detail.length <= 72);
  const cursed = originalCurios.filter(event => storyCurioChoices(event, STORY_CURIO_PACT_CONQUEST_VERSION).length === 3);
  assert.equal(cursed.length, 8);
  const action = { type: 'storyCurioChoice', choice: 2 } as const;
  assert.ok(isRunAction(action));
  for (const event of cursed) {
    const old = atEvent(event.id);
    const current: RunState = { ...old, conquestVersion: STORY_CURIO_PACT_CONQUEST_VERSION };
    assert.equal(runReducer(old, action), old);
    const chosen = runReducer(current, action);
    assert.equal(chosen.storyCurioCurses?.length, 1);
    const curse = worldCurseFor(chosen.storyCurioCurses?.[0]);
    assert.equal(curse?.family, storyCurioChoices(event, STORY_CURIO_PACT_CONQUEST_VERSION)[2]?.curseFamily);
    assert.ok(chosen.phase.kind === 'area-camp' && chosen.phase.storyCurio?.result?.curse === curse?.id);
    assert.deepEqual(runReducer(current, action), chosen);
    assert.equal(runReducer(chosen, action), chosen);
    assert.equal(runReducer(current, { type: 'storyCurioChoice', choice: 'leave' }).storyCurioCurses, undefined);
    const withOwnedCurse: RunState = { ...current, storyCurioCurses: [curse!.id] };
    const second = runReducer(withOwnedCurse, action);
    assert.equal(second.storyCurioCurses?.length, 2);
    assert.notEqual(second.storyCurioCurses?.[0], second.storyCurioCurses?.[1]);
  }
});

void test('special summon cards only have event sources and produce named new field objects', () => {
  for (const id of ['brambleFamiliar', 'lanternWhelp', 'chapelSentinel', 'cinderHound'] as const) {
    const card = getCard(id);
    assert.ok(card.questOnly);
    assert.ok(!isCardInPlay(id));
    assert.ok(!cardsOfRarity(card.rarity).includes(id));
    assert.equal(FIELD_OBJECTS[id].name, card.name);
    assert.ok(card.effects.some(effect => effect.kind === 'place' && effect.object === id));
    assert.ok(STORY_CURIOS.some(event => event.choices.some(choice => choice.effect.kind === 'card' && choice.effect.card === id)));
  }
  assert.ok(storyCurioFor('curio-lantern-egg'));
});

void test('the Chapel Sentinel intercepts while the offensive summons apply their own afflictions', () => {
  const initial = startCombat({ hp: 90, maxHp: 90, deck: ['chapelSentinel'], heroIds: ['squire'], might: 1, seed: 4 });
  const slot = openPlacementSlots(initial)[0]!;
  const placed = playCard({ ...initial, energy: 10 }, 0, slot, [slot]);
  assert.equal(placed.fieldObjects?.[0]?.kind, 'chapelSentinel');
  const ward = tickFieldTriggers(placed);
  assert.equal(ward.player.guard, 7);
  assert.match(describeCardSummon(getCard('chapelSentinel'))!.description, /Guard 7 per Trigger/);
  const tile = FIELD_SLOTS.find(entry => entry.row === 'front' && entry.col === 0)!;
  const shooter = { ...initial.heroes[0]!, row: 'back' as const, col: 0 };
  const guardFight = { ...initial, fieldObjects: [{ uid: 18, slot: tile.id, kind: 'chapelSentinel' as const, hitsRemaining: 3 }] };
  assert.equal(interceptingFieldObject(guardFight, shooter)?.kind, 'chapelSentinel');
  for (const [kind, status, stacks] of [['cinderHound', 'burn', 2], ['lanternWhelp', 'burn', 3]] as const) {
    const combat = { ...initial, heroes: initial.heroes.map(unit => ({ ...unit, hp: 80, maxHp: 80, row: 'front' as const, col: 0 })),
      fieldObjects: [{ uid: 19, slot: tile.id, kind, hitsRemaining: 3 }] };
    const after = attackWithFieldGolems(combat);
    assert.equal(after.heroes[0]?.statuses[status], stacks, kind);
    assert.ok((after.heroes[0]?.hp ?? 80) < 80);
  }
});


void test('Bramble Familiar has three card uses and heals Wraith once per actual attack, not on an empty turn', () => {
  const card = getCard('brambleFamiliar');
  assert.equal(card.uses, 3);
  assert.equal(card.cost, 3);
  assert.deepEqual(describeCard('brambleFamiliar'), ['Summon 1', 'Trigger 6', 'Consume 3/3']);
  assert.match(describeCardSummon(card)!.description, /Trigger 6[\s\S]*Damage 8[\s\S]*Heals allies for 10% max HP per hit/);
  const initial = startCombat({ hp: 60, maxHp: 100, deck: ['brambleFamiliar'], heroIds: ['squire'], might: 1, seed: 4 });
  const tile = FIELD_SLOTS.find(entry => entry.row === 'front' && entry.col === 0)!;
  const fields = [{ uid: 19, slot: tile.id, kind: 'brambleFamiliar' as const, hitsRemaining: 6 }];
  const enemy = { ...initial.heroes[0]!, hp: 8, row: 'front' as const, col: 0 };
  const combat = { ...initial, heroes: [enemy], fieldObjects: fields };
  const attacked = attackWithFieldGolems(combat);
  assert.equal(attacked.player.hp, 70);
  assert.equal(attacked.heroes[0]?.hp, 0);
  assert.equal(attacked.heroes[0]?.statuses.poison ?? 0, 0);
  assert.equal(attackWithFieldGolems({ ...combat, heroes: [] }).player.hp, 60);
  assert.equal(attackWithFieldGolems({ ...combat, player: { ...combat.player, hp: 99 } }).player.hp, 100);
});
