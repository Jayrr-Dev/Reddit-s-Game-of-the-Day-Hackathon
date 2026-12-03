import assert from 'node:assert/strict';
import test from 'node:test';
import { draftCurioEvents, EVENT_LIBRARY } from './eventLibrary.ts';
import { isMileMarkerRoom, MILE_MARKER_LABEL } from './areaMap.ts';
import { buildAreaBattles, NEXT_REGIONAL_CURIOS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { MILE_MARKER_DRAFT_CONQUEST_VERSION, MILE_MARKER_EVENT_CHOICES } from './mapVisits.ts';
import { nextRarityMisses, NO_RARITY_MISSES } from './eventRarity.ts';
import { createRun, runReducer, type RunAction, type RunState } from './run.ts';

// --- FIXTURES ---
const site = (name: string): AreaSite => ({ name, map: name, kind: 'field', flavour: '' });
// New runs use this rules version (see the server's run profile).
const CURRENT = MILE_MARKER_DRAFT_CONQUEST_VERSION;
const road = site("King's Road");
const lowlands = { site: road, regionName: 'Gilded Lowlands', version: CURRENT, weightedRarity: true } as const;
const rarityOf = (id: string) => EVENT_LIBRARY.find(event => event.id === id)?.rarity;

/** A road camp after its fights, with the Mile Marker still unvisited. */
function roadCamp(): RunState {
  const start = createRun('mile-marker-test', undefined, 0, 0, [], undefined, 1, undefined, false, CURRENT);
  const battles = buildAreaBattles(road, start.dailyKey, 1, 0, CURRENT);
  const battle = battles.length - 1;
  // Road routes may guard the marker with a skirmish; this camp has already won it, as the map flow does.
  return { ...start, stop: 1, phase: { kind: 'area-camp', explored: 0 },
    area: { site: road, stop: { kind: 'horde', heroIds: [], site: road }, battles, battle, wave: 0,
      branchWon: { battle, room: 0, visitManually: true } } };
}

/** The same explore action the map sends, with the Mile Marker draft enabled. */
const explore = (room: number, draftPick?: 0 | 1 | 2): RunAction => ({ type: 'areaCamp', choice: 'explore', room, chooseReward: true,
  eventLibrary: true, curatedEvents: true, eventDraft: true, ...(draftPick !== undefined && { draftPick }) });

// --- DRAFT ---
void test('a Mile Marker drafts three different eligible events, the same ones for the same seed', () => {
  const options = draftCurioEvents(lowlands, [], 7, true);
  assert.equal(options.length, MILE_MARKER_EVENT_CHOICES);
  assert.equal(new Set(options.map(option => option.id)).size, MILE_MARKER_EVENT_CHOICES);
  assert.deepEqual(draftCurioEvents(lowlands, [], 7, true), options);
  assert.ok(options.every(option => !draftCurioEvents(lowlands, [option.id], 7, true).some(other => other.id === option.id)));
});

void test('each draft slot rolls its own rarity, so drafts mix rarities', () => {
  const mixed = Array.from({ length: 40 }, (_, seed) => draftCurioEvents(lowlands, [], seed, true))
    .filter(options => new Set(options.map(option => rarityOf(option.id))).size > 1);
  assert.ok(mixed.length > 0);
  const tiers = new Set(Array.from({ length: 40 }, (_, seed) => draftCurioEvents(lowlands, [], seed, true)).flat().map(option => rarityOf(option.id)));
  assert.ok(tiers.has('Common') && tiers.has('Uncommon') && tiers.has('Rare'));
});

// --- RUN FLOW ---
void test('only the first road stop is the Mile Marker', () => {
  assert.equal(isMileMarkerRoom(road, 0), true);
  assert.equal(isMileMarkerRoom(road, 1), false);
  assert.equal(isMileMarkerRoom(site('River Bridge'), 0), false);
  assert.equal(MILE_MARKER_LABEL, 'Mile Marker');
});

void test('visiting the Mile Marker offers three events; picking one resolves only that event', () => {
  const camp = roadCamp();
  const offered = runReducer(camp, explore(0));
  assert.equal(offered.phase.kind, 'area-camp');
  const draft = offered.phase.curioDraft;
  assert.equal(draft?.room, 0);
  assert.equal(draft.options.length, MILE_MARKER_EVENT_CHOICES);
  assert.equal(offered.phase.explored, 0);
  assert.equal(offered.curioEventsSeen, camp.curioEventsSeen);
  assert.equal(offered.curioOdds, camp.curioOdds);
  assert.equal(offered.eventRarityMisses, camp.eventRarityMisses);
  // Other map stops stay locked until the player picks.
  assert.equal(runReducer(offered, explore(1)), offered);
  const picked = runReducer(offered, explore(0, 1));
  assert.equal(picked.phase.kind === 'area-camp' && picked.phase.curioDraft, undefined);
  assert.ok(picked.curioEventsSeen?.includes(draft.options[1]!));
  assert.deepEqual(picked.eventRarityMisses, nextRarityMisses(camp.eventRarityMisses ?? NO_RARITY_MISSES, rarityOf(draft.options[1]!)));
  assert.deepEqual(runReducer(runReducer(camp, explore(0)), explore(0, 1)), picked);
  assert.ok(!picked.curioEventsSeen?.includes(draft.options[0]!));
  assert.ok(!picked.curioEventsSeen?.includes(draft.options[2]!));
  assert.equal(runReducer(picked, explore(0, 1)), picked);
});

void test('older clients and other stops keep the single random event', () => {
  const camp = roadCamp();
  const oldCamp = { ...camp, conquestVersion: NEXT_REGIONAL_CURIOS_CONQUEST_VERSION } as const;
  const old = runReducer(oldCamp, { type: 'areaCamp', choice: 'explore', room: 0, chooseReward: true, eventLibrary: true, curatedEvents: true });
  assert.equal(old.phase.kind, 'area-camp');
  assert.equal(old.phase.curioDraft, undefined);
  assert.deepEqual(runReducer(oldCamp, explore(0)), old);
  assert.ok(old.phase.explored > 0);
  const shrine = runReducer(camp, explore(1));
  assert.ok(!('curioDraft' in shrine.phase));
});
