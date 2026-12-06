import { useState } from 'react';
import { buildAreaBattles, SKIRMISH_SPOILS_CONQUEST_VERSION, STORY_POLISH_CONQUEST_VERSION, type AreaSite } from '../shared/game/conquestAreas';
import { createHeroUnit } from '../shared/game/combat';
import { createRun, runReducer, type RunState } from '../shared/game/run';
import { VillainRunGame } from './components/game/VillainRunGame';
import { mountApp } from './lib/mountApp';
import { Button } from './components/ui/Button';

const road: AreaSite = { name: "King's Road", map: "King's Road", kind: 'field', flavour: '' };
const key = 'even-lane-check';
function beforeLastHit() {
  const v = SKIRMISH_SPOILS_CONQUEST_VERSION;
  const setup = createRun(key, undefined, 0, 0, [], undefined, 1, undefined, false, v);
  const camp: RunState = { ...setup, hp: 30, deck: ['backhand', ...setup.deck], phase: { kind: 'area-camp', explored: 0 },
    area: { site: road, stop: { kind: 'horde', heroIds: [], site: road }, battles: buildAreaBattles(road, key, 1, 0, v),
      battle: 0, wave: 0, branchRules: STORY_POLISH_CONQUEST_VERSION } };
  const started = runReducer(camp, { type:'areaCamp', choice:'explore', room:40, chooseReward:true, eventLibrary:true, manualCurio:true });
  if (started.phase.kind !== 'combat') throw new Error('Expected a real lane Skirmish');
  const uid = started.phase.combat.heroes[0]!.uid;
  return { ...started, phase: { ...started.phase, combat: { ...started.phase.combat,
    heroes: [{ ...createHeroUnit('squire', uid, 1), hp: 1, guard: 0, row:'front' as const, col:1 }], hand:['backhand' as const], energy:5 } } };
}
function Review() {
  const [run, setRun] = useState<RunState>();
  return run ? <VillainRunGame run={run} onAction={action => setRun(previous => previous && runReducer(previous, action))}
      onMainMenu={() => setRun(undefined)} />
    : <main style={{maxWidth:'30rem',margin:'2rem auto',display:'grid',gap:'.75rem'}}>
      <h1>Skirmish Spoils review</h1><p>Finish a test Skirmish with Bash to check the real rewards and return to the map.</p>
      <Button variant="menuPrimary" onClick={() => setRun(beforeLastHit())}>Start test Skirmish</Button>
    </main>;
}
mountApp(<Review />);