import test from 'node:test';
import assert from 'node:assert/strict';
import { HELL_CURSE_RULES, type HellCurseId } from './hellArtifactRelics.ts';
import { ALL_EQUIPMENT } from './equipmentCatalog.ts';
import { STARTER_ITEMS } from './character.ts';
import { equipmentPowerMedian, equipmentPowerOf, hellCursePowerOf } from './equipmentPower.ts';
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
  assert.ok(equipmentPowerOf('travelers-amulet')!.percent < equipmentPowerOf('vr-a021')!.percent);
  assert.ok(equipmentPowerOf('vr-a028')!.cost > 0);
  assert.ok(equipmentPowerOf('vr-boss-last-seal')!.cost > 0);
  assert.equal(equipmentPowerOf('vr-r062')!.unavailable, true);
  assert.equal(ALL_CARD_IDS.some(id => isCardInPlay(id) && !!getCard(id).waitTurns && getCard(id).effects.some(effect => effect.kind === 'frost')), false);
});

void test('each run curse uses the equipment calculator to price a real drawback', () => {
  // Crimson Fixation has one retained rule for replays and one active replacement.
  const active = Object.keys(HELL_CURSE_RULES).filter(id => id !== 'lust-crimson-fixation');
  assert.equal(active.length, 12);
  assert.equal(HELL_CURSE_RULES['lust-crimson-fixation-bleed'].benefit.stat, 'bleedDamagePercent');
  for (const id of Object.keys(HELL_CURSE_RULES) as HellCurseId[]) {
    const { benefit, cost, percent } = hellCursePowerOf(id);
    assert.ok(benefit >= 2 && cost >= 1, id);
    assert.ok(cost >= benefit * .65, id);
    assert.ok(benefit - cost >= .45 && benefit - cost <= .9, id);
    assert.ok(percent > 0 && percent < 100, id);
  }
});

void test('Ravenous Curse prices Guard gained at the percentage rate, not the flat rate', () => {
  const { benefit, cost } = hellCursePowerOf('gluttony-appetite');
  assert.equal(benefit, 4.75);
  assert.equal(cost, 4);
  assert.equal(HELL_CURSE_RULES['gluttony-appetite'].drawback.amount, -25);
});
