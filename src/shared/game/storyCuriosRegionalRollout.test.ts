import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CURIO_AMBUSH_CONQUEST_VERSION, REGIONAL_SLATE_CONQUEST_VERSION, type AreaSite } from './conquestAreas.ts';
import { drawCurioEvent, EVENT_LIBRARY } from './eventLibrary.ts';
import { canChooseStoryCurio, createRun, runReducer, sinCurioGold, type RunState } from './run.ts';
import { storyCurioChoices } from './storyCurios.ts';
import { REGIONAL_SLATE_CURIOS } from './storyCuriosRegionalRollout.ts';

const version = REGIONAL_SLATE_CONQUEST_VERSION;
const site: AreaSite = { name:'River Bridge',map:'River Bridge',kind:'field',flavour:'' };

void test('the regional rollout keeps old seeds stable and only draws events once in their own region', () => {
  for (const event of REGIONAL_SLATE_CURIOS) {
    const seen = EVENT_LIBRARY.filter(row => row.id !== event.id).map(row => row.id);
    const context = { site,regionName:event.region,version } as const;
    assert.equal(drawCurioEvent(context, seen, 9, true)?.id, event.id);
    assert.equal(drawCurioEvent({ ...context,version:CURIO_AMBUSH_CONQUEST_VERSION }, seen, 9, true), undefined);
    assert.equal(drawCurioEvent({ ...context,regionName:'Never This Region' }, seen, 9, true), undefined);
    assert.equal(drawCurioEvent(context, [...seen,event.id], 9, true), undefined);
  }
});

void test('every released choice applies its exact reward once, including one-choice events and priced healing', () => {
  for (const event of REGIONAL_SLATE_CURIOS) {
    const base = createRun('rollout:'+event.id,undefined,0,0,[],undefined,1,undefined,false,version);
    const state:RunState = { ...base,hp:1,storyCurioGold:100,phase:{kind:'area-camp',explored:1,storyCurio:{id:event.id}} };
    const left = runReducer(state,{type:'storyCurioChoice',choice:'leave'});
    assert.equal(sinCurioGold(left),100);
    assert.equal(left.hp,1);
    for (const index of [0,1,2] as const) {
      const option = storyCurioChoices(event,version)[index];
      const action = {type:'storyCurioChoice',choice:index} as const;
      const next = runReducer(state,action);
      if (!option) { assert.equal(next,state); continue; }
      const price = option.cost?.kind === 'gold' ? option.cost.amount : 0;
      const gold = option.effect.kind === 'gold' ? option.effect.amount : 0;
      assert.equal(sinCurioGold(next),100-price+gold);
      if (option.effect.kind === 'heal') assert.equal(next.hp,1+Math.ceil(state.maxHp*option.effect.amount/100));
      if (price) {
        const poor = {...state,storyCurioGold:0};
        assert.equal(canChooseStoryCurio(poor,option),false);
        assert.equal(runReducer(poor,action),poor);
      }
      assert.equal(runReducer(next,action),next);
    }
  }
});
