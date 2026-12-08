import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARD_COPY_CURIOS_CONQUEST_VERSION as old, CURIO_MAX_HP_COST_CONQUEST_VERSION as current } from './conquestAreas.ts';
import { createRun, resolveStoryCurio, runReducer, type RunState } from './run.ts';
import { storyCurioChoiceDetail, storyCurioChoices, storyCurioFor, storyCurioHpCost } from './storyCurios.ts';

const MIRROR = 'curio-the-mirror-under-ice';
const MERCY = 'epic-global-the-mercy-of-iron';
const SHADOW = 'curio-dominion-escarpment-the-fourth-shadow-service-lift';
const action = { type: 'storyCurioChoice', choice: 0, deckCopies: [{ card: 'quickJab', index: 0 }] } as const;
const at = (state: RunState, id: string): RunState => ({
  ...state, phase: { kind: 'area-camp', explored: 1, storyCurio: { id } },
});
const base = (version: typeof current | typeof old = current): RunState => ({
  ...createRun('max-hp-trades', undefined, 0, 0, [], undefined, 1, undefined, false, version),
  deck: ['quickJab', 'ruin'],
  startingCapacity: { stash: 0, carry: 0, backpack: 0, worldItemBag: { items: [], album: [], belt: [] } },
});

void test('new campaigns show lasting costs only for the hand-picked permanent rewards', () => {
  for (const [id, amount, choice] of [[MIRROR, 8, 0], [MERCY, 10, 0], [SHADOW, 15, 1]] as const) {
    const event = storyCurioFor(id);
    assert.ok(event);
    const newChoice = storyCurioChoices(event, current)[choice];
    assert.ok(newChoice);
    assert.deepEqual(newChoice.cost, { kind: 'maxHp', amount });
    assert.match(storyCurioChoiceDetail(newChoice, id), new RegExp(amount + '% Max HP for the rest of this run'));
    assert.equal(storyCurioChoices(event, old)[choice]?.cost?.kind, 'hp');
  }
  const pyre = storyCurioFor('plan-dawnfire-basin-the-pyre-that-refused-dawn')!;
  assert.deepEqual(storyCurioChoices(pyre, current)[2]?.cost, { kind: 'hp', amount: 25 });
});

void test('the mirror lowers the cap without dealing damage and rewards the copy once', () => {
  const start = { ...at(base(), MIRROR), hp: 2 };
  const paid = storyCurioHpCost(start.maxHp, 8);
  const next = runReducer(start, action);
  assert.equal(next.hp, 2);
  assert.equal(next.maxHp, start.maxHp - paid);
  assert.equal(next.storyCurioMaxHpLost, paid);
  assert.deepEqual(next.deck, ['quickJab', 'ruin', 'quickJab']);
  assert.ok(next.phase.kind === 'area-camp' && next.phase.storyCurio?.result?.maxHpLost === paid);
  assert.equal(runReducer(next, action), next);
  const min = { ...start, hp: 1, maxHp: 1 };
  assert.equal(runReducer(min, action), min);
  const full = { ...start, hp: start.maxHp };
  const clamped = runReducer(full, action);
  assert.equal(clamped.hp, clamped.maxHp);
  assert.equal(clamped.maxHp, full.maxHp - paid);
});

void test('earlier replays retain the mirror current-HP cost', () => {
  const start = at(base(old), MIRROR);
  const next = runReducer(start, action);
  assert.equal(next.maxHp, start.maxHp);
  assert.equal(next.hp, start.hp - storyCurioHpCost(start.maxHp, 12));
  assert.equal(next.storyCurioMaxHpLost, undefined);
});

void test('health sacrifices stack and survive full healing and changes to equipment', () => {
  const initial = base();
  const mirror = runReducer(at(initial, MIRROR), action);
  const shadow = resolveStoryCurio(at(mirror, SHADOW), 1);
  const cost = storyCurioHpCost(initial.maxHp, 8) + storyCurioHpCost(mirror.maxHp, 15);
  assert.ok(shadow.deck.includes('kilnWitness'));
  assert.equal(shadow.maxHp, initial.maxHp - cost);
  const gear = { id: 'vr-a023', name: "Mikhael's Heart", slot: 'amulet' } as const;
  const withGear = (s: RunState): RunState => ({ ...s, character: { ...s.character, inventory: [...s.character.inventory, gear] } });
  const equip = { type: 'equipItem', slot: 'amulet', itemId: gear.id } as const;
  const plainEquip = runReducer(withGear(initial), equip);
  const nextEquip = runReducer(withGear(shadow), equip);
  assert.equal(nextEquip.character.equipment.amulet, gear.id);
  assert.equal(nextEquip.maxHp, plainEquip.maxHp - cost);
  const unEquip = runReducer(nextEquip, { ...equip, itemId: null });
  assert.equal(unEquip.maxHp, shadow.maxHp);
  const healed = resolveStoryCurio({ ...at(unEquip, 'test-full-heal'), hp: 1 }, 0, () => ({
    id: 'test-full-heal', title: 'Full heal', description: '', art: 'ruins', rarity: 'Common',
    choices: [{ label: 'Rest', detail: '', outcome: '', effect: { kind: 'healFull' } }],
  }));
  assert.equal(healed.hp, shadow.maxHp);
  assert.equal(healed.maxHp, shadow.maxHp);
});

void test('the Mercy grants its amulet once and a growth boon does not erase the sacrifice', () => {
  const initial = base();
  const paid = resolveStoryCurio(at(initial, MERCY), 0);
  const cost = storyCurioHpCost(initial.maxHp, 10);
  assert.ok(paid.character.inventory.some(item => item.id === 'bell-of-the-unbound'));
  assert.equal(paid.maxHp, initial.maxHp - cost);
  const repeat = at(paid, MERCY);
  assert.equal(resolveStoryCurio(repeat, 0), repeat);

  const choir = 'epic-global-the-ossuary-choir';
  const withoutDebt = resolveStoryCurio(at(initial, choir), 0);
  const withDebt = resolveStoryCurio(at(paid, choir), 0);
  assert.ok(withDebt.storyCurioMaxHp);
  assert.equal(withDebt.storyCurioMaxHpLost, cost);
  assert.equal(withoutDebt.maxHp - withDebt.maxHp, cost);
});
