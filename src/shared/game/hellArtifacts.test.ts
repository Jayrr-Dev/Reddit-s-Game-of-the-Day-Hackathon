import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HELL_GIFT_POOLS, HELL_HOST_IDS, hellGiftCategory, hellGiftOffers, hellGiftSeed, hellGiftStats, pickHellHost } from './hellArtifacts.ts';
import { getCard, isCardInPlay } from './cards.ts';
import { canOpenHexBox, createRun, greedCanTake, isRunAction, runReducer, sinCurioGold, type RunState } from './run.ts';
import { HELL_GIFTS_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION } from './conquestAreas.ts';
import { replayForScoreAndUnlocks } from './replayForScore.ts';
import { isShopRingId } from './ringShop.ts';

const DAY = 'artifact-test';
const create = (id: string, attempt = 0) => createRun(DAY, undefined, attempt, 0, [], undefined, 1, undefined,
  false, HELL_GIFTS_CONQUEST_VERSION, undefined, false, 0, [], false, true, id);
const show = (run: RunState) => hellGiftOffers(hellGiftSeed(run), run.character.inventory.map(item => item.id), run.deck);

void test('all six hosts have nine valid gifts, with clear tradeoffs and three mixed choices', () => {
  const ids = new Set<string>();
  const specialCards = new Set<string>();
  for (const host of HELL_HOST_IDS) {
    const pool = HELL_GIFT_POOLS[host];
    assert.equal(pool.length, 9);
    for (const category of ['Item', 'Buff', 'Card']) assert.equal(pool.filter(gift => hellGiftCategory(gift) === category).length, 3);
    assert.ok(pool.some(gift => 'price' in gift && gift.price.amount < 0));
    for (const gift of pool) {
      assert.ok(!ids.has(gift.id));
      ids.add(gift.id);
      if (gift.effect === 'item') assert.ok(isShopRingId(gift.item));
      if (gift.effect === 'card') {
        assert.ok(gift.cards.every(isCardInPlay));
        assert.ok(gift.cards.some(card => ['rare', 'epic', 'legendary'].includes(getCard(card).rarity)));
        gift.cards.forEach(card => specialCards.add(card));
      }
    }
  }
  for (const name of ['explodingBarrel', 'iceBenny', 'cryobomb', 'finalMatch']) assert.ok(specialCards.has(name));
  for (let index = 0; index < 125; index++) {
    const seed = 'hell:' + index;
    const offered = hellGiftOffers(seed);
    assert.deepEqual(hellGiftOffers(seed), offered);
    assert.deepEqual(offered.map(hellGiftCategory), ['Item', 'Buff', 'Card']);
    assert.ok(offered.every(gift => HELL_GIFT_POOLS[pickHellHost(seed)].some(entry => entry.id === gift.id)));
  }
});

void test('only a visible first-stop gift is accepted, and signed runs replay the same choice at attempt zero', () => {
  const run = create('verified-profile-id', 22);
  const offer = show(run)[0]!;
  const other = Object.values(HELL_GIFT_POOLS).flat().find(gift => !show(run).some(shown => shown.id === gift.id))!;
  const action = { type: 'chooseStop', option: 0, hellArtifact: offer.id } as const;
  assert.ok(isRunAction(action));
  assert.equal(runReducer(run, { ...action, hellArtifact: other.id }), run);
  assert.equal(runReducer(run, { ...action, hellArtifact: 'ember-heart' }), run);
  const chosen = runReducer(run, action);
  assert.deepEqual(chosen.artifacts, [offer.id]);
  const replay = replayForScoreAndUnlocks(DAY, [action], 0, [], undefined, 1, undefined, false,
    HELL_GIFTS_CONQUEST_VERSION, undefined, false, 0, [], true, 'verified-profile-id').state;
  assert.deepEqual(replay.artifacts, [offer.id]);
  assert.deepEqual(replay.deck, chosen.deck);
  const legacy: RunState = { ...run, conquestVersion: MAP_VISITS_CONQUEST_VERSION };
  const legacyChosen = runReducer(legacy, { ...action, hellArtifact: 'ember-heart' });
  assert.deepEqual(legacyChosen.artifacts, ['ember-heart']);
  assert.ok(legacyChosen.maxHp > legacy.maxHp);
});

void test('the rewards affect the actual run and new gifted cards cannot be carried out', () => {
  const checked = new Set<string>();
  for (let index = 0; index < 150; index++) {
    const run = create('profile-' + index);
    for (const gift of show(run)) {
      const chosen = runReducer(run, { type: 'chooseStop', option: 0, hellArtifact: gift.id });
      assert.deepEqual(chosen.artifacts, [gift.id]);
      checked.add(gift.effect);
      if (gift.effect === 'item') {
        assert.ok(chosen.character.inventory.some(item => item.id === gift.item));
        assert.ok(!create('fresh').character.inventory.some(item => item.id === gift.item));
      } else if (gift.effect === 'health') {
        assert.equal(chosen.maxHp, run.maxHp + gift.amount);
      } else if (gift.effect === 'gold') {
        assert.equal(sinCurioGold(chosen), gift.amount);
      } else if (gift.effect === 'buff') {
        assert.equal(chosen.phase.kind, 'combat');
        assert.deepEqual(chosen.phase.combat.player.borrowedStats, hellGiftStats(chosen.artifacts));
        if ('price' in gift) assert.equal(chosen.phase.combat.player.borrowedStats?.[gift.price.stat], gift.price.amount);
      } else if (gift.effect === 'card') {
        assert.deepEqual(chosen.deck, [...run.deck, ...gift.cards]);
        const outside: RunState = { ...chosen, phase: run.phase };
        assert.equal(canOpenHexBox(outside, run.deck.length), false);
        assert.equal(runReducer(outside, { type: 'sealHexBox', index: run.deck.length }), outside);
        assert.equal(greedCanTake({ ...chosen, phase: { kind: 'greed-bargain' } }, run.deck.length), false);
        assert.equal(canOpenHexBox(outside, 0), true);
      }
    }
  }
  assert.deepEqual([...checked].sort(), ['buff', 'card', 'gold', 'health', 'item']);
});
