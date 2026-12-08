import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard, isCardInPlay } from './cards.ts';
import { playCard, startCombat } from './combat.ts';
import { ARCANE_CHARGE_CONQUEST_VERSION, COLOSSUS_CURIO_CONQUEST_VERSION, buildAreaBattles, type AreaSite } from './conquestAreas.ts';
import { describeCard } from './describe.ts';
import { equipmentItem } from './equipmentCatalog.ts';
import { FIELD_OBJECTS, fieldFrostOnHit, frostSummonMaxHp, openPlacementSlots } from './fieldObjects.ts';
import { capacityTiersForBag } from './capacityUpgrades.ts';
import { createRun, runReducer, storyCurioChoiceBlockReason, type RunState } from './run.ts';
import { storyCurioChoices, storyCurioFor } from './storyCurios.ts';

const id = 'curio-the-grace-that-forgot-you';
const version = COLOSSUS_CURIO_CONQUEST_VERSION;
const site: AreaSite = { name: 'River Bridge', map: 'River Bridge', kind: 'field', flavour: '' };
const stop = { kind: 'horde' as const, heroIds: [], site };
function atEvent(versionOverride: RunState['conquestVersion'] = version): RunState {
  const base = createRun('colossus-event', undefined, 0, 0, [], undefined, 1, undefined, false, versionOverride);
  const battles = buildAreaBattles(site, base.dailyKey, base.stop, 0, versionOverride);
  return { ...base,
    startingCapacity: capacityTiersForBag({}, 0, [], { items: [], album: [], belt: [] }),
    curioEventsSeen: [id], phase: { kind: 'area-camp', explored: 1, storyCurio: { id } },
    area: { site, stop, battles, battle: battles.length - 1, wave: 0 } };
}

void test('fresh Story has two discreet Kuromori choices while old saves keep their original outcomes', () => {
  const event = storyCurioFor(id)!;
  assert.equal(event.rarity, 'Legendary');
  const choices = storyCurioChoices(event, version);
  assert.equal(choices.length, 2);
  assert.deepEqual(choices.map(x => x.effect.kind), ['colossusDuel', 'card']);
  assert.ok(choices.every(x => x.detail.trim() && !x.cost && !/colossus|fight|amulet|card/i.test(x.label + ' ' + x.detail)));
  assert.deepEqual(storyCurioChoices(event, ARCANE_CHARGE_CONQUEST_VERSION).map(x => x.effect.kind), ['heal', 'card']);
  const initial = atEvent();
  const result = runReducer(initial, { type: 'storyCurioChoice', choice: 1 });
  assert.equal(result.deck.at(-1), 'colossus');
  assert.deepEqual(result.character.inventory, initial.character.inventory);
  assert.equal(runReducer(result, { type: 'storyCurioChoice', choice: 0 }), result);
});

void test('a single Kuromori Colossus fight grants exactly one random Legendary amulet only after victory', () => {
  const initial = atEvent();
  const fight = runReducer(initial, { type: 'storyCurioChoice', choice: 0 });
  assert.equal(fight.phase.kind, 'combat');
  if (fight.phase.kind !== 'combat') return;
  assert.deepEqual(fight.phase.combat.heroes.map(x => x.heroId), ['colossus']);
  assert.deepEqual(fight.character.inventory, initial.character.inventory);
  assert.equal(fight.area?.battles.at(-1)?.waves.length, 1);
  assert.ok(!fight.deck.includes('colossus'));
  assert.deepEqual(runReducer(initial, { type: 'storyCurioChoice', choice: 0 }), fight);
  const target = fight.phase.combat.heroes[0]!;
  const attacking = startCombat({ hp: 90, maxHp: 90, deck: ['cleave'], heroIds: ['colossus'], might: 1, seed: 4 });
  const win = runReducer({ ...fight, phase: { ...fight.phase, combat: { ...attacking, waveArrival: false,
    heroes: [{ ...target, hp: 1, guard: 0, row: 'front', col: 1 }] } } },
    { type: 'playCard', handIndex: 0, targetUid: target.uid });
  assert.equal(win.phase.kind, 'area-camp');
  if (win.phase.kind !== 'area-camp') return;
  const equipment = equipmentItem(win.phase.storyCurio?.result?.equipment);
  assert.ok(equipment?.slot === 'amulet' && equipment.rarity === 'Legendary');
  assert.equal(win.character.inventory.length, initial.character.inventory.length + 1);
  assert.deepEqual(win.area, initial.area);
  assert.equal(runReducer(win, { type: 'storyCurioChoice', choice: 0 }), win);
  const loss = runReducer(fight, { type: 'abandon' });
  assert.equal(loss.phase.kind, 'fallen');
  assert.deepEqual(loss.character.inventory, initial.character.inventory);
});

void test('the exclusive Legendary summon has separate HP and Blunt damage instead of Frost', () => {
  const def = getCard('colossus');
  assert.equal(def.name, 'Kuromori Colossus');
  assert.equal(def.rarity, 'legendary');
  assert.equal(isCardInPlay('colossus'), false);
  assert.equal(fieldFrostOnHit('colossus'), 0);
  assert.ok(frostSummonMaxHp('colossus')! > frostSummonMaxHp('iceGolem')!);
  assert.ok(FIELD_OBJECTS.colossus.turnAttack.amount > FIELD_OBJECTS.iceGolem.turnAttack.amount);
  assert.deepEqual(describeCard('colossus'), ['Summon 1', 'Trigger 5', 'Consume 3/3']);
  const initial = startCombat({ hp: 90, maxHp: 90, deck: ['colossus'], heroIds: ['squire'], might: 1, seed: 4 });
  const tile = openPlacementSlots(initial)[0]!;
  const played = playCard({ ...initial, energy: 10 }, 0, tile, [tile]);
  assert.equal(played.fieldObjects?.[0]?.hp, 54);
  assert.equal(played.fieldObjects?.[0]?.hitsRemaining, 5);
});

void test('a full pack blocks the seal with a pack-full reason, not "Not available here"', () => {
  const initial = atEvent();
  const seal = storyCurioChoices(storyCurioFor(id)!, version)[0]!;
  assert.equal(storyCurioChoiceBlockReason(initial, seal), undefined);
  const bag = initial.startingCapacity!.worldItemBag!;
  const full = { ...initial, startingCapacity: { ...initial.startingCapacity!,
    worldItemBag: { ...bag, album: Array.from({ length: 40 }, (_, n) => 'filler' + n) } } } as RunState;
  assert.equal(storyCurioChoiceBlockReason(full, seal), 'Your pack is full.');
});
