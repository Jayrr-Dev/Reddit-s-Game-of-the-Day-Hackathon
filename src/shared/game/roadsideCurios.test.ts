import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAreaBattles, type AreaSite } from './conquestAreas.ts';
import { roadsideCurios } from './roadsideCurios.ts';
import { createRun, runReducer, type RunState } from './run.ts';

const site: AreaSite = { name:"King's Road", map:"King's Road", kind:'field', flavour:'' };
const seed='road-curio-check';

void test('roadside curios use spare slots without changing old routes or requiring a detour', () => {
  const initial = createRun(seed,undefined,0,0,[],undefined,1,undefined,false,9);
  const battles = buildAreaBattles(site,seed,1,0,9);
  const camp:RunState={...initial,hp:30,area:{site,stop:{kind:'horde',heroIds:[],site},battles,battle:0,wave:0},
    phase:{kind:'area-camp',explored:0}};
  assert.equal(roadsideCurios(site,battles,8).length,0);
  const [cairn,tollhouse]=roadsideCurios(site,battles,9);
  assert.ok(cairn && tollhouse);
  const heal={type:'areaCamp',choice:'explore',room:cairn.room!,chooseReward:true} as const;
  const take={type:'areaCamp',choice:'explore',room:tollhouse.room!,chooseReward:true} as const;
  assert.equal(runReducer(camp,{type:'areaCamp',choice:'continue'}).stop,2);
  assert.equal(runReducer(camp,{choice:'explore',room:cairn.room!,type:'areaCamp'}),camp);
  const next=runReducer(camp,heal);
  assert.equal(next.phase.kind,'area-camp');
  assert.equal(next.phase.event?.title,'Pilgrim Cairn');
  assert.ok(next.hp>camp.hp);
  assert.equal(runReducer(next,heal),next);
  const reward=runReducer(next,take);
  assert.equal(reward.phase.kind,'area-camp');
  assert.equal(reward.phase.event?.title,'Abandoned Tollhouse');
  assert.ok(reward.phase.event?.cardOffer);
  assert.deepEqual(reward.deck,camp.deck);
  const declined=runReducer(reward,{type:'roomReward',take:false});
  assert.equal(runReducer(declined,take),declined);
  assert.equal(runReducer(declined,{type:'areaCamp',choice:'continue'}).stop,2);
});
