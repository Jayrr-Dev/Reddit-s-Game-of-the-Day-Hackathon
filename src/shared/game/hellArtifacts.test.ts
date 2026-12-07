import { HELL_CURSE_RULES, HELL_RELIC_RULES, hellCurseRule } from './hellArtifactRelics.ts';
import { equipmentValue } from './equipmentCatalog.ts';
import { addGuard, addStatus, attackDamage, bleedOnAttack, createCombatant, guardAmount, poisonTick } from './combatant.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXPANDED_HELL_GIFT_POOLS, HELL_GIFT_POOLS, SIN_CARD_GIFT_POOLS, HELL_HOST_IDS, hellGiftCards, hellGiftCategory, hellGiftOffers, hellGiftRewardBonuses, hellGiftSeed, hellGiftStats, hellRelicRule, pickHellHost, SIN_LEGENDARY_DECKSETS, SIN_LEGENDARY_TITLES } from './hellArtifacts.ts';
import { decksetPoolOf } from './decksetCatalog.ts';
import { getCard, isCardInPlay } from './cards.ts';
import { canOpenHexBox, createRun, greedCanTake, isRunAction, runReducer, runVitals, sinCurioGold, type RunState } from './run.ts';
import { CLASS_SPOILS_CONQUEST_VERSION, CRIMSON_BLEED_CONQUEST_VERSION, EMBER_HEART_CONQUEST_VERSION, GLACIER_MATCH_GIRL_CONQUEST_VERSION, SIN_CARD_POOL_CONQUEST_VERSION, EVENT_RARITY_CONQUEST_VERSION, GREED_REWARDS_CONQUEST_VERSION, HELL_DOUBLE_POOL_CONQUEST_VERSION, HELL_GIFTS_CONQUEST_VERSION, HELL_RELICS_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, type ConquestVersion } from './conquestAreas.ts';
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

void test('accepted Feast of Flesh shows its health on the map before travel and applies once in battle', () => {
  const run = Array.from({ length: 150 }, (_, i) => create('profile-' + i))
    .find(candidate => show(candidate).some(gift => gift.id === 'gluttony-flesh'))!;
  assert.ok(run);
  assert.deepEqual(runVitals(run), { hp: 66, maxHp: 66 });
  assert.deepEqual(runVitals(run, 'gluttony-flesh'), { hp: 80, maxHp: 80 });
  assert.equal(run.artifacts, undefined, 'the map does not mutate the run or replay log');
  const entered = runReducer(run, { type: 'chooseStop', option: 0, hellArtifact: 'gluttony-flesh' });
  assert.deepEqual(entered.artifacts, ['gluttony-flesh']);
  assert.equal(entered.phase.kind, 'combat');
  assert.deepEqual(runVitals(entered, 'gluttony-flesh'), { hp: 80, maxHp: 80 });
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

/** Current starts opt into the three new lanes; old profiles keep their old rolls. */
const currentRun = (id: string) => create(id, 0, HELL_RELICS_CONQUEST_VERSION);

void test('new runs show independent Artifacts, one two-sided Curse and untouched card lane', () => {
  const sampled = new Set<string>();
  for (let i = 0; i < 180; i++) {
    const seed = 'hell-curserules:' + i;
    const [artifact, curse, card] = hellGiftOffers(seed, [], [], true, true);
    assert.ok(artifact && artifact.effect !== 'card' && !hellCurseRule(artifact.id));
    assert.ok(curse && hellCurseRule(curse.id));
    assert.ok(card?.effect === 'card');
    assert.ok(!isShopRingId(artifact.id));
    assert.deepEqual(hellGiftOffers(seed, ['vr-a017','vr-a007','vr-r047','vr-a014','vr-a020','vr-a035','vr-r009','vr-r053','vr-a029',
      'vr-r010','vr-a010','vr-a011','vr-a001','vr-a026','vr-a002','vr-a012','vr-a030'], [], true, true).map(gift => gift.id),
      [artifact.id, curse.id, card.id]);
    sampled.add(curse.id);
  }
  assert.deepEqual(sampled, new Set(Object.keys(HELL_CURSE_RULES).filter(id => Object.values(HELL_GIFT_POOLS).some(pool => pool.some(gift => gift.id === id)))));
});

void test('standalone relics bind their own rules without inventory or slot changes', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 1200 && seen.size < Object.keys(HELL_RELIC_RULES).length; i++) {
    const profile = 'standalone-relic-' + i;
    const gift = hellGiftOffers(DAY + ':' + profile, [], [], true, true)[0];
    const rule = gift && hellRelicRule(gift.id);
    if (!gift || !rule || seen.has(gift.id)) continue;
    const run = currentRun(profile);
    const result = runReducer(run, { type: 'chooseStop', option: 0, hellArtifact: gift.id });
    assert.deepEqual(result.artifacts, [gift.id]);
    assert.deepEqual(result.character.inventory, run.character.inventory);
    assert.deepEqual(result.character.equipment.rings, run.character.equipment.rings);
    assert.equal(result.character.equipment.amulet, run.character.equipment.amulet);
    assert.deepEqual(result.character.equipment.artifactRule, { kind: rule.kind, value: rule.value });
    assert.equal(equipmentValue(result.character.equipment, rule.kind), equipmentValue(run.character.equipment, rule.kind) + rule.value);
    if (rule.kind === 'maxHp') {
      assert.equal(result.maxHp, run.maxHp + rule.value);
      assert.equal(result.hp, run.hp + rule.value);
    }
    seen.add(gift.id);
  }
  assert.deepEqual(seen, new Set(Object.keys(HELL_RELIC_RULES)));
});

void test('Ravenous Curse multiplies all positive final Guard gains by 0.75 without affecting v15', () => {
  const current = hellGiftStats(['gluttony-appetite'], true);
  assert.deepEqual(current, { shieldPercent: -25, afflictionDamagePercent: 25 });
  assert.deepEqual(hellGiftStats(['gluttony-appetite']), { shieldFlat: -1, afflictionDamagePercent: 25 });
  assert.deepEqual(hellGiftStats(['greed-credit'], true), { accuracyPercent: -5 });
  assert.deepEqual(hellGiftRewardBonuses(['greed-credit'], true), { battleGoldPercent: 50 });
  const run = currentRun('guard-curse');
  const battle = runReducer(run, { type: 'chooseStop', option: 0 });
  assert.equal(battle.phase.kind, 'combat');
  const base = battle.phase.combat.player;
  const ordinary = { ...base, equipment: { ...battle.character.equipment, amulet: 'vr-a002' },
    statuses: { ...base.statuses, reinforce: 3 } };
  const cursed = { ...ordinary, borrowedStats: current! };
  assert.ok(guardAmount(12, ordinary) > 12);
  assert.equal(guardAmount(12, cursed), Math.floor(guardAmount(12, ordinary) * .75));
  assert.equal(addGuard(cursed, 8).guard - cursed.guard, 6);
});

void test('Sloth rolls varied Frost or direct Guard card choices and protects them for the run', () => {
  const sampled = new Set<string>();
  for (let i = 0; i < 160; i++) {
    const seed = 'sloth-card-' + i;
    if (pickHellHost(seed) !== 'sloth') continue;
    const gift = hellGiftOffers(seed, [], [], true, true)[2];
    assert.ok(gift?.effect === 'card' && gift.cards.length);
    assert.ok(gift.cards.some(id => ['rare', 'epic', 'legendary'].includes(getCard(id).rarity)));
    for (const id of gift.cards) {
      const card = getCard(id);
      assert.ok(card.element === 'ice' || card.effects.some(effect => effect.kind === 'guard' || effect.kind === 'frost'));
      sampled.add(id);
    }
  }
  assert.deepEqual(sampled, new Set(['iceBenny','keepTheGate','cryobomb','steelReprisal']));
  assert.deepEqual(hellGiftCards(['sloth-cloak']), ['oathOfStone']);
  assert.deepEqual(hellGiftCards(['sloth-cloak'], true), ['steelReprisal']);
});

void test('v17 doubles every reward lane for every Sin without expanding the visible chooser', () => {
  const seen = new Set<string>();
  const classify = (gift: { id: string; effect: string }) => gift.effect === 'card' ? 'card' : hellCurseRule(gift.id) ? 'curse' : 'artifact';
  for (const host of HELL_HOST_IDS) {
    const prior = HELL_GIFT_POOLS[host];
    const additions = EXPANDED_HELL_GIFT_POOLS[host];
    for (const lane of ['artifact', 'curse', 'card'])
      assert.equal(additions.filter(gift => classify(gift) === lane).length,
        prior.filter(gift => classify(gift) === lane).length, host + ' ' + lane);
    for (const gift of [...prior, ...additions]) {
      assert.ok(!seen.has(gift.id), gift.id);
      seen.add(gift.id);
    }
    for (const gift of additions) if (gift.effect === 'card') {
      assert.ok(gift.cards.every(isCardInPlay), gift.id);
      assert.ok(gift.cards.some(id => ['rare', 'epic', 'legendary'].includes(getCard(id).rarity)), gift.id);
      if (host === 'sloth') for (const id of gift.cards) {
        const card = getCard(id);
        assert.ok(card.element === 'ice' || card.effects.some(effect => effect.kind === 'frost' || effect.kind === 'guard'), id);
      }
    }
  }
  assert.equal(seen.size, 114);
  const additionsSeen = new Set<string>();
  for (let i = 0; i < 1200; i++) {
    const seed = 'hell-double:' + i;
    const host = pickHellHost(seed);
    const latest = hellGiftOffers(seed, [], [], true, true, true);
    assert.deepEqual(latest.map(classify), ['artifact', 'curse', 'card']);
    assert.deepEqual(hellGiftOffers(seed, [], [], true, true, true), latest);
    const v16 = hellGiftOffers(seed, [], [], true, true);
    for (const gift of EXPANDED_HELL_GIFT_POOLS[host]) {
      if (latest.some(offer => offer.id === gift.id)) additionsSeen.add(gift.id);
      assert.ok(v16.every(offer => offer.id !== gift.id));
    }
  }
  assert.equal(additionsSeen.size, 57);
});

void test('v17 opening choice validates new offers and applies the actual curse, while v16 rejects it', () => {
  const wanted = 'greed-borrowed-fortune';
  let found = false;
  for (let i = 0; i < 160 && !found; i++) {
    const profile = 'double-pool-' + i;
    const action = { type: 'chooseStop', option: 0, hellArtifact: wanted } as const;
    const run = create(profile, 0, HELL_DOUBLE_POOL_CONQUEST_VERSION);
    if (!hellGiftOffers(hellGiftSeed(run), [], run.deck, true, true, true).some(offer => offer.id === wanted)) continue;
    const chosen = runReducer(run, action);
    assert.deepEqual(chosen.artifacts, [wanted]);
    assert.equal(chosen.phase.kind, 'combat');
    assert.deepEqual(chosen.phase.combat.player.borrowedStats, { startingEnergy: 1, shieldPercent: -19 });
    const legacy = create(profile, 0, HELL_RELICS_CONQUEST_VERSION);
    assert.equal(runReducer(legacy, action), legacy);
    found = true;
  }
  assert.ok(found);
});

void test('Crimson Fixation only boosts outgoing Bleed for newly issued runs', () => {
  const oldId = 'lust-crimson-fixation';
  const newId = 'lust-crimson-fixation-bleed';
  const profiles = Array.from({ length: 250 }, (_, i) => 'crimson-' + i);
  const profile = profiles.find(id => {
    const run = create(id, 0, CLASS_SPOILS_CONQUEST_VERSION);
    return hellGiftOffers(hellGiftSeed(run), [], run.deck, true, true, true).some(offer => offer.id === oldId);
  });
  assert.ok(profile);
  const legacy = create(profile, 0, CLASS_SPOILS_CONQUEST_VERSION);
  const current = create(profile, 0, CRIMSON_BLEED_CONQUEST_VERSION);
  const oldOffers = hellGiftOffers(hellGiftSeed(legacy), [], legacy.deck, true, true, true);
  const offers = hellGiftOffers(hellGiftSeed(current), [], current.deck, true, true, true, true);
  assert.deepEqual(offers.map(o => o.id), oldOffers.map(o => o.id === oldId ? newId : o.id));
  assert.equal(offers.find(o => o.id === newId)?.detail, '+25% Bleed damage. -24% Healing in battle.');
  const oldAction = { type: 'chooseStop', option: 0, hellArtifact: oldId } as const;
  const action = { type: 'chooseStop', option: 0, hellArtifact: newId } as const;
  assert.equal(runReducer(current, oldAction), current);
  assert.equal(runReducer(legacy, action), legacy);
  const oldChoice = runReducer(legacy, oldAction);
  const choice = runReducer(current, action);
  assert.equal(oldChoice.phase.kind, 'combat');
  assert.equal(choice.phase.kind, 'combat');
  assert.deepEqual(oldChoice.phase.combat.player.borrowedStats, { meleePercent: 25, healingPercent: -24 });
  const player = choice.phase.combat.player;
  assert.deepEqual(player.borrowedStats, { bleedDamagePercent: 25, healingPercent: -24 });
  const base = createCombatant(100, 100);
  const bleeding = addStatus(base, 'bleed', 24);
  const { borrowedStats: _borrowedStats, ...unbuffed } = player;
  assert.equal(bleedOnAttack(bleeding, 24, player).hp, bleedOnAttack(bleeding, 24, unbuffed).hp - 2);
  assert.equal(bleedOnAttack(bleeding, 24, player).statuses.bleed, 23);
  const poisoned = addStatus(base, 'poison', 20);
  assert.equal(poisonTick(poisoned, player).hp, poisonTick(poisoned, unbuffed).hp);
  assert.equal(attackDamage(20, player), attackDamage(20, unbuffed));
});

void test('Gluttony can offer Ember Heart without shifting the curse or card slot in v26', () => {
  const wanted = 'ember-heart';
  const action = { type: 'chooseStop', option: 0, hellArtifact: wanted } as const;
  let found = false;
  for (let i = 0; i < 320; i++) {
    const profile = 'gluttony-heart-' + i;
    const run = create(profile, 0, EMBER_HEART_CONQUEST_VERSION);
    const seed = hellGiftSeed(run);
    const before = hellGiftOffers(seed, [], run.deck, true, true, true, true, true);
    const after = hellGiftOffers(seed, [], run.deck, true, true, true, true, true, true);
    assert.deepEqual(after.slice(1), before.slice(1));
    assert.ok(!before.some(offer => offer.id === wanted));
    if (!after.some(offer => offer.id === wanted)) continue;
    assert.equal(pickHellHost(seed), 'gluttony');
    assert.equal(after[0]?.id, wanted);
    if (!found) {
      const chosen = runReducer(run, action);
      assert.deepEqual(chosen.artifacts, [wanted]);
      assert.equal(chosen.maxHp, run.maxHp + 10);
      assert.equal(chosen.hp, run.hp + 10);
      const oldRun = create(profile, 0, EVENT_RARITY_CONQUEST_VERSION);
      assert.equal(runReducer(oldRun, action), oldRun);
      found = true;
    }
  }
  assert.ok(found, 'expected Ember Heart to be reachable in Gluttony’s offer pool');
});

// --- V47 SIN CARD POOL ---
void test('v47 doubles every Sin card gift lane with combos and singles, while v46 never offers them', () => {
  const cardGifts = (gifts: readonly { effect: string }[]) => gifts.filter(gift => gift.effect === 'card');
  const seen = new Set<string>([...HELL_HOST_IDS.flatMap(host => [...HELL_GIFT_POOLS[host], ...EXPANDED_HELL_GIFT_POOLS[host]].map(gift => gift.id))]);
  for (const host of HELL_HOST_IDS) {
    const prior = cardGifts([...HELL_GIFT_POOLS[host], ...EXPANDED_HELL_GIFT_POOLS[host]]);
    const additions = SIN_CARD_GIFT_POOLS[host];
    assert.equal(additions.length, prior.length, host);
    assert.ok(additions.some(gift => gift.cards.length === 2), host + ' has a combo');
    assert.ok(additions.some(gift => gift.cards.length === 1), host + ' has a single');
    for (const gift of additions) {
      assert.ok(!seen.has(gift.id), gift.id);
      seen.add(gift.id);
      assert.ok(gift.cards.every(isCardInPlay), gift.id);
      assert.ok(gift.cards.some(id => ['rare', 'epic', 'legendary'].includes(getCard(id).rarity)), gift.id);
      if (host === 'sloth') for (const id of gift.cards) {
        const card = getCard(id);
        assert.ok(card.element === 'ice' || card.effects.some(effect => effect.kind === 'frost' || effect.kind === 'guard'), id);
      }
    }
  }
  const additionsSeen = new Set<string>();
  for (let i = 0; i < 1500; i++) {
    const seed = 'sin-cards:' + i;
    const host = pickHellHost(seed);
    const latest = hellGiftOffers(seed, [], [], true, true, true, false, false, false, false, true);
    const v46 = hellGiftOffers(seed, [], [], true, true, true);
    for (const gift of SIN_CARD_GIFT_POOLS[host]) {
      if (latest.some(offer => offer.id === gift.id)) additionsSeen.add(gift.id);
      assert.ok(v46.every(offer => offer.id !== gift.id));
    }
  }
  assert.equal(additionsSeen.size, HELL_HOST_IDS.reduce((sum, host) => sum + SIN_CARD_GIFT_POOLS[host].length, 0));
});

void test('v47 opening choice accepts a new Sin card gift and adds its cards, while v46 rejects it', () => {
  let found = false;
  for (let i = 0; i < 400 && !found; i++) {
    const profile = 'sin-card-pool-' + i;
    const run = create(profile, 0, SIN_CARD_POOL_CONQUEST_VERSION);
    const host = pickHellHost(hellGiftSeed(run));
    const offer = hellGiftOffers(hellGiftSeed(run), [], run.deck, true, true, true, false, false, false, false, true)
      .find(gift => SIN_CARD_GIFT_POOLS[host].some(entry => entry.id === gift.id));
    if (!offer || offer.effect !== 'card') continue;
    const action = { type: 'chooseStop', option: 0, hellArtifact: offer.id } as const;
    const chosen = runReducer(run, action);
    assert.deepEqual(chosen.artifacts, [offer.id]);
    for (const card of offer.cards) assert.ok(chosen.deck.includes(card), card);
    const legacy = create(profile, 0, GLACIER_MATCH_GIRL_CONQUEST_VERSION);
    assert.equal(runReducer(legacy, action), legacy);
    found = true;
  }
  assert.ok(found);
});

// --- V127 SIN DECKSET LEGENDARIES ---
void test('each Sin title list holds exactly the Legendaries of that Sin decksets', () => {
  for (const host of HELL_HOST_IDS) {
    const fromDecksets = SIN_LEGENDARY_DECKSETS[host].flatMap(set => decksetPoolOf(set).filter(card => getCard(card).rarity === 'legendary'));
    assert.deepEqual(Object.keys(SIN_LEGENDARY_TITLES[host]).sort(), [...fromDecksets].sort(), host);
  }
});

void test('from v127 the card gift is a titled random Legendary from the host decksets, never one already in the deck', () => {
  const seen = new Set<string>();
  for (let day = 0; day < 60; day++) {
    const seed = 'legend-' + day;
    const host = pickHellHost(seed);
    const card = hellGiftOffers(seed, [], [], true, true, true, true, true, true, true, true, true, true).find(gift => gift.effect === 'card');
    assert.ok(card && card.effect === 'card');
    const [id] = card.cards;
    assert.ok(id && id in SIN_LEGENDARY_TITLES[host], host + ' offered ' + card.id);
    assert.equal(card.name, (SIN_LEGENDARY_TITLES[host] as Record<string, string>)[id!]);
    seen.add(card.id);
    const without = hellGiftOffers(seed, [], [id!], true, true, true, true, true, true, true, true, true, true).find(gift => gift.effect === 'card');
    assert.ok(without && without.effect === 'card' && !without.cards.includes(id!));
  }
  assert.ok(seen.size > 6, 'offers vary by seed');
});

// --- V136 LATE SIN LEGENDARIES ---
void test('Greed rolls Ultimate Instincts only for runs issued at v136 or later', () => {
  const greedSeeds = Array.from({ length: 400 }, (_, day) => 'late-legend-' + day).filter(seed => pickHellHost(seed) === 'greed');
  const cardOf = (seed: string, late: boolean) => hellGiftOffers(seed, [], [], true, true, true, true, true, true, true, true, true, true, false, late)
    .find(gift => gift.effect === 'card');
  const rolls = (late: boolean) => greedSeeds.map(seed => cardOf(seed, late)).flatMap(gift => gift?.effect === 'card' ? [gift.cards[0]] : []);
  assert.ok(!rolls(false).includes('ultimateInstincts'), 'older runs replay their original gifts');
  assert.ok(rolls(true).includes('ultimateInstincts'));
});
