import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaMapNodes, areaVisitCount, type AreaPoint } from './areaMap.ts';
import { areaBranches, branchMapNodes } from './areaBranches.ts';
import { buildAreaBattles, LATEST_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { createRun, runReducer, type RunState } from './run.ts';
import { villagePatrolPreview, villageRouteHighlights, villageRouteLayout } from './villageRouteMap.ts';

const site: AreaSite = {kind:'field', map:'Village Green', name:'Border Village', flavour:''};
const day = 'village-routes';
void test('new villages have two real encounters without adding waves or changing issued runs', () => {
  const old = buildAreaBattles(site, day, 1, 0, 8);
  const battles = buildAreaBattles(site, day, 1, 0, 9);
  assert.equal(old.length, 1);
  assert.deepEqual(battles.map(battle => battle.villageStage), ['approach','patrol']);
  assert.ok(battles.every(battle => battle.waves.length > 0));
  assert.deepEqual(battles.flatMap(battle => battle.waves), old[0]!.waves);
  assert.equal(areaVisitCount(site,battles[1]!),0);
  assert.equal(areaBranches(site,battles[1]!,1,{dailyKey:day,stop:1,attempt:0,version:9}).length,0);
  const initial = createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, 9);
  const camp: RunState = {...initial, area:{site, stop:{...({} as NonNullable<RunState['area']>['stop']),site}, battles, battle:0, wave:0}, phase:{kind:'area-camp',explored:0}};
  assert.equal(runReducer(camp,{type:'areaCamp',choice:'continue'}),camp);
  assert.equal(runReducer(camp,{type:'areaCamp',choice:'explore',room:3}),camp);
  const inn = runReducer(camp,{type:'areaCamp',choice:'explore',room:0});
  assert.equal(inn.phase.kind,'area-camp');
  assert.equal(runReducer(inn,{type:'areaCamp',choice:'continue'}),inn);
  assert.equal(runReducer(inn,{type:'areaCamp',choice:'explore',room:1}),inn);
  assert.equal(runReducer(inn,{type:'areaCamp',choice:'explore',room:4}),inn);
  const skirmish = runReducer(inn,{type:'areaCamp',choice:'explore',room:3});
  assert.equal(skirmish.phase.kind,'combat');
  assert.equal(skirmish.area?.branchCombat?.room,3);
  const smithy = runReducer(camp,{type:'areaCamp',choice:'explore',room:1});
  const patrol = runReducer(smithy,{type:'areaCamp',choice:'continue'});
  assert.equal(patrol.phase.kind,'combat');
  assert.equal(patrol.area?.battle,1);
  const after: RunState = {...camp,area:{...camp.area!,battle:1}};
  assert.equal(runReducer(after,{type:'areaCamp',choice:'explore',room:0}),after);
  assert.equal(runReducer(after,{type:'areaCamp',choice:'continue'}).stop,2);
});
void test('a found card is not added until accepted; skipping cannot be replayed to take it', () => {
  const battles = buildAreaBattles(site, day, 1, 0, 9);
  const initial = createRun(day, undefined, 0, 0, [], undefined, 1, undefined, false, 9);
  const camp: RunState = {...initial, area:{site, stop:{...({} as NonNullable<RunState['area']>['stop']),site}, battles, battle:0, wave:0}, phase:{kind:'area-camp',explored:0}};
  const offer = runReducer(camp,{type:'areaCamp',choice:'explore',room:1,chooseReward:true});
  assert.equal(offer.phase.kind,'area-camp');
  assert.ok(offer.phase.event?.cardOffer);
  assert.deepEqual(offer.deck,camp.deck);
  assert.equal(runReducer(offer,{type:'areaCamp',choice:'continue'}),offer);
  const declined = runReducer(offer,{type:'roomReward',take:false});
  assert.deepEqual(declined.deck,camp.deck);
  assert.equal(runReducer(declined,{type:'roomReward',take:true}),declined);
  const accepted = runReducer(offer,{type:'roomReward',take:true});
  assert.equal(accepted.deck.at(-1),offer.phase.event.cardOffer);
  assert.equal(accepted.deck.length,camp.deck.length+1);
  assert.equal(runReducer(accepted,{type:'roomReward',take:true}),accepted);
});

function orientation(a: AreaPoint,b: AreaPoint,c: AreaPoint) {
  return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
}
void test('a village diagram has one connected fork and no crossing paths', () => {
  for (const dailyKey of [day,'second','third']) {
    const battles = buildAreaBattles(site,dailyKey,1,0,9);
    const nodes = branchMapNodes(areaMapNodes(site,battles),site,battles,{dailyKey,stop:1,attempt:0,version:9});
    assert.deepEqual(nodes.filter(n=>n.kind==='battle').map(n=>n.label), ['Gate Watch','Village Patrol']);
    const {edges} = villageRouteLayout(nodes);
    assert.equal(edges.filter(e=>e.fork!==undefined).length,6);
    assert.equal(edges.filter(e=>e.to.y===6).length,1);
    for (const [index,a] of edges.entries()) for (const b of edges.slice(index+1)) {
      assert.ok(!(orientation(a.from,a.to,b.from)*orientation(a.from,a.to,b.to)<0 &&
        orientation(b.from,b.to,a.from)*orientation(b.from,b.to,a.to)<0), a.id+' crosses '+b.id);
    }
  }
});

void test('selecting a village stop highlights only its incoming road', () => {
  const battles = buildAreaBattles(site,day,1,0,9);
  const input = branchMapNodes(areaMapNodes(site,battles),site,battles,{dailyKey:day,stop:1,attempt:0,version:9});
  const {nodes,edges} = villageRouteLayout(input);
  const curio = nodes.find(node => node.kind === 'curio' && node.x > 50)!;
  const skirmish = nodes.find(node => node.kind === 'skirmish' && node.room === curio.room)!;
  const patrol = nodes.find(node => node.kind === 'battle' && node.battle === 1)!;
  const visited = nodes.map(node => node.id === curio.id ? {...node,visited:true} : node);
  assert.deepEqual([...villageRouteHighlights(edges,nodes,skirmish)], [skirmish.id]);
  assert.deepEqual([...villageRouteHighlights(edges,nodes,curio)], [curio.id]);
  assert.deepEqual([...villageRouteHighlights(edges,visited,patrol)], [curio.id + '-merge']);
  assert.deepEqual([...villageRouteHighlights(edges,visited)], [curio.id]);
});

void test('the displayed village patrol follows the seeded fight and keeps the route identity', () => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 24; seed++) {
    const battles = buildAreaBattles(site, 'village-preview-' + seed, 1, 0, LATEST_CONQUEST_VERSION);
    const nodes = areaMapNodes(site, battles);
    const gate = nodes.find(node => node.id === 'battle-0')!;
    const patrol = nodes.find(node => node.id === 'battle-1')!;
    assert.equal(villagePatrolPreview(gate, battles[0]), undefined);
    assert.equal(villagePatrolPreview({ ...patrol, kind: 'curio' }, battles[1]), undefined);
    const view = villagePatrolPreview(patrol, battles[1])!;
    assert.equal(view.name, battles[1]!.waves[0]!.name);
    assert.equal(view.format, 'Skirmish');
    assert.equal(view.waves, 1);
    assert.equal(patrol.label, 'Village Patrol');
    seen.add(view.name);
  }
  assert.ok(seen.size > 1, 'different seeds show different scenario names');
});
