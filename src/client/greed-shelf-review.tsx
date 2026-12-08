import { canBuySinCurio, createRun, runReducer, sinCurioGold, type RunState } from '../shared/game/run';
import { useState } from 'react';
import { SinShop } from './components/game/SinShop';
import { SinRoomArt } from './components/game/SinRoomArt';
import { mountApp } from './lib/mountApp';
import { GREED_WORLD_SHELF_CONQUEST_VERSION } from '../shared/game/conquestAreas';
import { currentStoryStockPrices, rollSinCurioStock } from '../shared/game/sinCurios';
import { hashSeed } from '../shared/game/rng';
import { getItem } from '../shared/game/items';

function Review() {
  const [run, setRun] = useState<RunState>(() => {
    const base = createRun('greed-shelf-review', undefined, 0, 0, [], undefined, 1, undefined, false, GREED_WORLD_SHELF_CONQUEST_VERSION);
    return { ...base, storyCurioGold: 400, phase: {kind:'sin-curio', sin:'greed',
      explored:1, offers:currentStoryStockPrices(rollSinCurioStock('greed', 400, hashSeed('greed-review'), true, true, base.deck, {tomes:true, greedWorldShelf:true}), true)} };
  });
  if (run.phase.kind !== 'sin-curio') return <p>Left the shop.</p>;
  return <main className="flex h-full w-full">
    <SinShop merchant="greed" title="Greed the Gold Glutton" art={<SinRoomArt sin="greed" />}
      offers={run.phase.offers} gold={sinCurioGold(run)}
      canBuy={offer => canBuySinCurio(run,offer)}
      onBuy={index => setRun(state => runReducer(state,{type:'sinCurioBuy',index}))}
      onLeave={() => location.reload()}
      greeting="Hold that coin by the rim. I won’t touch it till I hear you say what you want."
      result={run.phase.worldPurchase ? 'Bought: ' + getItem(run.phase.worldPurchase).name : undefined} />
  </main>;
}
mountApp(<Review />);
