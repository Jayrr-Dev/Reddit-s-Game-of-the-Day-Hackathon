import test from 'node:test';
import assert from 'node:assert/strict';
import { createEndless, ENDLESS_BATTLE_VERSION, reduceEndless, WILD_IMBUE_ENDLESS_VERSION } from './endless.ts';
import { isRunAction, type RunState } from './run.ts';
import { CAMPAIGN_REGION_NAMES } from './regionBalance.ts';
import { dailyEventChoices, dailyExploreEventPool, exploreEventChance, NO_EXPLORE_MISSES, rollDailyExploreEvent } from './dailyExploreEvents.ts';
import { EXPLORE_EVENT_BASE_PERCENT, EXPLORE_EVENTS_ENDLESS_VERSION } from '../constants/dailyExploreEvents.ts';
import { hashSeed } from './rng.ts';
import { storyCurioFor } from './storyCurios.ts';

// --- HELPERS ---
/** A Daily run paused at a Respite, with Explore misses preset so the next roll is a sure find. */
function atRespite(version: typeof WILD_IMBUE_ENDLESS_VERSION | typeof ENDLESS_BATTLE_VERSION, misses = 0): RunState {
  const run = createEndless('2026-12-07', undefined, version);
  assert.ok(run.area);
  return { ...run, area: { ...run.area, respite: {} }, dailyExploreOdds: { ...NO_EXPLORE_MISSES, misses } };
}

// --- POOL ---
void test('Explore draws Story events from every biome plus Global ones, all playable in the Daily Run', () => {
  const pool = dailyExploreEventPool();
  const regions = new Set<string>(pool.map(event => event.region ?? 'Global'));
  for (const region of [...CAMPAIGN_REGION_NAMES, 'Global']) assert.ok(regions.has(region), region);
  for (const event of pool) {
    const choices = dailyEventChoices(event);
    assert.ok(choices?.some(choice => choice.effect.kind !== 'none'), event.id);
    assert.ok(!event.sin && !event.triggered, event.id);
  }
});

// --- RISING ODDS ---
void test('the find chance rises after each empty Explore and resets on a find', () => {
  assert.equal(exploreEventChance(0), EXPLORE_EVENT_BASE_PERCENT);
  assert.ok(exploreEventChance(1) > exploreEventChance(0));
  assert.equal(exploreEventChance(99), 100);
  const sure = rollDailyExploreEvent(hashSeed('sure'), { ...NO_EXPLORE_MISSES, misses: 99 });
  assert.ok(sure.event);
  assert.deepEqual([sure.odds.misses, sure.odds.seen], [0, [sure.event.id]]);
  const seeds = Array.from({ length: 50 }, (_, index) => rollDailyExploreEvent(hashSeed('miss:' + index)));
  const empty = seeds.find(roll => !roll.event);
  assert.equal(empty?.odds.misses, 1);
});

// --- REDUCER ---
void test('Explore finds an event in new Daily runs; the picked choice applies on Continue', () => {
  assert.equal(ENDLESS_BATTLE_VERSION, EXPLORE_EVENTS_ENDLESS_VERSION);
  const run = atRespite(ENDLESS_BATTLE_VERSION, 99);
  const found = reduceEndless(run, { type: 'battleRespite', choice: 'explore' });
  const scene = found.area?.respite?.event;
  assert.ok(scene);
  const event = storyCurioFor(scene.id);
  const choices = event && dailyEventChoices(event);
  assert.ok(choices?.length);
  assert.equal(reduceEndless(found, { type: 'endTurn' }), found);
  const picked = reduceEndless(found, { type: 'dailyEventChoice', choice: choices[0]!.index });
  assert.equal(picked.area?.respite?.event?.picked, choices[0]!.index);
  assert.equal(reduceEndless(picked, { type: 'dailyEventChoice', choice: 'leave' }), picked);
  const resumed = reduceEndless(picked, { type: 'dailyEventChoice', choice: 'continue' });
  assert.equal(resumed.phase.kind, 'combat');
  assert.equal(resumed.area?.respite, undefined);
  assert.equal(resumed.dailyExploreOdds?.misses, 0);
});

void test('leaving an event changes nothing but Explore\'s own resupply', () => {
  const found = reduceEndless(atRespite(ENDLESS_BATTLE_VERSION, 99), { type: 'battleRespite', choice: 'explore' });
  const left = reduceEndless(found, { type: 'dailyEventChoice', choice: 'leave' });
  assert.equal(left.area?.respite, undefined);
  assert.equal(left.deck.length, found.deck.length);
  assert.deepEqual(left.phase.kind === 'combat' && left.phase.combat.player.borrowedStats,
    found.phase.kind === 'combat' && (found.phase.combat.player.borrowedStats ?? {}));
});

void test('older Daily logs keep the plain Explore resupply', () => {
  const legacy = reduceEndless(atRespite(WILD_IMBUE_ENDLESS_VERSION, 99), { type: 'battleRespite', choice: 'explore' });
  assert.equal(legacy.area?.respite, undefined);
  assert.equal(legacy.dailyExploreOdds?.misses, 99);
});

void test('event choices are valid logged actions', () => {
  assert.ok(isRunAction({ type: 'dailyEventChoice', choice: 2 }));
  assert.ok(isRunAction({ type: 'dailyEventChoice', choice: 'continue' }));
  assert.ok(!isRunAction({ type: 'dailyEventChoice', choice: 3 }));
});
