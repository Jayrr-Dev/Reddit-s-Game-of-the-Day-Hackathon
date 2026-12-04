import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_CARD_IDS, getCard, isCardInPlay } from '../game/cards.ts';
import { cardValueParts } from './costCurve.ts';
import { COST_CURVE_CONFIG } from './costCurveConfig.ts';
import { decksetCurveBaseline, scoreDecksetCard, scoreDecksetScaling } from './decksetCostCurve.ts';

void test('simple matched attacks anchor the card slot and the energy step', () => {
  assert.deepEqual(decksetCurveBaseline(), { oneEnergy: 8.5, twoEnergy: 12, energyValue: 3.5, cardSlot: 5 });
  assert.equal(scoreDecksetCard('backhand').cost, 8.5);
  assert.equal(scoreDecksetCard('dispel').cost, 12);
});

void test('rarity does not count as a play cost', () => {
  assert.equal(scoreDecksetCard('backhand').cost, scoreDecksetCard('boneWard').cost);
});

void test('a zero-energy card still takes a slot and removal adds a separate cost', () => {
  const score = scoreDecksetCard('bloodPact');
  assert.deepEqual(score.costParts, [{ label: 'card slot', points: 5 }, { label: 'remove', points: 0.5 }]);
  assert.equal(score.benefit, 12);
  assert.equal(score.cost, 5.5);
  assert.equal(score.delta, 6.5);
});

void test('free replays price the extra Bleed, but paid replays still price flexible access', () => {
  const formerPaperWound = { ...getCard('paperWound'), cost: 0,
    effects: [{ kind: 'bleed', amount: 11, target: 'one' }] } as const;
  assert.deepEqual(cardValueParts(COST_CURVE_CONFIG, formerPaperWound),
    [{ label: 'bleed', points: 11 }, { label: 'Return: bleed', points: 11 }]);
  const paid = scoreDecksetCard('thinCut');
  assert.equal(paid.cost, 8.5);
  assert.ok(paid.benefitParts.some(part => part.label === 'Return'));
});

void test('a conditional bonus is still a benefit and not a drawback', () => {
  const score = scoreDecksetCard('backhand');
  assert.ok(score.benefitParts.some(part => part.label === 'rampage' && part.points > 0));
  assert.ok(!score.costParts.some(part => part.label === 'rampage'));
});

void test('Charge movement counts the next melee card’s Momentum without double-counting attack keywords', () => {
  const charge = scoreDecksetCard('chargeForward');
  assert.deepEqual(charge.benefitParts, [
    { label: 'charge', points: 1.8 },
    { label: 'expected Charge Momentum', points: 3.2 },
  ]);
  assert.equal(charge.percent, 98);
  assert.deepEqual(charge.supportRange, { quiet: 1.8, pressured: 6.3 });
  assert.ok(scoreDecksetCard('ironAdvance').benefitParts.some(part => part.label === 'expected Charge Momentum'));
  assert.ok(!scoreDecksetCard('sunderingBlow').benefitParts.some(part => part.label === 'expected Charge Momentum'));
});

void test('all playable cards have a finite comparison and a positive play cost', () => {
  for (const id of ALL_CARD_IDS.filter(isCardInPlay)) {
    const score = scoreDecksetCard(id);
    assert.ok(score.cost > 0 && Number.isFinite(score.percent), id);
  }
});

void test('support scores cap healing and guard and discount situational cleanse', () => {
  const antidote = scoreDecksetCard('antidote');
  assert.equal(antidote.benefit, 7.5);
  assert.deepEqual(antidote.supportRange, { quiet: 0, pressured: 9 });
  assert.deepEqual(scoreDecksetCard('darkRenewal').benefitParts.find(part => part.label === 'usable healing'), { label: 'usable healing', points: 10 });
  assert.equal(scoreDecksetCard('boneWard').supportRange?.quiet, 0);
  assert.equal(scoreDecksetCard('flurry').supportRange, null);
});

void test('prepaid Wait keeps the full Energy cost, discounts the delay and grows Channel damage', () => {
  const oneTurn = scoreDecksetCard('starLance');
  assert.equal(oneTurn.cost, 19);
  assert.deepEqual(oneTurn.wait, { turns: 1, payoffPercent: 80 });
  // Channel 1 fires at x1.25: 62.4 printed damage points become 78.
  assert.deepEqual(oneTurn.benefitParts.find(part => part.label === 'damage'), { label: 'damage', points: 78 });
  const twoTurns = scoreDecksetCard('arcaneTorrent');
  assert.equal(twoTurns.cost, 22.5);
  assert.deepEqual(twoTurns.wait, { turns: 2, payoffPercent: 64 });
  // Channel 2 fires at +56% (x1.25 twice, rounded).
  assert.equal(twoTurns.benefit, 116.8);
  assert.equal(scoreDecksetCard('flurry').wait, null);
});

void test('Cataclysm power uses Wait 2 without changing its printed Energy cost', () => {
  const score = scoreDecksetCard('cataclysm');
  assert.deepEqual(score.wait, { turns: 2, payoffPercent: 64 });
  assert.equal(score.cost, 15.5);
  // Lasting 2 adds a second Burn pulse after the delayed release.
  assert.equal(getCard('cataclysm').lastingTurns, 2);
  // Its Burn grows with Channel 2 as it fires, like in combat.
  assert.equal(score.percent, 1159);
});

void test('Cryobomb counts realistic Frost prevention instead of the full stack lifetime', () => {
  const score = scoreDecksetCard('cryobomb');
  assert.equal(score.cost, 12);
  assert.equal(score.benefit, 28.8);
  assert.equal(score.percent, 240);
});

void test('trait benchmark exposes scaling without moving the base score or the cost anchor', () => {
  // Ice Benny's 3 Magic Damage rounds back to 3 at rank 16, so Ice Golem stands in for the summons.
  for (const id of ['sear', 'cataclysm', 'iceWard', 'iceGolem', 'cryobomb'] as const) {
    const base = scoreDecksetCard(id);
    const scaled = scoreDecksetScaling(id);
    assert.equal(base.cost, scaled.cost, id);
    assert.ok(scaled.benefit > base.benefit, id);
    assert.deepEqual(base.wait, scaled.wait, id);
  }
  assert.equal(scoreDecksetScaling('bloodPact').benefit, scoreDecksetCard('bloodPact').benefit);
});
