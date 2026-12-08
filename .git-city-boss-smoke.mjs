import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createRun, runReducer, isRunOver } from './src/shared/game/run.ts';
import { traitNodeIds, traitNodeArms, trainingRingProgress } from './src/shared/game/character.ts';
import { starterDeck } from './src/shared/game/starters.ts';
import { autoTargets, canPlayCard, targetsFor } from './src/shared/game/combat.ts';
import { botAction } from './src/shared/game/testBot.ts';
import { bossRecoveryDeck } from './src/shared/game/bossRecovery.ts';
const baseURL='http://127.0.0.1:5292';
const init=await fetch(baseURL+'/api/init').then(r=>r.json());
const post=(route,body)=>fetch(baseURL+route,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json());
const start=await post('/api/run/start',{starter:'Mage',bringCards:['arcaneCascade']});
const profile=start.profile;
assert.ok(profile);
const day=init.dailyKey;
const initialRings=trainingRingProgress();
let state=createRun(day,initialRings,0,profile.wins,profile.shopRings,profile.pandoraEffect,profile.cardRules,profile.carriedCards,false,profile.conquestVersion,0,false,profile.bonusXp??0,[],true,false,profile.id,profile.startingTomes,profile.startingCapacity);
const actions=[];
function act(action) {
 const next=runReducer(state,action);
 if(next===state) return false;
 state=next; actions.push(action); return true;
}
act({type:'starterDeck',name:'Mage',cards:starterDeck('Mage'),favorStarter:true});
for(const trait of ['vigor','strength','dexterity','intelligence']) {
 const arms=traitNodeArms(trait);
 act({type:'setTraitNode',trait,node:1,owned:true});
 for(const node of [...arms.left,...arms.right]) act({type:'setTraitNode',trait,node,owned:true});
}
for(let count=0;count<11000 && !isRunOver(state);count++){
 const phase=state.phase;
 if(phase.kind==='route'){
  const index=phase.options.findIndex(entry=>state.wonRecoveryBoss ? entry.site?.kind==='capital' : !!entry.site?.cityBoss);
  const through=phase.options.findIndex(entry=>entry.site?.kind==='field'&&!entry.site.map.includes('Village')); if(!act({type:'chooseStop',option:index<0?Math.max(0,through):index})) throw new Error('route stuck '+state.stop);
 } else if(phase.kind==='combat'){
  if(state.area?.wavePending){act({type:'nextBattleWave'});continue;}
  if(state.wonRecoveryBoss) {
   act({type:'endTurn'}); continue;
  }
  const hp=phase.combat.heroes.reduce((s,h)=>s+h.hp,0);
  const damage=[];
  for(let i=0;i<phase.combat.hand.length;i++){
   if(!canPlayCard(phase.combat,i)) continue;
   const card=phase.combat.hand[i];
   const targets=targetsFor(phase.combat,card);
   const all=autoTargets(phase.combat,i);
   for(const uid of targets.length?targets.map(u=>u.uid):[0]){
    const action={type:'playCard',handIndex:i,targetUid:uid,...(all.length>1?{targetUids:all}:{})};
    const result=runReducer(state,action);
    if(result===state) continue;
    const after=result.phase.kind==='combat'?result.phase.combat:undefined;
    const hit=hp-(after?.heroes.reduce((s,h)=>s+h.hp,0)??0);
    const healed=(after?.player.hp??phase.combat.player.hp)-phase.combat.player.hp;
    const guard=(after?.player.guard??phase.combat.player.guard)-phase.combat.player.guard;
    const priority=(after?.player.hp??state.hp)<state.maxHp*.3 ? .6 : .1;
    damage.push({action,weight:hit+healed*priority+guard*.025});
   }
  }
  damage.sort((a,b)=>b.weight-a.weight);
  if(damage[0]?.weight>0) act(damage[0].action); else {
   const chosen=botAction(state);
   if(!act(chosen)) act({type:'endTurn'});
  }
 } else if(phase.kind==='area-camp') {
  if(phase.event?.cardOffer) { act({type:'roomReward',take:true}); continue; } if(!act({type:'areaCamp',choice:'continue'})&&!act({type:'areaCamp',choice:'explore'})) throw new Error('camp stuck '+state.stop+' '+JSON.stringify(phase));
 } else if(phase.kind==='reward'||phase.kind==='altar'){
  const pick=phase.offers?.findIndex(id=>id==='arcaneCascade')??-1;
  if(!act({type:'pickCard',offerIndex:pick<0?0:pick})&&!act({type:'pickCard',offerIndex:null})) throw new Error('reward stuck');
 } else {
  if(!act(botAction(state))) throw new Error('stuck '+phase.kind);
 }
}
console.log({stop:state.stop,n:actions.length,phase:state.phase.kind,hp:state.hp,stats:state.stats,cityBoss:state.wonRecoveryBoss,region:state.facedRegionBoss,deck:bossRecoveryDeck(state)});
assert.equal(state.phase.kind,'fallen'); assert.equal(state.wonRecoveryBoss,true); assert.equal(state.stats.regionsConquered,0);
assert.ok(bossRecoveryDeck(state)?.length);
const request={runId:profile.id,actions};
const result=await post('/api/run/finish',request);
console.log({offer:result.bossRecovery,error:result.message});
assert.ok(result.bossRecovery?.cards.length);
writeFileSync('.git-city-boss-smoke.json',JSON.stringify({day,profile,initialRings,actions,expected:result.bossRecovery.cards}));

