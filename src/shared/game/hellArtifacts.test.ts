import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HELL_GIFT_POOLS, HELL_HOST_IDS, hellGiftCategory, hellGiftOffers, hellGiftRewardBonuses, hellGiftSeed, hellGiftStats, pickHellHost } from './hellArtifacts.ts';
import { getCard, isCardInPlay } from './cards.ts';
import { canOpenHexBox, createRun, greedCanTake, isRunAction, runReducer, sinCurioGold, type RunState } from './run.ts';
import { GREED_REWARDS_CONQUEST_VERSION, HELL_GIFTS_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
import { replayForScoreAndUnlocks } from './replayForScore.ts';
import { isShopRingId } from './ringShop.ts';
import { goldRewardFor } from './gold.ts';
import { rollStoryPreviewOffers } from './rewards.ts';
import { hashSeed } from './rng.ts';

const DAY = 'artifact-test';
const create = (id: string, attempt = 0, version: ConquestVersion = GREED_REWARDS_CONQUEST_VERSION) => createRun(DAY, undefined, attempt, 0, [], undefined, 1, undefined,
  false, version, undefined, false, 0, [], false, true, id);
const show = (run: RunState) => hellGiftOffers(hellGiftSeed(run), run.character.inventory.map(item => item.id), run.deck, (run.conquestVersion ?? 0) >= GREED_REWARDS_CONQUEST_VERSION);

void test('all six hosts have valid gifts, with clear tradeoffs and three mixed choices', () => {
  const ids = new Set<string>();
  const specialCards = new Set<string>();
  for (const host of HELL_HOST_IDS) {
    const pool = HELL_GIFT_POOLS[host];
    assert.equal(pool.length, host === 'greed' ? 12 : 9);
    for (const category of ['Item', 'Buff', 'Card']) assert.equal(pool.filter(gift => hellGiftCategory(gift) === category).length, host === 'greed' && category === 'Buff' ? 6 : 3);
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
    GREED_REWARDS_CONQUEST_VERSION, undefined, false, 0, [], true, 'verified-profile-id').state;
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
  assert.deepEqual([...checked].sort(), ['buff', 'card', 'gold', 'health', 'item', 'spoils']);
});


void test("expanded Greed offers all three new blessings, without changing v14 choices", () => {
  const originalSeed = 'artifact-test:greed-check-13';
  assert.deepEqual(hellGiftOffers(originalSeed, [], [], false).map(gift => gift.id),
    ['greed-hoard-ember', 'greed-credit', 'greed-stock']);
  const found = new Set<string>();
  for (let i = 0; i < 360; i++) {
    const old = create("greed-check-" + i, 0, HELL_GIFTS_CONQUEST_VERSION);
    const current = create("greed-check-" + i);
    if (pickHellHost(hellGiftSeed(old)) !== "greed") continue;
    const previouslyOffered = show(old);
    assert.deepEqual(previouslyOffered.map(hellGiftCategory), ["Item", "Buff", "Card"]);
    assert.ok(previouslyOffered.every(gift => gift.effect !== "spoils"));
    const oldAction = { type: "chooseStop", option: 0, hellArtifact: previouslyOffered[1]!.id } as const;
    assert.deepEqual(runReducer(old, oldAction).artifacts, [oldAction.hellArtifact]);
    for (const gift of show(current)) {
      if (gift.effect !== "spoils") continue;
      found.add(gift.id);
      const action = { type: "chooseStop", option: 0, hellArtifact: gift.id } as const;
      assert.equal(runReducer(old, action), old);
      assert.deepEqual(hellGiftRewardBonuses(runReducer(current, action).artifacts), gift.bonuses);
    }
  }
  assert.deepEqual([...found].sort(), ["greed-collector-eye", "greed-gilded-dividend", "greed-house-advantage"]);
});

void test("Collector\x27s Eye adds five points to the first Story reward slot when Legendary cards are available", () => {
  let base = 0;
  let boosted = 0;
  for (let i = 0; i < 5000; i++) {
    const seed = hashSeed("greed-legendary:" + i);
    const before = getCard(rollStoryPreviewOffers(seed, "horde", 7, { offerCount: 1 })[0]!).rarity === "legendary";
    const after = getCard(rollStoryPreviewOffers(seed, "horde", 7, { offerCount: 1, legendaryPoints: 5 })[0]!).rarity === "legendary";
    if (before) assert.ok(after);
    base += Number(before);
    boosted += Number(after);
  }
  assert.ok((boosted - base) / 5000 > .04 && (boosted - base) / 5000 < .06);
});

void test("Gilded Dividend boosts earned Gold and House Advantage keeps one extra choice on reroll", () => {
  const run = create("greed-reward-effects");
  const victory = { stop: 4, encounter: "elite" } as const;
  assert.equal(sinCurioGold({ ...run, goldVictories: [{ ...victory, artifactGoldPercent: 30 }] }),
    Math.floor(sinCurioGold({ ...run, goldVictories: [victory] }) * 1.3));
  assert.equal(goldRewardFor("greed", 4, "elite", undefined, undefined, undefined, 0, 0, 30),
    Math.floor(goldRewardFor("greed", 4, "elite") * 1.3));
  const reroll = {
    ...run, stop: 15, phase: { kind: "reward" as const, source: "champion" as const, offers: [] },
  };
  const normal = runReducer(reroll, { type: "rerollReward" });
  const extra = runReducer({ ...reroll, artifacts: ["greed-house-advantage"] }, { type: "rerollReward" });
  assert.equal(normal.phase.kind, "reward");
  assert.equal(extra.phase.kind, "reward");
  assert.equal(extra.phase.offers.length, normal.phase.offers.length + 1);
  assert.deepEqual(extra.phase.offers.slice(0, -1), normal.phase.offers);
});
