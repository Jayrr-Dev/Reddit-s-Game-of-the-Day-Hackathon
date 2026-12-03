
import assert from 'node:assert/strict';
import test from 'node:test';
import { drawCurioEvent, EVENT_LIBRARY, LEGACY_CURIO_EVENTS, recordCurioEvent } from './eventLibrary.ts';
import { CURIO_COOLDOWN_CONQUEST_VERSION, BLACK_NOTE_CONQUEST_VERSION, BASE_UNIT_STATS_CONQUEST_VERSION, buildAreaBattles, EVENT_RARITY_CONQUEST_VERSION, MAP_VISITS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { BLACKSMITH_EVENT_CONQUEST_VERSION, conquestStops, HOLLOW_WATCH_CONQUEST_VERSION, REGIONAL_MOVES_CONQUEST_VERSION } from './conquestAreas.ts';
import { CENTER_OUTDOOR_CURIO } from './roadsideCurios.ts';
import { stopSeed } from './kingdom.ts';
import { nextFloat, nextInt } from './rng.ts';
import { REST_AMBUSH_PERCENT } from './restSites.ts';
import { createRun, runReducer, type RunState } from './run.ts';

void test('Her Grave is retired from the event library and current Story routes', () => {
  assert.ok(EVENT_LIBRARY.every(event => event.id !== 'grave'));
  for (let stop = 1; stop <= 100; stop++) {
    assert.ok(conquestStops('retired-grave', stop, undefined, REGIONAL_MOVES_CONQUEST_VERSION).every(event => event.kind !== 'grave'));
  }
});

const site = (name: string): AreaSite => ({name,map:name,kind:'field',flavour:''});

void test('curios draw every eligible event once before repeating', () => {
  const context = {site:site('River Bridge'), regionName:'Gilded Lowlands'};
  const expected = LEGACY_CURIO_EVENTS.filter(event => event.curio && (!event.curio.terrain || event.curio.terrain === 'bridge'));
  let seen: readonly string[] = [];
  for (let index = 0; index < expected.length; index++) {
    const event = drawCurioEvent(context,seen,2 + index);
    assert.ok(!seen.includes(event.id));
    assert.deepEqual(event.room,expected.find(entry => entry.id === event.id)?.curio?.room);
    seen = recordCurioEvent(seen,event.id);
  }
  assert.deepEqual(new Set(seen),new Set(expected.map(event => event.id)));
  const repeated = drawCurioEvent(context,seen,2);
  assert.ok(seen.includes(repeated.id));
  assert.equal(recordCurioEvent(seen,repeated.id),seen);
});

void test('new-run Curio cooldown never repeats seen events, even after pool exhaustion or region change', () => {
  const context = { site: site('River Bridge'), regionName: 'Gilded Lowlands', version: CURIO_COOLDOWN_CONQUEST_VERSION } as const;
  const seen = LEGACY_CURIO_EVENTS.filter(event => event.curio).map(event => event.id);
  const curatedSeen = EVENT_LIBRARY.filter(event => event.curio).map(event => event.id);
  for (const weightedRarity of [true, undefined] as const) {
    const base = { ...context, ...(weightedRarity && { weightedRarity }) };
    for (let seed = 0; seed < 24; seed++) {
      assert.equal(drawCurioEvent(base, seen, seed, false), undefined);
      assert.equal(drawCurioEvent({ ...base, site: site('Mountain Pass'), fromRest: true }, seen, seed, false), undefined);
      assert.equal(drawCurioEvent({ ...base, site: site('Mountain Pass'), regionName: 'Glacier March' }, curatedSeen, seed, true), undefined);
      assert.ok(drawCurioEvent({ ...base, version: BLACK_NOTE_CONQUEST_VERSION }, seen, seed, false));
    }
  }
});

void test('scope changes unlock unseen terrain entries without replaying global events first', () => {
  const old = LEGACY_CURIO_EVENTS.filter(event => event.curio && (!event.curio.terrain || event.curio.terrain === 'bridge')).map(event => event.id);
  const eligible = drawCurioEvent({site:site('Mountain Pass')},old,121);
  assert.equal(eligible.room.title,'Wayfarer Shrine');
});

void test('authored buildings, the Vault Key cache and triggered events never enter the random pool', () => {
  assert.equal(EVENT_LIBRARY.find(event => event.id === 'village-0')?.title,'Wayside Inn');
  assert.equal(EVENT_LIBRARY.find(event => event.id === 'village-0')?.curio,undefined);
  assert.equal(EVENT_LIBRARY.find(event => event.id === 'vault-cache')?.curio,undefined);
  assert.ok(EVENT_LIBRARY.filter(event => event.type === 'Triggered').every(event => !event.curio));
});


// Exercise the same explicit room action sent by the map.
void test('a v13 Curio preserves run coverage and yields the unseen bridge encounter; old saves stay fixed', () => {
  const bridge = site('River Bridge');
  const start = createRun('curio-run-test',undefined,0,0,[],undefined,1,undefined,false,MAP_VISITS_CONQUEST_VERSION);
  const seen = LEGACY_CURIO_EVENTS.filter(event => event.curio && !event.curio.terrain).map(event => event.id);
  const battles = buildAreaBattles(bridge,start.dailyKey,1,0,MAP_VISITS_CONQUEST_VERSION);
  const camp: RunState = { ...start, hp: 30, curioEventsSeen: seen, phase: {kind:'area-camp',explored:0},
    area: {site:bridge,stop:{kind:'horde',heroIds:[],site:bridge},battles,battle:battles.length - 1,wave:0} };
  const visit = {type:'areaCamp',choice:'explore',room:CENTER_OUTDOOR_CURIO,chooseReward:true} as const;
  const v13 = runReducer(camp,visit);
  assert.equal(v13.phase.kind,'area-camp');
  assert.equal(v13.phase.event?.title,'River Shrine');
  assert.ok(v13.hp > camp.hp);
  assert.ok(v13.curioEventsSeen?.includes('Bridge-roadside-43'));
  assert.equal(runReducer(v13,visit),v13);
  const legacy = runReducer({...camp,conquestVersion:12},visit);
  assert.equal(legacy.curioEventsSeen,seen);
  assert.equal(legacy.hp,v13.hp);
  const currentClient = runReducer({...camp,conquestVersion:12},{...visit,eventLibrary:true});
  assert.deepEqual(currentClient.curioEventsSeen,v13.curioEventsSeen);
});

void test('draft placeholders and individual Pandora outcomes are not new Curio encounters', () => {
  assert.ok(EVENT_LIBRARY.some(event => event.id === 'hell-artifacts'));
  assert.ok(EVENT_LIBRARY.some(event => event.id === 'vault-cache'));
  assert.ok(EVENT_LIBRARY.some(event => event.id === 'pandora'));
  assert.ok(EVENT_LIBRARY.every(event => !/^(room-|hidden-|pandora-)/.test(event.id)));
  assert.equal(drawCurioEvent({ site: site('River Bridge') }, [], 17, true), undefined);
  assert.ok(drawCurioEvent({ site: site('River Bridge') }, [], 17));
  const bridge = site('River Bridge');
  const start = createRun('curio-clean-test', undefined, 0, 0, [], undefined, 1, undefined, false, MAP_VISITS_CONQUEST_VERSION);
  const battles = buildAreaBattles(bridge, start.dailyKey, 1, 0, MAP_VISITS_CONQUEST_VERSION);
  const camp: RunState = { ...start, stop: 12, foundHexBox: true, hp: 20, phase: { kind: 'area-camp', explored: 0 },
    area: { site: bridge, stop: { kind: 'horde', heroIds: [], site: bridge }, battles, battle: battles.length - 1, wave: 0 } };
  const visit = { type: 'areaCamp', choice: 'explore', room: CENTER_OUTDOOR_CURIO, chooseReward: true, eventLibrary: true, curatedEvents: true } as const;
  const next = runReducer(camp, visit);
  assert.equal(next.phase.kind, 'area-camp');
  assert.equal(next.phase.event?.title, 'Nothing found');
  assert.equal(next.hp, camp.hp);
  assert.equal(next.curioEventsSeen, undefined);
});

void test('Ice Benny is offered exactly once in either opening region, not at an Inn', () => {
  const bridge = site('River Bridge');
  const glacier = { site: bridge, regionName: 'Glacier March' };
  const event = drawCurioEvent(glacier, [], 33, true);
  assert.equal(event?.id, 'frostbound-benny');
  assert.equal(event.room.fixedCard, 'iceBenny');
  assert.equal(drawCurioEvent(glacier, [event.id], 34, true), undefined);
  assert.equal(drawCurioEvent({ ...glacier, fromRest: true }, [], 33, true), undefined);
  const lowlands = { ...glacier, regionName: 'Gilded Lowlands' };
  const well = drawCurioEvent(lowlands, [], 33, true);
  assert.equal(well?.id, event.id);
  assert.equal(well.room.scene, 'benny-in-the-well');
  assert.equal(well.room.fixedCard, 'iceBenny');
  assert.match(well.room.detail, /bucket knocks/);
  assert.equal(event.room.scene, 'frostbound-benny');
  assert.equal(drawCurioEvent(lowlands, [event.id], 33, true), undefined);
  const start = createRun('curio-benny-test', undefined, 0, 0, [], undefined, 1, undefined, false, MAP_VISITS_CONQUEST_VERSION);
  for (const stop of [1, 6]) {
    const battles = buildAreaBattles(bridge, start.dailyKey, stop, 0, MAP_VISITS_CONQUEST_VERSION);
    const camp: RunState = { ...start, stop, phase: { kind:'area-camp', explored:0 },
      area: { site: bridge, stop: {kind:'horde', heroIds:[], site:bridge}, battles, battle:battles.length-1, wave:0 } };
    const offered = runReducer(camp, { type:'areaCamp', choice:'explore', room:CENTER_OUTDOOR_CURIO, chooseReward:true, eventLibrary:true, curatedEvents:true });
    assert.equal(offered.phase.kind, 'area-camp');
    assert.equal(offered.phase.event?.cardOffer, 'iceBenny');
    assert.equal(offered.phase.event.scene, stop === 1 ? 'benny-in-the-well' : 'frostbound-benny');
    assert.equal(offered.deck.includes('iceBenny'), false);
    assert.equal(runReducer(offered, { type:'roomReward', take:true }).deck.at(-1), 'iceBenny');
    assert.equal(runReducer(offered, { type:'roomReward', take:false }).deck.includes('iceBenny'), false);
  }
});

void test('Hollow Watch is an Epic Glacier March Curio, once per run and never in older replays', () => {
  const bridge = site('River Bridge');
  const version = HOLLOW_WATCH_CONQUEST_VERSION;
  const context = { site: bridge, regionName: 'Glacier March', weightedRarity: true, version } as const;
  const entry = EVENT_LIBRARY.find(event => event.id === 'hollow-watch');
  assert.equal(entry?.rarity, 'Epic');
  assert.equal(entry.curio?.room.fixedCard, 'iceGolem');
  const seed = Array.from({ length: 256 }, (_, i) => i)
    .find(i => drawCurioEvent(context, ['frostbound-benny'], i, true)?.id === 'hollow-watch');
  assert.notEqual(seed, undefined);
  assert.equal(drawCurioEvent(context, ['frostbound-benny', 'hollow-watch'], seed!, true), undefined);
  assert.equal(drawCurioEvent({ ...context, fromRest: true }, [], seed!, true), undefined);
  assert.equal(drawCurioEvent({ ...context, regionName: 'Veiled Wilds' }, [], seed!, true), undefined);
  assert.equal(drawCurioEvent({ ...context, version: BLACKSMITH_EVENT_CONQUEST_VERSION }, ['frostbound-benny'], seed!, true), undefined);

  const visit = { type: 'areaCamp', choice: 'explore', room: CENTER_OUTDOOR_CURIO, chooseReward: true,
    eventLibrary: true, curatedEvents: true } as const;
  const stop = 6;
  let visited: RunState | undefined;
  for (let i = 0; i < 256; i++) {
    const start = createRun('hollow-watch-' + i, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const battles = buildAreaBattles(bridge, start.dailyKey, stop, 0, version);
    const camp: RunState = { ...start, stop, foundHexBox: true, curioEventsSeen: ['frostbound-benny'],
      phase: { kind: 'area-camp', explored: 0 },
      area: { site: bridge, stop: { kind: 'horde', heroIds: [], site: bridge }, battles, battle: battles.length - 1, wave: 0 } };
    const result = runReducer(camp, visit);
    if (result.phase.kind === 'area-camp' && result.phase.event?.cardOffer === 'iceGolem') {
      assert.deepEqual(runReducer(camp, visit), result);
      assert.deepEqual(result.curioEventsSeen, ['frostbound-benny', 'hollow-watch']);
      visited = result;
      break;
    }
  }
  assert.ok(visited);
  assert.equal(visited.deck.includes('iceGolem'), false);
  assert.equal(runReducer(visited, { type: 'roomReward', take: true }).deck.at(-1), 'iceGolem');
  assert.equal(runReducer(visited, { type: 'roomReward', take: false }).deck.includes('iceGolem'), false);
});

void test('seeded weighted Curios honor eligible rarity, region, source and once-only', () => {
  const context = { site: site('River Bridge'), regionName: 'Gilded Lowlands', weightedRarity: true } as const;
  let offered = 0;
  for (let seed = 0; seed < 200; seed++) {
    const result = drawCurioEvent(context, [], seed, true);
    assert.deepEqual(result, drawCurioEvent(context, [], seed, true));
    if (nextFloat(seed)[0] < .58) assert.equal(result, undefined);
    else {
      assert.equal(result?.id, 'frostbound-benny');
      assert.equal(result.room.fixedCard, 'iceBenny');
      offered++;
    }
    assert.equal(drawCurioEvent(context, ['frostbound-benny'], seed, true), undefined);
    assert.equal(drawCurioEvent({ ...context, fromRest: true }, [], seed, true), undefined);
    assert.equal(drawCurioEvent({ ...context, regionName: 'World Summit' }, [], seed, true), undefined);
  }
  assert.ok(offered > 0 && offered < 200);
});

void test('area camp uses rarity only for newly issued v25 Story runs', () => {
  const bridge = site('River Bridge');
  const visit = { type: 'areaCamp', choice: 'explore', room: CENTER_OUTDOOR_CURIO, chooseReward: true,
    eventLibrary: true, curatedEvents: true } as const;
  let skips = 0;
  let discoveries = 0;
  for (let i = 0; i < 32; i++) {
    const start = createRun('curio-version-' + i, undefined, 0, 0, [], undefined, 1, undefined, false, BASE_UNIT_STATS_CONQUEST_VERSION);
    const battles = buildAreaBattles(bridge, start.dailyKey, 1, 0, BASE_UNIT_STATS_CONQUEST_VERSION);
    const camp: RunState = { ...start, foundHexBox: true, phase: { kind: 'area-camp', explored: 0 },
      area: { site: bridge, stop: { kind: 'horde', heroIds: [], site: bridge }, battles, battle: battles.length - 1, wave: 0 } };
    const old = runReducer(camp, visit);
    assert.equal(old.phase.kind, 'area-camp');
    assert.equal(old.phase.event?.cardOffer, 'iceBenny');
    const current: RunState = { ...camp, conquestVersion: EVENT_RARITY_CONQUEST_VERSION };
    const result = runReducer(current, visit);
    assert.deepEqual(result, runReducer(current, visit));
    assert.equal(result.phase.kind, 'area-camp');
    if (result.phase.event?.cardOffer) {
      assert.equal(result.phase.event.cardOffer, 'iceBenny');
      discoveries++;
    } else {
      assert.equal(result.phase.event?.title, 'Nothing found');
      assert.equal(result.curioEventsSeen, undefined);
      skips++;
    }
  }
  assert.ok(skips > 0 && discoveries > 0);
});

void test('rest exploration keeps fixed ambush separate and does not roll Curio-only Benny', () => {
  const bridge = site('River Bridge');
  for (let i = 0; i < 32; i++) {
    const previewKey = 'rest-version-' + i;
    const version = EVENT_RARITY_CONQUEST_VERSION;
    const start = createRun(previewKey, undefined, 0, 0, [], undefined, 1, undefined, false, version);
    const battles = buildAreaBattles(bridge, previewKey, 1, 0, version);
    const rest: RunState = { ...start, phase: { kind: 'rest-site', style: 'campfire' },
      area: { site: bridge, stop: { kind: 'horde', heroIds: [], site: bridge }, battles, battle: 0, wave: 0 } };
    const [risk, eventSeed] = nextInt(stopSeed(previewKey, 'rest-site:River Bridge:0:boss', 1), 100);
    const curated = runReducer(rest, { type: 'restSite', choice: 'explore', curatedEvents: true });
    if (risk < REST_AMBUSH_PERCENT) {
      assert.notEqual(curated.phase.kind, 'rest-site');
      assert.equal(curated.area?.restAmbush?.phase.outcome?.title, 'Ambush survived');
      continue;
    }
    assert.equal(curated.phase.kind, 'rest-site');
    assert.equal(curated.phase.outcome?.title, 'Nothing found');
    const weightedLegacy = drawCurioEvent({ site: bridge, fromRest: true, weightedRarity: true }, [], eventSeed)?.room;
    const legacy = runReducer(rest, { type: 'restSite', choice: 'explore' });
    assert.equal(legacy.phase.kind, 'rest-site');
    assert.equal(legacy.phase.outcome?.title, weightedLegacy?.title ?? 'Nothing found');
    const old = runReducer({ ...rest, conquestVersion: BASE_UNIT_STATS_CONQUEST_VERSION }, { type: 'restSite', choice: 'explore' });
    assert.equal(old.phase.kind, 'rest-site');
    assert.equal(old.phase.outcome?.title, drawCurioEvent({ site: bridge, fromRest: true }, [], eventSeed).room.title);
  }
});
