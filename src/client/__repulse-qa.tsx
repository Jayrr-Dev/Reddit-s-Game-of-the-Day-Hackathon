import { useState } from 'react';
import { CombatView } from './components/game/CombatView';
import { mountApp } from './lib/mountApp';
import { createRun, runReducer, type RunState } from '../shared/game/run';
import { startCombat } from '../shared/game/combat';
import { LATEST_CONQUEST_VERSION } from '../shared/game/conquestAreas';
const ids = ['archer','shieldmaiden'] as const;
const deck = ['repulse'] as const;
const start = startCombat({hp:60,maxHp:60,deck:[...deck],heroIds:[...ids],might:1,seed:7,formation:'home'});
const base = createRun('2026-12-06',undefined,0,0,[],undefined,1,undefined,false,LATEST_CONQUEST_VERSION);
const initial:RunState={
  ...base,phase:{kind:'combat',stop:{kind:'horde',heroIds:[...ids]},combat:{...start,hand:[...deck],heroes:start.heroes.map(h=>h.heroId==='archer'
    ? {...h,row:'horizon',col:0,hp:1,maxHp:22} : {...h,row:'front',col:2,hp:20,maxHp:20})}}
};
function Review(){
  const [run,setRun]=useState(initial);
  const combat=run.phase.kind==='combat'?run.phase.combat:null;
  return combat?<CombatView combat={combat} character={run.character} deck={deck} onAction={action=>setRun(state=>runReducer(state,action))}
    terrainIndex={0} where="Repulse targeting review" score={0} manualTurns musicMuted />:null;
}
mountApp(<Review/>);
