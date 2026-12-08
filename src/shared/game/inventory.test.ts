import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCharacter } from './character.ts';
import { backpackStacks, equipmentBeltOf, inventoryOf, inventoryStacks, reconcileInventoryLayout, stackKey } from './inventory.ts';
import { startingBag } from './items.ts';

void test('the inventory lists consumables and owned jewelry, and no unowned cards', () => {
  const [items, ...rest] = inventoryOf({ character: createCharacter(), bag: startingBag() });
  assert.ok(items);
  assert.equal(rest.length, 0);
  assert.deepEqual(
    items.slots.map((slot) => [slot.id, slot.quantity, slot.kind === 'jewelry' && slot.equipped]),
    [['tome-of-regret', 3, false], ['iron-ring', 1, true], ['travelers-amulet', 1, false]]
  );
  assert.ok(items.slots.every((slot) => slot.isTrashable));
});

void test('trashing a worn ring removes it from the bag and its slot, and saves as a profile edit', async () => {
  const { applyCharacterAction, isRunAction } = await import('./run.ts');
  const { characterEdit } = await import('./playerBuild.ts');
  const action = { type: 'discardItem', itemId: 'iron-ring' } as const;
  assert.ok(isRunAction(action) && characterEdit(action));
  const character = applyCharacterAction(createCharacter(), action);
  assert.equal(character.inventory.some((item) => item.id === 'iron-ring'), false);
  assert.equal(character.equipment.rings[0], null);
});

void test('equipped jewelry stays out of the backpack until unequipped', async () => {
  const { equipItem } = await import('./character.ts');
  const character = createCharacter();
  assert.ok(!backpackStacks({ character, bag: {} }).some(slot => slot.id === 'iron-ring'));
  const unequipped = equipItem(character, 'ring', null, 0);
  assert.ok(backpackStacks({ character: unequipped, bag: {} }).some(slot => slot.id === 'iron-ring'));
});

void test('unspent shop cards appear as backpack stacks under their real card names', () => {
  const slots = inventoryStacks({ character: createCharacter(), bag: startingBag(), carryCards: [
    { id: 'test-shop:2026-11-27T12.0', source: 'shop', cardId: 'beckon' },
    { id: 'test:0', source: 'test', cardId: 'keenEdge', spent: 'run' },
  ] });
  const card = slots.find(slot => slot.kind === 'card');
  assert.ok(card);
  assert.equal(card.name, 'Beckon');
  assert.equal(stackKey(card), 'card:test-shop:2026-11-27T12.0');
  assert.equal(slots.filter(slot => slot.kind === 'card').length, 1);
});

void test('Equipment Belt lists only owned unequipped jewelry, in belt order', () => {
  const base = createCharacter();
  const character = {
    ...base,
    inventory: [...base.inventory, { ...base.inventory[0]!, id: 'spare-ring' }, { ...base.inventory[0]!, id: 'backpack-ring' }],
  };
  const ids = (belt?: Array<string | null>) => equipmentBeltOf(character, belt).map(item => item.id);
  assert.deepEqual(ids(), []);
  assert.deepEqual(ids(['jewelry:spare-ring', 'item:tome-of-regret', 'jewelry:travelers-amulet']), ['spare-ring', 'travelers-amulet']);
  assert.deepEqual(ids(['jewelry:iron-ring', 'jewelry:unowned', 'jewelry:spare-ring']), ['spare-ring']);
  assert.deepEqual(ids(['jewelry:spare-ring', 'jewelry:spare-ring', null]), ['spare-ring']);
});

void test('new stacks fill open belt cells without moving old inventory or growing a duplicate stack', () => {
  const character = createCharacter();
  const starting = startingBag();
  const first = reconcileInventoryLayout({ character, bag: starting });
  assert.deepEqual(first.belt, [null, null, null, null], 'starter items stay in the backpack');
  const loot = { ...starting, 'tome-of-regret': 5, 'metatrons-apple': 2 };
  const after = reconcileInventoryLayout({ character, bag: loot }, first);
  assert.equal(after.belt[0], 'item:metatrons-apple');
  assert.equal(after.backpack[0], 'item:tome-of-regret');
  assert.deepEqual(reconcileInventoryLayout({ character, bag: loot }, after), after);
});

void test('a newly found ring goes on the belt and keeps its reservation when equipped and unequipped', () => {
  const character = createCharacter();
  const newRing = { ...character.inventory[0]!, id: 'vr-r006' };
  const found = { ...character, inventory: [...character.inventory, newRing] };
  const bag = startingBag();
  const before = reconcileInventoryLayout({ character, bag });
  const after = reconcileInventoryLayout({ character: found, bag }, before);
  assert.deepEqual(equipmentBeltOf(found, after.belt).map(item => item.id), [newRing.id]);
  const equipped = { ...found, equipment: { ...found.equipment, rings: [newRing.id, ...found.equipment.rings.slice(1)] } };
  const worn = reconcileInventoryLayout({ character: equipped, bag }, after);
  assert.deepEqual(equipmentBeltOf(equipped, worn.belt), []);
  assert.equal(worn.belt[0], 'jewelry:' + newRing.id);
  assert.equal(reconcileInventoryLayout({ character: found, bag }, worn).belt[0], worn.belt[0]);
});

void test('loot over a full belt and backpack goes into overflow, and stays there if a belt slot frees', () => {
  const base = createCharacter();
  const rings = Array.from({ length: 21 }, (_, i) => ({ ...base.inventory[0]!, id: 'test-ring-' + i }));
  const initial = { ...base, inventory: rings.slice(0, 20) };
  const keys = rings.map(item => 'jewelry:' + item.id);
  const layout = { belt: keys.slice(0, 4), backpack: keys.slice(4, 20), known: keys.slice(0, 20) };
  const character = { ...initial, inventory: rings };
  const after = reconcileInventoryLayout({ character, bag: {} }, layout);
  assert.deepEqual(after.belt, layout.belt);
  assert.equal(after.backpack[16], keys[20]);
  assert.equal(after.backpack.length, 20);
  const removed = { ...initial, inventory: rings.slice(1) };
  const later = reconcileInventoryLayout({ character: removed, bag: {} }, after);
  assert.equal(later.belt[0], null, 'old overflow stack does not jump into newly freed belt slot');
  assert.equal(later.backpack[16], keys[20]);
});
