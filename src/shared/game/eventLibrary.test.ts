
import assert from 'node:assert/strict';
import test from 'node:test';
import { drawCurioEvent, EVENT_LIBRARY, LEGACY_CURIO_EVENTS, recordCurioEvent } from './eventLibrary.ts';
import { buildAreaBattles, MAP_VISITS_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { conquestStops, REGIONAL_MOVES_CONQUEST_VERSION } from './conquestAreas.ts';
import { CENTER_OUTDOOR_CURIO } from './roadsideCurios.ts';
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
  assert.match(drawCurioEvent(lowlands, [], 33, true)?.room.detail ?? '', /crate bound south/);
  assert.equal(drawCurioEvent(lowlands, [event.id], 33, true), undefined);
  const start = createRun('curio-benny-test', undefined, 0, 0, [], undefined, 1, undefined, false, MAP_VISITS_CONQUEST_VERSION);
  for (const stop of [1, 6]) {
    const battles = buildAreaBattles(bridge, start.dailyKey, stop, 0, MAP_VISITS_CONQUEST_VERSION);
    const camp: RunState = { ...start, stop, phase: { kind:'area-camp', explored:0 },
      area: { site: bridge, stop: {kind:'horde', heroIds:[], site:bridge}, battles, battle:battles.length-1, wave:0 } };
    const offered = runReducer(camp, { type:'areaCamp', choice:'explore', room:CENTER_OUTDOOR_CURIO, chooseReward:true, eventLibrary:true, curatedEvents:true });
    assert.equal(offered.phase.kind, 'area-camp');
    assert.equal(offered.phase.event?.cardOffer, 'iceBenny');
    assert.equal(offered.deck.includes('iceBenny'), false);
    assert.equal(runReducer(offered, { type:'roomReward', take:true }).deck.at(-1), 'iceBenny');
    assert.equal(runReducer(offered, { type:'roomReward', take:false }).deck.includes('iceBenny'), false);
  }
});
