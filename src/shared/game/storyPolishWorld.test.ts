import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaBranches } from './areaBranches.ts';
import { buildAreaBattles, campaignRegionBoss, conquestStops, STORY_ARCHANGELS, STORY_GRANDANGELS, STORY_POLISH_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { getHero } from './heroes.ts';
import { regionalService } from './mapShops.ts';
import { STOPS_PER_REGION } from './rules.ts';
import { beginAreaBattle, createRun, runReducer } from './run.ts';
import { starterDeck } from './starters.ts';
import { mainRouteVaultCache, VAULT_CACHE_ROOM } from './vaultCaches.ts';

const v = STORY_POLISH_CONQUEST_VERSION;
const road: AreaSite = { name: 'Old Road', map: 'King\'s Road', kind: 'field', flavour: '' };
const capital: AreaSite = { name: 'Eclipse Court', map: 'Dragon Roost', kind: 'capital', flavour: '' };

void test('new roads have two distinct short encounters while old runs keep their waves', () => {
  const short = buildAreaBattles(road, 'story-polish', 3, 0, v);
  assert.equal(short.length, 2);
  assert.ok(short.every(battle => battle.waves.length === 1));
  assert.notEqual(short[0]!.waves[0]!.name, short[1]!.waves[0]!.name);
  assert.deepEqual(short, buildAreaBattles(road, 'story-polish', 3, 0, v));
  const legacy = buildAreaBattles(road, 'story-polish', 3, 0, 52);
  assert.equal(legacy.length, 1);
  assert.ok(legacy[0]!.waves.length > 1);
});

void test('split roads keep a deterministic Curio cache and can open a different optional path', () => {
  const battles = buildAreaBattles(road, 'story-polish', 3, 0, v);
  const cache = mainRouteVaultCache(road, battles, 3, v);
  assert.equal(cache?.kind, 'curio');
  assert.equal(cache?.label, 'Curio');
  assert.equal(cache?.destination?.title, 'Card Cache');
  assert.equal(cache?.room, VAULT_CACHE_ROOM);
  const results = Array.from({ length: 64 }, (_, attempt) => areaBranches(road, battles[0]!, 0, {
    dailyKey: 'story-polish', stop: 3, attempt, version: v,
  }));
  assert.ok(results.some(branches => branches.some(branch => branch.label === 'Off the Beaten Path')));
  assert.ok(results.some(branches => !branches.some(branch => branch.label === 'Off the Beaten Path')));
  assert.ok(results.every(branches => branches.filter(branch => branch.event.reward).every(branch => !branch.skirmish)));
});

void test('building offerings rotate without losing Inn, Smith or Shop from the schedule', () => {
  const order = (attempt: number) => [1, 2, 3].map(stop => regionalService(road, buildAreaBattles(road, 'story-polish', stop, 0, v),
    { dailyKey: 'story-polish', stop, attempt, version: v })?.label);
  assert.deepEqual(order(0), order(0));
  assert.deepEqual([...order(0)].sort(), ['Blacksmith', 'Shop', 'Wayside Inn']);
  assert.ok(Array.from({ length: 20 }, (_, attempt) => order(attempt).join()).some(sequence => sequence !== order(0).join()));
});

void test('a named boss is entered only after its preparation camp; camp healing honors the run relic', () => {
  const stop = 7 * STOPS_PER_REGION + STOPS_PER_REGION;
  const battles = buildAreaBattles(capital, 'story-polish', stop, 0, v);
  const state = { ...createRun('story-polish', undefined, 0, 0, [], undefined, 1, undefined, false, v),
    stop, hp: 20, maxHp: 100, storyCurioRelics: ['coalOath'] as const };
  const entered = beginAreaBattle(state, { site: capital, stop: { kind: 'champion', site: capital, heroIds: [] }, battles, battle: 1, wave: 0 });
  assert.equal(entered.phase.kind, 'rest-site');
  const healed = runReducer(entered, { type: 'restSite', choice: 'rest' });
  assert.equal(healed.hp, 44);
  const battle = runReducer(healed, { type: 'restSite', choice: 'continue' });
  assert.equal(battle.phase.kind, 'combat');
  assert.ok(battle.phase.combat.heroes.some(hero => hero.heroId === 'lightLordMori'));
});

void test('all nine named Grand Angels are distinct bosses; Zeruel is playable without replacing Mikhael', () => {
  assert.equal(new Set(STORY_GRANDANGELS).size, 9);
  assert.ok(STORY_GRANDANGELS.every(id => getHero(id).tier === 'boss'));
  assert.deepEqual(STORY_ARCHANGELS, ['archangelUriel', 'archangelMikhael']);
  assert.equal(campaignRegionBoss(7, 52), 'archangelZeruel');
  assert.equal(campaignRegionBoss(7, v), 'lightLordMori');
  assert.equal(campaignRegionBoss(8, v), 'archangelMikhael');
  const city = (region: number) => conquestStops('story-polish', (region + 1) * STOPS_PER_REGION - 1, undefined, v);
  assert.ok(city(7).some(stop => stop.site?.cityBoss === 'archangelZeruel'));
  assert.ok(city(8).some(stop => stop.site?.cityBoss === 'grandangelSariel'));
  assert.ok(city(8).some(stop => stop.site?.cityBoss === 'grandangelApollyon'));
});

void test('unselected new Story starts with the improved Warrior deck; old saves keep the basic deck', () => {
  const run = (version: 52 | 53) => createRun('starter-polish', undefined, 0, 0, [], undefined, 1, undefined, false, version);
  assert.deepEqual(run(52).deck, starterDeck('Warrior', false));
  // v53 predates the 10-card cut, so it keeps the 11-card improved deck.
  assert.deepEqual(run(v).deck, starterDeck('Warrior', true, false));
  assert.equal(run(v).character.twoPointVigor, true);
});
