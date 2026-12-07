// --- DAILY EXPLORE EVENT ---
// A Story event found by Explore at a Daily Run Respite. It reuses the Story
// encounter layout and art; the choices come from the shared Daily translation.
import { dailyEventChoices } from '../../../shared/game/dailyExploreEvents';
import type { DailyExploreScene, RunAction } from '../../../shared/game/run';
import { storyCurioFor } from '../../../shared/game/storyCurios';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { eventIllustration } from './menu/eventIllustrations';
import { CURIO_DEPARTURE, terrainArt } from './storyCurioScenery';
import './storyCurio.css';

/** Show the event, then the picked outcome with a Continue button that applies it and resumes the waves. */
export function DailyExploreEvent({ scene, onAction }: { scene: DailyExploreScene; onAction: (action: RunAction) => void }) {
  const event = storyCurioFor(scene.id);
  const choices = event ? dailyEventChoices(event) : undefined;
  if (!event || !choices) return null;
  const picked = choices.find(choice => choice.index === scene.picked);
  const send = (choice: number | 'leave' | 'continue') => onAction({ type: 'dailyEventChoice', choice });
  return <EncounterScene title={event.title} kicker={event.region ?? event.rarity} fullBleed plainHeading choiceLayout="stack"
    uiPosition={event.uiPosition} description={picked ? undefined : event.description} result={picked?.outcome}
    art={<EncounterImage src={eventIllustration(event.id) ?? terrainArt[event.art]} lighting={event.artLighting} />}>
    {picked
      ? <EncounterChoice label="Continue" detail={picked.detail} autoFocus onClick={() => send('continue')} />
      : <>
        {choices.map(choice => <EncounterChoice key={choice.index} label={choice.label} detail={choice.detail} onClick={() => send(choice.index)} />)}
        <EncounterChoice label="Leave" detail={CURIO_DEPARTURE[event.art]} onClick={() => send('leave')} />
      </>}
  </EncounterScene>;
}
