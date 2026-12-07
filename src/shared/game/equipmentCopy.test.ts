import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCharacter } from './character.ts';
import { EQUIPMENT_CATALOG } from './equipmentCatalog.ts';
import { equipmentRuleLines } from './equipmentCopy.ts';
import { drawPandoraJewelry, isShopRingId, ringInventory, shopOffers, TEMP_RING_IDS } from './ringShop.ts';
import { hashSeed } from './rng.ts';
import { RETIRED_AMULET_IDS, stockTrainingInventory } from './trainingJewelry.ts';

void test('equipment copy uses numeric keyword lines and separate conditions', () => {
  assert.deepEqual(equipmentRuleLines('vr-r006'), [{ text: 'Burn +2' }]);
  assert.deepEqual(equipmentRuleLines('vr-r070'), [{ text: 'Burn +1' }, { text: 'Guard +1' }]);
  assert.deepEqual(equipmentRuleLines('vr-r001'), [{ text: 'Melee Damage +1' }]);
  assert.deepEqual(equipmentRuleLines('vr-a012'), [{ text: 'Guard +2' }]);
  assert.deepEqual(equipmentRuleLines('vr-r041'), [
    { text: 'Hit +1' }, { text: 'First card with Hit 2+ each turn', modifier: true },
  ]);
  assert.deepEqual(equipmentRuleLines('vr-r065'), [
    { text: 'Damage +4' },
    { text: 'After Backstep: next Rush’s first landed hit. Once per turn.', modifier: true },
  ]);
  for (const item of EQUIPMENT_CATALOG) assert.ok(equipmentRuleLines(item.id)?.length, item.id);
});

void test('retired test rings do not restock but historical IDs and owned copies survive', () => {
  const retired = new Set<string>([...TEMP_RING_IDS, ...RETIRED_AMULET_IDS]);
  assert.ok(stockTrainingInventory(createCharacter()).every(item => !retired.has(item.id)));
  for (const id of [...TEMP_RING_IDS, 'last-lantern']) assert.ok(isShopRingId(id));
  const old = ringInventory([TEMP_RING_IDS[0], 'last-lantern']);
  assert.ok(stockTrainingInventory({ ...createCharacter(), inventory: old }).some(item => item.id === TEMP_RING_IDS[0]));
  assert.ok(stockTrainingInventory({ ...createCharacter(), inventory: old }).some(item => item.id === 'last-lantern'));
  for (let i = 0; i < 250; i++) {
    const seed = hashSeed('retired-ring:' + i);
    assert.ok(!retired.has(drawPandoraJewelry(seed, seed + 1, seed + 2)));
    assert.ok(shopOffers('test:' + i).every(item => !retired.has(item.id)));
  }
});
