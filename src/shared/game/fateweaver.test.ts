import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { FATEWEAVER, equipmentItem, implementedEquipment } from './equipmentCatalog.ts';
import { equipmentPowerOf } from './equipmentPower.ts';
import { equipmentRuleLines } from './equipmentCopy.ts';
import { endlessDraftCardChoiceBonus, type EndlessProfile } from './endless.ts';
import { endlessDraftOffers, isSavedEndlessDraft, refreshEndlessDraft, type EndlessDraft } from './endlessDraft.ts';
import { rollOffers } from './rewards.ts';
import { hashSeed } from './rng.ts';
import { rollSinCurioStock } from './sinCurios.ts';

void test('Fateweaver is a functioning Rare amulet with art, copy, power and obtainable stock', () => {
  const item = equipmentItem(FATEWEAVER);
  assert.ok(item);
  assert.equal(item.rarity, 'Rare');
  assert.equal(item.slot, 'amulet');
  assert.ok(existsSync(new URL('../../../public/equipment/' + item.art, import.meta.url)));
  assert.ok(implementedEquipment.some(entry => entry.id === FATEWEAVER));
  assert.equal(equipmentRuleLines(FATEWEAVER)?.[0]?.text, 'Card choices +1');
  assert.ok((equipmentPowerOf(FATEWEAVER)?.percent ?? 0) > 0);
  let seen = false;
  for (let index = 0; index < 300; index++) {
    const seed = hashSeed('fate-stock-' + index);
    const stock = rollSinCurioStock('greed', 0, seed);
    if (stock.some(offer => offer.id === FATEWEAVER)) {
      assert.ok(!rollSinCurioStock('greed', 0, seed, true, false).some(offer => offer.id === FATEWEAVER));
      seen = true;
    }
  }
  assert.ok(seen);
});

void test('an equipped Fateweaver increases individual draft choices, including refreshes', () => {
  const day = 'draft-with-fate';
  const profile: EndlessProfile = { wins: 0, shopRings: [FATEWEAVER], rings: { bossWins: 0, rareSlots: [] }, edits: [] };
  assert.equal(endlessDraftCardChoiceBonus(day, profile), undefined, 'ownership is not enough');
  const bonus = endlessDraftCardChoiceBonus(day, { ...profile, edits: [{ type: 'equipItem', slot: 'amulet', itemId: FATEWEAVER }] });
  assert.equal(bonus, 1);
  const first = endlessDraftOffers(day, { number: 1, cards: [] })[0]!;
  const base: EndlessDraft = { number: 1, cards: [...first.cards], starter: first.name! };
  const expanded: EndlessDraft = { ...base, cardChoiceBonus: bonus };
  assert.ok(isSavedEndlessDraft(expanded));
  assert.ok(!isSavedEndlessDraft({ ...expanded, cardChoiceBonus: 2 }));
  const boosted = endlessDraftOffers(day, expanded).filter(offer => !offer.general).flatMap(offer => offer.cards);
  assert.equal(new Set(boosted).size, 4);
  assert.deepEqual(boosted.slice(0, 3), endlessDraftOffers(day, base).filter(offer => !offer.general).flatMap(offer => offer.cards));
  const refreshed = refreshEndlessDraft(day, expanded);
  assert.notEqual(refreshed, expanded);
  assert.equal(new Set(endlessDraftOffers(day, refreshed).filter(offer => !offer.general).flatMap(offer => offer.cards)).size, 4);
});

void test('legacy altar and wave-spoils pools add a unique fourth option only with a bonus', () => {
  for (const source of ['altar', 'champion'] as const) {
    const seed = hashSeed('fate:' + source);
    const standard = rollOffers(seed, source);
    const expanded = rollOffers(seed, source, [], undefined, [], [], undefined, false, 0, 0, undefined, 1);
    assert.deepEqual(expanded.slice(0, 3), standard);
    assert.equal(new Set(expanded).size, 4);
  }
});
