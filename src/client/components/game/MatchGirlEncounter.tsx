import snow from '../../assets/terrain/snowfield.webp';
import { MATCH_GIRL_CLUES, MATCH_GIRL_ENDINGS, MATCH_GIRL_TITLE } from '../../../shared/game/matchGirl';
import { hasMatchbox, type RunAction, type RunState } from '../../../shared/game/run';
import { worldCurseFor } from '../../../shared/game/worldCurses';
import { CardView } from './CardView';
import { EncounterChoice, EncounterDialogue, EncounterImage, EncounterScene } from './EncounterScene';
import { eventIllustration } from './menu/eventIllustrations';
import { WorldCurseEffects, WorldSeal } from './menu/WorldCurseShowcase';
import { EventSealSound } from './EventGainOverlay';
import './matchGirlEncounter.css';

export function MatchGirlEncounter({ run, onAction }: { run: RunState; onAction: (action: RunAction) => void }) {
  if (run.phase.kind !== 'area-camp' || !run.phase.matchGirlScene || !run.matchGirl) return null;
  const { matchGirlScene } = run.phase;
  const trail = run.matchGirl;
  const finale = trail.visit === trail.length;
  const scene = finale ? MATCH_GIRL_ENDINGS[trail.ending ?? 'awake'] : (MATCH_GIRL_CLUES[trail.visit - 1] ?? MATCH_GIRL_CLUES[0]);
  const illustration = matchGirlScene.card && trail.ending === 'awake' ? 'little-match-girl-gift' : scene.art;
  const curse = matchGirlScene.result && run.matchGirlCurse && worldCurseFor(run.matchGirlCurse);
  const choose = (choice: Extract<RunAction, { type: 'matchGirlChoice' }>['choice']) => onAction({ type: 'matchGirlChoice', choice });
  return <div className="match-girl-encounter" data-finale={finale || undefined} data-result={!!matchGirlScene.result || undefined}><EncounterScene title={MATCH_GIRL_TITLE} kicker="" art={<EncounterImage src={eventIllustration(illustration) ?? snow}/>} fullBleed
    reward={matchGirlScene.card && <CardView cardId={matchGirlScene.card} size="offer" isPreview usesSpent={run.usesSpent.finalMatch ?? 0}/>}
    description={matchGirlScene.result ? undefined : finale && trail.ending !== 'asleep'
      ? <EncounterDialogue text={scene.text}/> : <p>{scene.text}</p>}
    result={matchGirlScene.result && <div className="match-girl-reveal">
      <strong>{matchGirlScene.result}</strong>
      {curse && <><EventSealSound key={curse.id} kind="curse"/><WorldSeal curse={curse}/><WorldCurseEffects curse={curse}/></>}
    </div>}>
    {matchGirlScene.result ? <EncounterChoice label="Continue" detail="Walk on through the snowfall." onClick={() => choose('dismiss')}/> : <>
      {finale ? trail.ending ? <>
        {!hasMatchbox(run) && <EncounterChoice label={trail.ending === 'awake' ? 'Take the matches' : 'Lift the box from the snow'} detail={trail.ending === 'awake' ? 'Cup the little box in your hands.' : 'Brush the snow from the lid.'} onClick={() => choose('take')}/>}
        <EncounterChoice label="Seal the Matches" detail="Press the lid shut." onClick={() => choose('seal')}/>
      </> : <>
        <EncounterChoice label="Hold out your hand" detail="Kneel where she can see you." onClick={() => choose('hold')}/>
        <EncounterChoice label="Steal the matches" detail="Reach while her eyes are closed." onClick={() => choose('steal')}/>
      </> : <>
        <EncounterChoice label="Follow the tracks" detail="Follow before the snow fills them." onClick={() => choose('follow')}/>
        <EncounterChoice label="Stop Following" detail="Let the snow cover the trail." onClick={() => choose('stop')}/>
      </>}
    </>}
  </EncounterScene></div>;
}
