import { useState } from 'react';
import { capacityTiersForBag } from '../shared/game/capacityUpgrades';
import { LATEST_CONQUEST_VERSION } from '../shared/game/conquestAreas';
import { createRun, runReducer, type RunState } from '../shared/game/run';
import { StoryCurioEncounter } from './components/game/StoryCurioEncounter';
import { mountApp } from './lib/mountApp';
import { Button } from './components/ui/Button';

const event = 'epic-global-the-mercy-of-iron';
const testChoice = { type: 'storyCurioChoice', choice: 0 } as const;
function MercyReview() {
  const [run, setRun] = useState<RunState>();
  function sample(maxHp: number, resolved = false) {
    const base = createRun('mercy-hp-review', undefined, 0, 0, [], undefined, 1, undefined, false, LATEST_CONQUEST_VERSION);
    const scene: RunState = { ...base, hp: 52, maxHp, startingCapacity: capacityTiersForBag({}, 0, [], {items:[], album:[], belt:[]}), phase: { kind: 'area-camp', explored: 1, storyCurio: { id: event } } };
    return resolved ? runReducer(scene, testChoice) : scene;
  }
  if (run?.phase.kind === 'area-camp' && run.phase.storyCurio) return <>
    <aside aria-label="Test run health" style={{position:'absolute',top:10,left:10,zIndex:9,background:'#21151d',borderRadius:5,padding:'.25rem .5rem'}}>HP: {run.hp} / {run.maxHp}</aside>
    <StoryCurioEncounter run={run} scene={run.phase.storyCurio}
      onAction={action => setRun(previous => action.type === 'storyCurioChoice' && (action.choice === 'continue' || action.choice === 'leave')
        ? undefined : previous && runReducer(previous, action))}/>
  </>;
  return <main style={{maxWidth:'30rem',margin:'2rem auto',display:'grid',gap:'.75rem'}}>
    <h1>The Mercy of Iron</h1><p>Choose Cut the Latch to see the damage and the Bell. This test does not use your save.</p>
    <Button variant="menuPrimary" onClick={() => setRun(sample(80))}>Open event</Button>
    <Button variant="menu" onClick={() => setRun(sample(66))}>Open at 66 max HP</Button>
    <Button variant="menu" onClick={() => setRun(sample(80, true))}>Reopen resolved event</Button>
  </main>;
}
mountApp(<MercyReview />);