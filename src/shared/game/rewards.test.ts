import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN_CARD_REGIONS, NEW_STORY_UTILITY_CARD_IDS, type CardId, STORY_PREVIEW_DECKSET_CARD_IDS, cardsOfRarity, getCard } from './cards.ts';
import { IMBUE_CARDS } from './carryCards.ts';
import { ROAMING_SLOTH_CONQUEST_VERSION, CLASS_SPOILS_CONQUEST_VERSION, MORAL_CURIOS_CONQUEST_VERSION, RARE_PITY_CONQUEST_VERSION, type ConquestVersion, conquestStops, buildAreaBattles } from './conquestAreas.ts';
import { starterDeck, starterNames } from './starters.ts';
import { decksetOwnerOf } from './decksetCatalog.ts';
import { createHeroUnit } from './combat.ts';
import { drawPandoraCard, PANDORA_CARD_TIERS, shopCardRarity } from './ringShop.ts';
import { createRun, rewardRerollsLeft, runReducer, type RunState } from './run.ts';
import { regionIndexOf, stopSeed } from './kingdom.ts';
import { regionalStoryRewardOdds, isStoryDamageCard, isStorySpoilsImbue, matchesStoryRewardClass, rollBossCardOffers, rollOffers, rollStoryPreviewOffers, rollStoryPreviewSpoils, RARE_OFFSET, STORY_PREVIEW_CARD_ODDS } from './rewards.ts';

void test('Story preview uses the proposed five-tier odds when all tiers have eligible cards', () => {
  assert.deepEqual(Object.values(STORY_PREVIEW_CARD_ODDS), [
    { common: 60, uncommon: 30, rare: 7, epic: 2, legendary: 1 },
    { common: 45, uncommon: 35, rare: 13, epic: 5, legendary: 2 },
    { common: 0, uncommon: 0, rare: 55, epic: 30, legendary: 15 },
  ]);
  const rolls = 1800;
  for (const source of ['horde', 'elite', 'champion'] as const) {
    const results = { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0 };
    for (let seed = 0; seed < rolls; seed++) {
      const first = rollStoryPreviewOffers(seed, source, 7)[0]!;
      const rarity = getCard(first).rarity;
      assert.notEqual(rarity, 'basic');
      if (rarity !== 'basic') results[rarity]++;
    }
    for (const [key, target] of Object.entries(STORY_PREVIEW_CARD_ODDS[source])) {
      const observed = 100 * results[key as keyof typeof results] / rolls;
      if (!target) assert.equal(observed, 0, source + ':' + key);
      else assert.ok(Math.abs(observed - target) < 3, source + ':' + key + ' = ' + observed);
    }
  }
});

void test('Later regions increase Rare, Epic and Legendary Spoils while keeping odds normalized', () => {
  for (const source of ['horde', 'elite'] as const) {
    assert.deepEqual(regionalStoryRewardOdds(source, 0), STORY_PREVIEW_CARD_ODDS[source]);
    for (let region = 1; region <= 8; region++) {
      const current = regionalStoryRewardOdds(source, region);
      const previous = regionalStoryRewardOdds(source, region - 1);
      for (const rarity of ['rare', 'epic', 'legendary'] as const) assert.ok(current[rarity] > previous[rarity]);
      assert.ok(Object.values(current).every(weight => weight >= 0));
      assert.ok(Math.abs(Object.values(current).reduce((a, b) => a + b, 0) - 100) < 1e-9);
    }
  }
  assert.deepEqual(regionalStoryRewardOdds('champion', 8), STORY_PREVIEW_CARD_ODDS.champion);
  assert.notDeepEqual(
    Array.from({ length: 40 }, (_, seed) => rollStoryPreviewOffers(seed, 'horde', 8)),
    Array.from({ length: 40 }, (_, seed) => rollStoryPreviewOffers(seed, 'horde', 8, { regionalRarity: true })),
  );
});

void test('Early Story rerolls redistribute unavailable Epic odds without mixing tiers, regions, or duplicates', () => {
  // Make the Epic tier unavailable independently of current card rarities.
  const blockedEpics = cardsOfRarity('epic');
  for (let seed = 0; seed < 220; seed++) {
    const initial = rollStoryPreviewOffers(seed, 'champion', 0, { exclude: blockedEpics });
    const rerolled = rollStoryPreviewOffers(seed + 1, 'champion', 0, { exclude: [...initial, ...blockedEpics] });
    assert.equal(initial.length, 3);
    assert.equal(rerolled.length, 3);
    assert.equal(new Set([...initial, ...rerolled]).size, 6);
    assert.ok([...initial, ...rerolled].every(id =>
      (getCard(id).rarity === 'rare' || getCard(id).rarity === 'legendary') &&
      (CAMPAIGN_CARD_REGIONS[id] ?? 0) === 0));
  }
  const upperTiers = ['rare', 'epic', 'legendary'] as const;
  const all = upperTiers.flatMap(rarity => cardsOfRarity(rarity));
  const available = all.slice(0, 2);
  assert.deepEqual(new Set(rollStoryPreviewOffers(0, 'champion', 7, { exclude: all.slice(2) })), new Set(available));
  const blocked = cardsOfRarity('epic');
  assert.ok(rollStoryPreviewOffers(0, 'champion', 7, { deck: blocked, isUnique: () => true })
    .every(id => !blocked.includes(id)));
});

void test('New Epic cards including Healing Imbue are actually obtainable only when eligible', () => {
  const reached = Array.from({ length: 1800 }, (_, seed) =>
    rollStoryPreviewOffers(seed, 'champion', 7, { specialImbues: true, guardExpansion: true })).flat();
  assert.ok(rollStoryPreviewOffers(0, 'champion', 4, { specialImbues: true }).every(id => id !== 'fieldRation'));
  // The special Imbue pool reserves its ordinary Imbues for the carry system.
  assert.ok(cardsOfRarity('epic').filter(id => getCard(id).type !== 'imbue' || STORY_PREVIEW_DECKSET_CARD_IDS.includes(id))
    .every(id => reached.includes(id)));
  assert.ok(!reached.includes('emberRune'));
  assert.ok(Array.from({ length: 1800 }, (_, seed) => rollStoryPreviewOffers(seed, 'champion', 7)).flat().includes('emberRune'));
  assert.equal(shopCardRarity('mendingWax'), 'Epic');
  assert.ok(!IMBUE_CARDS.includes('mendingWax'));
  for (let seed = 0; seed < 150; seed++) {
    assert.ok(rollOffers(seed, 'champion', [], undefined, [], [], undefined, false, 15, 1, 7)
      .every(id => !STORY_PREVIEW_DECKSET_CARD_IDS.includes(id)));
    assert.ok(!STORY_PREVIEW_DECKSET_CARD_IDS.includes(drawPandoraCard(seed, seed)));
  }
  assert.deepEqual(PANDORA_CARD_TIERS.map(({ weight }) => weight), [35, 30, 25, 10]);
});

void test('Story reducer selects preview versus existing seeded path by rules version on reward reroll', () => {
  const day = '2026-11-29';
  const seed = stopSeed(day, 'reward-reroll', 15);
  const previous = ['backhand', 'arcaneBolt', 'ruin'] as const;
  for (const version of [3, 4] as const) {
    const initial = createRun(day, undefined, undefined, undefined, undefined, undefined,
      undefined, undefined, false, version);
    const next = runReducer({
      ...initial,
      stop: 15,
      phase: { kind: 'reward', source: 'champion', offers: [...previous] },
    }, { type: 'rerollReward' });
    assert.equal(next.phase.kind, 'reward');
    if (next.phase.kind !== 'reward') throw new Error('Expected reward');
    assert.deepEqual(next.phase.offers, version === 4
      ? rollStoryPreviewOffers(seed, 'champion', regionIndexOf(15), { exclude: previous, deck: initial.deck })
      : rollOffers(seed, 'champion', previous, undefined, [], initial.deck));
  }
});

void test('First Spoils reroll guarantees direct damage without losing the class pick', () => {
  const firstOffers = ['backhand', 'arcaneBolt', 'arrowShot'] as const;
  let fixedAnAllSupportRoll = false;
  for (const starter of starterNames) for (let i = 0; i < 90; i++) {
    const initial = createRun('reroll-damage-' + i, undefined, 0, 0, [], undefined, 1, undefined, false, ROAMING_SLOTH_CONQUEST_VERSION);
    const run: ReturnType<typeof createRun> = { ...initial, rewardStarter: starter, phase: { kind: 'reward', source: 'horde', offers: [...firstOffers], rerollLimit: 2 } };
    const before = runReducer({ ...run, conquestVersion: 31 }, { type: 'rerollReward' });
    const after = runReducer(run, { type: 'rerollReward' });
    assert.equal(before.phase.kind, 'reward');
    assert.equal(after.phase.kind, 'reward');
    assert.ok(after.phase.offers.some(isStoryDamageCard));
    assert.ok(after.phase.offers.some(id => matchesStoryRewardClass(id, starter)));
    assert.ok(after.phase.offers.every(id => !firstOffers.some(old => old === id)));
    if (!before.phase.offers.some(isStoryDamageCard)) fixedAnAllSupportRoll = true;
    else assert.deepEqual(after.phase.offers, before.phase.offers);
    const second = runReducer(after, { type: 'rerollReward' });
    const oldSecond = runReducer({ ...after, conquestVersion: 31 }, { type: 'rerollReward' });
    assert.deepEqual(second.phase, oldSecond.phase);
  }
  assert.ok(fixedAnAllSupportRoll);
});

void test('New Spoils rolls five fresh cards on reroll without changing older replays', () => {
  const day = '2026-11-29';
  for (const [version, enabled, count] of [[4, false, 3], [4, true, 5], [9, false, 5]] as const) {
    const run = createRun(day, undefined, undefined, undefined, undefined, undefined, undefined,
      undefined, false, version, undefined, false, 0, [], false, enabled);
    const before = rollStoryPreviewOffers(18, 'champion', 4, enabled || version === 9 ? { offerCount: 5 } : {});
    const initial = { ...run, stop: 15, phase: { kind: 'reward', source: 'champion', offers: before } as const };
    const rerolled = runReducer(initial, { type: 'rerollReward' });
    assert.equal(rerolled.phase.kind, 'reward');
    assert.equal(rerolled.phase.offers.length, count);
    assert.equal(new Set(rerolled.phase.offers).size, count);
    assert.ok(rerolled.phase.offers.every(card => !before.includes(card)));
    const picked = runReducer(rerolled, { type: 'pickCard', offerIndex: count - 1 });
    assert.equal(picked.deck.length, run.deck.length + 1);
    assert.equal(picked.deck.at(-1), rerolled.phase.offers[count - 1]);
  }
});

void test('Clearing an actual V4 skirmish uses Normal preview odds from its victory seed', () => {
  const day = '2026-11-29';
  const stopNumber = 14;
  const initial = createRun(day, undefined, undefined, undefined, undefined, undefined,
    undefined, undefined, false, 4);
  const stop = conquestStops(day, stopNumber)[0]!;
  const site = stop.site!;
  const battle = buildAreaBattles(site, day, stopNumber, 0, 4)[0]!;
  assert.ok(battle.waves.length < 10 && battle.finish === 'elite');
  const picked = runReducer(createRun(day), { type: 'chooseStop', option: 0 });
  assert.equal(picked.phase.kind, 'combat');
  const body = picked.phase.combat;
  const hero = createHeroUnit('squire', 1, 1);
  const target = { ...hero, hp: 1, row: 'front' as const, col: 1 };
  const onFinalWave = {
    ...initial, stop: stopNumber,
    area: { site, stop, battles: [battle], battle: 0, wave: battle.waves.length - 1 },
    phase: {
      kind: 'combat' as const, stop,
      combat: { ...body, heroes: [target], hand: ['backhand' as const], energy: 5 },
    },
  };
  for (const spoilsFive of [undefined, true] as const) {
    let next = runReducer({ ...onFinalWave, ...(spoilsFive && { spoilsFive }) }, { type: 'playCard', handIndex: 0, targetUid: target.uid });
    if (next.area?.respite) next = runReducer(next, { type: 'battleRespite', choice: 'rest' });
    assert.equal(next.phase.kind, 'reward');
    assert.equal(next.phase.offers.length, spoilsFive ? 5 : 3);
    const seed = stopSeed(day, 'reward:area:0', stopNumber);
    assert.deepEqual(next.phase.offers,
      rollStoryPreviewOffers(seed, 'horde', regionIndexOf(stopNumber), { deck: initial.deck, exclude: NEW_STORY_UTILITY_CARD_IDS, ...(spoilsFive && { offerCount: 5 }) }));
  }
});

void test('v18 class rolls use authored deck sets, regional pools and no Imbues', () => {
  let utilityOffered = false;
  for (const starter of starterNames) for (const region of [0, 3, 8]) {
    for (const source of ['horde', 'elite', 'champion'] as const) for (let seed = 0; seed < 35; seed++) {
      const options = { classMatch: starter, omitImbues: true };
      const first = rollStoryPreviewOffers(seed, source, region, options);
      const second = rollStoryPreviewOffers(seed + 80, source, region, { ...options, exclude: first });
      for (const offers of [first, second]) {
        assert.equal(offers.length, 3);
        assert.equal(new Set(offers).size, 3);
        assert.ok(offers.some(card => matchesStoryRewardClass(card, starter)));
        assert.ok(offers.every(card => (CAMPAIGN_CARD_REGIONS[card] ?? -1) <= region && !isStorySpoilsImbue(card)));
        utilityOffered ||= offers.some(card => getCard(card).type === 'utility' && decksetOwnerOf(card) === 'otherSet');
      }
      assert.ok(second.every(card => !first.includes(card)));
    }
  }
  assert.ok(utilityOffered);
  for (const card of ['lifeThread', 'mendingWax', 'wardScript'] as const) assert.ok(isStorySpoilsImbue(card));
});

void test('a region-zero Legendary boss keeps two Legendary slots when Archer needs one Epic', () => {
  const offers = rollBossCardOffers(12, 'legendary', 0, { classMatch: 'Archer', omitImbues: true });
  assert.equal(offers.length, 3);
  assert.equal(offers.filter(id => getCard(id).rarity === 'legendary').length, 2);
  const classCard = offers.find(id => matchesStoryRewardClass(id, 'Archer'))!;
  assert.equal(getCard(classCard).rarity, 'epic');
  assert.ok(offers.every(id => (CAMPAIGN_CARD_REGIONS[id] ?? -1) <= 0 && !isStorySpoilsImbue(id)));
});

void test('v18 live victory preserves the chosen class through both Traveler rerolls', () => {
  const day = '2026-11-29';
  const opened = createRun(day, undefined, undefined, undefined, undefined, undefined, 1,
    undefined, undefined, CLASS_SPOILS_CONQUEST_VERSION);
  const initial = runReducer(opened, { type: 'starterDeck', cards: starterDeck('Hexer', false), name: 'Hexer' });
  assert.equal(initial.rewardStarter, 'Hexer');
  const stop = conquestStops(day, 14)[0]!;
  const site = stop.site!;
  const battle = buildAreaBattles(site, day, 14, 0, CLASS_SPOILS_CONQUEST_VERSION)[0]!;
  const picked = runReducer(createRun(day), { type: 'chooseStop', option: 0 });
  assert.equal(picked.phase.kind, 'combat');
  const hero = { ...createHeroUnit('squire', 1, 1), hp: 1, row: 'front' as const, col: 1 };
  for (const amulet of [null, 'travelers-amulet']) {
    const character = { ...initial.character, equipment: { ...initial.character.equipment, amulet } };
    let next = runReducer({ ...initial, character, stop: 14,
      area: { site, stop, battles: [battle], battle: 0, wave: battle.waves.length - 1 },
      phase: { kind: 'combat', stop, combat: { ...picked.phase.combat, player: { ...picked.phase.combat.player, equipment: character.equipment }, heroes: [hero], hand: ['backhand'], energy: 5 } },
    }, { type: 'playCard', handIndex: 0, targetUid: hero.uid });
    if (next.area?.respite) next = runReducer(next, { type: 'battleRespite', choice: 'rest' });
    const expected = amulet ? 2 : 1;
    const seen = new Set();
    for (let remaining = expected; remaining >= 0; remaining--) {
      assert.equal(next.phase.kind, 'reward');
      assert.equal(rewardRerollsLeft(next.phase), remaining);
      assert.equal(next.phase.offers.length, 3);
      assert.ok(next.phase.offers.some(id => matchesStoryRewardClass(id, 'Hexer')));
      assert.ok(next.phase.offers.every(id => !seen.has(id) && !isStorySpoilsImbue(id)));
      next.phase.offers.forEach(id => seen.add(id));
      // Swapping gear after victory never affects the snapshotted reroll limit.
      next = { ...next, character: { ...next.character, equipment: { ...next.character.equipment, amulet: amulet ? null : 'travelers-amulet' } } };
      if (!remaining) assert.equal(runReducer(next, { type: 'rerollReward' }), next);
      else next = runReducer(next, { type: 'rerollReward' });
    }
  }
});

// ===================================================================
// RARE OFFSET (Slay the Spire style pity for Rare-or-better cards)
// ===================================================================

/** Replays the offset rule over the rarities a roll produced. */
const expectedOffsetAfter = (start: number, offers: readonly CardId[]) => offers.reduce((offset, id) => {
  const rarity = getCard(id).rarity;
  if (rarity === 'common') return Math.min(RARE_OFFSET.cap, offset + RARE_OFFSET.perCommon);
  return rarity === 'uncommon' ? offset : RARE_OFFSET.start;
}, start);

void test('Rare offset climbs by one step per Common and resets after any Rare-or-better roll', () => {
  for (let seed = 0; seed < 300; seed++) for (const source of ['horde', 'elite'] as const) {
    const start = RARE_OFFSET.start + (seed % 12);
    const { offers, rareOffset } = rollStoryPreviewSpoils(seed, source, seed % 9, { rareOffset: start, regionalRarity: true });
    assert.equal(rareOffset, expectedOffsetAfter(start, offers), source + ':' + seed);
  }
  // Without an offset the roll is the unchanged legacy roll and nothing is tracked.
  const plain = rollStoryPreviewSpoils(4, 'horde', 2);
  assert.deepEqual(plain.offers, rollStoryPreviewOffers(4, 'horde', 2));
  assert.equal(plain.rareOffset, undefined);
});

void test('Rare offset shifts Rare-or-better odds out of Common and never touches champion odds', () => {
  const rarePlusRate = (rareOffset: number) => {
    let hits = 0;
    for (let seed = 0; seed < 2000; seed++) {
      const rarity = getCard(rollStoryPreviewSpoils(seed, 'horde', 7, { rareOffset, offerCount: 1 }).offers[0]!).rarity;
      if (rarity !== 'common' && rarity !== 'uncommon') hits++;
    }
    return 100 * hits / 2000;
  };
  // Region 8 Skirmish tables give Rare or better 10% of the time before the offset.
  assert.ok(Math.abs(rarePlusRate(RARE_OFFSET.start) - (10 + RARE_OFFSET.start)) < 2.5);
  assert.ok(Math.abs(rarePlusRate(RARE_OFFSET.cap) - (10 + RARE_OFFSET.cap)) < 4);
  assert.deepEqual(rollStoryPreviewSpoils(9, 'champion', 3, { rareOffset: RARE_OFFSET.cap }).offers, rollStoryPreviewOffers(9, 'champion', 3));
});

void test('Rare pity runs keep the offset across Spoils rolls while older runs replay unchanged', () => {
  const initial = createRun('rare-pity', undefined, 0, 0, [], undefined, 1, undefined, false, RARE_PITY_CONQUEST_VERSION);
  const atReward = (version: ConquestVersion, source: 'horde' | 'champion'): RunState =>
    ({ ...initial, conquestVersion: version, rareOffset: 12, phase: { kind: 'reward', source, offers: ['backhand', 'arcaneBolt', 'arrowShot'], rerollLimit: 2 } });
  const pity = runReducer(atReward(RARE_PITY_CONQUEST_VERSION, 'horde'), { type: 'rerollReward' });
  const older = runReducer(atReward(MORAL_CURIOS_CONQUEST_VERSION, 'horde'), { type: 'rerollReward' });
  const champion = runReducer(atReward(RARE_PITY_CONQUEST_VERSION, 'champion'), { type: 'rerollReward' });
  if (pity.phase.kind !== 'reward' || older.phase.kind !== 'reward') throw new Error('Expected reward');
  // The reroll rolled at least three slots: either a Rare-or-better reset it, or Commons pushed it up.
  const offset = pity.rareOffset ?? Number.NaN;
  assert.ok(offset === RARE_OFFSET.start || (offset >= 12 && offset <= 12 + pity.phase.offers.length * RARE_OFFSET.perCommon), String(offset));
  assert.equal(older.rareOffset, 12);
  assert.equal(champion.rareOffset, 12);
  assert.equal(initial.rareOffset, RARE_OFFSET.start);
});
