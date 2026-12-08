import { buildAreaBattles,conquestStops,LATEST_CONQUEST_VERSION,STORY_POLISH_CONQUEST_VERSION } from './src/shared/game/conquestAreas.ts';
import { areaMapNodes } from './src/shared/game/areaMap.ts';
import { branchMapNodes } from './src/shared/game/areaBranches.ts';
import { withLaneGuards } from './src/shared/game/laneGuards.ts';
import { roadsideCurios } from './src/shared/game/roadsideCurios.ts';
import { outdoorRouteLayout } from './src/shared/game/outdoorRouteLayout.ts';
import { mainRouteVaultCache } from './src/shared/game/vaultCaches.ts';
import { CAMPFIRE_ROOM, sharedRestBattle } from './src/shared/game/restSites.ts';
for(let stop=1;stop<=10;stop++) for(const [option,entry] of conquestStops('2026-12-06', stop, undefined, LATEST_CONQUEST_VERSION).entries()){
 if(!entry.site||entry.site.kind!=='field') continue;
 const site=entry.site,v=STORY_POLISH_CONQUEST_VERSION;
 const seed={dailyKey:'2026-12-06',stop,attempt:0,version:v,rulesVersion:LATEST_CONQUEST_VERSION};
 const battles=buildAreaBattles(site,seed.dailyKey,stop,option,LATEST_CONQUEST_VERSION);
 const cache=mainRouteVaultCache(site,battles,stop,v), rest=sharedRestBattle(site,battles);
 const generated=withLaneGuards([...branchMapNodes(areaMapNodes(site,battles,true),site,battles,seed),...roadsideCurios(site,battles,v),...(cache?[cache]:[]),...(rest===undefined?[]:[{id:'trail-campfire', label:'Rest Site', battle:rest, kind:'curio',room:CAMPFIRE_ROOM,x:50,y:29}])],site,battles,seed);
 const {nodes}=outdoorRouteLayout(generated,site.map==='River Bridge');
 console.log(stop,option,site.name,nodes.filter(n=>n.kind==='skirmish').map(n=>[n.room,n.label,Math.round(n.y),n.battle]));
}

