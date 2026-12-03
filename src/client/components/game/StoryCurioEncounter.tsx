import { useState } from 'react';
import { STORY_CURIO_PACT_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { createRun, canChooseStoryCurio, runReducer, type RunAction, type RunState, type StoryCurioScene } from '../../../shared/game/run';
import { storyCurioFor, storyCurioChoices, storyCurioChoiceDetail, STORY_CURIO_LEAVE_DETAIL, type StoryCurio } from '../../../shared/game/storyCurios';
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
import { EventGainOverlay, EventSealSound } from './EventGainOverlay';
import { GoldCoins } from './profileParts';
import { worldCurseFor } from '../../../shared/game/worldCurses';
import { WorldCurseEffects, WorldSeal } from './menu/WorldCurseShowcase';
import './shinigamiEncounter.css';
import './storyCurio.css';
import { eventIllustration } from './menu/eventIllustrations';

const terrainArt: Record<StoryCurio['art'], string> = { snow, forest, highlands, roadside, starfall, summit, cathedral, ruins, dunes };
type Choice = Extract<RunAction, { type: 'storyCurioChoice' }>['choice'];

/** Dev sees the same presentation and real reducer, but never touches a saved run. */
export function StoryCurioPreview({ id, onClose }: { id: string; onClose: () => void }) {
  const [run, setRun] = useState<RunState>(() => {
    const base = createRun('story-curio-preview:' + id, undefined, 0, 0, [], undefined, 1, undefined, false, STORY_CURIO_PACT_CONQUEST_VERSION);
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
  const choices = storyCurioChoices(event, run.conquestVersion ?? 0);
  const curse = worldCurseFor(result?.curse);
  const act = (choice: Choice) => onAction({ type: 'storyCurioChoice', choice });
  return <EncounterScene title={event.title} kicker={event.rarity} fullBleed plainHeading
    art={<EncounterImage src={eventIllustration(event.id) ?? terrainArt[event.art]}/>}
    offerCard={result?.card}
    description={!result && <p>{event.description}</p>}
    narration={result && choices[result.choice]?.outcome}
    result={result && (curse || result.gold !== 0 || result.hp !== 0 || result.blessed) ? <div className="story-curio-reveal">
      {curse && <div className="shinigami-curse-reveal">
        <EventSealSound key={curse.id} kind="curse"/>
        <WorldSeal curse={curse}/><div><strong>{curse.name}</strong><WorldCurseEffects curse={curse}/></div>
      </div>}
      {(result.gold !== 0 || result.hp !== 0 || result.blessed) && <span className="flex items-center justify-center gap-3">
        {result.gold !== 0 && <span className="flex items-center gap-1"><GoldCoins/>{result.gold > 0 ? '+' : ''}{result.gold}</span>}
        {result.hp !== 0 && <span className={result.hp > 0 ? 'encounter-readout-heal' : 'text-hp'}>{result.hp > 0 ? '+' : ''}{result.hp} HP</span>}
        {result.blessed && <span className="encounter-readout-damage">+{SHRINE_DAMAGE_BONUS}% Damage</span>}
      </span>}
    </div> : undefined}>
    {result && result.hp > 0 && <EventGainOverlay kind="heal" amount={result.hp}/>}
    {result && result.hp < 0 && !curse && <EventGainOverlay kind="hurt" amount={-result.hp}/>}
    {result?.blessed && <EventGainOverlay kind="damage" amount={SHRINE_DAMAGE_BONUS}/>}
    <div className="story-curio-options" data-pact={choices.length === 3 || undefined}>
      {result ? <EncounterChoice label="Continue" onClick={() => act('continue')}/> : <>
        {([0, 1, 2] as const).flatMap(index => {
          const option = choices[index];
          return option ? [<EncounterChoice key={option.label} label={option.label} detail={storyCurioChoiceDetail(option)} disabled={!canChooseStoryCurio(run, option)} onClick={() => act(index)}/>] : [];
        })}
        <EncounterChoice label="Leave" detail={STORY_CURIO_LEAVE_DETAIL} onClick={() => act('leave')}/>
      </>}
    </div>
  </EncounterScene>;
}
