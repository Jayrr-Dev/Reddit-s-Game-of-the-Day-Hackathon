import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEGENDARY_GIFT_DRAW_CONQUEST_VERSION, MOMENTUM_STACK_CONQUEST_VERSION } from './conquestAreas.ts';
import { getRunArtifact, hellGiftOffers, hellGiftSeed, legendaryGiftDrawPenalty, type HellArtifactId } from './hellArtifacts.ts';
import { drawCards, endTurn, startCombat } from './combat.ts';
import { createRun, runReducer } from './run.ts';
import type { CardId } from './cards.ts';

const latest = LEGENDARY_GIFT_DRAW_CONQUEST_VERSION;
const c = (key: string, version: import('./conquestAreas.ts').ConquestVersion = latest) => createRun('gift-draw', undefined, 0, 0, [], undefined, 1, undefined,
  false, version, undefined, false, 0, [], false, true, key);
const choose = (artifact: HellArtifactId) => ({ type: 'chooseStop', option: 0, hellArtifact: artifact } as const);

void test('only a Legendary card gift qualifies, once even for a bundle', () => {
  assert.equal(legendaryGiftDrawPenalty(getRunArtifact('gluttony-doom')), 1);
  for (const id of ['greed-rations', 'bone-sigil', 'ember-heart'] as const)
    assert.equal(legendaryGiftDrawPenalty(getRunArtifact(id)), 0);
  const doom = getRunArtifact('gluttony-doom');
  assert.ok('cards' in doom);
  assert.equal(legendaryGiftDrawPenalty({ ...doom, cards: ['doom', 'doom'] }), 1);
});

void test('Doom gives one less draw only if taken, and not in previous runs', () => {
  let key: string | undefined;
  for (let n = 0; n < 275; n++) {
    const candidate = 'legend-offer-' + n;
    const run = c(candidate);
    if (hellGiftOffers(hellGiftSeed(run), run.character.inventory.map(item => item.id), run.deck, true, true, true, true, true).some(gift => gift.id === 'gluttony-doom')) { key = candidate; break; }
  }
  assert.ok(key);
  const run = c(key);
  const offered = hellGiftOffers(hellGiftSeed(run), run.character.inventory.map(item => item.id), run.deck, true, true, true, true, true);
  const fallback = offered.find(gift => gift.effect !== 'card');
  assert.ok(fallback);
  const taken = runReducer(run, choose('gluttony-doom'));
  const passed = runReducer(run, choose(fallback.id));
  const old = runReducer(c(key, MOMENTUM_STACK_CONQUEST_VERSION), choose('gluttony-doom'));
  assert.equal(taken.phase.kind, 'combat');
  assert.equal(passed.phase.kind, 'combat');
  assert.equal(old.phase.kind, 'combat');
  assert.ok(taken.deck.includes('doom'));
  assert.equal(taken.phase.combat.legendaryGiftDrawPenalty, 1);
  assert.equal(passed.phase.combat.legendaryGiftDrawPenalty, undefined);
  assert.equal(old.phase.combat.legendaryGiftDrawPenalty, undefined);
  assert.equal(taken.phase.combat.hand.length, passed.phase.combat.hand.length - 1);
});

void test('the penalty persists across turns and does not shrink hand capacity or affect bonus draws', () => {
  const deck: CardId[] = Array.from({ length: 25 }, () => 'backhand');
  const setup = { deck, hp: 66, maxHp: 66, heroIds: ['punchingDummy' as const], might: 1, seed: 3 };
  const normal = startCombat(setup);
  const charged = startCombat({ ...setup, legendaryGiftDrawPenalty: 1 });
  assert.equal(charged.hand.length, normal.hand.length - 1);
  assert.equal(endTurn(charged).hand.length, endTurn(normal).hand.length - 1);
  assert.equal(drawCards(charged, 20).hand.length, drawCards(normal, 20).hand.length);
});
