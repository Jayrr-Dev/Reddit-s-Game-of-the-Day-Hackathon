import { useState } from 'react';
import { STORY_CURIOS_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { createRun, canChooseStoryCurio, runReducer, type RunAction, type RunState, type StoryCurioScene } from '../../../shared/game/run';
import { storyCurioFor, storyCurioChoiceDetail, type StoryCurio } from '../../../shared/game/storyCurios';
import { SHRINE_DAMAGE_BONUS } from '../../../shared/game/shrineBlessing';
import snow from '../../assets/terrain/snowfield.webp';
import forest from '../../assets/terrain/elven-forest.webp';
import highlands from '../../assets/terrain/volcanic-pass.webp';
import roadside from '../../assets/terrain/wayside-road.webp';
import starfall from '../../assets/terrain/starfall-plateau.webp';
import summit from '../../assets/terrain/mountain-pass.webp';
import cathedral from '../../assets/terrain/cathedral-nave.webp';
import ruins from '../../assets/terrain/ancient-ruins.webp';
import dunes from '../../assets/terrain/dune-sea.webp';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { EventGainOverlay } from './EventGainOverlay';
import { GoldCoins } from './profileParts';
import { eventIllustration } from './menu/eventIllustrations';

const terrainArt: Record<StoryCurio['art'], string> = { snow, forest, highlands, roadside, starfall, summit, cathedral, ruins, dunes };
type Choice = Extract<RunAction, { type: 'storyCurioChoice' }>['choice'];

/** Dev sees the same presentation and real reducer, but never touches a saved run. */
export function StoryCurioPreview({ id, onClose }: { id: string; onClose: () => void }) {
  const [run, setRun] = useState<RunState>(() => {
    const base = createRun('story-curio-preview:' + id, undefined, 0, 0, [], undefined, 1, undefined, false, STORY_CURIOS_CONQUEST_VERSION);
    return { ...base, hp: Math.ceil(base.hp * .55), storyCurioGold: 100, phase: { kind: 'area-camp', explored: 1, storyCurio: { id } } };
  });
  if (run.phase.kind !== 'area-camp' || !run.phase.storyCurio) return null;
  return <StoryCurioEncounter run={run} scene={run.phase.storyCurio} onAction={action => {
    if (action.type === 'storyCurioChoice' && (action.choice === 'leave' || action.choice === 'continue')) onClose();
    else setRun(state => runReducer(state, action));
  }}/>;
}

/** Reveal flavor first; use actual granted values and reward art only after acceptance. */
export function StoryCurioEncounter({ run, scene, onAction }: { run: RunState; scene: StoryCurioScene; onAction: (action: RunAction) => void }) {
  const event = storyCurioFor(scene.id);
  if (!event) return null;
  const result = scene.result;
  const act = (choice: Choice) => onAction({ type: 'storyCurioChoice', choice });
  return <EncounterScene title={event.title} kicker={event.rarity} fullBleed plainHeading
    art={<EncounterImage src={eventIllustration(event.id) ?? terrainArt[event.art]}/>}
    offerCard={result?.card}
    description={<p>{result ? event.choices[result.choice].outcome : event.description}</p>}
    result={result && (result.gold !== 0 || result.hp < 0) ? <span className="flex items-center gap-3">
      {result.gold !== 0 && <span className="flex items-center gap-1"><GoldCoins/>{result.gold > 0 ? '+' : ''}{result.gold}</span>}
      {result.hp < 0 && <span className="text-hp">{result.hp} HP</span>}
    </span> : undefined}>
    {result && result.hp > 0 && <EventGainOverlay kind="heal" amount={result.hp}/>}
    {result?.blessed && <EventGainOverlay kind="damage" amount={SHRINE_DAMAGE_BONUS}/>}
    {result ? <EncounterChoice label="Continue" onClick={() => act('continue')}/> : <>
      <EncounterChoice label={event.choices[0].label} detail={storyCurioChoiceDetail(event.choices[0])} disabled={!canChooseStoryCurio(run, event.choices[0])} onClick={() => act(0)}/>
      <EncounterChoice label={event.choices[1].label} detail={storyCurioChoiceDetail(event.choices[1])} disabled={!canChooseStoryCurio(run, event.choices[1])} onClick={() => act(1)}/>
      <EncounterChoice label="Leave" onClick={() => act('leave')}/>
    </>}
  </EncounterScene>;
}
