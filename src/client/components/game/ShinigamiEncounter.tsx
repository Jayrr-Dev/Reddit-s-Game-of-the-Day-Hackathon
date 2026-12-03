import { useState } from 'react';
import { BLACK_NOTE_CONQUEST_VERSION } from '../../../shared/game/conquestAreas';
import { SHINIGAMI_FLAVOR, SHINIGAMI_STEAL, SHINIGAMI_HAND_APPLE, SHINIGAMI_APPLE_FLAVOR, SHINIGAMI_STEAL_FLAVOR, SHINIGAMI_TITLE, SHINIGAMI_RARITY, SHINIGAMI_LEAVE } from '../../../shared/game/shinigami';
import { createRun, runReducer, type RunAction, type RunState } from '../../../shared/game/run';
import { worldCurseFor } from '../../../shared/game/worldCurses';
import ruins from '../../assets/terrain/ancient-ruins.webp';
import { EncounterChoice, EncounterImage, EncounterScene } from './EncounterScene';
import { eventIllustration } from './menu/eventIllustrations';
import { Glyph } from '../ui/Glyph';
import { getItem, REALM_APPLE, SHOP_APPLE } from '../../../shared/game/items';
import { WorldItemArt } from './WorldItemArt';
import { WorldCurseEffects, WorldSeal } from './menu/WorldCurseShowcase';
import { EventSealSound } from './EventGainOverlay';
import './shinigamiEncounter.css';

export function ShinigamiPreview({ onClose }: { onClose: () => void }) {
  const [run, setRun] = useState<RunState>(() => ({
    ...createRun('shinigami-preview:' + Math.random(), undefined, 0, 0, [], undefined, 1, undefined, false, BLACK_NOTE_CONQUEST_VERSION),
    phase: { kind: 'area-camp', explored: 1, shinigamiScene: 'offer' },
  }));
  return <ShinigamiEncounter run={run} onAction={action => {
    if (action.type === 'shinigamiChoice' && (action.choice === 'continue' || action.choice === 'leave')) onClose();
    else setRun(current => runReducer(current, action));
  }}/>;
}

export function ShinigamiEncounter({ run, onAction }: { run: RunState; onAction: (action: RunAction) => void }) {
  if (run.phase.kind !== 'area-camp' || !run.phase.shinigamiScene) return null;
  const taken = run.phase.shinigamiScene === 'stolen';
  const traded = run.phase.shinigamiScene === 'traded';
  const curse = taken ? worldCurseFor(run.blackNoteCurse) : undefined;
  const act = (choice: Extract<RunAction, { type: 'shinigamiChoice' }>['choice']) => onAction({ type: 'shinigamiChoice', choice });
  return <EncounterScene title={SHINIGAMI_TITLE} kicker={SHINIGAMI_RARITY} fullBleed choiceLayout="stack"
    art={<EncounterImage src={eventIllustration('shinigamis-apple') ?? ruins}/>}
    offerCard={taken ? 'blackNote' : undefined}
    description={<p>{taken ? "The notebook opens to your name. The ink won’t come off your fingers." : traded ? 'He bites once, seeds and all. When he opens his hand, a withered apple rests in it.' : SHINIGAMI_FLAVOR}</p>}
    result={curse ? <div className="shinigami-curse-reveal">
      <EventSealSound key={curse.id} kind="curse"/><WorldSeal curse={curse}/><div><strong>{curse.name}</strong><WorldCurseEffects curse={curse}/></div>
    </div> : traded ? <div className="shinigami-curse-reveal"><WorldItemArt item={getItem(REALM_APPLE)} className="size-9 shrink-0"/><strong>Realm Apple</strong></div> : undefined}>
    {taken || traded ? <EncounterChoice label="Continue" detail="Leave the stranger to the silence." onClick={() => act('continue')}/> : <>
      <EncounterChoice label={SHINIGAMI_HAND_APPLE} detail={SHINIGAMI_APPLE_FLAVOR} icon={<WorldItemArt item={getItem(SHOP_APPLE)}/>} onClick={() => act('handApple')}/>
      <EncounterChoice label={SHINIGAMI_STEAL} detail={SHINIGAMI_STEAL_FLAVOR} icon={<Glyph name="book"/>} onClick={() => act('steal')} disabled={!!run.blackNoteCurse || run.deck.includes('blackNote') || run.restStash?.some(card => card.id === 'blackNote') === true}/>
      <EncounterChoice label={SHINIGAMI_LEAVE} detail="Pass without a word." onClick={() => act('leave')}/>
    </>}
  </EncounterScene>;
}
