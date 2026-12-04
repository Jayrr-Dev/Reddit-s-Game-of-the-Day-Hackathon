import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCharacter, restoreCharacter } from './character.ts';
import { endTurnSteps, startCombat } from './combat.ts';
import { equipmentItem, equipmentValue, implementedEquipment } from './equipmentCatalog.ts';
import { LEGACY_CARDS_PER_TURN, ENERGY_PER_TURN } from './rules.ts';
import { createRun, replayRun, runReducer, type RunAction, type RunState } from './run.ts';
import { replayForScore } from './replayForScore.ts';
import { retryTrainingFight } from './sandbox.ts';
import type { CardId } from './cards.ts';
import { defaultBuild, isPlayerBuild } from './playerBuild.ts';
import { STORY_CURIO_PACT_CONQUEST_VERSION } from './conquestAreas.ts';

const day = '2031-05-14';
const ring = 'iron-ring';
const amulet = 'travelers-amulet';
const plainDeck = Array<CardId>(16).fill('backhand');
const setup = { hp: 100, maxHp: 100, heroIds: ['squire'] as const, deck: plainDeck, might: 1, seed: 99 };
const enter: RunAction = { type: 'chooseStop', option: 0 };
const turn: RunAction = { type: 'endTurn' };
const equipRing = (itemId: string | null, ringIndex = 0): RunAction =>
  ({ type: 'equipItem', slot: 'ring', itemId, ringIndex });
const equipAmulet = (itemId: string | null): RunAction => ({ type: 'equipItem', slot: 'amulet', itemId });

const battleOf = (run: RunState) => {
  assert.ok(run.phase.kind === 'combat');
  return run.phase.combat;
};

void test('starter Iron Ring retains one energy through end turn and can be removed or restored in the first slot', () => {
  const fresh = createRun(day);
  assert.equal(fresh.character.equipment.rings[0], ring);
  assert.equal(fresh.character.equipment.amulet, null);
  const battle = runReducer(fresh, enter);
  const unequipped = runReducer(battle, equipRing(null));
  const reequipped = runReducer(unequipped, equipRing(ring));
  assert.equal(battleOf(runReducer(battle, turn)).energy, ENERGY_PER_TURN + 1);
  assert.equal(battleOf(runReducer(unequipped, turn)).energy, ENERGY_PER_TURN);
  assert.equal(battleOf(runReducer(reequipped, turn)).energy, ENERGY_PER_TURN + 1);
  assert.equal(reequipped.character.ringProgress.bossWins, 0);
});

void test('Endurance reserve and Iron Ring add independently, including old characters with explicitly empty slots', () => {
  const base = createCharacter();
  const traits = { ...base.traits, endurance: 64 };
  const equipped = startCombat({ ...setup, traits });
  const legacyEmpty = restoreCharacter({ ...base, equipment: { ring: null, amulet: null } });
  const arrayEmpty = restoreCharacter({ ...base, equipment: { rings: Array(10).fill(null), amulet: null } });
  const legacyEquipped = restoreCharacter({ ...base, equipment: { ring, amulet } });
  assert.equal(legacyEmpty.equipment.rings[0], null);
  assert.deepEqual(arrayEmpty.equipment, legacyEmpty.equipment);
  assert.equal(legacyEquipped.equipment.rings[0], ring);
  assert.equal(legacyEquipped.equipment.amulet, amulet);
  const naked = startCombat({ ...setup, traits, equipment: legacyEmpty.equipment });
  for (const [fight, reserve] of [[equipped, 12], [naked, 11]] as const) {
    const steps = endTurnSteps({ ...fight, energy: 20 });
    assert.equal(steps[0]?.state.reserve, reserve);
    assert.equal(steps.at(-1)?.state.energy, 15, 'refill plus reserve stops at the trained cap');
  }
});

void test('Traveler’s Amulet changes the opening and later draws without retroactively changing the current hand', () => {
  const fresh = { ...createRun(day), deck: plainDeck };
  const battle = runReducer(fresh, enter);
  const equippedAtStart = runReducer(runReducer(fresh, equipAmulet(amulet)), enter);
  assert.equal(battleOf(battle).hand.length, LEGACY_CARDS_PER_TURN);
  assert.equal(battleOf(equippedAtStart).hand.length, LEGACY_CARDS_PER_TURN + 1);
  const equipped = runReducer(battle, equipAmulet(amulet));
  assert.deepEqual(battleOf(equipped).hand, battleOf(battle).hand);
  const next = runReducer(equipped, turn);
  assert.equal(battleOf(next).hand.length, LEGACY_CARDS_PER_TURN + 1);
  const removed = runReducer(next, equipAmulet(null));
  assert.deepEqual(battleOf(removed).hand, battleOf(next).hand);
  assert.equal(battleOf(runReducer(removed, turn)).hand.length, LEGACY_CARDS_PER_TURN);
});

void test('training retry uses the current amulet, preserving every card when enlarging or reducing its opening hand', () => {
  const original = createCharacter();
  const withAmulet = { ...original, equipment: { ...original.equipment, amulet: 'vr-a021' } };
  const base = startCombat({ ...setup, equipment: original.equipment });
  const larger = retryTrainingFight(base, withAmulet);
  assert.deepEqual(larger.hand, [...base.hand, base.drawPile[0]]);
  assert.deepEqual(larger.drawPile, base.drawPile.slice(1));
  const smaller = retryTrainingFight(larger, original);
  assert.deepEqual(smaller.hand, base.hand);
  assert.deepEqual(smaller.drawPile, base.drawPile);
});

void test('ranked verification reproduces retained energy when a carried unlock receives the unequipped starter ring', () => {
  const actions = [equipRing(null), equipRing(ring, 4), enter, turn];
  const local = replayRun(day, actions, { bossWins: 5, rareSlots: [] }, 2);
  const verified = replayForScore(day, actions);
  assert.equal(battleOf(local).energy, ENERGY_PER_TURN + 1);
  assert.deepEqual(battleOf(verified), battleOf(local));
  assert.equal(createRun(day).character.ringProgress.rareSlots.length, 0);
});

void test('the starter amulet gives a Spoils reroll while the Rare Daily Office gives the draw', () => {
  const equipment = { ...createCharacter().equipment, amulet };
  assert.equal(equipmentValue(equipment, 'rewardRerolls'), 1);
  assert.equal(equipmentValue(equipment, 'cardsPerTurn'), 0);
  assert.equal(equipmentValue({ ...equipment, legacyTravelersDraw: true }, 'rewardRerolls'), 0);
  assert.equal(equipmentValue({ ...equipment, legacyTravelersDraw: true }, 'cardsPerTurn'), 1);
  const drawAmulet = equipmentItem('vr-a021');
  assert.equal(drawAmulet?.name, 'Daily Office');
  assert.equal(drawAmulet?.rarity, 'Rare');
  assert.ok(implementedEquipment.some(item => item.id === 'vr-a021'));
  assert.equal(equipmentValue({ ...equipment, amulet: 'vr-a021' }, 'cardsPerTurn'), 1);
  assert.equal(equipmentValue({ ...equipment, amulet: 'vr-a021' }, 'rewardRerolls'), 0);
});


void test('a new player build starts with one Iron Ring and one Traveler amulet, both equipped', () => {
  const fresh = createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, STORY_CURIO_PACT_CONQUEST_VERSION);
  const build = defaultBuild();
  assert.ok(isPlayerBuild(build));
  const equipped = build.character.reduce(runReducer, fresh);
  assert.equal(equipped.character.equipment.rings[0], ring);
  assert.equal(equipped.character.equipment.amulet, amulet);
  assert.equal(equipped.character.inventory.filter(item => item.id === amulet).length, 1);
  assert.equal(equipped.character.inventory.filter(item => item.id === ring).length, 1);
  assert.equal(equipmentValue(equipped.character.equipment, 'rewardRerolls'), 1);
  assert.equal(equipmentValue(equipped.character.equipment, 'cardsPerTurn'), 0);
  assert.equal([...build.character, equipAmulet(null)].reduce(runReducer, fresh).character.equipment.amulet, null);
});

void test('old Traveler amulets display the new charm name without changing saved equipment', () => {
  const original = createCharacter();
  const restored = restoreCharacter({ ...original, equipment: { ...original.equipment, amulet },
    inventory: original.inventory.map(item => item.id === amulet ? { ...item, name: "Traveler's Amulet" } : item) });
  assert.equal(restored.inventory.find(item => item.id === amulet)?.name, "Strung Rabbit's Foot");
  assert.equal(restored.equipment.amulet, amulet);
  assert.equal(equipmentItem(amulet)?.art, 'starter-strung-rabbits-foot.svg');
  assert.equal(equipmentValue(restored.equipment, 'rewardRerolls'), 1);
});
