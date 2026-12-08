import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCard } from './cards.ts';
import { decksetOwnerOf } from './decksetCatalog.ts';
import { LATEST_CONQUEST_VERSION } from './conquestAreas.ts';
import {
  RANKED_DAILY_DRAFT_ROUNDS, RANKED_DAILY_THEME_CARDS, rankedDailyDeck, rankedDailyOffers, rankedDailyRun, rankedDailyXp,
  rankedDailyRegion,
} from './rankedDaily.ts';
import { isFinalRegion, shrinkToRegionOne } from './rankedDailyRules.ts';
import { CAMPAIGN_LENGTH } from './conquestAreas.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { runReducer } from './run.ts';
import { rewardSeedKey } from './runRewardSeeds.ts';
import { starterDeck } from './starters.ts';

// --- FIXTURES ---
const DAY = '2026-12-08';
const firstPicks = (): number[] => Array.from({ length: RANKED_DAILY_DRAFT_ROUNDS }, () => 0);

// --- THEMATIC DRAFT ---
void test('every round shows 3 cards from 1 or 2 decksets plus 1 general card', () => {
  for (let round = 0; round < RANKED_DAILY_DRAFT_ROUNDS; round++) {
    const offer = rankedDailyOffers(DAY, round);
    assert.equal(offer.theme.length, RANKED_DAILY_THEME_CARDS);
    assert.ok(offer.decksets.length === 1 || offer.decksets.length === 2);
    for (const id of offer.theme) assert.ok(offer.decksets.includes(decksetOwnerOf(id)!), id + ' is off theme');
    assert.ok(!offer.theme.includes(offer.general));
  }
});

void test('the draft is the same for every player on a day and changes between days', () => {
  assert.deepEqual(rankedDailyOffers(DAY, 3), rankedDailyOffers(DAY, 3));
  const days = ['2026-12-09', '2026-12-10', '2026-12-11'].map(day => rankedDailyOffers(day, 0));
  assert.ok(days.some(offer => JSON.stringify(offer) !== JSON.stringify(rankedDailyOffers(DAY, 0))));
});

// --- DECK ---
void test('the deck is the 10-card basic set plus the 10 drafted cards', () => {
  const deck = rankedDailyDeck(DAY, 'Warrior', firstPicks(), LATEST_CONQUEST_VERSION);
  const basics = starterDeck('Warrior', true, true, LATEST_CONQUEST_VERSION);
  assert.equal(deck?.length, 20);
  assert.deepEqual(deck?.slice(0, 10), basics);
  assert.deepEqual(deck?.slice(10), Array.from({ length: 10 }, (_, round) => rankedDailyOffers(DAY, round).theme[0]));
});

void test('picks outside the offers or a short draft are refused', () => {
  assert.equal(rankedDailyDeck(DAY, 'Mage', [...firstPicks().slice(1)], LATEST_CONQUEST_VERSION), undefined);
  assert.equal(rankedDailyDeck(DAY, 'Mage', [9, ...firstPicks().slice(1)], LATEST_CONQUEST_VERSION), undefined);
  assert.ok(rankedDailyDeck(DAY, 'Mage', [3, ...firstPicks().slice(1)], LATEST_CONQUEST_VERSION));
});

// --- RUN RULES ---
const startRun = (runId: string) => {
  const deck = rankedDailyDeck(DAY, 'Hexer', firstPicks(), LATEST_CONQUEST_VERSION)!;
  return { deck, run: rankedDailyRun(DAY, { id: runId, wins: 0, rankedDaily: { deck }, storyStarter: 'Hexer', conquestVersion: LATEST_CONQUEST_VERSION }) };
};

void test('a ranked Daily run starts at level 1 and only accepts its drafted deck', () => {
  const { deck, run } = startRun('a');
  assert.equal(run.character.level, 1);
  assert.equal(runReducer(run, { type: 'starterDeck', name: 'Hexer', cards: starterDeck('Hexer') }), run);
  assert.deepEqual(runReducer(run, { type: 'starterDeck', name: 'Hexer', cards: deck }).deck, deck);
});

void test('a ranked Daily run ignores profile level syncs', () => {
  const { run } = startRun('a');
  assert.equal(runReducer(run, { type: 'syncLevel', wins: 50, xpStartWins: 0, bonusXp: 9000 }), run);
});

void test('XP is doubled and reward rolls are shared by every player', () => {
  assert.equal(rankedDailyXp(startRun('a').run, 40), 80);
  assert.equal(rewardSeedKey(startRun('a').run), rewardSeedKey(startRun('b').run));
  assert.ok(getCard(startRun('a').deck[10]!));
});

// --- ONE REGION (Sam, 2026-12-08) ---
void test('a one-region Daily starts at the first stop of the day\'s region and ends at its boss', () => {
  const region = rankedDailyRegion(DAY);
  assert.equal(region, rankedDailyRegion(DAY));
  assert.ok(region >= 0 && region < CAMPAIGN_LENGTH);
  const deck = rankedDailyDeck(DAY, 'Warrior', firstPicks(), LATEST_CONQUEST_VERSION)!;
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
  const deck = rankedDailyDeck(DAY, 'Warrior', firstPicks(), LATEST_CONQUEST_VERSION)!;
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
