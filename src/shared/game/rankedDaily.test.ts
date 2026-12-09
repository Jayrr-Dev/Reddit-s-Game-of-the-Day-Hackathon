import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { decksetOwnerOf } from './decksetCatalog.ts';
import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import {
  RANKED_DAILY_DRAFT_ROUNDS, rankedDailyDeck, rankedDailyOffers, rankedDailyRun, rankedDailyXp,
  rankedDailyRegion, rankedDailyChosenDecksets, rankedDailyDecksetSlots, RANKED_DAILY_DECKSET_REFRESHES, rankedDailyBoonOffers, rankedDailyBoonStats, RANKED_DAILY_BLESSINGS,
  smallestCurseUpsides, rankedDailyGear, rankedDailyGearOffer, rankedDailySetup, readRankedDailyStart,
} from './rankedDaily.ts';
import { equipmentItem } from './equipmentCatalog.ts';
import { isFinalRegion, shrinkToRegionOne } from './rankedDailyRules.ts';
import { CAMPAIGN_LENGTH } from './conquestAreas.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { computeScore, isRunOver, runReducer } from './run.ts';
import { replayRankedDailyAndUnlocks } from './replayForScore.ts';
import { rewardSeedKey } from './runRewardSeeds.ts';
import { starterDeck } from './starters.ts';
import { skillPointsEarned } from './skills.ts';
import { rankedDailyRulesFor } from './rankedDaily.ts';

// --- FIXTURES ---
const DAY = '2026-12-08';
const firstPicks = (): number[] => Array.from({ length: RANKED_DAILY_DRAFT_ROUNDS }, () => 0);
const DECKS = rankedDailyChosenDecksets(DAY, { refreshOrder: [], chosen: [0, 1] })!;

// --- THEMATIC DRAFT ---
void test('every round offers 5: 3 from the kept decksets, then 2 from the Generalized Decksets (Sam, 2026-12-08)', async () => {
  const { rankedDailyChoices } = await import('./rankedDaily.ts');
  const { GENERALIZED_DECKSET_IDS } = await import('./decksetCatalog.ts');
  const generalized: readonly string[] = GENERALIZED_DECKSET_IDS;
  for (let round = 0; round < RANKED_DAILY_DRAFT_ROUNDS; round++) {
    const cards = rankedDailyChoices(rankedDailyOffers(DAY, DECKS, round));
    assert.equal(new Set(cards).size, 5);
    for (const id of cards.slice(0, 3)) assert.ok(DECKS.includes(decksetOwnerOf(id)!), id + ' is off deckset');
    for (const id of cards.slice(3)) assert.ok(generalized.includes(decksetOwnerOf(id)!), id + ' is not Generalized');
  }
});

void test('a card shown before can come back by chance, but most offers are new (Sam, 2026-12-08)', async () => {
  const { rankedDailyChoices } = await import('./rankedDaily.ts');
  const shown = Array.from({ length: RANKED_DAILY_DRAFT_ROUNDS }, (_, round) => rankedDailyChoices(rankedDailyOffers(DAY, DECKS, round))).flat();
  const different = new Set(shown).size;
  assert.ok(different < shown.length, 'repeats should be possible');
  assert.ok(different >= shown.length / 2, 'only ' + different + ' different cards');
});

void test('the draft is the same for every player on a day and changes between days', () => {
  assert.deepEqual(rankedDailyOffers(DAY, DECKS, 3), rankedDailyOffers(DAY, DECKS, 3));
  const days = ['2026-12-09', '2026-12-10', '2026-12-11'].map(day => rankedDailyOffers(day, DECKS, 0));
  assert.ok(days.some(offer => JSON.stringify(offer) !== JSON.stringify(rankedDailyOffers(DAY, DECKS, 0))));
});

// --- DECK ---
void test('the deck is only the 10 drafted cards, no basic set', () => {
  const deck = rankedDailyDeck(DAY, DECKS, 'Warrior', firstPicks(), LATEST_CONQUEST_VERSION);
  assert.equal(deck?.length, 10);
  assert.deepEqual(deck, Array.from({ length: 10 }, (_, round) => rankedDailyOffers(DAY, DECKS, round).theme[0]));
});

void test('picks outside the offers or a short draft are refused', () => {
  assert.equal(rankedDailyDeck(DAY, DECKS, 'Mage', [...firstPicks().slice(1)], LATEST_CONQUEST_VERSION), undefined);
  assert.equal(rankedDailyDeck(DAY, DECKS, 'Mage', [9, ...firstPicks().slice(1)], LATEST_CONQUEST_VERSION), undefined);
  assert.ok(rankedDailyDeck(DAY, DECKS, 'Mage', [3, ...firstPicks().slice(1)], LATEST_CONQUEST_VERSION));
});

// --- RUN RULES ---
const startRun = (runId: string) => {
  const deck = rankedDailyDeck(DAY, DECKS, 'Hexer', firstPicks(), LATEST_CONQUEST_VERSION)!;
  return { deck, run: rankedDailyRun(DAY, { id: runId, wins: 0, rankedDaily: { deck }, storyStarter: 'Hexer', conquestVersion: LATEST_CONQUEST_VERSION }) };
};

void test('a ranked Daily run starts at level 1 and only accepts its drafted deck', () => {
  const { deck, run } = startRun('a');
  assert.equal(run.character.level, 1);
  assert.equal(runReducer(run, { type: 'starterDeck', name: 'Hexer', cards: starterDeck('Hexer') }), run);
  assert.deepEqual(runReducer(run, { type: 'starterDeck', name: 'Hexer', cards: deck }).deck, deck);
});

void test('a Daily can end from its city map before combat and replays as a finished attempt', () => {
  const { deck } = startRun('city-abandon');
  const profile: Parameters<typeof rankedDailyRun>[1] = { id: 'city-abandon', wins: 0, rankedDaily: { deck, region: 4, city: true as const }, conquestVersion: LATEST_CONQUEST_VERSION };
  const run = rankedDailyRun(DAY, profile);
  const quit = { type: 'abandon' } as const;
  assert.equal(run.phase.kind, 'route');
  const done = runReducer(run, quit);
  assert.equal(isRunOver(done), true);
  assert.equal(done.phase.kind, 'fallen');
  assert.deepEqual(done.rankedDaily, run.rankedDaily);
  assert.equal(computeScore(done.stats), computeScore(run.stats));
  assert.equal(runReducer(done, quit), done);
  const replay = replayRankedDailyAndUnlocks(DAY, [quit], profile);
  assert.equal(replay.rejected, undefined);
  assert.equal(isRunOver(replay.state), true);
  assert.deepEqual(replay.state.stats, done.stats);
});

void test('a ranked Daily run ignores profile level syncs', () => {
  const { run } = startRun('a');
  assert.equal(runReducer(run, { type: 'syncLevel', wins: 50, xpStartWins: 0, bonusXp: 9000 }), run);
});

void test('XP is doubled and reward rolls are shared by every player', () => {
  assert.equal(rankedDailyXp(startRun('a').run, 40), 80);
  assert.equal(rewardSeedKey(startRun('a').run), rewardSeedKey(startRun('b').run));
  assert.ok(getCard(startRun('a').deck[0]!));
});

void test('new challenge triples battle XP and doubles skill-point income; the earlier challenge replays unchanged', () => {
  const { deck, run: previous } = startRun('previous');
  const day = '2026-12-09';
  const profile: Parameters<typeof rankedDailyRun>[1] = { id: 'boosted', wins: 0, rankedDaily: { deck }, conquestVersion: LATEST_CONQUEST_VERSION };
  const run = rankedDailyRun(day, profile);
  assert.equal(run.character.level, 1);
  assert.equal(rankedDailyXp(previous, 40), 80);
  assert.equal(rankedDailyXp(run, 40), 120);
  assert.equal(rankedDailyXp({ dailyKey: day }, 40), 40);
  assert.equal(skillPointsEarned({ ...previous.character, level: 8 }), 4);
  assert.equal(skillPointsEarned({ ...run.character, level: 8 }), 8);
  assert.equal(skillPointsEarned(run.character), 1);
  assert.equal(previous.character.fivePointCapstones, undefined);
  assert.equal(replayRankedDailyAndUnlocks(day, [], profile).state.character.doubleSkillPoints, true);
  assert.equal(rankedDailyRulesFor(DAY)[2], 'Level 1. Double XP.');
  assert.equal(rankedDailyRulesFor(day)[2], 'Level 1\nTriple XP\nDouble SP');
});

// --- ONE REGION (Sam, 2026-12-08) ---
void test('a one-region Daily starts at the first stop of the day\'s region and ends at its boss', () => {
  const region = rankedDailyRegion(DAY);
  assert.equal(region, rankedDailyRegion(DAY));
  assert.ok(region >= 0 && region < CAMPAIGN_LENGTH);
  const deck = rankedDailyDeck(DAY, DECKS, 'Warrior', firstPicks(), LATEST_CONQUEST_VERSION)!;
  const run = rankedDailyRun(DAY, { id: 'one-region', wins: 0, rankedDaily: { deck, region: 3 }, conquestVersion: LATEST_CONQUEST_VERSION });
  assert.equal(run.stop, 3 * STOPS_PER_REGION + 1);
  assert.equal(isFinalRegion(run), true);
  assert.equal(isFinalRegion({ ...run, stop: 1, rankedDaily: { deck } }), false);
  assert.ok(run.phase.kind === 'route' && run.phase.options.length > 0);
  assert.deepEqual(runReducer(run, { type: 'starterDeck', name: 'Warrior', cards: deck }).deck, deck);
});

void test('one-region enemies shrink to Region 1 power on the locked growth curve', () => {
  const boss = { heroId: 'heroOfTheNorth', maxHp: 1000, hp: 1000, might: 2 } as const;
  const factor = 1 / Math.sqrt(1.72 * 2.04 * 1.87);
  const shrunk = shrinkToRegionOne(boss, 3, 'boss');
  assert.equal(shrunk.maxHp, Math.round(1000 * factor));
  assert.ok(Math.abs(shrunk.might - 2 * factor) < 1e-9);
  assert.equal(shrinkToRegionOne(boss, 0, 'boss'), boss);
  assert.equal(shrinkToRegionOne(boss, 2, 'grunt').maxHp, Math.round(1000 / 1.78));
});

void test('a Daily city starts at the capital: streets, a city boss in the middle, the Region Boss last', () => {
  const deck = rankedDailyDeck(DAY, DECKS, 'Warrior', firstPicks(), LATEST_CONQUEST_VERSION)!;
  for (const region of [0, 4, 8]) {
    const run = rankedDailyRun(DAY, { id: 'city', wins: 0, rankedDaily: { deck, region, city: true }, conquestVersion: LATEST_CONQUEST_VERSION });
    assert.equal(run.stop, (region + 1) * STOPS_PER_REGION);
    const ready = runReducer(run, { type: 'starterDeck', name: 'Warrior', cards: deck });
    const entered = runReducer(ready, { type: 'chooseStop', option: 0 });
    const finishes = entered.area?.battles.map(battle => battle.finish) ?? [];
    assert.equal(finishes.at(-1), 'region-boss', 'region ' + region);
    const battles = entered.area!.battles;
    const gate = battles.findIndex(battle => battle.street === 'gate');
    assert.equal(finishes[gate - 1], 'location-boss', 'the city boss guards the gate in region ' + region);
    assert.equal(battles.filter(battle => battle.grassland).length, 2);
    assert.equal(battles.length, 10, 'twice a boss city\'s 5 fights');
    assert.equal(isFinalRegion(entered), true);
  }
});

// --- DECKSET PICK ---
void test('refreshes share one pool across the slots and never bring back a deckset (Sam, 2026-12-08)', () => {
  // Every refresh may go to one slot; each shows a deckset not yet seen.
  const shown = Array.from({ length: RANKED_DAILY_DECKSET_REFRESHES + 1 }, (_, count) => count).flatMap(count => rankedDailyDecksetSlots(DAY, Array<number>(count).fill(0))!);
  assert.equal(new Set(shown).size, 3 + RANKED_DAILY_DECKSET_REFRESHES);
  assert.equal(rankedDailyDecksetSlots(DAY, Array<number>(RANKED_DAILY_DECKSET_REFRESHES + 1).fill(1)), undefined);
  assert.equal(rankedDailyDecksetSlots(DAY, [3]), undefined);
});

void test('the player keeps 1 or 2 decksets out of 3 offers', () => {
  assert.equal(rankedDailyChosenDecksets(DAY, { refreshOrder: [], chosen: [] }), undefined);
  assert.equal(rankedDailyChosenDecksets(DAY, { refreshOrder: [], chosen: [1, 1] }), undefined);
  assert.equal(rankedDailyChosenDecksets(DAY, { refreshOrder: [], chosen: [0, 1, 2] }), undefined);
  const slots = rankedDailyDecksetSlots(DAY, [2, 0])!;
  assert.deepEqual(rankedDailyChosenDecksets(DAY, { refreshOrder: [2, 0], chosen: [2] }), [slots[2]]);
  assert.deepEqual(rankedDailyChosenDecksets(DAY, { refreshOrder: [2, 0], chosen: [2, 0] }), [slots[0], slots[2]]);
});

// --- CURSE OR BLESSING ---
void test('no Blessing beats the smallest Curse upside on its stat', () => {
  const ceilings = smallestCurseUpsides();
  for (const blessing of Object.values(RANKED_DAILY_BLESSINGS)) {
    const ceiling = ceilings[blessing.stat];
    if (ceiling !== undefined) assert.ok(blessing.amount * 2 <= ceiling, blessing.name + ' is over half a Curse upside');
  }
});

void test('3 Curses or 3 Blessings are offered and their stats reach the run', () => {
  const curses = rankedDailyBoonOffers(DAY, 'curse');
  assert.equal(curses.length, 3);
  assert.ok(curses.every(boon => boon.kind === 'curse'));
  const curseStats = rankedDailyBoonStats(curses[0]!.id)!;
  assert.ok(Object.values(curseStats).some(amount => amount < 0), 'a Curse has a drawback');
  const blessing = rankedDailyBoonOffers(DAY, 'blessing')[0]!;
  assert.ok(Object.values(rankedDailyBoonStats(blessing.id)!).every(amount => amount > 0));
});

// --- EQUIPMENT ---
void test('3 amulets and 5 rings are offered; 1 amulet and 2 different rings are kept', () => {
  const offer = rankedDailyGearOffer(DAY);
  assert.equal(offer.amulets.length, 3);
  assert.equal(offer.rings.length, 5);
  assert.ok(offer.amulets.every(id => equipmentItem(id)?.slot === 'amulet'));
  assert.ok(offer.rings.every(id => equipmentItem(id)?.slot === 'ring'));
  assert.deepEqual(rankedDailyGear(DAY, 2, [0, 4]), [offer.amulets[2], offer.rings[0], offer.rings[4]]);
  assert.equal(rankedDailyGear(DAY, 0, [1, 1]), undefined);
  assert.equal(rankedDailyGear(DAY, 3, [0, 1]), undefined);
});

void test('a full start request sets up the deck, boon and worn gear', () => {
  const input = readRankedDailyStart({ starter: 'Warrior', decksets: { refreshOrder: [], chosen: [0, 1] }, picks: firstPicks(),
    boon: { kind: 'curse', pick: 1 }, amulet: 0, rings: [1, 2], bringCards: [] })!;
  const setup = rankedDailySetup(DAY, input, LATEST_CONQUEST_VERSION)!;
  assert.equal(rankedDailySetup(DAY, { ...input, decksets: { ...input.decksets, chosen: [0, 1, 2] } }, LATEST_CONQUEST_VERSION), undefined);
  assert.equal(setup.boon, rankedDailyBoonOffers(DAY, 'curse')[1]!.id);
  const run = rankedDailyRun(DAY, { id: 'gear', wins: 0, rankedDaily: setup, conquestVersion: LATEST_CONQUEST_VERSION });
  const offer = rankedDailyGearOffer(DAY);
  assert.equal(run.character.equipment.amulet, offer.amulets[0]);
  assert.deepEqual(run.character.equipment.rings.slice(1, 3), [offer.rings[1], offer.rings[2]]);
  assert.equal(run.rankedDaily?.boon, setup.boon);
});


// --- COPY CAP FILL (Sam, 2026-12-08) ---
void test('a small deckset never shows a gap: capped cards are swapped for Movement, Guard or Utility cards', async () => {
  const { rankedDailyChoices, rankedDailyDrafted, rankedDailyOffers, isAtCopyCap } = await import('./rankedDaily.ts');
  const picks: number[] = [];
  for (let round = 0; round < RANKED_DAILY_DRAFT_ROUNDS; round++) {
    const drafted = rankedDailyDrafted(DAY, ['bluntSet'], picks)!;
    const choices = rankedDailyChoices(rankedDailyOffers(DAY, ['bluntSet'], round), drafted);
    assert.equal(choices.length, 5);
    assert.ok(choices.every(id => !isAtCopyCap(id, drafted)));
    picks.push(0);
  }
  assert.ok(rankedDailyDrafted(DAY, ['bluntSet'], picks));
});

// --- CARD REWARDS (Sam, 2026-12-08: "based on the deckset", not the class) ---
void test('a Daily with kept decksets offers reward cards only from those decksets', async () => {
  const { rankedDailyRewardExclusions } = await import('./rankedDailyRules.ts');
  const { rollStoryPreviewSpoils, rollBossCardOffers } = await import('./rewards.ts');
  const { hashSeed } = await import('./rng.ts');
  const kept = ['archerSet', 'frostSet'] as const;
  const exclude = rankedDailyRewardExclusions({ deck: [], decksets: kept });
  for (const region of [0, 4, 8]) {
    const { offers } = rollStoryPreviewSpoils(hashSeed('spoils' + region), 'challenge', region, { exclude, omitImbues: true, offerCount: 3, regionalRarity: true });
    const boss = rollBossCardOffers(hashSeed('boss' + region), 'legendary', region, { exclude, omitImbues: true, offerCount: 3, strictBossRarity: true });
    for (const cards of [offers, boss]) {
      assert.equal(cards.length, 3);
      for (const id of cards) assert.ok((kept as readonly string[]).includes(decksetOwnerOf(id)!), id + ' is off deckset');
    }
  }
  assert.deepEqual(rankedDailyRewardExclusions({ deck: [] }), [], 'older Daily runs keep the old pool');
});

// --- MAP COLOUR (Sam, 2026-12-08: the map changed colour after the first battle) ---
void test('a Daily map keeps one palette region from the start screen through every battle', async () => {
  const { dailyMapRegion } = await import('./rankedDailyRules.ts');
  const { regionIndexOf } = await import('./kingdom.ts');
  const deck = rankedDailyDeck(DAY, DECKS, 'Warrior', firstPicks(), LATEST_CONQUEST_VERSION)!;
  for (const region of [0, 2, 4, 8]) {
    const start = rankedDailyRun(DAY, { id: 'colour', wins: 0, rankedDaily: { deck, region, city: true }, conquestVersion: LATEST_CONQUEST_VERSION });
    const entered = runReducer(runReducer(start, { type: 'starterDeck', name: 'Warrior', cards: deck }), { type: 'chooseStop', option: 0 });
    const afterFirstBattle = { ...entered, area: { ...entered.area!, battle: 1 } };
    // The start screen used to read the Campaign's default stop 1 (Region 1 colours); the area itself is in the Daily's region.
    for (const run of [start, entered, afterFirstBattle]) assert.equal(dailyMapRegion(run), region);
    assert.equal(regionIndexOf(start.stop), region, 'the start stop is inside the Daily region');
  }
});
