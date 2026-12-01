import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_EQUIPMENT } from './equipmentCatalog.ts';
import { STARTER_ITEMS } from './character.ts';
import { equipmentPowerMedian, equipmentPowerOf } from './equipmentPower.ts';
import { ALL_CARD_IDS, getCard, isCardInPlay } from './cards.ts';
import { TRAINING_JEWELRY, isRetiredJewelry } from './trainingJewelry.ts';

void test('every visible Dev ring and amulet gets a finite rating; world items do not', () => {
  for (const item of [...STARTER_ITEMS, ...TRAINING_JEWELRY.filter(item => !isRetiredJewelry(item.id))]) {
    const rating = equipmentPowerOf(item.id);
    assert.ok(rating, item.name);
    assert.ok(Number.isFinite(rating.percent), item.name);
  }
  assert.equal(equipmentPowerOf('unknown'), undefined);
  for (const slot of ['ring', 'amulet']) {
    const commons = ALL_EQUIPMENT.filter(item => item.slot === slot && item.rarity === 'Common');
    assert.equal(Math.round(equipmentPowerMedian(commons.map(item => equipmentPowerOf(item.id)!.percent))), 100);
  }
});

void test('the power curve scales upgrades, prices drawbacks, and does not add rarity as a bonus', () => {
  assert.ok(equipmentPowerOf('vr-r047')!.percent > equipmentPowerOf('vr-r004')!.percent);
  assert.ok(equipmentPowerOf('vr-r055')!.percent > equipmentPowerOf('vr-r013')!.percent);
  assert.equal(equipmentPowerOf('travelers-amulet')!.percent, equipmentPowerOf('vr-a021')!.percent);
  assert.ok(equipmentPowerOf('vr-a028')!.cost > 0);
  assert.ok(equipmentPowerOf('vr-boss-last-seal')!.cost > 0);
  assert.equal(equipmentPowerOf('vr-r062')!.unavailable, true);
  assert.equal(ALL_CARD_IDS.some(id => isCardInPlay(id) && !!getCard(id).waitTurns && getCard(id).effects.some(effect => effect.kind === 'frost')), false);
});
