import { useReducer } from 'react';
import { createRun, runReducer, type RunState } from '../shared/game/run.ts';
import { HOSPITALITY_CONQUEST_VERSION } from '../shared/game/hospitality.ts';
import { capacityTiersForBag } from '../shared/game/capacityUpgrades.ts';
import type { AreaSite } from '../shared/game/conquestAreas.ts';
import { VillainRunGame } from './components/game/VillainRunGame';
import { mountApp } from './lib/mountApp';

const params = new URLSearchParams(window.location.search);
const shrine = params.get('spot') === 'shrine';
const exhausted = params.get('full') === '1';
const seed = createRun('hospitality-review', undefined, 0, 0, [], undefined, 1, undefined, false, HOSPITALITY_CONQUEST_VERSION);
const site: AreaSite = { name: 'Frostbridge', map: 'Village', kind: 'field', flavour: '' };
const resume = { kind: 'area-camp' as const, explored: 1, visited: [shrine ? 2 : 0] };
const initial: RunState = {
  ...seed, hp: seed.maxHp - 14, storyCurioGold: 32,
  startingCapacity: exhausted ? { stash: 3, backpack: 3, carry: 3 } : capacityTiersForBag({}),
  area: { site, battle: 0, wave: 0, restRoom: 0, stop: { kind: 'horde', heroIds: [], site },
    battles: [{ finish: 'elite', waves: [{ name: 'Watch', heroIds: ['squire'] }], rooms: 3, secrets: 0 }] },
  phase: shrine ? { ...resume, event: { title: 'Village Shrine', detail: 'An old candle burns.' } }
    : { kind: 'rest-site', style: 'inn', resume },
};
function Review() {
  const [run, dispatch] = useReducer(runReducer, initial);
  return <VillainRunGame run={run} onAction={dispatch} />;
}
mountApp(<Review />);

