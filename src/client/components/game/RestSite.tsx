import { useState } from 'react';
import { getCard } from '../../../shared/game/cards';
import type { RunAction, RunState } from '../../../shared/game/run';
import { restHealPercent, restStashDeckFloor, restStashCapacity } from '../../../shared/game/restSites';
import { CampfireIllustration } from './CampfireIllustration';
import { CardView } from './CardView';
import { EncounterChoice, EncounterScene } from './EncounterScene';
import { useWaysideInnAudio } from '../../lib/mapAudio';
import { InnIllustration } from './VillageInterior';
import './restSite.css';

type RestSiteProps = { run: RunState; onAction: (action: RunAction) => void };

/** The map pause before a boss, at a roadside campfire, or at the Wayside Inn. */
export function RestSite({ run, onAction }: RestSiteProps) {
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const { area, phase } = run;
  useWaysideInnAudio(Boolean(area && phase.kind === 'rest-site' && phase.style === 'inn'));
  if (!area || phase.kind !== 'rest-site') return null;
  const { outcome, style, resume, returned } = phase;
  const inn = style === 'inn';
  const deckFloor = restStashDeckFloor(run);
  const stashLimit = restStashCapacity(run);
  const capacity = Math.max(0, Math.min(run.deck.length - deckFloor, stashLimit));
  const heal = restHealPercent(run, style);
  const art = inn ? <InnIllustration /> : <CampfireIllustration />;
  const toggleCard = (index: number) => setSelected(previous => previous.includes(index)
    ? previous.filter(card => card !== index) : previous.length < capacity ? [...previous, index] : previous);
  return <EncounterScene title={outcome?.title ?? (inn ? 'Wayside Inn' : 'Campfire')} kicker="Rest site" art={art}
    description={outcome?.detail ?? (resume ? 'Choose one action before leaving.' : 'A last chance to prepare before the boss.')}
    result={!outcome && returned ? (returned === 1 ? '1 stashed card returned' : returned + ' stashed cards returned') : undefined}>
    {outcome ? (outcome.cardOffer ? <>
      <div className="encounter-reward-card"><CardView cardId={outcome.cardOffer} size="offer" isPreview /></div>
      <div className="encounter-card-actions">
        <EncounterChoice label="Take card" onClick={() => onAction({ type: 'restSite', choice: 'takeCard' })} />
        <EncounterChoice label="Skip" onClick={() => onAction({ type: 'restSite', choice: 'leaveCard' })} />
      </div>
    </> : <EncounterChoice label={resume ? 'Return to map' : 'Face boss'} autoFocus onClick={() => onAction({ type: 'restSite', choice: 'continue' })} />)
      : editing ? <div className="rest-site-stash">
        <strong>Stash {selected.length}/{stashLimit}</strong>
        <small>Returns at the next rest site. Keep at least {deckFloor} {deckFloor === 1 ? 'card' : 'cards'} in your deck.</small>
        <ul aria-label="Cards available to stash">
          {run.deck.map((id, index) => {
            const chosen = selected.includes(index);
            const imbues = run.deckImbues?.[index]?.length ?? 0;
            return <li key={id + ':' + index}><button type="button" aria-pressed={chosen}
              disabled={!chosen && selected.length >= capacity} onClick={() => toggleCard(index)}>
              {getCard(id).name}{imbues > 0 && <small>{imbues} {imbues === 1 ? 'Imbue' : 'Imbues'}</small>}
            </button></li>;
          })}
        </ul>
        <div className="encounter-card-actions">
          <EncounterChoice label="Back" onClick={() => { setEditing(false); setSelected([]); }} />
          <EncounterChoice label="Confirm stash" disabled={!selected.length} onClick={() => onAction({ type: 'restSite', choice: 'stash', indices: selected })} />
        </div>
      </div> : <>
        <EncounterChoice label="Rest" detail={'Heal ' + heal + '% of max HP'} onClick={() => onAction({ type: 'restSite', choice: 'rest' })} />
        <EncounterChoice label="Explore" detail="Find an event or risk an ambush" onClick={() => onAction({ type: 'restSite', choice: 'explore', curatedEvents:true })} />
        <EncounterChoice label="Manage stash" detail={capacity ? 'Put aside up to ' + capacity + (capacity === 1 ? ' card' : ' cards')
          : 'Keep at least ' + deckFloor + (deckFloor === 1 ? ' card in your deck' : ' cards in your deck')} disabled={!capacity} onClick={() => setEditing(true)} />
      </>}
  </EncounterScene>;
}
