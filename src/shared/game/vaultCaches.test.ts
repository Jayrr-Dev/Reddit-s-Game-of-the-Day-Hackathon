import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAreaBattles, LATEST_CONQUEST_VERSION, ROLLED_MAIN_CURIO_CONQUEST_VERSION, VAULT_CACHE_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { regionalService } from './mapShops.ts';
import { createRun, optionsFor, runReducer, type RunState } from './run.ts';
import { secretUnlocked } from './secretEncounters.ts';
import { mainRouteVaultCache, opensFixedMainCache, VAULT_CACHE_ROOM, vaultKeyJustFound } from './vaultCaches.ts';

const key='vault-caches-check';
const initial=createRun(key,undefined,0,0,[],undefined,1,undefined,false,VAULT_CACHE_CONQUEST_VERSION);
const visit={type:'areaCamp',choice:'explore',room:VAULT_CACHE_ROOM,chooseReward:true} as const;

function camp(run:RunState, stop:number, option:number, first=false):RunState {
  const choice=optionsFor(run,stop)[option]!;
  const site=choice.site!;
  const battles=buildAreaBattles(site,key,stop,option,VAULT_CACHE_CONQUEST_VERSION);
  return {...run,stop,area:{site,stop:choice,battles,battle:first ? 0 : battles.length-1,wave:0},
    phase:{kind:'area-camp',explored:0}};
}
void test('either main path offers one final-battle cache per stop; third opens Gilded Vault', () => {
  for (const path of [[0,0,0],[0,1,1],[1,0,1],[1,1,0]]) {
    let run=initial;
    const early=camp(run,1,0,true);
    assert.ok(early.area!.battles.length>1);
    assert.equal(runReducer(early,visit),early);
    for (const [i,option] of path.entries()) {
      const after=camp(run,i+1,option);
      assert.equal(mainRouteVaultCache(after.area!.site,after.area!.battles,i+1,10)?.battle,after.area!.battle);
      const opened=runReducer(after,visit);
      assert.equal(opened.phase.kind,'area-camp');
      assert.equal(!!opened.phase.event?.vaultKey,i===2);
      assert.equal(opened.secretProgress?.vaultCacheStops?.length,i+1);
      assert.equal(runReducer(opened,visit),opened);
      run=runReducer(opened,{type:'roomReward',take:false});
      assert.equal(secretUnlocked(0,run.secretProgress,true),i===2);
    }
    const choices=optionsFor(run,4);
    const vault=choices.findIndex(choice=>choice.site?.secretBoss==='greed');
    assert.ok(vault>=0);
    assert.equal(choices[vault]?.site?.secretLocked,false);
    const arrived=runReducer({...run,stop:4,area:undefined,phase:{kind:'route',options:choices}},{type:'chooseStop',option:vault});
    assert.equal(arrived.area?.site.secretBoss,'greed');
  }
});
void test('other caches, repeated stops and legacy door clues do not grant a new Vault Key', () => {
  const one=camp(initial,1,0);
  const first=runReducer(one,visit);
  const again=runReducer(camp(first,1,1),visit);
  assert.deepEqual(again.secretProgress?.vaultCacheStops,[1]);
  assert.equal(secretUnlocked(0,{door:true,vaultCacheStops:[1,2]},true),false);
  assert.equal(secretUnlocked(0,{door:true},false),true);
  const late=camp(initial,4,0);
  assert.equal(runReducer(late,visit),late);
  const old={...one,conquestVersion:9 as const};
  assert.equal(runReducer(old,visit),old);
});
void test('from v77 the main-path Curio rolls a normal event but still counts toward the Vault Key', () => {
  const run={...camp(initial,1,0),conquestVersion:ROLLED_MAIN_CURIO_CONQUEST_VERSION as typeof ROLLED_MAIN_CURIO_CONQUEST_VERSION};
  const opened=runReducer(run,visit);
  assert.notEqual(opened.phase.kind==='area-camp' ? opened.phase.event?.title : undefined,'Card Cache');
  assert.deepEqual(opened.secretProgress?.vaultCacheStops,[1]);
});
void test('the main-path Curio closes once the battle\'s Shop, Inn or Blacksmith stop was visited (one-way map)', () => {
  const site: AreaSite = { name: 'Old Road', map: 'Wayside Road', kind: 'field', flavour: '' };
  const version = LATEST_CONQUEST_VERSION;
  const base = createRun(key, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  for (const stop of [1, 2, 3]) {
    const battles = buildAreaBattles(site, key, stop, 0, version);
    const service = regionalService(site, battles, { dailyKey: key, stop, attempt: 0, version });
    assert.ok(service?.room !== undefined, 'stop ' + stop + ' has a map service');
    const camp = (visited: number[]): RunState => ({ ...base, stop, phase: { kind: 'area-camp', explored: visited.length, visited },
      area: { site, stop: { kind: 'horde', site, heroIds: [] }, battle: battles.length - 1, wave: 0, battles } });
    const cache = { ...visit, eventLibrary: true, shopMap: true } as const;
    assert.notEqual(runReducer(camp([]), cache).phase, camp([]).phase, 'cache opens before the service');
    const passed = camp([service.room]);
    assert.equal(runReducer(passed, cache), passed, 'stop ' + stop + ': cache is behind the service');
  }
});
void test('an entered area freezes fork rules at v53, but the main-path Curio follows the run version', () => {
  const frozen={dailyKey:key,stop:1,attempt:0,version:53,rulesVersion:ROLLED_MAIN_CURIO_CONQUEST_VERSION};
  assert.equal(opensFixedMainCache(frozen,VAULT_CACHE_ROOM),false);
  assert.equal(opensFixedMainCache({...frozen,rulesVersion:76},VAULT_CACHE_ROOM),true);
  assert.equal(opensFixedMainCache({...frozen,rulesVersion:76},0),false);
});
void test('on Village Green maps the main-path Curio also closes once the service stop was visited', () => {
  const site: AreaSite = { kind: 'field', map: 'Village Green', name: 'Border Village', flavour: '' };
  const version = LATEST_CONQUEST_VERSION;
  const base = createRun(key, undefined, 0, 0, [], undefined, 1, undefined, false, version);
  const tested = [2, 3].flatMap(stop => {
    const battles = buildAreaBattles(site, key, stop, 0, version);
    const service = regionalService(site, battles, { dailyKey: key, stop, attempt: 0, version, authoredVillage: true });
    if (!battles.some(battle => battle.villageStage === 'patrol') || service?.room === undefined) return [];
    const camp = (visited: number[]): RunState => ({ ...base, stop, phase: { kind: 'area-camp', explored: visited.length, visited },
      area: { site, stop: { kind: 'horde', site, heroIds: [] }, battle: battles.length - 1, wave: 0, battles } });
    const cache = { ...visit, eventLibrary: true, shopMap: true } as const;
    assert.notEqual(runReducer(camp([]), cache).phase, camp([]).phase, 'cache opens from the patrol');
    const passed = camp([service.room]);
    assert.equal(runReducer(passed, cache), passed, 'stop ' + stop + ': cache is behind the service');
    return [stop];
  });
  assert.ok(tested.length > 0, 'a forward village with a service was checked');
});

void test('rolled main Curio runs announce the Vault Key on the visit that completes it', () => {
  const rolled = ROLLED_MAIN_CURIO_CONQUEST_VERSION;
  const at = (stops: number[], conquestVersion = rolled) => ({ conquestVersion, secretProgress: { vaultCacheStops: stops } });
  assert.equal(vaultKeyJustFound(at([1, 2]), at([1, 2, 3])), true);
  assert.equal(vaultKeyJustFound(at([1]), at([1, 2])), false);
  assert.equal(vaultKeyJustFound(at([1, 2, 3]), at([1, 2, 3])), false);
  // Fixed Card Cache runs already show the key inside the cache scene.
  assert.equal(vaultKeyJustFound(at([1, 2], rolled - 1), at([1, 2, 3], rolled - 1)), false);
});
