import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { endlessDraftMove } from './src/shared/game/endlessPayout.ts';
import { endlessDraftOffers, endlessDraftSize, pendingDraftPandora, pendingDraftPower } from './src/shared/game/endlessDraft.ts';
import { createEndless, endlessClearedWaves, reduceEndless, withDraftBorrowedPowers } from './src/shared/game/endless.ts';
import { botAction } from './src/shared/game/testBot.ts';

const port=5303;
const dir=mkdtempSync(join(tmpdir(),'villain-real-restore-'));
process.env.VILLAIN_RUN_PREVIEW_STATE_DIR=dir;
process.env.VILLAIN_RUN_PREVIEW_STATE_PORT=String(port);
process.env.VILLAIN_RUN_PREVIEW_SKILLS='1';
const launch=async n=>await createServer({ configFile:'vite.local.config.ts', configLoader:'bundle', server:{host:'127.0.0.1',port:n,strictPort:true}}).then(async s=>{ await s.listen(); return s; });
const request=async (route,body,n=port)=>{
 const response=await fetch('http://127.0.0.1:'+n+'/api'+route,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const json=await response.json();
 assert.ok(response.ok, route+': '+JSON.stringify(json));
 return json;
};
let server;
try {
 server=await launch(port);
 const before=await request('/profile');
 const shop=await request('/shop/rings');
 const offer=shop.offers.find(offer=>['ring','amulet'].includes(offer.slot)&&offer.price>0&&!shop.soldOut.includes(offer.id));
 assert.ok(offer);
 const purchased=await request('/shop/rings/buy',{ringId:offer.id,offerDay:shop.offerDay});
 assert.equal(purchased.status,'bought');
 const start=await request('/endless/start',{number:1});
 let draft={number:1,cards:[],...(start.cardChoiceBonus&&{cardChoiceBonus:start.cardChoiceBonus})};
 const draftMoves=[];
 for(let i=0;i<32;i++){
  const stage=pendingDraftPower(draft);
  const offerIndex=draft.cards.length===0?Math.max(0,endlessDraftOffers(start.day,draft).findIndex(offer=>offer.name==='Mage')):0;
  const move=pendingDraftPandora(draft)?{type:'draftPandora',choice:'defer'}:
   stage?{type:'draftPower',stage,index:0}:
   draft.cards.length<endlessDraftSize(draft)?{type:'pick',index:offerIndex,at:draft.cards.length,...(draft.cards.length===0&&{size:10})}:undefined;
  if(!move)break;
  draft=endlessDraftMove(start.day,draft,move);
  draftMoves.push(move);
 }
 assert.ok(draft.starter);
 let run=withDraftBorrowedPowers(createEndless(start.day,draft.cards,start.battleVersion,start.profile,draft.starter),start.day,draft);
 const actions=[];
 for(let i=0;i<200&&!endlessClearedWaves(run);i++) {
  const action=botAction(run);
  const next=reduceEndless(run,action);
  if(next!==run){actions.push(action);run=next;}
 }
 assert.ok(endlessClearedWaves(run), 'expected actual wave to earn XP');
 const claim={runId:start.runId,draftMoves,actions};
 const earned=await request('/endless/progress',claim);
 assert.ok(earned.xp>0);
 const granted=await request('/profile');
 assert.equal(granted.bonusXp,before.bonusXp+earned.xp);
 assert.ok(granted.gold!==before.gold);
 const startedStory=await request('/run/start',{});
 const disk=()=>JSON.parse(JSON.parse(readFileSync(join(dir,'preview-'+port+'.json'),'utf8')).payload);
 const persisted=disk();
 assert.equal(persisted.profile.bonusXp,granted.bonusXp);
 assert.ok(persisted.localBaselines.some(entry=>entry[0]===startedStory.profile.id));
 assert.ok(persisted.endlessPaid.some(entry=>entry[0]===start.runId));
 await server.close(); server=undefined;
 delete process.env.VILLAIN_RUN_PREVIEW_SKILLS;
 server=await launch(port);
 assert.deepEqual(await request('/profile'),granted,'exact profile and wallet survive a fresh middleware process');
 assert.deepEqual(await request('/endless/progress',claim),earned);
 assert.deepEqual(await request('/profile'),granted,'same payout receipt cannot award XP or Gold twice');
 const replacement=await request('/run/start',{});
 assert.equal(replacement.profile.bonusXp,granted.bonusXp);
 await server.close(); server=undefined;
 server=await launch(port+1);
 const other=await request('/profile',undefined,port+1);
 assert.equal(other.bonusXp,undefined);
 assert.equal(other.gold,1000);
 console.log('Real preview reload preserved XP',earned.xp,'wallet purchase',offer.id,'and no-repeat reward receipts. Adjacent port remained fresh.');
} finally {
 await server?.close();
 rmSync(dir,{recursive:true,force:true});
}

